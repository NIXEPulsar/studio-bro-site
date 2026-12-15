import { head, header, footer } from '../components/layout.js';

export default (c) => `${head(c, { title: `Page introuvable — ${c.site.name}`, path: '/404', noindex: true })}
${header(c, { home: false })}
<main id="main" class="page">
  <section class="band dark page-hero">
    <div class="wrap">
      <h1 class="h1">Cette page n'existe pas.</h1>
      <p class="lead">Le lien est peut-être ancien. Le reste du studio vous attend.</p>
      <a class="btn btn-light" href="/">Retour à l'accueil</a>
    </div>
  </section>
</main>
${footer(c, { home: false })}`;
