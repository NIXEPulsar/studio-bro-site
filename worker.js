// Point d'entrée Cloudflare Workers : sert le site (dossier dist/) et le formulaire (/api/contact).
import { onRequestPost } from './functions/api/contact.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/contact') {
      if (request.method !== 'POST') return new Response('Méthode non autorisée', { status: 405, headers: { Allow: 'POST' } });
      return onRequestPost({ request, env });
    }
    return env.ASSETS.fetch(request);
  }
};
