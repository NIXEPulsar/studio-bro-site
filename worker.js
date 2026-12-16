// Point d'entrée Cloudflare Workers : sert le site (dossier dist/), le formulaire (/api/contact)
// et les statistiques de visite (/api/track et le tableau de bord privé /stats).
import { onRequestPost } from './server/contact.js';
import { track, dashboard } from './server/stats.js';

export { Stats } from './server/stats.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/contact') {
      if (request.method !== 'POST') return new Response('Méthode non autorisée', { status: 405, headers: { Allow: 'POST' } });
      return onRequestPost({ request, env });
    }
    if (url.pathname === '/api/track') {
      if (request.method !== 'POST') return new Response('Méthode non autorisée', { status: 405, headers: { Allow: 'POST' } });
      return track(request, env, ctx);
    }
    if (url.pathname === '/stats' || url.pathname === '/stats/') return dashboard(request, env);
    return env.ASSETS.fetch(request);
  }
};
