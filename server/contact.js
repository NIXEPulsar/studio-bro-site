// Fonction du Worker : reçoit le formulaire de contact (POST /api/contact)
// et l'envoie par e-mail via Resend (https://resend.com).
//
// Variables à définir dans Cloudflare : Workers & Pages → studio-bro-site → Settings → Variables and Secrets
//   RESEND_API_KEY  (secret)   clé API Resend
//   CONTACT_TO                 adresse qui reçoit les demandes, ex. contact@studiobro.fr
//   CONTACT_FROM               expéditeur sur un domaine vérifié dans Resend,
//                              ex. "Site STUDIO BRO <site@studiobro.fr>"
//                              (pour tester sans domaine : "onboarding@resend.dev")

const LIMITS = { name: 120, company: 160, email: 200, service: 80, budget: 80, message: 4000 };
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export async function onRequestPost({ request, env }) {
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  const reply = (ok, status = 200, error) =>
    wantsJson
      ? Response.json(ok ? { ok: true } : { ok: false, error }, { status })
      : ok
        ? Response.redirect(new URL('/merci/', request.url).toString(), 303)
        : new Response('Le message n’a pas pu être envoyé. Merci de nous écrire par e-mail.', { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });

  let form;
  try { form = await request.formData(); } catch { return reply(false, 400, 'bad_request'); }

  // Piège à robots : ce champ est invisible pour les humains
  if ((form.get('_honey') || form.get('site') || '').toString().trim()) return reply(true);

  const d = {};
  for (const [k, max] of Object.entries(LIMITS)) d[k] = (form.get(k) || '').toString().trim().slice(0, max);
  if (!d.name || !d.message || !d.service || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return reply(false, 422, 'invalid');

  if (!env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM) {
    console.error('Variables RESEND_API_KEY, CONTACT_TO ou CONTACT_FROM manquantes');
    return reply(false, 500, 'not_configured');
  }

  const rows = [
    ['Nom', d.name], ['Entreprise', d.company || '—'], ['E-mail', d.email],
    ['Prestation', d.service], ['Budget', d.budget || '—']
  ];
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111;max-width:600px">
<h2 style="font-size:20px">Nouvelle demande depuis le site</h2>
<table cellpadding="6" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="color:#666">${k}</td><td><strong>${esc(v)}</strong></td></tr>`).join('')}</table>
<h3 style="font-size:16px;margin-top:20px">Projet</h3>
<p style="white-space:pre-wrap;line-height:1.5">${esc(d.message)}</p></div>`;
  const text = rows.map(([k, v]) => `${k} : ${v}`).join('\n') + `\n\nProjet :\n${d.message}`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM,
      to: env.CONTACT_TO.split(',').map((s) => s.trim()),
      reply_to: d.email,
      subject: `Nouvelle demande : ${d.name}${d.company ? ` (${d.company})` : ''}, ${d.service}`,
      html,
      text
    })
  });

  if (!res.ok) {
    console.error('Resend', res.status, await res.text());
    return reply(false, 502, 'send_failed');
  }
  return reply(true);
}

export const onRequest = () => new Response('Méthode non autorisée', { status: 405, headers: { Allow: 'POST' } });
