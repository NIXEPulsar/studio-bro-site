import { head, header, footer } from '../components/layout.js';
import { hero, benefits, services, work, reviews, process, offers, about, contact, ctaBand } from '../components/sections.js';

export default (c) => `${head(c, { path: '/' })}
${header(c)}
<main id="main">
${hero(c)}
${benefits(c)}
${services(c)}
${work(c)}
${reviews(c)}
${process(c)}
${offers(c)}
${about(c)}
${ctaBand('Vous avez un lieu, un produit, un savoir-faire ? Montrons-le.')}
${contact(c)}
</main>
${footer(c)}`;
