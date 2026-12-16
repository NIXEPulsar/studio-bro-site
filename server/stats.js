// Statistiques de visite du site, sans cookies ni service extérieur.
//
//   POST /api/track  ← envoyé par le site (assets/js/main.js) : pages vues et clics importants
//   GET  /stats      ← tableau de bord privé, protégé par le mot de passe STATS_PASSWORD
//
// Les données sont stockées dans un Durable Object (base SQLite de Cloudflare, offre gratuite).
// Aucune adresse IP n'est conservée : un visiteur est reconnu le temps d'une journée grâce à une
// empreinte chiffrée (IP + navigateur + clé aléatoire du jour), et la clé est effacée le lendemain.
// Les données sont supprimées au bout de 25 mois (recommandation CNIL pour la mesure d'audience).
//
// Mot de passe : Cloudflare → Workers & Pages → studio-bro-site → Settings → Variables and Secrets
//   STATS_PASSWORD  (secret)  mot de passe du tableau de bord (identifiant : n'importe lequel)

import { DurableObject } from 'cloudflare:workers';

const TZ = 'Europe/Paris';
const RETENTION_DAYS = 760; // ≈ 25 mois
const KINDS = ['pageview', 'contact', 'review_open', 'review_sent', 'video', 'cta', 'instagram', 'email'];
const KIND_LABELS = {
  contact: 'Demandes envoyées par le formulaire',
  review_open: 'Fenêtre « Laisser un avis » ouverte',
  review_sent: 'Avis envoyés',
  video: 'Vidéos lancées',
  cta: 'Boutons « Choisir ce pack » et « Demander ce service »',
  instagram: 'Clics vers Instagram',
  email: 'Clics sur l’adresse e-mail'
};
const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|monitor|uptime|curl|wget|python|axios|node-fetch|go-http|java\/|facebookexternalhit|embedly|whatsapp\/|telegrambot|discord/i;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clip = (s, n) => String(s ?? '').trim().slice(0, n);
const dayOf = (d = new Date()) => new Intl.DateTimeFormat('fr-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const shiftDay = (day, n) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// ---------- Lecture du navigateur et de la provenance ----------

function parseAgent(ua) {
  const device = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua) ? 'Tablette' : /Mobi|iPhone|iPod|Android/i.test(ua) ? 'Mobile' : 'Ordinateur';
  const browser =
    /Instagram/i.test(ua) ? 'Appli Instagram' :
    /FBAN|FBAV|FB_IAB/i.test(ua) ? 'Appli Facebook' :
    /musical_ly|TikTok|BytedanceWebview/i.test(ua) ? 'Appli TikTok' :
    /Snapchat/i.test(ua) ? 'Appli Snapchat' :
    /Edg\//i.test(ua) ? 'Edge' :
    /OPR\/|Opera/i.test(ua) ? 'Opera' :
    /SamsungBrowser/i.test(ua) ? 'Samsung Internet' :
    /Firefox|FxiOS/i.test(ua) ? 'Firefox' :
    /Chrome|CriOS/i.test(ua) ? 'Chrome' :
    /Safari/i.test(ua) ? 'Safari' : 'Autre';
  const os =
    /iPhone|iPad|iPod/i.test(ua) ? 'iPhone / iPad' :
    /Android/i.test(ua) ? 'Android' :
    /Windows/i.test(ua) ? 'Windows' :
    /Mac OS X|Macintosh/i.test(ua) ? 'Mac' :
    /CrOS/i.test(ua) ? 'Chromebook' :
    /Linux/i.test(ua) ? 'Linux' : 'Autre';
  return { device, browser, os };
}

const SOURCES = [
  [/instagram|^ig$/, 'Instagram'], [/facebook|^fb$|fb\.me/, 'Facebook'], [/tiktok/, 'TikTok'],
  [/snapchat/, 'Snapchat'], [/whatsapp|wa\.me/, 'WhatsApp'], [/linkedin|lnkd/, 'LinkedIn'],
  [/^t\.co$|twitter|^x\.com$/, 'X (Twitter)'], [/google/, 'Google'], [/bing/, 'Bing'],
  [/duckduckgo/, 'DuckDuckGo'], [/yahoo/, 'Yahoo'], [/qwant/, 'Qwant'], [/ecosia/, 'Ecosia'],
  [/^qr$|fiche|flyer/, 'QR code / fiche papier'], [/mail/, 'E-mail']
];

function sourceOf({ ref, utm, browser }, host) {
  const named = (s) => { const v = s.toLowerCase(); const hit = SOURCES.find(([re]) => re.test(v)); return hit ? hit[1] : null; };
  if (utm) return named(utm) || clip(utm, 40);
  let rh = '';
  try { rh = ref ? new URL(ref).hostname.replace(/^www\.|^m\.|^l\.|^lm\./, '') : ''; } catch {}
  if (rh && rh !== host) return named(rh) || rh;
  if (browser.startsWith('Appli ')) return browser.slice(6);
  return 'Accès direct';
}

async function hash(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf).slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---------- Base de données (Durable Object) ----------

export class Stats extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS ev (ts INTEGER, day TEXT, kind TEXT, label TEXT, path TEXT, src TEXT,
        device TEXT, browser TEXT, os TEXT, country TEXT, city TEXT, vid TEXT);
      CREATE INDEX IF NOT EXISTS ev_day ON ev(day, kind);
      CREATE TABLE IF NOT EXISTS salts (day TEXT PRIMARY KEY, salt TEXT);`);
  }

  saltFor(day) {
    const row = this.sql.exec('SELECT salt FROM salts WHERE day = ?', day).toArray()[0];
    if (row) return row.salt;
    const salt = crypto.randomUUID();
    this.sql.exec('INSERT INTO salts (day, salt) VALUES (?, ?)', day, salt);
    // Nouvelle journée : on oublie les clés précédentes et les données trop anciennes.
    this.sql.exec('DELETE FROM salts WHERE day < ?', day);
    this.sql.exec('DELETE FROM ev WHERE day < ?', shiftDay(day, -RETENTION_DAYS));
    return salt;
  }

  async record(e) {
    const day = dayOf();
    const vid = await hash(`${this.saltFor(day)}|${e.ip}|${e.ua}`);
    this.sql.exec('INSERT INTO ev (ts, day, kind, label, path, src, device, browser, os, country, city, vid) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      Date.now(), day, e.kind, e.label, e.path, e.src, e.device, e.browser, e.os, e.country, e.city, vid);
  }

  report(days) {
    const today = dayOf();
    const from = shiftDay(today, -(days - 1));
    const prevFrom = shiftDay(from, -days);
    const q = (sql, ...a) => this.sql.exec(sql, ...a).toArray();
    const one = (sql, ...a) => Object.values(q(sql, ...a)[0] || { n: 0 })[0] || 0;
    const totals = (a, b) => ({
      visitors: one("SELECT COUNT(DISTINCT day || vid) n FROM ev WHERE kind = 'pageview' AND day >= ? AND day < ?", a, b),
      views: one("SELECT COUNT(*) n FROM ev WHERE kind = 'pageview' AND day >= ? AND day < ?", a, b),
      contact: one("SELECT COUNT(*) n FROM ev WHERE kind = 'contact' AND day >= ? AND day < ?", a, b),
      reviews: one("SELECT COUNT(*) n FROM ev WHERE kind = 'review_sent' AND day >= ? AND day < ?", a, b)
    });
    const end = shiftDay(today, 1);
    const top = (col, limit = 8) => q(`SELECT ${col} k, COUNT(DISTINCT day || vid) n FROM ev WHERE kind = 'pageview' AND day >= ? GROUP BY k ORDER BY n DESC LIMIT ${limit}`, from);
    return {
      today, from, days,
      now: totals(from, end),
      prev: totals(prevFrom, from),
      daily: q("SELECT day, COUNT(DISTINCT vid) v, COUNT(*) pv FROM ev WHERE kind = 'pageview' AND day >= ? GROUP BY day", from),
      pages: q("SELECT path k, COUNT(*) n FROM ev WHERE kind = 'pageview' AND day >= ? GROUP BY k ORDER BY n DESC LIMIT 8", from),
      sources: top('src'),
      devices: top('device', 3),
      browsers: top('browser'),
      os: top('os', 6),
      cities: top("CASE WHEN city <> '' THEN city || CASE WHEN country NOT IN ('FR', '') THEN ' (' || country || ')' ELSE '' END ELSE 'Inconnue' END"),
      actions: q("SELECT kind, label, COUNT(*) n FROM ev WHERE kind <> 'pageview' AND day >= ? GROUP BY kind, label ORDER BY n DESC", from),
      recent: q("SELECT ts, kind, label, device, city FROM ev WHERE kind IN ('contact', 'review_sent', 'video', 'cta', 'instagram', 'email') ORDER BY ts DESC LIMIT 8")
    };
  }
}

const store = (env) => env.STATS.get(env.STATS.idFromName('studio-bro'));

// ---------- POST /api/track ----------

export async function track(request, env, ctx) {
  const ok = new Response(null, { status: 204 });
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  const ua = request.headers.get('user-agent') || '';
  if (!env.STATS || BOTS.test(ua) || !ua) return ok;
  if (origin) { try { if (new URL(origin).host !== url.host) return ok; } catch { return ok; } }
  let d;
  try { d = JSON.parse((await request.text()).slice(0, 2000)); } catch { return ok; }
  if (!d || !KINDS.includes(d.k)) return ok;
  const agent = parseAgent(ua);
  const cf = request.cf || {};
  const e = {
    kind: d.k,
    label: clip(d.l, 80),
    path: clip(d.p, 120) || '/',
    ip: request.headers.get('cf-connecting-ip') || '',
    ua,
    country: clip(cf.country, 4),
    city: clip(cf.city, 60),
    ...agent
  };
  e.src = d.k === 'pageview' ? sourceOf({ ref: clip(d.r, 300), utm: clip(d.s, 60), browser: agent.browser }, url.hostname) : '';
  ctx.waitUntil(store(env).record(e).catch(() => {}));
  return ok;
}

// ---------- GET /stats ----------

const page = (body, status = 200, extra = {}) => new Response(body, {
  status,
  headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', ...extra }
});

function authorized(request, env) {
  const h = request.headers.get('authorization') || '';
  if (!h.startsWith('Basic ')) return false;
  let pass = '';
  try { pass = atob(h.slice(6)).split(':').slice(1).join(':'); } catch { return false; }
  const a = new TextEncoder().encode(pass), b = new TextEncoder().encode(env.STATS_PASSWORD);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function dashboard(request, env) {
  if (!env.STATS_PASSWORD) {
    return page(shell('Tableau de bord à activer', `<section class="card empty"><h2>Encore une étape</h2>
      <p>Pour protéger vos statistiques, ajoutez un mot de passe dans Cloudflare :<br>
      <b>Workers &amp; Pages → studio-bro-site → Settings → Variables and Secrets → Add</b>,
      type <b>Secret</b>, nom <b>STATS_PASSWORD</b>, puis votre mot de passe. Rechargez ensuite cette page.</p></section>`), 503);
  }
  if (!authorized(request, env)) {
    return page(shell('Accès réservé', '<section class="card empty"><h2>Accès réservé</h2><p>Rechargez la page et saisissez le mot de passe du tableau de bord (l’identifiant peut être n’importe quoi).</p></section>'),
      401, { 'www-authenticate': 'Basic realm="Statistiques STUDIO BRO", charset="UTF-8"' });
  }
  const p = Number(new URL(request.url).searchParams.get('p'));
  const days = [7, 30, 90, 365].includes(p) ? p : 30;
  const r = await store(env).report(days);
  return page(shell('Statistiques du site', render(r)));
}

// ---------- Rendu ----------

const nf = new Intl.NumberFormat('fr-FR');
const fmtDay = (day, opts = { day: 'numeric', month: 'short' }) => new Date(`${day}T12:00:00Z`).toLocaleDateString('fr-FR', { ...opts, timeZone: 'UTC' });
const PERIODS = [[7, '7 jours'], [30, '30 jours'], [90, '3 mois'], [365, '12 mois']];

function delta(now, prev) {
  if (!prev) return now ? '<span class="dl">nouveau</span>' : '<span class="dl">—</span>';
  const pct = Math.round(((now - prev) / prev) * 100);
  return `<span class="dl">${pct > 0 ? '▲ +' : pct < 0 ? '▼ ' : ''}${pct} %</span>`;
}

function chart(r) {
  const byDay = Object.fromEntries(r.daily.map((d) => [d.day, d]));
  let pts = [];
  if (r.days <= 90) {
    for (let i = 0; i < r.days; i++) {
      const day = shiftDay(r.from, i);
      const d = byDay[day] || { v: 0, pv: 0 };
      pts.push({ key: day, label: fmtDay(day, { weekday: 'short', day: 'numeric', month: 'short' }), short: fmtDay(day), v: d.v, pv: d.pv });
    }
  } else {
    const months = new Map();
    for (let i = 0; i < r.days; i++) {
      const day = shiftDay(r.from, i), m = day.slice(0, 7);
      const d = byDay[day] || { v: 0, pv: 0 };
      const cur = months.get(m) || { key: m, v: 0, pv: 0 };
      cur.v += d.v; cur.pv += d.pv; months.set(m, cur);
    }
    pts = [...months.values()].map((m) => ({ ...m, label: fmtDay(`${m.key}-15`, { month: 'long', year: 'numeric' }), short: fmtDay(`${m.key}-15`, { month: 'short' }) }));
  }
  const max = Math.max(1, ...pts.map((p) => p.v));
  const nice = max <= 10 ? Math.ceil(max / 2) * 2 : Math.ceil(max / 10) * 10;
  const ticks = [0, Math.round(nice / 2), nice];
  const unit = r.days > 90 ? 'Visiteurs par mois' : 'Visiteurs par jour';
  const bars = pts.map((p) => `<div class="col" tabindex="0" data-tip="<b>${esc(p.label)}</b><br>${nf.format(p.v)} visiteur${p.v > 1 ? 's' : ''} · ${nf.format(p.pv)} page${p.pv > 1 ? 's' : ''} vue${p.pv > 1 ? 's' : ''}" aria-label="${esc(p.label)} : ${p.v} visiteurs, ${p.pv} pages vues"><i style="height:${((p.v / nice) * 100).toFixed(2)}%"></i></div>`).join('');
  const xl = [pts[0], pts[Math.floor(pts.length / 2)], pts[pts.length - 1]];
  return `<section class="card wide"><div class="card-h"><h2>${unit}</h2></div>
  <div class="chart">
    <div class="yax">${ticks.slice().reverse().map((t) => `<span>${nf.format(t)}</span>`).join('')}</div>
    <div class="plot"><div class="grid"><span></span><span></span><span></span></div><div class="bars">${bars}</div></div>
  </div>
  <div class="xax">${xl.map((p) => `<span>${esc(p.short)}</span>`).join('')}</div>
  <div class="tip" role="tooltip" hidden></div>
  </section>`;
}

function ranked(title, rows, { unit = 'visiteurs', note = '', fmt = (k) => k } = {}) {
  const max = Math.max(1, ...rows.map((x) => x.n));
  const body = rows.length
    ? `<ol class="rk">${rows.map((x) => `<li><span class="bar" style="width:${((x.n / max) * 100).toFixed(1)}%"></span><span class="k">${esc(fmt(x.k))}</span><span class="n">${nf.format(x.n)}</span></li>`).join('')}</ol>`
    : '<p class="none">Pas encore de données.</p>';
  return `<section class="card"><div class="card-h"><h2>${title}</h2><span class="u">${unit}</span></div>${note ? `<p class="note">${note}</p>` : ''}${body}</section>`;
}

const pageName = (p) => ({ '/': 'Accueil', '/mentions-legales/': 'Mentions légales', '/merci/': 'Page « Merci »' })[p] || p;

function actions(r) {
  const groups = {};
  for (const a of r.actions) (groups[a.kind] ||= { n: 0, items: [] }), groups[a.kind].n += a.n, a.label && groups[a.kind].items.push(a);
  const order = ['contact', 'review_sent', 'cta', 'video', 'instagram', 'email', 'review_open'];
  const rows = order.map((k) => {
    const g = groups[k] || { n: 0, items: [] };
    const sub = g.items.length ? `<ul class="sub">${g.items.slice(0, 6).map((i) => `<li><span>${esc(i.label)}</span><span>${nf.format(i.n)}</span></li>`).join('')}</ul>` : '';
    return `<li><div class="ac"><span>${KIND_LABELS[k]}</span><b>${nf.format(g.n)}</b></div>${sub}</li>`;
  }).join('');
  return `<section class="card"><div class="card-h"><h2>Ce que font les visiteurs</h2><span class="u">clics</span></div><ul class="acts">${rows}</ul></section>`;
}

function recent(r) {
  const fmt = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const what = { contact: 'a envoyé une demande', review_sent: 'a envoyé un avis', video: 'a regardé', cta: 'a cliqué sur', instagram: 'a cliqué vers Instagram', email: 'a cliqué sur l’e-mail' };
  const rows = r.recent.map((e) => `<li><time>${fmt.format(new Date(e.ts))}</time><span>Un visiteur${e.city ? ` de ${esc(e.city)}` : ''} (${esc(e.device.toLowerCase())}) ${what[e.kind]}${e.label && e.kind !== 'review_sent' ? ` <b>${esc(e.label)}</b>` : ''}</span></li>`).join('');
  return `<section class="card"><div class="card-h"><h2>Dernières actions</h2></div>${rows ? `<ol class="feed">${rows}</ol>` : '<p class="none">Pas encore d’actions.</p>'}</section>`;
}

function render(r) {
  const tabs = PERIODS.map(([d, l]) => `<a href="?p=${d}"${d === r.days ? ' aria-current="page"' : ''}>${l}</a>`).join('');
  const prevLabel = PERIODS.find(([d]) => d === r.days)[1];
  const kpi = (label, key, hint) => `<div class="kpi"><span class="kl">${label}</span><b>${nf.format(r.now[key])}</b>${delta(r.now[key], r.prev[key])}<span class="kh">${hint}</span></div>`;
  const empty = !r.now.views && !r.prev.views;
  return `
<div class="top">
  <div><p class="eyebrow">STUDIO BRO</p><h1>Statistiques du site</h1>
  <p class="period">Du ${fmtDay(r.from, { day: 'numeric', month: 'long' })} au ${fmtDay(r.today, { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
  <nav class="tabs" aria-label="Période">${tabs}</nav>
</div>
${empty ? '<p class="banner">Le suivi vient d’être installé : les chiffres apparaîtront dès les premières visites.</p>' : ''}
<div class="kpis">
  ${kpi('Visiteurs', 'visitors', `par rapport aux ${prevLabel} précédents`)}
  ${kpi('Pages vues', 'views', `par rapport aux ${prevLabel} précédents`)}
  ${kpi('Demandes de contact', 'contact', 'envoyées par le formulaire')}
  ${kpi('Avis reçus', 'reviews', 'envoyés depuis le site')}
</div>
${chart(r)}
<div class="cards">
  ${ranked('D’où viennent les visiteurs', r.sources, { note: '« Accès direct » : adresse tapée, favori, QR code ou lien partagé en message privé.' })}
  ${ranked('Appareils', r.devices)}
  ${ranked('Villes', r.cities, { note: 'Ville estimée d’après le réseau internet, parfois approximative.' })}
  ${actions(r)}
  ${recent(r)}
  ${ranked('Pages les plus vues', r.pages, { unit: 'vues', fmt: pageName })}
  ${ranked('Navigateurs et applis', r.browsers)}
  ${ranked('Systèmes', r.os)}
</div>
<p class="foot">Mesure d’audience sans cookies, hébergée chez Cloudflare. Aucune adresse IP n’est conservée et les données sont effacées après 25 mois.
Un visiteur qui revient un autre jour compte à nouveau. <span id="me"></span></p>`;
}

function shell(title, body) {
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · STUDIO BRO</title><meta name="robots" content="noindex, nofollow"><link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700&family=Inter:wght@400;500&display=swap">
<style>
:root{--bg:#0b0b0c;--card:#151517;--line:rgba(243,241,236,.1);--off:#f3f1ec;--g3:#a6a6ab;--g5:#8a8a90;--bar:rgba(243,241,236,.12);color-scheme:dark}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--off);font:400 15px/1.5 Inter,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:1240px;margin:0 auto;padding:clamp(24px,4vw,48px) max(4vw,16px) 64px}
h1,h2{font-family:'Inter Tight','Helvetica Neue',Arial,sans-serif;font-weight:600;letter-spacing:-.02em;margin:0}
h1{font-size:clamp(30px,4vw,44px);line-height:1.05}h2{font-size:16px}
p{margin:0}.eyebrow{font:600 12px/1 'Inter Tight',sans-serif;letter-spacing:.32em;color:var(--g3);margin-bottom:12px}
.period{color:var(--g3);margin-top:8px}
.top{display:flex;flex-wrap:wrap;gap:20px;justify-content:space-between;align-items:flex-end;margin-bottom:28px}
.tabs{display:flex;gap:4px;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:4px}
.tabs a{color:var(--g3);text-decoration:none;padding:8px 14px;border-radius:999px;font-weight:500;font-size:14px;white-space:nowrap}
.tabs a:hover{color:var(--off)}.tabs a[aria-current]{background:var(--off);color:var(--bg)}
.banner{border:1px dashed var(--line);border-radius:14px;padding:14px 18px;color:var(--g3);margin-bottom:16px}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:12px}
.kpi,.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px}
.kpi{display:grid;gap:2px}.kl{color:var(--g3);font-size:14px}.kpi b{font:600 clamp(32px,4vw,44px)/1.1 'Inter Tight',sans-serif;letter-spacing:-.02em;margin:6px 0 4px}
.dl{font-weight:500;font-size:14px}.kh{color:var(--g5);font-size:13px}
.card-h{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:14px}.u{color:var(--g5);font-size:13px}
.wide{margin-bottom:12px;position:relative}
.chart{display:grid;grid-template-columns:auto 1fr;gap:10px;height:220px}
.yax{display:flex;flex-direction:column;justify-content:space-between;color:var(--g5);font-size:12px;text-align:right;margin:-7px 0}
.plot{position:relative}.grid{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between;pointer-events:none}
.grid span{border-top:1px solid var(--line)}.grid span:last-child{border-color:rgba(243,241,236,.28)}
.bars{position:absolute;inset:0;display:flex;align-items:stretch;gap:2px}
.col{flex:1;display:flex;align-items:flex-end;cursor:default;outline:none;border-radius:4px}
.col i{display:block;width:100%;background:var(--off);border-radius:4px 4px 0 0;min-height:0;opacity:.9}
.col:hover i,.col:focus-visible i{opacity:1;background:#fff}.col:hover,.col:focus-visible{background:rgba(243,241,236,.05)}
.xax{display:flex;justify-content:space-between;color:var(--g5);font-size:12px;margin:8px 0 0 calc(2ch + 14px)}
.tip{position:absolute;z-index:5;pointer-events:none;background:var(--off);color:var(--bg);padding:8px 12px;border-radius:10px;font-size:13px;line-height:1.4;white-space:nowrap;box-shadow:0 8px 24px rgba(0,0,0,.4)}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.rk{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.rk li{position:relative;display:flex;justify-content:space-between;gap:12px;padding:7px 10px;border-radius:8px;overflow:hidden}
.rk .bar{position:absolute;inset:0 auto 0 0;background:var(--bar);border-radius:8px}
.rk .k,.rk .n{position:relative}.rk .k{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rk .n{font-variant-numeric:tabular-nums;font-weight:500}
.note{color:var(--g5);font-size:13px;margin:-6px 0 12px}.none{color:var(--g5)}
.acts,.sub,.feed{list-style:none;margin:0;padding:0}.acts>li{padding:9px 0;border-top:1px solid var(--line)}.acts>li:first-child{border:0;padding-top:0}
.ac{display:flex;justify-content:space-between;gap:12px}.ac b{font-variant-numeric:tabular-nums}
.sub li{display:flex;justify-content:space-between;gap:12px;color:var(--g3);font-size:13px;padding:3px 0 0 14px}
.feed li{display:grid;gap:2px;padding:9px 0;border-top:1px solid var(--line)}.feed li:first-child{border:0;padding-top:0}
.feed time{color:var(--g5);font-size:12px}.feed b{font-weight:500}
.foot{color:var(--g5);font-size:13px;margin-top:24px;max-width:80ch}
.empty{max-width:640px;margin:10vh auto}.empty h2{font-size:24px;margin-bottom:12px}.empty p{color:var(--g3);line-height:1.6}
@media (max-width:960px){.kpis{grid-template-columns:repeat(2,1fr)}.cards{grid-template-columns:1fr 1fr}}
@media (max-width:620px){.cards{grid-template-columns:1fr}.chart{height:180px}.tabs{width:100%}.tabs a{flex:1;text-align:center;padding:8px 6px}}
</style></head><body><main>${body}</main>
<script>
try{localStorage.setItem('sb-notrack','1');var me=document.getElementById('me');if(me)me.textContent='Vos propres visites depuis cet appareil ne sont pas comptées.'}catch(e){}
(function(){var card=document.querySelector('.wide'),tip=card&&card.querySelector('.tip');if(!tip)return;
function show(el){tip.innerHTML=el.dataset.tip;tip.hidden=false;var c=card.getBoundingClientRect(),b=el.getBoundingClientRect();
var x=b.left-c.left+b.width/2-tip.offsetWidth/2;x=Math.max(8,Math.min(x,c.width-tip.offsetWidth-8));tip.style.left=x+'px';tip.style.top=(b.top-c.top+8)+'px'}
card.querySelectorAll('.col').forEach(function(el){el.addEventListener('mouseenter',function(){show(el)});el.addEventListener('focus',function(){show(el)});
el.addEventListener('mouseleave',function(){tip.hidden=true});el.addEventListener('blur',function(){tip.hidden=true})})})();
</script></body></html>`;
}
