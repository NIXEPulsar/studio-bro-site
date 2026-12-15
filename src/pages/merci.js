import { head, header, footer } from '../components/layout.js';
import { esc } from '../lib/html.js';

// Page affichée après envoi du formulaire quand JavaScript est désactivé.
export default (c) => `${head(c, { title: `Merci — ${c.site.name}`, path: '/merci/', noindex: true })}
${header(c, { home: false })}
<main id="main" class="page">
  <section class="band dark page-hero">
    <div class="wrap">
      <h1 class="h1">Merci.</h1>
      <p class="lead">${esc(c.contactSection.success)}</p>
      <a class="btn btn-light" href="/">Retour à l'accueil</a>
    </div>
  </section>
</main>
${footer(c, { home: false })}`;
