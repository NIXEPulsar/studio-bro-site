// Composition visuelle de la page d'accueil : trois formats verticaux (restaurant, bar, hôtel)
// au-dessus d'une timeline de montage. Utilisée quand aucune vidéo n'est définie dans content.json.

const wave = () => {
  let bars = '';
  for (let i = 0; i < 96; i++) {
    const h = 4 + Math.round(Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.17)) * 16 + ((i * 7) % 5));
    bars += `<rect x="${44 + i * 6}" y="${516 - h / 2}" width="3" height="${h}" rx="1.5"/>`;
  }
  return bars;
};

export const heroVisual = () => `
<svg class="hv" viewBox="0 0 640 560" role="img" aria-label="Trois vidéos verticales en cours de montage : un plat de restaurant, un cocktail au bar et une chambre d'hôtel avec vue">
  <defs>
    <clipPath id="sa"><rect x="38" y="118" width="164" height="304" rx="16"/></clipPath>
    <clipPath id="sb"><rect x="238" y="48" width="184" height="340" rx="18"/></clipPath>
    <clipPath id="sc"><rect x="458" y="138" width="154" height="286" rx="15"/></clipPath>
    <linearGradient id="gbar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232325"/><stop offset="1" stop-color="#0c0c0d"/></linearGradient>
    <linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f2ee"/><stop offset="1" stop-color="#c3c0ba"/></linearGradient>
    <linearGradient id="gliq" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#efece6"/><stop offset="1" stop-color="#a9a59e"/></linearGradient>
  </defs>

  <!-- ombres portées -->
  <g fill="#000" opacity=".45">
    <rect x="42" y="128" width="180" height="320" rx="24"/>
    <rect x="242" y="58" width="200" height="356" rx="26"/>
    <rect x="462" y="148" width="170" height="302" rx="23"/>
  </g>

  <!-- Téléphone A : restaurant -->
  <rect x="30" y="110" width="180" height="320" rx="24" fill="#1b1b1d" stroke="#3a3a3c"/>
  <g clip-path="url(#sa)">
    <rect x="38" y="118" width="164" height="304" fill="#2b2b2c"/>
    <path d="M38 118h164v304H38z" fill="#323233" opacity=".5"/>
    <circle cx="126" cy="258" r="64" fill="#141415" opacity=".55"/>
    <circle cx="120" cy="252" r="62" fill="#e7e4de"/>
    <circle cx="120" cy="252" r="45" fill="#f5f3ef" stroke="#d3cfc7"/>
    <circle cx="123" cy="256" r="32" fill="#000" opacity=".2"/>
    <circle cx="120" cy="252" r="32" fill="#a39c90"/>
    <circle cx="120" cy="252" r="27" fill="#ece6da"/>
    <circle cx="108" cy="244" r="6" fill="#3f3d3a"/><circle cx="121" cy="240" r="5" fill="#55524d"/><circle cx="133" cy="247" r="6" fill="#3f3d3a"/><circle cx="112" cy="258" r="5" fill="#6a665f"/><circle cx="126" cy="259" r="7" fill="#47443f"/><circle cx="136" cy="262" r="4" fill="#55524d"/><circle cx="118" cy="268" r="4" fill="#3f3d3a"/><circle cx="104" cy="253" r="4" fill="#6a665f"/>
    <path d="M130 236c6-8 14-8 18-4-5 6-12 7-18 4z" fill="#8a877f"/>
    <path d="M130 236c4 2 9 2 12 0" stroke="#ece6da" stroke-width="1" fill="none"/>
    <rect x="52" y="196" width="5" height="116" rx="2.5" fill="#9b9a97"/>
    <rect x="184" y="190" width="6" height="124" rx="3" fill="#b5b4b1"/>
    <circle cx="176" cy="158" r="17" fill="none" stroke="#8a8a8a" stroke-width="2"/>
    <circle cx="176" cy="158" r="12" fill="#3d3d3e"/>
    <rect x="50" y="128" width="140" height="3" rx="1.5" fill="#fff" opacity=".25"/>
    <rect x="50" y="128" width="96" height="3" rx="1.5" fill="#fff" opacity=".9"/>
    <rect x="58" y="380" width="124" height="22" rx="4" fill="#000" opacity=".62"/>
    <text x="120" y="395" text-anchor="middle" font-size="10" fill="#f3f1ec" font-family="Inter, sans-serif">Fait maison, chaque jour</text>
  </g>

  <!-- Téléphone B : bar -->
  <rect x="230" y="40" width="200" height="356" rx="26" fill="#1b1b1d" stroke="#48484a"/>
  <g clip-path="url(#sb)">
    <rect x="238" y="48" width="184" height="340" fill="url(#gbar)"/>
    <g fill="#fff">
      <circle cx="268" cy="104" r="16" opacity=".07"/><circle cx="392" cy="92" r="22" opacity=".06"/>
      <circle cx="350" cy="130" r="9" opacity=".12"/><circle cx="290" cy="150" r="7" opacity=".1"/>
      <circle cx="404" cy="160" r="11" opacity=".08"/>
    </g>
    <rect x="238" y="300" width="184" height="88" fill="#2c2c2e"/>
    <rect x="238" y="300" width="184" height="3" fill="#56565a"/>
    <ellipse cx="330" cy="300" rx="44" ry="5" fill="#000" opacity=".5"/>
    <path d="M288 196h84c-4 30-22 44-42 44s-38-14-42-44z" fill="url(#gliq)"/>
    <path d="M288 196h84" stroke="#f3f1ec" stroke-width="2"/>
    <path d="M296 206c4 14 12 22 22 26" stroke="#fff" stroke-width="2" fill="none" opacity=".6" stroke-linecap="round"/>
    <rect x="328" y="238" width="4" height="58" fill="#cfcbc4"/>
    <ellipse cx="330" cy="297" rx="24" ry="4" fill="#d9d5ce"/>
    <circle cx="362" cy="194" r="8" fill="none" stroke="#8a867f" stroke-width="3"/>
    <rect x="250" y="58" width="160" height="3" rx="1.5" fill="#fff" opacity=".25"/>
    <rect class="hv-prog" x="250" y="58" width="160" height="3" rx="1.5" fill="#fff" opacity=".9"/>
    <text x="252" y="80" font-size="10" fill="#f3f1ec" opacity=".75" font-family="Inter, sans-serif">0:12</text>
    <rect x="270" y="342" width="120" height="22" rx="4" fill="#000" opacity=".62"/>
    <text x="330" y="357" text-anchor="middle" font-size="10" fill="#f3f1ec" font-family="Inter, sans-serif">La signature du soir</text>
  </g>

  <!-- Téléphone C : hôtel -->
  <rect x="450" y="130" width="170" height="302" rx="23" fill="#1b1b1d" stroke="#3a3a3c"/>
  <g clip-path="url(#sc)">
    <rect x="458" y="138" width="154" height="286" fill="#cdcac3"/>
    <path d="M478 330V226a57 57 0 0 1 114 0v104z" fill="url(#gsky)"/>
    <path d="M478 290c26-14 52-20 70-12s30 6 44 0v40H478z" fill="#a19e98"/>
    <rect x="478" y="300" width="114" height="30" fill="#87847f"/>
    <path d="M478 330V226a57 57 0 0 1 114 0v104" fill="none" stroke="#efede8" stroke-width="5"/>
    <path d="M466 160c12 50 10 120 2 176h-10V160z" fill="#ebe8e2"/>
    <path d="M604 160c-12 50-10 120-2 176h10V160z" fill="#ebe8e2"/>
    <rect x="458" y="350" width="154" height="74" fill="#f2f0eb"/>
    <rect x="474" y="340" width="50" height="22" rx="8" fill="#fbfaf7" stroke="#d8d5ce"/>
    <rect x="532" y="340" width="50" height="22" rx="8" fill="#fbfaf7" stroke="#d8d5ce"/>
    <rect x="458" y="378" width="154" height="46" fill="#dedbd4"/>
    <rect x="470" y="148" width="130" height="3" rx="1.5" fill="#000" opacity=".15"/>
    <rect x="470" y="148" width="40" height="3" rx="1.5" fill="#1b1b1d" opacity=".85"/>
    <rect x="478" y="392" width="114" height="22" rx="4" fill="#000" opacity=".62"/>
    <text x="535" y="407" text-anchor="middle" font-size="10" fill="#f3f1ec" font-family="Inter, sans-serif">Réveil face à la mer</text>
  </g>

  <!-- Timeline de montage -->
  <rect x="30" y="456" width="590" height="86" rx="12" fill="#161618" stroke="#2c2c2e"/>
  <g fill="#3a3a3c">
    <rect x="44" y="470" width="88" height="24" rx="4"/>
    <rect x="136" y="470" width="132" height="24" rx="4" fill="#5a5a5e"/>
    <rect x="272" y="470" width="64" height="24" rx="4"/>
    <rect x="340" y="470" width="150" height="24" rx="4" fill="#8e8e93"/>
    <rect x="494" y="470" width="112" height="24" rx="4"/>
  </g>
  <g fill="#48484a">${wave()}</g>
  <g class="hv-head">
    <rect x="359" y="462" width="2" height="74" fill="#f3f1ec"/>
    <path d="M354 460h12l-6 7z" fill="#f3f1ec"/>
  </g>
</svg>`;
