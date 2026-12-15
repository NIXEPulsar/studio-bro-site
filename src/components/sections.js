import { esc, list, icon } from '../lib/html.js';
import { heroVisual } from './hero-visual.js';
import { logoSvg } from './logo.js';

// ---------- Accueil ----------
export const hero = (c) => {
  const h = c.hero;
  const media = h.video
    ? `<div class="hero-video" aria-hidden="true"><video autoplay muted loop playsinline preload="metadata"${h.poster ? ` poster="${esc(h.poster)}"` : ''}><source src="${esc(h.video)}" type="video/mp4"></video></div>`
    : '';
  return `
<section class="hero${h.video ? ' has-video' : ''}" aria-labelledby="hero-title">
  ${media}
  <div class="vf" aria-hidden="true"><i></i><i></i><i></i><i></i><span class="vf-tc">00:00:12:08</span></div>
  <div class="hero-in">
    <h1 id="hero-title" class="hero-title rv"><span class="sr">${esc(h.title)}</span>${logoSvg('hero-logo')}</h1>
    <div class="hero-text">
      <p class="hero-tag rv">${esc(h.tagline)}</p>
      <p class="hero-sub rv">${esc(h.subtitle)}</p>
      ${c.site.region ? `<p class="hero-loc rv"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>${esc(c.site.region)}</p>` : ''}
      <div class="hero-cta rv">
        <a class="btn btn-light" href="${esc(h.ctaPrimary.href)}">${esc(h.ctaPrimary.label)}${icon.arrow}</a>
        <a class="btn btn-ghost" href="${esc(h.ctaSecondary.href)}">${esc(h.ctaSecondary.label)}</a>
      </div>
    </div>
    ${h.video ? '' : `<div class="hero-art rv">${heroVisual()}</div>`}
  </div>
</section>`;
};

// ---------- Bénéfices + secteurs ----------
export const benefits = (c) => `
<section class="band light" aria-labelledby="benef-title">
  <div class="wrap">
    <h2 id="benef-title" class="h2 rv">${esc(c.benefits.title)}</h2>
    <ul class="benef">
      ${list(c.benefits.items, (b) => `<li class="rv"><span class="benef-ic">${icon.check}</span><h3>${esc(b.title)}</h3><p>${esc(b.text)}</p></li>`)}
    </ul>
  </div>
</section>
<section class="band sectors" aria-labelledby="sect-title">
  <div class="wrap sect-grid">
    <h2 id="sect-title" class="h3 rv">${esc(c.sectors.title)}</h2>
    <ul class="sect-list">
      ${list(c.sectors.items, (s) => `<li class="rv">${esc(s)}</li>`)}
    </ul>
  </div>
</section>`;

// ---------- Services ----------
export const services = (c) => `
<section class="band light" id="services" aria-labelledby="serv-title">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="serv-title" class="h2 rv">${esc(c.services.title)}</h2>
      <p class="lead rv">${esc(c.services.intro)}</p>
    </div>
    <div class="serv">
      ${list(c.services.items, (s) => `
      <article class="serv-card rv" id="service-${esc(s.id)}">
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.text)}</p>
        <ul>${list(s.points, (p) => `<li>${esc(p)}</li>`)}</ul>
        <a class="link" href="#contact" data-service="${esc(s.title)}">Demander ce service${icon.arrow}</a>
      </article>`)}
    </div>
  </div>
</section>`;

// ---------- Réalisations ----------
const projectCard = (p) => {
  const thumb = p.poster
    ? `<img src="${esc(p.poster)}" alt="" loading="lazy" decoding="async">`
    : p.video
      ? `<video src="${esc(p.video)}#t=0.5" muted playsinline preload="metadata" aria-hidden="true"></video>`
      : '';
  const meta = `<span class="w-meta"><span class="w-cat">${esc(p.category || '')}</span><span class="w-title">${esc(p.title)}</span>${p.client ? `<span class="w-client">${esc(p.client)}</span>` : ''}</span>`;
  if (p.video) {
    return `<li class="w-item rv"><button class="w-card" type="button" data-video="${esc(p.video)}" data-title="${esc(p.title)}">${thumb}<span class="w-play">${icon.play}</span>${meta}</button></li>`;
  }
  if (p.link) {
    return `<li class="w-item rv"><a class="w-card" href="${esc(p.link)}" target="_blank" rel="noopener">${thumb}<span class="w-play">${icon.play}</span>${meta}</a></li>`;
  }
  return `<li class="w-item rv"><div class="w-card">${thumb}${meta}</div></li>`;
};

export const work = (c) => {
  const w = c.work;
  // Les vraies réalisations d'abord, puis des emplacements « à venir » pour compléter la ligne de 3 (6 si aucune réalisation).
  const free = w.placeholders.filter((cat) => !w.projects.some((p) => p.category === cat));
  const fill = w.projects.length ? (3 - (w.projects.length % 3)) % 3 : 6;
  const items = list(w.projects, projectCard) + list(free.slice(0, fill), (cat) => `
      <li class="w-item rv"><div class="w-card w-empty"><span class="w-frame" aria-hidden="true"></span><span class="w-meta"><span class="w-cat">${esc(cat)}</span><span class="w-title">${esc(w.placeholderLabel)}</span></span></div></li>`);
  return `
<section class="band dark" id="realisations" aria-labelledby="work-title">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="work-title" class="h2 rv">${esc(w.title)}</h2>
      <p class="lead rv">${esc(w.intro)}</p>
    </div>
    <ul class="work">${items}</ul>
    <div class="work-cta rv">
      <p>Votre établissement pourrait être le prochain.</p>
      <a class="btn btn-light" href="#contact">Discuter de votre projet${icon.arrow}</a>
    </div>
  </div>
  <dialog class="player" id="player" aria-label="Lecture vidéo">
    <button class="player-x" type="button" aria-label="Fermer">${icon.close}</button>
    <video controls playsinline></video>
  </dialog>
</section>`;
};

// ---------- Avis clients ----------
const stars = (n = 5) => {
  const r = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
  return `<span class="stars" role="img" aria-label="${r} sur 5">${'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>'.repeat(5).split('<svg').map((x, i) => (i === 0 ? x : `<svg class="${i <= r ? 'on' : ''}"${x}`)).join('')}</span>`;
};

export const reviews = (c) => {
  const r = c.reviews;
  if (!r) return '';
  const w3 = c.contact.web3formsKey;
  const cards = r.items.length ? `
    <h2 id="rev-title" class="h2 rv">${esc(r.title)}</h2>
    <ul class="revs">${list(r.items, (a) => `
      <li class="rev rv">
        ${a.rating ? stars(a.rating) : ''}
        <blockquote>« ${esc(a.text)} »</blockquote>
        <p class="rev-who"><strong>${esc(a.name)}</strong>${a.business ? `<span>${esc(a.business)}</span>` : ''}</p>
      </li>`)}
    </ul>` : '';
  return `
<section class="band dark reviews" id="avis" aria-label="${esc(r.title)}">
  <div class="wrap">
    ${cards}
    <div class="ask rv">
      <div><h3>${esc(r.askTitle)}</h3><p>${esc(r.askText)}</p></div>
      ${w3 ? `<button class="btn btn-ghost" type="button" id="open-review">${esc(r.askButton)}${icon.arrow}</button>` : ''}
    </div>
  </div>
  ${w3 ? `
  <dialog class="modal" id="review-modal" aria-labelledby="rv-title">
    <button class="player-x modal-x" type="button" aria-label="Fermer">${icon.close}</button>
    <form class="form form-modal" id="review-form" action="https://api.web3forms.com/submit" method="POST" novalidate data-endpoint="https://api.web3forms.com/submit">
      <h2 id="rv-title" class="h3">${esc(r.askButton)}</h2>
      <input type="hidden" name="access_key" value="${esc(w3)}"><input type="hidden" name="subject" value="Nouvel avis client pour le site ${esc(c.site.name)}"><input type="hidden" name="from_name" value="Avis site ${esc(c.site.name)}">
      <div class="hp" aria-hidden="true"><label for="r-site">Ne pas remplir</label><input id="r-site" name="botcheck" tabindex="-1" autocomplete="off"></div>
      <div class="f2">
        <div class="field"><label for="r-name">Prénom</label><input id="r-name" name="name" autocomplete="given-name" required maxlength="60"></div>
        <div class="field"><label for="r-business">Votre commerce</label><input id="r-business" name="business" autocomplete="organization" required maxlength="120"></div>
      </div>
      <fieldset class="field rate"><legend>Votre note</legend>
        <div class="rate-in">${[5, 4, 3, 2, 1].map((n) => `<input type="radio" id="r-${n}" name="rating" value="${n}"${n === 5 ? ' checked' : ''}><label for="r-${n}" title="${n} sur 5"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg><span class="sr">${n} sur 5</span></label>`).join('')}</div>
      </fieldset>
      <div class="field"><label for="r-text">Votre avis</label><textarea id="r-text" name="message" rows="4" required maxlength="600" placeholder="Comment s'est passée la collaboration ? Qu'ont apporté les vidéos ?"></textarea></div>
      <label class="check"><input type="checkbox" id="r-ok" name="publication" value="J'accepte la publication" required><span>J'accepte que mon avis soit publié sur le site avec mon prénom et le nom de mon commerce.</span></label>
      <button class="btn btn-light btn-full" type="submit">Envoyer mon avis${icon.arrow}</button>
      <p class="f-status" role="status" aria-live="polite" data-err="L'envoi n'a pas abouti. Réessayez dans un instant."></p>
      <div class="f-done" tabindex="-1" hidden>
        <span class="f-done-ic">${icon.check}</span>
        <p class="f-done-t">Merci !</p>
        <p class="f-done-p">Votre avis nous est bien parvenu. Il apparaîtra sur le site après relecture.</p>
      </div>
    </form>
  </dialog>` : ''}
</section>`;
};

// ---------- Méthode ----------
export const process = (c) => `
<section class="band anth" aria-labelledby="proc-title">
  <div class="wrap">
    <h2 id="proc-title" class="h2 rv">${esc(c.process.title)}</h2>
    <ol class="steps">
      ${list(c.process.steps, (s) => `<li class="rv"><span class="dot" aria-hidden="true"></span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`)}
    </ol>
  </div>
</section>`;

// ---------- Offres et tarifs ----------
export const offers = (c) => {
  const o = c.offers;
  return `
<section class="band light" id="offres" aria-labelledby="off-title">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="off-title" class="h2 rv">${esc(o.title)}</h2>
      <p class="lead rv">${esc(o.intro)}</p>
    </div>
    <div class="packs">
      ${list(o.packs, (p) => `
      <article class="pack rv${p.featured ? ' featured' : ''}">
        ${p.badge ? `<p class="badge">${esc(p.badge)}</p>` : ''}
        <h3>${esc(p.name)}</h3>
        <p class="price"><strong>${esc(p.price)}</strong><span>${esc(p.period)}</span></p>
        <ul>${list(p.points, (x) => `<li>${icon.check}${esc(x)}</li>`)}</ul>
        <a class="btn ${p.featured ? 'btn-light' : 'btn-dark'}" href="#contact" data-service="${esc(p.name)}">Choisir ce pack${icon.arrow}</a>
      </article>`)}
    </div>
    <div class="oneoff rv">
      <div><h3>${esc(o.oneOff.title)}</h3><p>${esc(o.oneOff.text)}</p></div>
      <a class="btn btn-ghost-d" href="#contact" data-service="${esc(o.oneOff.cta.service)}">${esc(o.oneOff.cta.label)}${icon.arrow}</a>
    </div>
  </div>
</section>`;
};

// ---------- À propos ----------
export const about = (c) => {
  const a = c.about;
  return `
<section class="band light about" id="apropos" aria-labelledby="about-title">
  <div class="wrap">
    <div class="about-top">
      <h2 id="about-title" class="h2 rv">${esc(a.title)}</h2>
      <p class="lead rv">${esc(a.text)}</p>
    </div>
    <div class="partners">
      ${list(a.partners, (p) => `
      <figure class="partner rv">
        <div class="ph">${p.photo ? `<img src="${esc(p.photo)}" alt="Portrait de ${esc(p.name)}" loading="lazy" decoding="async">` : '<span class="ph-empty" aria-hidden="true"><svg viewBox="0 0 120 150"><circle cx="60" cy="56" r="24"/><path d="M18 150c4-34 20-52 42-52s38 18 42 52"/></svg></span>'}</div>
        <figcaption><strong>${esc(p.name)}</strong><span>${esc(p.role)}</span><p>${esc(p.bio)}</p></figcaption>
      </figure>`)}
    </div>
    <ul class="values">
      ${list(a.values, (v) => `<li class="rv"><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></li>`)}
    </ul>
  </div>
</section>`;
};

// ---------- Contact ----------
const opt = (arr) => list(arr, (o) => `<option value="${esc(o)}">${esc(o)}</option>`);

export const contact = (c) => {
  const s = c.contactSection;
  // Envoi du formulaire, par ordre de priorité :
  // 1. Web3Forms si contact.web3formsKey est rempli ; 2. FormSubmit si contact.formEndpoint ; 3. sinon /api/contact (Resend).
  const w3 = c.contact.web3formsKey;
  const fs = c.contact.formEndpoint;
  const endpoint = w3 ? 'https://api.web3forms.com/submit' : fs || '';
  const action = w3 ? endpoint : fs ? fs.replace('/ajax/', '/') : '/api/contact';
  const subject = `Nouvelle demande depuis le site ${esc(c.site.name)}`;
  const merci = `${esc(c.site.url.replace(/\/$/, ''))}/merci/`;
  return `
<section class="band dark contact" id="contact" aria-labelledby="contact-title">
  <div class="wrap contact-grid">
    <div class="contact-intro">
      <h2 id="contact-title" class="h2 rv">${esc(s.title)}</h2>
      <p class="lead rv">${esc(s.text)}</p>
      <p class="muted rv">${esc(c.contact.responseNote)}${c.site.areaNote ? ` ${esc(c.site.areaNote)}` : ''}</p>
      <div class="contact-btns rv">
        ${c.contact.email ? `<a class="btn btn-ghost" href="mailto:${esc(c.contact.email)}">${icon.mail}<span>${esc(c.contact.email)}</span></a>` : ''}
        ${c.contact.instagramUrl ? `<a class="btn btn-ghost" href="${esc(c.contact.instagramUrl)}" target="_blank" rel="noopener">${icon.insta}<span>${esc(c.contact.instagramHandle || 'Instagram')}</span></a>` : ''}
      </div>
    </div>
    <form class="form rv" id="contact-form" action="${esc(action)}" method="POST" novalidate${endpoint ? ` data-endpoint="${esc(endpoint)}"` : ''}>
      <div class="hp" aria-hidden="true"><label for="f-site">Ne pas remplir</label><input id="f-site" name="${w3 ? 'botcheck' : '_honey'}" tabindex="-1" autocomplete="off"></div>
      ${w3 ? `<input type="hidden" name="access_key" value="${esc(w3)}"><input type="hidden" name="subject" value="${subject}"><input type="hidden" name="from_name" value="Site ${esc(c.site.name)}"><input type="hidden" name="redirect" value="${merci}">` : ''}
      ${!w3 && fs ? `<input type="hidden" name="_subject" value="${subject}"><input type="hidden" name="_template" value="table"><input type="hidden" name="_captcha" value="false"><input type="hidden" name="_next" value="${merci}">` : ''}
      <div class="f2">
        <div class="field"><label for="f-name">Nom</label><input id="f-name" name="name" autocomplete="name" required maxlength="120"></div>
        <div class="field"><label for="f-company">Entreprise</label><input id="f-company" name="company" autocomplete="organization" maxlength="160"></div>
      </div>
      <div class="field"><label for="f-email">Adresse e-mail</label><input id="f-email" name="email" type="email" autocomplete="email" required maxlength="200"></div>
      <div class="f2">
        <div class="field"><label for="f-service">Type de prestation souhaitée</label><select id="f-service" name="service" required><option value="">Choisir</option>${opt(s.services)}</select></div>
        <div class="field"><label for="f-budget">Budget approximatif</label><select id="f-budget" name="budget"><option value="">Choisir</option>${opt(s.budgets)}</select></div>
      </div>
      <div class="field"><label for="f-msg">Description du projet</label><textarea id="f-msg" name="message" rows="5" required maxlength="4000" placeholder="Votre activité, ce que vous aimeriez montrer, vos échéances…"></textarea></div>
      <p class="f-legal">Vos informations servent uniquement à vous répondre. <a href="/mentions-legales/#donnees">En savoir plus</a>.</p>
      <button class="btn btn-light btn-full" type="submit">Envoyer ma demande${icon.arrow}</button>
      <p class="f-status" role="status" aria-live="polite" data-ok="${esc(s.success)}" data-err="${esc(s.error)}"></p>
      <div class="f-done" tabindex="-1" hidden>
        <span class="f-done-ic">${icon.check}</span>
        <p class="f-done-t">C'est envoyé !</p>
        <p class="f-done-p">${esc(s.success)}</p>
        <button class="btn btn-ghost f-again" type="button">Envoyer un autre message</button>
      </div>
    </form>
  </div>
</section>`;
};

// ---------- Bandeau d'appel à l'action ----------
export const ctaBand = (text, label = 'Discuter de votre projet') => `
<section class="band cta-band" aria-label="Prendre contact">
  <div class="wrap cta-in">
    <p class="h3 rv">${esc(text)}</p>
    <a class="btn btn-dark rv" href="#contact">${esc(label)}${icon.arrow}</a>
  </div>
</section>`;
