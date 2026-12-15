import { esc, list, icon } from '../lib/html.js';
import { logoSvg } from './logo.js';

// <head> commun : SEO, Open Graph, polices, styles.
export const head = (c, { title, description, path = '/', noindex = false } = {}) => {
  const t = title || c.site.title;
  const d = description || c.site.description;
  const url = c.site.url.replace(/\/$/, '') + path;
  const og = c.site.url.replace(/\/$/, '') + c.site.ogImage;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: c.site.name,
    description: c.site.description,
    url: c.site.url,
    email: c.contact.email || undefined,
    telephone: c.contact.phone || undefined,
    areaServed: c.site.city ? { '@type': 'City', name: c.site.city } : undefined,
    address: c.site.city ? { '@type': 'PostalAddress', addressLocality: c.site.city, addressRegion: 'Corse', addressCountry: 'FR' } : undefined,
    priceRange: '€€',
    sameAs: c.contact.instagramUrl ? [c.contact.instagramUrl] : undefined,
    serviceType: c.services.items.map((s) => s.title)
  };
  return `<!DOCTYPE html>
<html lang="${esc(c.site.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(d)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(url)}">`}
<meta name="theme-color" content="#0b0b0c">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(c.site.name)}">
<meta property="og:title" content="${esc(t)}">
<meta property="og:description" content="${esc(d)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(og)}">
<meta property="og:locale" content="fr_FR">
${c.site.city ? `<meta name="geo.placename" content="${esc(c.site.city)}">\n<meta name="geo.region" content="FR-2A">` : ''}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700&family=Inter:wght@400;500&display=swap">
<link rel="stylesheet" href="/assets/css/style.css">
<script>document.documentElement.classList.add('js')</script>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#main">Aller au contenu</a>`;
};

export const header = (c, { home = true } = {}) => {
  const base = home ? '' : '/';
  return `
<header class="hd" id="top">
  <div class="hd-in">
    <a class="logo" href="${home ? '#top' : '/'}" aria-label="${esc(c.site.name)}, accueil">${logoSvg('logo-svg')}</a>
    <nav class="nav" id="nav" aria-label="Navigation principale">
      <ul>${list(c.nav, (n) => `<li><a href="${base}${esc(n.href)}">${esc(n.label)}</a></li>`)}</ul>
      <a class="btn btn-light btn-sm" href="${base}#contact">Nous contacter</a>
    </nav>
    <button class="burger" type="button" aria-expanded="false" aria-controls="nav" aria-label="Ouvrir le menu"><span></span><span></span></button>
  </div>
</header>`;
};

export const footer = (c, { home = true } = {}) => {
  const base = home ? '' : '/';
  const year = new Date().getFullYear();
  return `
<footer class="ft">
  <div class="wrap ft-top">
    <div>
      <a class="ft-logo" href="${home ? '#top' : '/'}" aria-label="${esc(c.site.name)}">${logoSvg()}</a>
      <p class="ft-tag">${esc(c.hero.tagline)}</p>${c.site.region ? `<p class="ft-tag">${esc(c.site.region)}</p>` : ''}
    </div>
    <nav aria-label="Pied de page">
      <ul>${list(c.nav, (n) => `<li><a href="${base}${esc(n.href)}">${esc(n.label)}</a></li>`)}<li><a href="${base}#contact">Contact</a></li></ul>
    </nav>
    <div class="ft-contact">
      ${c.contact.email ? `<a href="mailto:${esc(c.contact.email)}">${icon.mail}${esc(c.contact.email)}</a>` : ''}
      ${c.contact.instagramUrl ? `<a href="${esc(c.contact.instagramUrl)}" target="_blank" rel="noopener">${icon.insta}${esc(c.contact.instagramHandle || 'Instagram')}</a>` : ''}
    </div>
  </div>
  <div class="wrap ft-bot">
    <p>© ${year} ${esc(c.site.name)}. Tous droits réservés.</p>
    <a href="/mentions-legales/">Mentions légales et confidentialité</a>
  </div>
</footer>
<script src="/assets/js/main.js" defer></script>
</body>
</html>`;
};
