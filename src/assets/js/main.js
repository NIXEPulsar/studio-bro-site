// STUDIO BRO — interactions : en-tête, menu mobile, apparitions, lecteur vidéo, formulaire.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Statistiques de visite (sans cookies) : pages vues et clics importants, lus dans /stats
  let notrack = false;
  try { notrack = localStorage.getItem('sb-notrack') === '1'; } catch {}
  const track = (k, l = '') => {
    if (notrack || (location.protocol !== 'https:' && location.hostname !== 'localhost')) return;
    const qs = new URLSearchParams(location.search);
    const body = JSON.stringify({ k, l, p: location.pathname, r: document.referrer, s: qs.get('utm_source') || qs.get('src') || '' });
    try { navigator.sendBeacon?.('/api/track', body) || fetch('/api/track', { method: 'POST', body, keepalive: true }); } catch {}
  };
  track('pageview');
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a, button');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (href.includes('instagram.com')) track('instagram');
    else if (href.startsWith('mailto:')) track('email');
    else if (a.dataset.service) track('cta', a.dataset.service);
    else if (a.dataset.video) track('video', a.dataset.title || '');
    else if (a.id === 'open-review') track('review_open');
  });

  // En-tête opaque après le début du défilement
  const hd = $('.hd');
  const onScroll = () => hd && hd.classList.toggle('solid', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Menu mobile
  const burger = $('.burger');
  const nav = $('#nav');
  const setMenu = (open) => {
    if (!burger || !nav) return;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    nav.classList.toggle('open', open);
  };
  burger?.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  nav?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // Apparition progressive des éléments
  const items = $$('.rv');
  if ('IntersectionObserver' in window) {
    const revealer = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        const sibs = el.parentElement ? [...el.parentElement.children].filter((n) => n.classList.contains('rv')) : [];
        el.style.transitionDelay = `${Math.min(sibs.indexOf(el), 5) * 70}ms`;
        el.classList.add('in');
        revealer.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => revealer.observe(el));
  } else {
    items.forEach((el) => el.classList.add('in'));
  }

  // Lecteur vidéo des réalisations
  const player = $('#player');
  const pv = player && $('video', player);
  const closePlayer = () => { if (!player) return; pv.pause(); pv.removeAttribute('src'); pv.load(); player.close(); };
  $$('[data-video]').forEach((b) => b.addEventListener('click', () => {
    if (!player || typeof player.showModal !== 'function') { window.location.href = b.dataset.video; return; }
    pv.src = b.dataset.video;
    pv.setAttribute('aria-label', b.dataset.title || 'Vidéo');
    player.showModal();
    pv.play().catch(() => {});
  }));
  $('.player-x')?.addEventListener('click', closePlayer);
  player?.addEventListener('click', (e) => { if (e.target === player) closePlayer(); });
  player?.addEventListener('cancel', (e) => { e.preventDefault(); closePlayer(); });

  // Les boutons « Demander ce service » pré-remplissent le formulaire
  const form = $('#contact-form');
  const service = $('#f-service');
  $$('[data-service]').forEach((a) => a.addEventListener('click', () => {
    if (!service) return;
    const opt = [...service.options].find((o) => o.value === a.dataset.service);
    if (opt) service.value = opt.value;
  }));

  // Formulaires (contact et avis) : validation, envoi, confirmation
  const msgs = {
    name: 'Indiquez votre nom.',
    email: 'Indiquez une adresse e-mail valide.',
    service: 'Choisissez un type de prestation.',
    message: 'Écrivez quelques mots.',
    business: 'Indiquez le nom de votre commerce.',
    publication: 'Cochez cette case pour que l’avis puisse être publié.'
  };
  const showError = (field, text) => {
    field.setAttribute('aria-invalid', 'true');
    const box = field.closest('.field, .check') || field.parentElement;
    let err = box.querySelector('.err');
    if (!err) {
      err = document.createElement('span');
      err.className = 'err';
      err.id = `${field.id}-err`;
      box.appendChild(err);
      field.setAttribute('aria-describedby', err.id);
    }
    err.textContent = text;
  };
  const clearError = (field) => {
    field.removeAttribute('aria-invalid');
    (field.closest('.field, .check') || field.parentElement).querySelector('.err')?.remove();
    field.removeAttribute('aria-describedby');
  };

  const setupForm = (f) => {
    const status = $('.f-status', f);
    const done = $('.f-done', f);
    $('.f-again', f)?.addEventListener('click', () => { f.classList.remove('done'); done.hidden = true; $('input:not([type=hidden]):not([tabindex="-1"])', f)?.focus(); });
    $$('input, select, textarea', f).forEach((x) => x.addEventListener('input', () => clearError(x)));
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      let first = null;
      $$('[required]', f).forEach((x) => {
        clearError(x);
        const bad = x.type === 'checkbox' ? !x.checked : !x.checkValidity() || !x.value.trim();
        if (bad) { showError(x, msgs[x.name] || 'Champ requis.'); first ||= x; }
      });
      if (first) { first.focus(); return; }
      f.classList.add('sending');
      status.className = 'f-status';
      status.textContent = 'Envoi en cours…';
      try {
        const res = await fetch(f.dataset.endpoint || f.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(f) });
        const data = await res.json().catch(() => ({}));
        const ok = res.ok && (data.ok === true || data.success === true || data.success === 'true');
        if (!ok) throw new Error(data.error || data.message || res.status);
        track(f.id === 'review-form' ? 'review_sent' : 'contact', f.id === 'review-form' ? '' : ($('#f-service', f)?.value || ''));
        f.reset();
        status.textContent = '';
        f.classList.add('done');
        done.hidden = false;
        done.focus({ preventScroll: true });
        if (!f.closest('dialog')) done.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch {
        status.className = 'f-status err-msg';
        status.textContent = status.dataset.err;
      } finally {
        f.classList.remove('sending');
      }
    });
  };
  if (form) setupForm(form);

  // Fenêtre « Laisser un avis »
  const modal = $('#review-modal');
  const rForm = $('#review-form');
  if (modal && rForm) {
    setupForm(rForm);
    const close = () => modal.close();
    $('#open-review')?.addEventListener('click', () => {
      if (typeof modal.showModal !== 'function') return;
      rForm.classList.remove('done'); $('.f-done', rForm).hidden = true;
      modal.showModal();
      $('#r-name')?.focus();
    });
    $('.modal-x', modal)?.addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  }
})();
