import { head, header, footer } from '../components/layout.js';
import { esc } from '../lib/html.js';

const v = (x) => (x ? esc(x) : '<span class="todo">à compléter dans content.json</span>');

export default (c) => {
  const l = c.legal;
  return `${head(c, { title: `Mentions légales — ${c.site.name}`, path: '/mentions-legales/' })}
${header(c, { home: false })}
<main id="main" class="page">
  <section class="band dark page-hero"><div class="wrap"><h1 class="h1">Mentions légales</h1></div></section>
  <section class="band light"><div class="wrap prose">
    <h2>Éditeur du site</h2>
    <p>${esc(c.site.name)}<br>Raison sociale : ${v(l.company)}<br>Forme juridique : ${v(l.status)}<br>SIRET : ${v(l.siret)}<br>Adresse : ${v(l.address)}<br>Directeur de la publication : ${v(l.director)}<br>Contact : ${v(c.contact.email)}</p>
    <h2>Hébergement</h2>
    <p>Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis — cloudflare.com</p>
    <h2>Propriété intellectuelle</h2>
    <p>Les textes, vidéos, images et éléments graphiques de ce site sont la propriété de ${esc(c.site.name)} ou de ses clients et ne peuvent être réutilisés sans autorisation.</p>
    <h2 id="donnees">Données personnelles</h2>
    <p>Les informations envoyées par le formulaire de contact (nom, entreprise, e-mail, prestation, budget, message) servent uniquement à répondre à votre demande. Elles ne sont ni vendues ni cédées, et sont conservées le temps nécessaire à nos échanges, au maximum trois ans après le dernier contact.</p>
    <p>Conformément au RGPD, vous pouvez demander l'accès, la rectification ou la suppression de vos données en écrivant à ${v(c.contact.email)}. Vous pouvez aussi saisir la CNIL (cnil.fr).</p>
    <h2>Cookies</h2>
    <p>Ce site n'utilise aucun cookie. Pour connaître sa fréquentation, nous comptons les pages vues et quelques clics (formulaire, vidéos, liens) de façon anonyme : aucune adresse IP n'est conservée, aucun profil n'est créé et rien n'est partagé avec des tiers. Ces statistiques, hébergées chez Cloudflare, sont effacées au bout de 25 mois.</p>
  </div></section>
</main>
${footer(c, { home: false })}`;
};
