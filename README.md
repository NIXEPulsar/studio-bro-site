# STUDIO BRO — site officiel

Site vitrine rapide et sans dépendance : des pages HTML générées à partir d'un seul fichier de contenu, plus une petite fonction Cloudflare qui envoie le formulaire de contact par e-mail.

## Ce qu'il y a dans le dossier

```
content.json              ← TOUS les textes, liens, vidéos, photos et coordonnées
build.mjs                 ← génère le site dans dist/ (et serveur local avec --serve)
src/
  components/             ← blocs du site (en-tête, accueil, services, réalisations…)
  pages/                  ← pages : accueil, merci, mentions légales, 404
  assets/css/style.css    ← styles (palette et typographie en haut du fichier)
  assets/js/main.js       ← menu mobile, animations, lecteur vidéo, formulaire
  assets/img/             ← favicon, image de partage (og.png), vos photos
  assets/videos/          ← vos vidéos .mp4
worker.js                 ← point d'entrée Cloudflare : sert dist/, /api/contact et /stats
server/stats.js           ← statistiques de visite et tableau de bord privé /stats
server/contact.js         ← reçoit le formulaire et l'envoie par e-mail (Resend)
wrangler.jsonc            ← configuration Cloudflare Workers
public/_headers           ← en-têtes de sécurité et de cache pour Cloudflare
```

## Lancer le site sur votre ordinateur

Il faut seulement [Node.js](https://nodejs.org) version 18 ou plus.

```bash
cd studio-bro
npm run dev
```

Ouvrez http://localhost:8080. Le site se reconstruit à chaque modification de `content.json` ou de `src/` (rechargez la page). En local, le formulaire affiche le message reçu dans le terminal au lieu de l'envoyer.

## Modifier le contenu

Tout se fait dans `content.json`, sans toucher au code.

- **Coordonnées** : `contact.email`, `contact.instagramUrl`, `contact.instagramHandle`.
- **Adresse du site** : `site.url` (sert au référencement, au sitemap et aux aperçus de partage).
- **Vidéo d'accueil** : déposez `accueil.mp4` dans `src/assets/videos/` puis mettez `"video": "/assets/videos/accueil.mp4"` dans `hero`. Laissez vide pour garder la composition graphique.
- **Vos deux portraits** : déposez les photos dans `src/assets/img/` et renseignez `about.partners[].photo`, `name`, `role`, `bio`.
- **Réalisations** : remplissez `work.projects`. Tant que la liste est vide, six emplacements « Réalisation à venir » s'affichent.

```json
"projects": [
  {
    "title": "Lancement de la carte d'hiver",
    "client": "Nom du client",
    "category": "Restaurant",
    "video": "/assets/videos/restaurant-hiver.mp4",
    "poster": "/assets/img/restaurant-hiver.jpg"
  },
  {
    "title": "Reel d'ouverture",
    "client": "Nom du client",
    "category": "Bar",
    "link": "https://www.instagram.com/reel/…",
    "poster": "/assets/img/bar-ouverture.jpg"
  }
]
```

Avec `video`, la vidéo s'ouvre dans un lecteur sur le site. Avec `link`, la carte renvoie vers Instagram ou TikTok. Conseil : vidéos en H.264, moins de 15 Mo, et une image `poster` en .jpg de 900 × 1400 px environ.

- **Avis clients** : les clients laissent un avis avec le bouton « Laisser un avis ». Vous le recevez par e-mail (Web3Forms). Pour le publier, ajoutez-le dans `reviews.items` en suivant le modèle `reviews._exemple` (prénom, commerce, note de 1 à 5, texte). Tant que la liste est vide, seul l'encart « Vous avez travaillé avec nous ? » s'affiche. Ne publiez que de vrais avis.
- **Mentions légales** : complétez la rubrique `legal` (raison sociale, SIRET, adresse, directeur de la publication).

## Formulaire de contact (configuration actuelle : FormSubmit)

Le formulaire envoie les demandes à l'adresse de `contact.formEndpoint` dans `content.json` via [FormSubmit](https://formsubmit.co), sans compte ni clé.

**À faire une seule fois :** après le tout premier envoi depuis le site en ligne, FormSubmit envoie un e-mail « Activate Form » à studiobro.contact@gmail.com (regardez aussi dans les spams). Cliquez sur le bouton d'activation : toutes les demandes suivantes arrivent directement dans la boîte mail.

Pour passer plus tard à Resend (expéditeur à votre nom de domaine), videz `formEndpoint` (`""`) et suivez l'étape « Activer l'envoi du formulaire » plus bas.

## Publier sur Cloudflare Workers (configuration actuelle)

Le projet Cloudflare `studio-bro-site` est un **Worker** relié au dépôt GitHub :
- Build command : `npm run build`
- Deploy command : `npx wrangler deploy`

`wrangler.jsonc` sert le dossier `dist/` et `worker.js` répond au formulaire sur `/api/contact`. Chaque envoi sur la branche `main` republie le site.

Pour activer le formulaire : **Worker → Settings → Variables and Secrets**, ajoutez `RESEND_API_KEY` (Secret), `CONTACT_TO` et `CONTACT_FROM` (voir l'étape 3 plus bas, identique).

## Alternative : Cloudflare Pages

### 1. Mettre le code sur GitHub

Créez un dépôt (privé ou public) et envoyez-y ce dossier. Le dossier `dist/` est ignoré, Cloudflare le reconstruit.

### 2. Créer le projet Cloudflare

1. Sur [dash.cloudflare.com](https://dash.cloudflare.com) : **Workers & Pages → Create → Pages → Connect to Git**, puis choisissez le dépôt.
2. Réglages de build :
   - Framework preset : **None**
   - Build command : `node build.mjs`
   - Build output directory : `dist`
   - Variable d'environnement `NODE_VERSION` = `20`
3. **Save and Deploy**. Le site est en ligne sur `https://<nom-du-projet>.pages.dev`. Chaque envoi sur GitHub le republie automatiquement.

Pour Pages, copiez `server/contact.js` dans `functions/api/contact.js` afin que `/api/contact` fonctionne.

### 3. Activer l'envoi du formulaire

1. Créez un compte gratuit sur [resend.com](https://resend.com) et une clé API.
2. Pour envoyer depuis votre propre domaine (recommandé), ajoutez et vérifiez le domaine dans Resend (quelques enregistrements DNS, faciles si le domaine est chez Cloudflare). Pour un premier test, l'expéditeur `onboarding@resend.dev` fonctionne, mais il n'envoie qu'à l'adresse de votre compte Resend.
3. Dans Cloudflare : **votre projet Pages → Settings → Variables and Secrets**, en Production :
   - `RESEND_API_KEY` (type **Secret**) : votre clé Resend
   - `CONTACT_TO` : l'adresse qui reçoit les demandes, par exemple `contact@studiobro.fr` (plusieurs adresses séparées par des virgules)
   - `CONTACT_FROM` : par exemple `Site STUDIO BRO <site@studiobro.fr>`
4. Redéployez (**Deployments → Retry deployment**) pour que les variables soient prises en compte, puis envoyez-vous un message de test.

Chaque demande arrive par e-mail avec toutes les informations, et « Répondre » répond directement au client.

### 4. Nom de domaine

**Custom domains → Set up a custom domain** dans le projet Pages, puis suivez les instructions. Pensez ensuite à mettre la bonne adresse dans `site.url` de `content.json`.

### Tester la fonction en local (facultatif)

```bash
cp .dev.vars.example .dev.vars   # puis mettez votre vraie clé
node build.mjs
npx wrangler pages dev dist
```

## Statistiques de visite (tableau de bord privé)

Le site compte lui-même ses visites, sans cookies ni service extérieur : pages vues, provenance (Instagram, Google, QR code…), appareils, villes, et les clics importants (formulaire envoyé, avis, vidéos, packs, Instagram, e-mail). Tout est visible sur **/stats** (ex. https://studio-bro-site.studiobro.workers.dev/stats).

- **Mot de passe (une seule fois)** : Cloudflare → Workers & Pages → studio-bro-site → Settings → Variables and Secrets → Add → type *Secret*, nom `STATS_PASSWORD`. À la connexion, l'identifiant peut être n'importe quoi.
- Ouvrir /stats sur un appareil fait que vos propres visites depuis cet appareil ne sont plus comptées.
- Pour savoir combien de personnes viennent d'un support précis, ajoutez `?src=nom` au lien, par exemple `…workers.dev/?src=qr` pour le QR code de la fiche, ou `?src=instagram` dans la bio.
- Code : `server/stats.js` (stockage dans un Durable Object SQLite, offre gratuite de Cloudflare ; données effacées après 25 mois, aucune IP conservée).

## Référencement

Déjà en place : titre et description, balises Open Graph pour les aperçus de partage, données structurées (schema.org), `sitemap.xml`, `robots.txt`, pages légères sans bibliothèque. Une fois en ligne, déclarez le site dans [Google Search Console](https://search.google.com/search-console) et envoyez l'adresse du sitemap.
