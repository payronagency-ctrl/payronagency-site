(function(){
  document.documentElement.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // mobile menu
  var btn = document.getElementById('menuBtn'), nav = document.getElementById('nav');
  btn.addEventListener('click', function(){
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.addEventListener('click', function(e){
    if (e.target.closest('a')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded','false'); }
  });

  // services dropdown (desktop)
  var group = document.querySelector('.nav-group'), drop = document.querySelector('.nav-drop');
  if (group && drop) {
    drop.addEventListener('click', function(e){
      e.stopPropagation();
      var open = group.classList.toggle('open');
      drop.setAttribute('aria-expanded', open);
    });
    document.addEventListener('click', function(e){
      if (!group.contains(e.target)) { group.classList.remove('open'); drop.setAttribute('aria-expanded','false'); }
    });
    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape' && group.classList.contains('open')) { group.classList.remove('open'); drop.setAttribute('aria-expanded','false'); drop.focus(); }
    });
  }

  // reveal on scroll
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
    }, {rootMargin:'0px 0px -8% 0px', threshold:.08});
    els.forEach(function(el){ io.observe(el); });
  } else { els.forEach(function(el){ el.classList.add('in'); }); }

  // count-up stats
  var counters = document.querySelectorAll('[data-count]');
  function run(el){
    var end = +el.dataset.count, plain = el.hasAttribute('data-plain');
    var start = plain ? end - 8 : 0, t0 = null, dur = 1100;
    function step(t){
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(start + (end - start) * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window && !reduce) {
    var co = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if (en.isIntersecting){ run(en.target); co.unobserve(en.target); } });
    }, {threshold:.6});
    counters.forEach(function(c){ co.observe(c); });
  }

  // billing toggle
  var opts = document.querySelectorAll('.bill-opt');
  opts.forEach(function(o){
    o.addEventListener('click', function(){
      var mode = o.dataset.bill;
      opts.forEach(function(x){ var on = x === o; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
      document.querySelectorAll('.support strong').forEach(function(s){
        s.classList.add('flip');
        setTimeout(function(){
          s.textContent = mode === 'year' ? s.dataset.y : s.dataset.m;
          s.nextElementSibling.textContent = mode === 'year' ? '/ year (2 months free)' : '/ month';
          s.classList.remove('flip');
        }, reduce ? 0 : 180);
      });
    });
  });

  // image fallback
  document.querySelectorAll('img').forEach(function(img){
    img.addEventListener('error', function(){ img.style.minHeight = '200px'; img.alt = img.alt || 'Image unavailable'; });
  });

  // quote form
  var form = document.getElementById('quoteForm');
  if (form) {
    var svc = document.getElementById('qService'), tf = document.getElementById('tenderFields');
    var tenderInputs = tf.querySelectorAll('input');
    var err = document.getElementById('formErr');
    function isTender(){ return svc.value === 'Tender Preparation' || svc.value === 'Prequalification'; }
    function syncTender(){
      var on = isTender();
      tf.hidden = !on;
      tenderInputs.forEach(function(i){ i.required = on; if (!on) i.removeAttribute('aria-invalid'); });
    }
    try {
      var qp = new URLSearchParams(location.search), want = qp.get('service'), about = qp.get('about');
      if (want && [].some.call(svc.options, function(o){ return o.value === want || o.text === want; })) svc.value = want;
      var need = form.querySelector('[name="need"]');
      if (about && need && !need.value) need.value = 'About: ' + about.slice(0, 80) + '\n';
    } catch (e) {}
    svc.addEventListener('change', syncTender); syncTender();
    form.addEventListener('input', function(e){ if (e.target.getAttribute('aria-invalid') && e.target.checkValidity()) e.target.removeAttribute('aria-invalid'); });

    form.addEventListener('submit', function(e){
      e.preventDefault();
      if (form.website.value) return; // spam trap
      var bad = [];
      form.querySelectorAll('input,select,textarea').forEach(function(f){
        if (f.name === 'website') return;
        if (!f.checkValidity()) { f.setAttribute('aria-invalid','true'); bad.push(f); } else f.removeAttribute('aria-invalid');
      });
      if (bad.length) {
        err.textContent = 'Please fill in the highlighted fields' + (bad.some(function(f){return f.type==='email' && f.value;}) ? ' (check the email address)' : '') + '.';
        err.hidden = false; bad[0].focus(); return;
      }
      err.hidden = true;
      var d = {}; new FormData(form).forEach(function(v,k){ d[k] = String(v).trim(); });
      var lines = [
        'Hello Payron, I would like a quote.', '',
        'Name: ' + d.name, 'Company: ' + d.company, 'Phone: ' + d.phone, 'Email: ' + d.email,
        'Service: ' + d.service
      ];
      if (isTender()) lines.push('Tender number: ' + d.tender_no, 'Procuring entity: ' + d.entity, 'Submission deadline: ' + d.deadline);
      lines.push('', 'What I need: ' + d.need);
      if (d.doc) lines.push('Document / LPO link: ' + d.doc);
      if (d.source) lines.push('Heard about you via: ' + d.source);
      var msg = lines.join('\n');
      var waUrl = 'https://wa.me/254718639705?text=' + encodeURIComponent(msg);
      var mailUrl = 'mailto:info@payronagency.co.ke?subject=' + encodeURIComponent('Quote request: ' + d.service + ' - ' + d.company) + '&body=' + encodeURIComponent(msg);

      var btn = document.getElementById('qSubmit');
      function done(ok){
        document.querySelectorAll('#qThanks .qwa').forEach(function(a){ a.href = waUrl; });
        document.getElementById('qMail').href = mailUrl;
        document.getElementById('qOkNote').hidden = !ok;
        document.getElementById('qFailNote').hidden = ok;
        if (ok) document.getElementById('qEmailEcho').textContent = d.email;
        form.hidden = true;
        var th = document.getElementById('qThanks'); th.hidden = false; th.focus();
      }
      // Send to the Tender Tracker; fall back to WhatsApp if it can't be reached
      var endpoint = form.getAttribute('data-endpoint');
      if (!endpoint || !window.fetch) { window.open(waUrl, '_blank', 'noopener'); done(false); return; }
      btn.disabled = true; btn.textContent = 'Sending...';
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function(){ if (ctl) ctl.abort(); }, 20000);
      fetch(endpoint, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(d), signal: ctl ? ctl.signal : undefined})
        .then(function(r){ return r.json(); })
        .then(function(j){
          clearTimeout(timer);
          if (j && j.ok) { done(true); return; }
          btn.disabled = false; btn.textContent = 'Send request';
          if (j && /^(phone|email|missing|tender|service)$/.test(j.error)) {
            err.textContent = 'Please check your details' + (j.error === 'phone' ? ' (phone number)' : j.error === 'email' ? ' (email address)' : '') + ' and try again.';
            err.hidden = false; return;
          }
          done(false);
        })
        .catch(function(){ clearTimeout(timer); btn.disabled = false; btn.textContent = 'Send request'; done(false); });
    });
  }


  // a form that could not be sent: say so, keep what was typed, and offer WhatsApp
  function sendFailed(err, btn, label, waMsg){
    btn.disabled = false; btn.textContent = label;
    err.textContent = 'We could not send this, so you are not signed up yet. Please try again, or ';
    var a = document.createElement('a');
    a.href = 'https://wa.me/254718639705?text=' + encodeURIComponent(waMsg);
    a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'send it on WhatsApp';
    err.appendChild(a); err.appendChild(document.createTextNode('.'));
    err.hidden = false; err.setAttribute('tabindex','-1'); err.focus();
  }

  // tender alerts sign-up
  document.querySelectorAll('.alerts-form').forEach(function(f){
    var err = f.querySelector('.form-err'), btn = f.querySelector('button[type=submit]'), ok = f.querySelector('.alerts-done');
    f.addEventListener('submit', function(e){
      e.preventDefault();
      if (f.website.value) return;
      var bad = [];
      f.querySelectorAll('input').forEach(function(i){ if (i.name === 'website') return; if (!i.checkValidity()) { i.setAttribute('aria-invalid','true'); bad.push(i); } else i.removeAttribute('aria-invalid'); });
      if (bad.length) { err.textContent = 'Please fill in the highlighted fields and tick the box.'; err.hidden = false; bad[0].focus(); return; }
      err.hidden = true;
      var d = { website:'', name:f.name.value.trim(), phone:f.phone.value.trim(), company:f.company.value.trim(), email:'', service:'Tender Alerts', source:'Other',
        need:'TENDER ALERTS SIGN-UP (weekly on WhatsApp, consent given). Supplies: ' + f.supplies.value.trim() };
      var waMsg = 'Hello Payron, please add me to your weekly tender alerts.\nName: ' + d.name + '\nCompany: ' + (d.company || '-') + '\nI supply: ' + f.supplies.value.trim();
      function fin(){ f.querySelectorAll('.f2,.fld,.consent,button').forEach(function(x){ x.hidden = true; }); ok.hidden = false; ok.focus(); }
      btn.disabled = true; btn.textContent = 'Sending...';
      fetch(f.getAttribute('data-endpoint'), {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(d)})
        .then(function(r){ return r.json(); })
        .then(function(j){
          if (j && j.ok) return fin();
          btn.disabled = false; btn.textContent = 'Send me tender alerts';
          err.textContent = j && j.error === 'phone' ? 'Please check your WhatsApp number.' : 'Something went wrong. Please try again or message us on WhatsApp.'; err.hidden = false;
        })
        .catch(function(){ sendFailed(err, btn, 'Send me tender alerts', waMsg); });
    });
  });


  // generic sign-up forms (training etc.)
  document.querySelectorAll('.signup-form').forEach(function(f){
    var err = f.querySelector('.form-err'), btn = f.querySelector('button[type=submit]'), ok = f.querySelector('.alerts-done'), label = btn.textContent;
    f.addEventListener('submit', function(e){
      e.preventDefault();
      if (f.website.value) return;
      var bad = [];
      f.querySelectorAll('input,select').forEach(function(i){ if (i.name === 'website') return; if (!i.checkValidity()) { i.setAttribute('aria-invalid','true'); bad.push(i); } else i.removeAttribute('aria-invalid'); });
      if (bad.length) { err.textContent = 'Please fill in the highlighted fields.'; err.hidden = false; bad[0].focus(); return; }
      err.hidden = true;
      var svc = f.getAttribute('data-service'), extra = [];
      f.querySelectorAll('input,select').forEach(function(i){ if (['website','name','phone','company'].indexOf(i.name) === -1 && i.value) extra.push((i.closest('label').querySelector('span') || {textContent:i.name}).textContent.replace('*','').trim() + ': ' + i.value); });
      var d = { website:'', name:f.name.value.trim(), phone:f.phone.value.trim(), company:f.company.value.trim() || '(individual)', email:'', service:svc, source:'Other', need: svc.toUpperCase() + ' REQUEST. ' + extra.join(' | ') };
      function fin(){ f.querySelectorAll('.f2,.fld,button').forEach(function(x){ x.hidden = true; }); ok.hidden = false; ok.focus(); }
      btn.disabled = true; btn.textContent = 'Sending...';
      fetch(f.getAttribute('data-endpoint'), {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(d)})
        .then(function(r){ return r.json(); })
        .then(function(j){ if (j && j.ok) return fin(); btn.disabled = false; btn.textContent = label; err.textContent = j && j.error === 'phone' ? 'Please check your phone number.' : 'Something went wrong. Please try again or message us on WhatsApp.'; err.hidden = false; })
        .catch(function(){ sendFailed(err, btn, label, 'Hello Payron. ' + d.need + ' Name: ' + d.name); });
    });
  });


  // review form (posts to intake as form:'review')
  document.querySelectorAll('.review-form').forEach(function(f){
    var err = f.querySelector('.form-err'), btn = f.querySelector('button[type=submit]'), ok = f.querySelector('.alerts-done'), label = btn.textContent;
    f.addEventListener('submit', function(e){
      e.preventDefault();
      if (f.website.value) return;
      var r = f.querySelector('input[name=rating]:checked');
      if (!r) { err.textContent = 'Please choose a star rating.'; err.hidden = false; f.querySelector('input[name=rating]').focus(); return; }
      if (!f.service.value) { f.service.setAttribute('aria-invalid','true'); err.textContent = 'Please choose what we helped you with.'; err.hidden = false; f.service.focus(); return; }
      f.service.removeAttribute('aria-invalid'); err.hidden = true;
      var d = { website:'', form:'review', rating:Number(r.value), service:f.service.value, comment:f.comment.value.trim(), name:f.name.value.trim(), company:f.company.value.trim(), share:f.share.checked };
      function fin(){ f.querySelectorAll('.f2,.fld,.consent,button').forEach(function(x){ x.hidden = true; }); if (d.rating >= 4) ok.querySelector('.rv-google').hidden = false; ok.hidden = false; ok.focus(); }
      btn.disabled = true; btn.textContent = 'Sending...';
      fetch(f.getAttribute('data-endpoint'), {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(d)})
        .then(function(x){ return x.json(); })
        .then(function(j){ if (j && j.ok) return fin(); btn.disabled = false; btn.textContent = label; err.textContent = 'Something went wrong. Please try again or message us on WhatsApp.'; err.hidden = false; })
        .catch(function(){ btn.disabled = false; btn.textContent = label; err.textContent = 'Could not send. Please check your connection and try again.'; err.hidden = false; });
    });
  });

  // client stories (approved reviews only; section stays hidden if there are none)
  var stories = document.getElementById('client-stories');
  if (stories && window.fetch) {
    fetch(stories.getAttribute('data-endpoint') + '?reviews=1')
      .then(function(x){ return x.json(); })
      .then(function(j){
        var list = (j && j.reviews) || []; if (!list.length) return;
        var grid = stories.querySelector('.stories-grid');
        list.forEach(function(rv){
          var c = document.createElement('figure'); c.className = 'story';
          var st = document.createElement('div'); st.className = 'story-stars'; st.setAttribute('aria-label', rv.rating + ' out of 5 stars'); st.textContent = '★★★★★'.slice(0, rv.rating);
          var q = document.createElement('blockquote'); q.textContent = rv.comment;
          var cap = document.createElement('figcaption'); cap.textContent = rv.service + ' client';
          c.appendChild(st); c.appendChild(q); c.appendChild(cap); grid.appendChild(c);
        });
        stories.hidden = false;
      }).catch(function(){});
  }

  var yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();
})();

/* open a requirements panel when linked to by #id */
(function(){
  function openHash(){
    var id = location.hash.slice(1); if(!id) return;
    var el = document.getElementById(id);
    if(el && el.tagName === 'DETAILS'){ el.open = true; el.scrollIntoView({block:'start'}); }
  }
  window.addEventListener('hashchange', openHash);
  if(document.readyState !== 'loading') openHash(); else document.addEventListener('DOMContentLoaded', openHash);
})();
/* hide open opportunities after their closing date */
(function(){
  var list = document.querySelector('[data-open-now]'); if(!list) return;
  var now = Date.now(), left = 0;
  list.querySelectorAll('li[data-close]').forEach(function(li){
    if(Date.parse(li.getAttribute('data-close')) < now) li.remove(); else left++;
  });
  if(!left){ var e = document.querySelector('[data-open-empty]'); if(e) e.hidden = false; list.hidden = true; }
})();

/* open tenders: live from the Payron Tracker (tenders.go.ke, refreshed every morning), with the page's own list as a fallback */
var PAYRON_FEED = 'https://script.google.com/macros/s/AKfycbySeI8GTq3uvz_vZlw6h3Ijy7PGCcca_zImPO_O-PWNWY286mykFqp4vVjdKTaghGzR/exec?feed=open';
function payronFeed(cb){
  if(!window.fetch){ cb(null); return; }
  var done = false, timer = setTimeout(function(){ if(!done){ done = true; cb(null); } }, 8000);
  fetch(PAYRON_FEED).then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
    if(done) return; done = true; clearTimeout(timer);
    window.PAYRON_FEED_META = d || null;
    cb(d && d.tenders && d.tenders.length ? d.tenders : null);
  }).catch(function(){ if(!done){ done = true; clearTimeout(timer); cb(null); } });
}
function tenderLi(t){
  var li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'), c = document.createElement('span');
  var tidy = function(s){ s = String(s || '').replace(/\s+/g,' ').trim(); var L = s.replace(/[^A-Za-z]/g,''); if (L && L.replace(/[^A-Z]/g,'').length / L.length > 0.7) { s = s.toLowerCase().replace(/(^|[.:;]\s+)([a-z])/g, function(m,a,c){ return a + c.toUpperCase(); }).replace(/\b(kenya|nairobi|mombasa|kisumu|nakuru|county|ict|ups|kemsa|kra|kpa|knh|ntsa|agpo|cctv|lan|wan|ppe|ii|iii|iv)\b/g, function(w){ return /^(kenya|nairobi|mombasa|kisumu|nakuru|county)$/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w.toUpperCase(); }); } return s; };
  t = { entity: tidy(t.entity), title: tidy(t.title), ref: t.ref, closeAt: t.closeAt, agpo: t.agpo, url: t.url };
  b.textContent = t.entity || 'Government entity';
  var agpo = String(t.agpo || '').trim(), showAgpo = agpo && !/^(no|none|false|open|0)$/i.test(agpo);
  a.appendChild(b); a.appendChild(document.createTextNode(' · ' + t.title + (t.ref ? ' (' + t.ref + ')' : '') + (showAgpo ? ' · AGPO: ' + agpo.replace(/^(yes|true)$/i,'Reserved') : '')));
  var d = new Date(t.closeAt), ok = !isNaN(d);
  c.className = 'on-close';
  c.textContent = ok ? 'Closes ' + d.toLocaleDateString('en-GB', {weekday:'short', day:'numeric', month:'short', timeZone:'Africa/Nairobi'}) : 'See notice';
  li.setAttribute('data-close', t.closeAt); if (t.url) li.setAttribute('data-url', t.url); li.appendChild(a); li.appendChild(c);
  return li;
}
/* tender preparation page: replace the typed list with the live one */
(function(){
  var list = document.querySelector('[data-open-now]'); if(!list) return;
  payronFeed(function(ts){
    if(!ts) return;
    list.innerHTML = ''; ts.forEach(function(t){ list.appendChild(tenderLi(t)); });
    list.hidden = false; var e = document.querySelector('[data-open-empty]'); if(e) e.hidden = true;
    var m = window.PAYRON_FEED_META || {}, when = m.updated || m.updatedAt || m.ranAt || m.finderRan, u = document.querySelector('[data-open-updated]');
    if(u){ var d = when ? new Date(isNaN(when) ? when : Number(when)) : null;
      u.textContent = (d && !isNaN(d)) ? 'Last updated ' + d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'Africa/Nairobi'}) + ' from tenders.go.ke. Always confirm details on the official notice.'
        : 'Live list from tenders.go.ke, loaded ' + new Date().toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Africa/Nairobi'}) + '. Always confirm details on the official notice.'; }
  });
})();
/* homepage: first four open tenders */
(function(){
  var sec = document.querySelector('[data-open-home]'); if(!sec) return;
  var list = sec.querySelector('[data-open-home-list]'); if(!list) return;
  function show(items){ list.innerHTML=''; items.slice(0,4).forEach(function(li){ list.appendChild(li); }); if(items.length) sec.hidden = false; }
  payronFeed(function(ts){
    if(ts){ show(ts.map(tenderLi)); return; }
    if(!window.fetch || !window.DOMParser) return;
    fetch(sec.getAttribute('data-open-home'), {credentials:'same-origin'}).then(function(r){ return r.ok ? r.text() : ''; }).then(function(html){
      if(!html) return;
      var doc = new DOMParser().parseFromString(html, 'text/html'), now = Date.now(), out = [];
      doc.querySelectorAll('[data-open-now] li[data-close]').forEach(function(li){ var t = Date.parse(li.getAttribute('data-close')); if(t > now) out.push(document.importNode(li, true)); });
      show(out);
    }).catch(function(){});
  });
})();
/* institutions we have served: slow right-to-left scroll */
(function(){
  var list = document.querySelector('.trust .trust-list'); if(!list || list.parentNode.classList.contains('trust-marquee')) return;
  var wrap = document.createElement('div'); wrap.className = 'trust-marquee';
  list.parentNode.insertBefore(wrap, list); wrap.appendChild(list);
  var items = Array.prototype.slice.call(list.children);
  items.forEach(function(li){ var c = li.cloneNode(true); c.setAttribute('aria-hidden','true'); list.appendChild(c); });
  list.style.setProperty('--trust-dur', Math.max(40, items.length * 4) + 's');
})();
/* print buttons */
document.querySelectorAll('[data-print]').forEach(function(b){ b.addEventListener('click', function(){ window.print(); }); });

/* quote links carry the service of the page they are on */
(function(){
  var map = {
    'tender-preparation':['Tender Preparation',''], 'institutional-supplies':['Institutional Supplies',''],
    'business-systems':['Business Systems',''], 'pricing':['Business Systems',''], 'payroll-bookkeeping':['Payroll & Bookkeeping',''],
    'training':['Training','eGP training'], 'compliance-services':['Compliance Services',''],
    'agpo-registration':['Compliance Services','AGPO registration'], 'egp-registration':['Compliance Services','eGP registration'],
    'kra-tax-compliance-certificate':['Compliance Services','KRA tax compliance'], 'nca-registration':['Compliance Services','NCA registration'],
    'company-registration':['Compliance Services','Company registration'], 'passport-application':['Compliance Services','Passport application'],
    'ngo-registration':['Compliance Services','NGO / PBO registration'], 'brs-annual-returns':['Compliance Services','BRS annual returns'],
    'affordable-housing-application':['Compliance Services','Affordable housing application'],
    'overseas-jobs':['Other','Overseas job application']
  };
  var seg = location.pathname.split('/').filter(Boolean)[0] || '';
  var m = map[seg]; if (!m) return;
  document.querySelectorAll('a[href$="quote/"]').forEach(function(a){
    var q = '?service=' + encodeURIComponent(m[0]) + (m[1] ? '&about=' + encodeURIComponent(m[1]) : '');
    a.setAttribute('href', a.getAttribute('href') + q);
  });
})();

/* phones: bottom action bar (Call, WhatsApp, Get a Quote) */
(function(){
  if (document.querySelector('.mbar')) return;
  var q = document.querySelector('a.header-quote'); if (!q) return;
  var wa = document.querySelector('a.wa-float');
  var bar = document.createElement('nav'); bar.className = 'mbar'; bar.setAttribute('aria-label','Quick contact');
  bar.innerHTML =
    '<a href="tel:+254718639705"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg><span>Call</span></a>' +
    '<a class="mbar-wa" href="' + (wa ? wa.getAttribute('href') : 'https://wa.me/254718639705') + '" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm4.5 12.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg><span>WhatsApp</span></a>' +
    '<a class="mbar-quote" href="' + q.getAttribute('href') + '"><span>Get a Quote</span></a>';
  document.body.appendChild(bar);
  document.body.classList.add('has-mbar');
})();

/* tender rows: tap to ask Payron for help on WhatsApp; "View notice" opens tenders.go.ke */
function tenderClickable(li){
  if (!li || li.classList.contains('on-item')) return;
  var first = li.querySelector('span'), close = li.querySelector('.on-close');
  var what = first ? first.textContent.replace(/\s+/g,' ').trim() : li.textContent.trim();
  var when = close ? close.textContent.trim() : '';
  var msg = 'Hello Payron, I would like help bidding for this tender: ' + what + (when ? ' (' + when + ')' : '') + '.';
  li.classList.add('on-item');
  var wa = document.createElement('a');
  wa.className = 'on-wa'; wa.href = 'https://wa.me/254718639705?text=' + encodeURIComponent(msg);
  wa.target = '_blank'; wa.rel = 'noopener noreferrer';
  wa.setAttribute('aria-label', 'Get help with this tender on WhatsApp: ' + what);
  li.appendChild(wa);
  var acts = document.createElement('span'); acts.className = 'on-acts';
  var help = document.createElement('span'); help.className = 'on-help'; help.textContent = 'Get help with this tender \u2192';
  acts.appendChild(help);
  var url = li.getAttribute('data-url');
  if (url && /^https:\/\/(www\.)?tenders\.go\.ke\//.test(url)) {
    var n = document.createElement('a'); n.className = 'on-notice'; n.href = url; n.target = '_blank'; n.rel = 'noopener noreferrer'; n.textContent = 'View notice \u2197';
    acts.appendChild(n);
  }
  li.appendChild(acts);
}
function tenderClickableAll(){ document.querySelectorAll('[data-open-now] li, [data-open-home-list] li').forEach(tenderClickable); }
(function(){
  tenderClickableAll();
  if (!('MutationObserver' in window)) return;
  document.querySelectorAll('[data-open-now], [data-open-home-list]').forEach(function(list){
    new MutationObserver(tenderClickableAll).observe(list, {childList:true});
  });
})();
