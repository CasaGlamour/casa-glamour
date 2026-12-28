// Genera web/ (sitio estático listo para subir). Uso: npm run build
import { build } from 'esbuild';
import { mkdir, writeFile, copyFile, cp } from 'node:fs/promises';
import { site, groups, rooms, faq, photos } from './src/data.mjs';
import { euro, duration } from './src/logic.mjs';
import { tiara, rotulo, art, face, broken } from './src/art.mjs';

const OUT = 'web';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const phone = site.phone.replace('+', '');
const wa = (t) => `https://wa.me/${phone}?text=${encodeURIComponent(t)}`;
const waHola = wa('Hola, quiero pedir cita en Casa Glamour.');
const priceOf = ([, , p, max]) => (max ? `${p}–${euro(max)}` : euro(p));
// En el mensaje de WhatsApp, «Piernas» debe leerse «Cera: piernas»
const label = (i) => (groups.find((g) => g.items.includes(i)).room === 'cera' ? `Cera: ${i[0].toLowerCase()}` : i[0]);
const all = groups.flatMap((g) => g.items.map((i) => ({ g, i })));
const find = (name) => { const x = all.find(({ i }) => i[0] === name); if (!x) throw new Error('Servicio no encontrado: ' + name); return x.i; };
const inRoom = (id) => all.filter(({ g }) => g.room === id);
const from = (id) => euro(Math.min(...inRoom(id).filter(({ i }) => !/Retirada|Retoque/.test(i[0])).map(({ i }) => i[2])));

const add = (i, cls = '') => `<button type="button" class="add ${cls}" data-add="${esc(label(i))}" data-min="${i[1]}" data-price="${i[2]}" data-max="${i[3] || ''}" aria-pressed="false" aria-label="${esc(i[0])}: añadir a tu cita"><span>Añadir</span></button>`;
const item = (i, extra = '') => `<li class="item" data-q="${esc(`${i[0]} ${i[4]} ${extra}`)}"><div><h4>${esc(i[0])}</h4>${i[4] ? `<p>${esc(i[4])}</p>` : ''}</div><span class="t">${duration(i[1])}</span><b>${priceOf(i)}</b>${add(i)}</li>`;
const qa = (list) => list.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');

const ORG = { '@id': `${site.url}/#salon` };
const salonLd = {
  '@type': 'BeautySalon', ...ORG, name: site.name, url: site.url + '/', telephone: site.phone, image: `${site.url}/og.jpg`,
  priceRange: '2 € - 250 €', paymentAccepted: 'Efectivo, tarjeta de crédito, tarjeta de débito', currenciesAccepted: 'EUR',
  address: { '@type': 'PostalAddress', streetAddress: site.street, postalCode: site.zip, addressLocality: site.city, addressRegion: 'Barcelona', addressCountry: 'ES' },
  geo: { '@type': 'GeoCoordinates', latitude: site.lat, longitude: site.lon }, hasMap: site.maps,
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '19:00' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '10:00', closes: '14:00' },
  ],
  sameAs: [site.instagram, site.facebook, site.treatwell],
};
const offer = (i) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: i[0], provider: ORG }, priceCurrency: 'EUR', ...(i[3] ? { priceSpecification: { '@type': 'PriceSpecification', minPrice: i[2], maxPrice: i[3], priceCurrency: 'EUR' } } : { price: i[2] }) });
const faqLd = (list) => ({ '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const crumbsLd = (name, file) => ({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Inicio', item: site.url + '/' }, { '@type': 'ListItem', position: 2, name, item: `${site.url}/${file}` }] });

const img = (f, alt, w, h, extra = 'loading="lazy"') => `<img src="fotos/${f}.jpg" alt="${esc(alt)}" width="${w}" height="${h}" decoding="async" ${extra}>`;
const nail = ([f, name, alt]) => `<a class="nail" href="${wa(`Hola, he visto en vuestra web las uñas «${name}» y quiero unas así. ¿Qué día tenéis hueco?`)}">${img(f, alt, 720, 960)}<span>${name}</span></a>`;
const real = {
  unas: ['cereza-flor', 'Mano con uñas cereza, una francesa roja y una flor rosa en relieve', 720, 982],
  mirada: ['pestanas', 'Ojo con extensiones de pestañas pelo a pelo', 940, 560],
};
const inArch = (id) => (real[id] ? img(...real[id], 'class="photo"') : art[id]);

const brand = `<a class="brand" href="index.html" aria-label="Casa Glamour, inicio">${tiara}${rotulo}</a>`;
const navLinks = [['index.html#casa', 'Servicios'], ['index.html#carta', 'Carta y precios'], ['index.html#equipo', 'Equipo'], ['index.html#visita', 'Dónde estamos']];
const links = navLinks.map(([h, t]) => `<a href="${h}">${t}</a>`).join('');

const header = `<a class="skip" href="#main">Saltar al contenido</a><header class="top">${brand}<nav aria-label="Principal">${links}</nav><a class="btn small" href="index.html#cita">Pedir cita</a><button type="button" id="nav-open" class="burger" aria-label="Abrir menú"><i></i><i></i></button></header>
<dialog id="nav-dialog" aria-label="Menú"><button type="button" class="x" aria-label="Cerrar menú">Cerrar</button><nav>${links}${rooms.map((r) => `<a class="sub" href="${r.slug}.html">${r.name}</a>`).join('')}</nav></dialog>`;

const footer = `<footer><div class="foot"><div>${brand}<p>${site.street}<br>${site.zip} ${site.city}, Barcelona</p><p><a href="tel:${site.phone}">${site.phoneText}</a><br><a href="${waHola}">WhatsApp</a></p></div>
<nav aria-label="Servicios"><h2>Servicios</h2>${rooms.map((r) => `<a href="${r.slug}.html">${r.name}</a>`).join('')}</nav>
<nav aria-label="Redes"><h2>Síguenos</h2><a href="${site.instagram}">Instagram</a><a href="${site.facebook}">Facebook</a><a href="${site.treatwell}">Treatwell</a></nav>
<nav aria-label="Legal"><h2>Legal</h2><a href="aviso-legal.html">Aviso legal</a><a href="privacidad.html">Privacidad</a><a href="cookies.html">Cookies</a></nav></div><p class="giant" aria-hidden="true">Glamour</p></footer>`;

const trayHtml = `<aside id="tray" aria-label="Tu cita" inert><p aria-live="polite"><b id="tray-n"></b><span id="tray-t"></span></p><a class="btn small" href="index.html#cita">Revisar y pedir cita</a></aside>`;

function page({ file, title, desc, body, ld = [], cls = '', index = true, canvas = '', bare = false, base = '' }) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8">${base}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${index ? `<link rel="canonical" href="${site.url}/${file === 'index.html' ? '' : file}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website"><meta property="og:locale" content="es_ES"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${site.url}/og.jpg"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b2b1d"><link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/kalnia.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="style.css">
${ld.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>` : ''}
${bare ? '' : '<script src="app.js" defer></script>'}</head>
<body class="${cls}" data-mood="musgo">${canvas}${bare ? '' : header}<main id="main">${body}</main>${bare ? '' : footer + trayHtml}</body></html>`;
}

/* ---------------- Portada ---------------- */
const ritual = [
  ['Retirar', 'Fuera el esmalte anterior, sin rascar la uña.'],
  ['Limar', 'Corte y forma. De cuadrada a almendra, lo decides tú.'],
  ['Cuidar', 'La cutícula se trabaja a fondo. Aquí se nota la diferencia.'],
  ['Reforzar', 'Una base que da cuerpo a la uña antes del color.'],
  ['Pintar', 'Semipermanente, de la cutícula a la punta.'],
];
const colors = [['Buganvilla', '#c9246d', '#fff'], ['Cereza', '#9b1128', '#fff'], ['Leche', '#f3c3bc', '#3a0d18'], ['Musgo', '#14583a', '#fff'], ['Oro', '#d9ae4a', '#2b1c02'], ['Coral', '#f0644f', '#2c0703'], ['Lila', '#a88bd6', '#1c0f33'], ['Cielo', '#7fb4d8', '#07202f'], ['Chocolate', '#4a2118', '#fff'], ['Nata', '#fbf1ea', '#3a0d18']];
const shapes = ['almendra', 'ovalada', 'cuadrada', 'bailarina', 'stiletto'];
const icon = { almendra: 'M12 3c6 8 7 14 7 22a7 7 0 0 1-14 0c0-8 1-14 7-22Z', ovalada: 'M12 5c5 0 7 6 7 12v8a7 7 0 0 1-14 0v-8c0-6 2-12 7-12Z', cuadrada: 'M5 6h14v19a7 7 0 0 1-14 0Z', bailarina: 'M8.500 3h7L19 16v9a7 7 0 0 1-14 0v-9Z', stiletto: 'M12 0c3 9 7 16 7 25a7 7 0 0 1-14 0c0-9 4-16 7-25Z' };
const looks = [
  ['Extensiones efecto natural', 'Natural', 'Una extensión por pestaña. Parece que has dormido diez horas.'],
  ['Extensiones 2D, 3D y 4D', '2D a 4D', 'Abanicos ligeros. Se nota, pero nadie sabe qué te has hecho.'],
  ['Extensiones 5D y 6D', '5D y 6D', 'Densidad de noche para llevar de día.'],
  ['Extensiones megavolumen', 'Mega', 'Todo el volumen de la carta. Para que te miren a los ojos.'],
];
const micro = [
  ['Micropigmentación de cejas', 'Cejas', 'Diseñamos la forma sobre tu cara y la construimos trazo a trazo.'],
  ['Micropigmentación de ojos, eyeliner', 'Línea del ojo', 'La que haces cada mañana frente al espejo, ya hecha.'],
  ['Micropigmentación de labios', 'Labios', 'Contorno definido y un color que elegimos contigo.'],
];
const col = (a, b, c) => [a, b, c];
const table = (kind, names, rows) => {
  const it = names.map(find);
  return `<table class="${kind}"><caption class="vh">Manicura ${kind}: diferencias entre exprés, básica y completa</caption><thead><tr><td></td>${['Exprés', 'Básica', 'Completa'].map((n) => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>
${rows.map(([h, c]) => `<tr><th scope="row">${h}</th>${c.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}
<tr><th scope="row">Tiempo</th>${it.map((i) => `<td>${duration(i[1])}</td>`).join('')}</tr><tr class="price"><th scope="row">Precio</th>${it.map((i) => `<td><b>${priceOf(i)}</b></td>`).join('')}</tr><tr><td></td>${it.map((i) => `<td>${add(i)}</td>`).join('')}</tr></tbody></table>`;
};

const home = `
<section id="hero"><div class="halo" aria-hidden="true"></div><h1><span data-kinetic>Casa Glamour</span></h1>
<div class="hero-row"><p>Uñas, pestañas, cejas y micropigmentación en la Rambla de Sant Domènec de Vic.</p><div class="ctas"><a class="btn" href="${waHola}">Pedir cita por WhatsApp</a><a class="btn ghost" href="#carta">Ver carta y precios</a></div></div><div class="nogl-tiara">${tiara}</div></section>

<section id="ritual" aria-label="Los cinco pasos de la manicura completa"><div class="pin under" aria-hidden="true">${ritual.map(([v]) => `<div class="step"><span class="verb">${v}</span></div>`).join('')}</div><div class="pin over">
<ol>${ritual.map(([v, t]) => `<li class="step"><h2 class="verb front">${v}</h2><p>${t}</p></li>`).join('')}</ol>
<div class="dots" aria-hidden="true">${ritual.map(() => '<i></i>').join('')}</div></div></section>

<section id="tuya"><div class="panel"><h2>Ahora, la tuya</h2><p>Elige color, forma y acabado. La web se pinta contigo.</p>
<fieldset><legend>Color</legend><div class="swatches">${colors.map(([n, c, k], i) => `<button type="button" data-color="${c}" data-name="${n}" data-ink="${k}" aria-pressed="${!i}" aria-label="${n}" style="--c:${c}"></button>`).join('')}</div></fieldset>
<fieldset><legend>Forma</legend><div class="shapes">${shapes.map((s, i) => `<button type="button" data-shape="${s}" aria-pressed="${!i}"><svg viewBox="0 0 24 33" aria-hidden="true"><path d="${icon[s]}"/></svg>${s}</button>`).join('')}</div></fieldset>
<fieldset><legend>Acabado</legend><div class="pills">${['brillo', 'mate', 'francesa', 'purpurina'].map((s, i) => `<button type="button" data-finish="${s}" aria-pressed="${!i}">${s}</button>`).join('')}</div></fieldset>
<p class="res" id="tuya-res" aria-live="polite">Buganvilla, almendra, brillo</p><a class="btn" id="tuya-wa" href="${waHola}">Enviar mi diseño por WhatsApp</a><p class="fine">Te confirmamos precio y si se puede hacer sobre tu uña.</p></div></section>

<section id="compara" data-show="semi"><div class="wrap"><div class="head"><h2>Exprés, básica o completa</h2><div class="pills"><button type="button" data-kind="semi" aria-pressed="true">Semipermanente</button><button type="button" data-kind="tradicional" aria-pressed="false">Tradicional</button></div></div>
<div class="tables">${table('semi', ['Manicura exprés semipermanente', 'Manicura básica semipermanente', 'Manicura completa semipermanente'], [['Corte y limado', col('Sí', 'Sí', 'Sí')], ['Cutículas', col('No', 'Básico', 'A fondo')], ['Base de refuerzo', col('No', 'No', 'Sí')], ['Un color', col('Sí', 'Sí', 'Sí')]])}
${table('tradicional', ['Manicura exprés tradicional', 'Manicura básica tradicional', 'Manicura completa tradicional'], [['Corte y limado', col('Sí', 'Sí', 'Sí')], ['Cutículas', col('No', 'Básico', 'A fondo')], ['Hidratación', col('No', 'No', 'Sí')], ['Un color', col('Sí', 'Sí', 'Sí')]])}</div></div></section>

<section id="manos"><div class="wrap"><div class="head"><h2>Hechas en esta mesa</h2><p>Uñas reales, fotos del salón. Si te gustan unas, tócalas y te llevan a WhatsApp.</p></div></div><div class="hand">${[0, 1, 2, 3, 4].map((k) => `<div class="finger">${nail(photos[k])}${nail(photos[k + 5])}</div>`).join('')}</div></section>

<section id="entrada" aria-label="La entrada y el interior del salón"><div class="pin"><div class="window"><div class="facade">${img('fachada', 'Fachada de Casa Glamour: arco de piedra con el rótulo sobre hiedra', 1200, 1200)}</div><div class="indoor">${img('interior', 'Interior del salón, con hiedra en el techo, bombillas colgadas de cuerdas y la mesa de manicura', 1300, 1300)}</div></div><p class="say one">Este es el arco.</p><p class="say two">Y dentro, un jardín.</p></div></section>

<section id="casa"><div class="pin"><div id="track"><div class="intro"><h2>Pasa, la casa está abierta</h2><p>Seis puertas. Detrás de cada una, un oficio.</p></div>
${rooms.map((r) => `<a class="arch ${r.id}" href="${r.slug}.html"><span class="frame"><span class="inside">${art[r.id]}</span><span class="leaf l"></span><span class="leaf r"></span></span><span class="label"><b>${r.name}</b><span>desde ${from(r.id)}</span></span></a>`).join('')}</div></div></section>

<section id="mirada"><div class="pin"><canvas id="eye" role="img" aria-label="Ojo ilustrado cuyas pestañas ganan volumen según el efecto elegido"></canvas>
<div class="eye-copy"><h2>¿Cuánta mirada quieres?</h2><div class="looks">${looks.map(([n, , t]) => { const i = find(n); return `<div class="look"><h3>${i[0].replace('Extensiones ', '')}</h3><p>${t}</p><p class="meta"><b>${euro(i[2])}</b><span>${duration(i[1])}</span></p>${add(i)}</div>`; }).join('')}</div>
<figure class="lash">${img(...real.mirada)}<figcaption>Pelo a pelo, hecho en el salón</figcaption></figure>
<div class="pills levels" role="group" aria-label="Efecto de las extensiones">${looks.map(([, s], i) => `<button type="button" data-level="${i}" aria-pressed="${!i}">${s}</button>`).join('')}</div></div></div></section>

<section id="micro"><div class="pin"><div class="micro-copy"><h2>Te despiertas y ya está puesta</h2><div class="acts">${micro.map(([n, s, t]) => { const i = find(n); return `<div class="act"><h3>${s}</h3><p>${t}</p><p class="meta"><b>${euro(i[2])}</b><span>${duration(i[1])}</span></p>${add(i)}</div>`; }).join('')}</div><p class="fine">El retoque es una sesión aparte: 1 h, 70 €. <a href="micropigmentacion-vic.html">Dudas antes de decidirte</a></p></div>${face}</div></section>

<section id="carta"><div class="wrap"><div class="head"><h2>La carta entera, con precios</h2><p>Añade lo que quieras. Sumamos el tiempo y el precio por ti.</p></div>
<div class="tools"><div class="pills" role="group" aria-label="Filtrar por servicio">${rooms.map((r, i) => `<button type="button" data-room="${r.id}" aria-pressed="${!i}">${r.name}</button>`).join('')}</div>
<label class="search"><span>Buscar en la carta</span><input id="buscar" type="search" autocomplete="off" placeholder="henna, gel, labio…"></label></div>
<p id="menu-count" class="fine" aria-live="polite"></p>
<div class="menu">${groups.map((g) => `<div class="menu-group" data-in="${g.room}"><h3>${g.title}</h3><ul>${g.items.map((i) => item(i, g.title + ' ' + rooms.find((r) => r.id === g.room).name)).join('')}</ul></div>`).join('')}</div>
<p id="menu-none" hidden>No encontramos ese servicio en la carta. <a href="${waHola}">Pregúntanos por WhatsApp</a>: hacemos más cosas de las que caben aquí.</p></div></section>

<section id="frase"><div class="wrap"><blockquote><p>«Es muy guay porque te tranquilizas mucho y desconectas.»</p><footer>Briana, reseña verificada en Treatwell</footer></blockquote>
<dl><div><dt>Google</dt><dd>4,9 <span>de 5 con 14 reseñas</span></dd></div><div><dt>Treatwell</dt><dd>4,8 <span>de 5 con 18 opiniones</span></dd></div></dl><p class="fine">Datos de diciembre de 2026. <a href="${site.maps}">Leer en Google</a> <a href="${site.treatwell}">Leer en Treatwell</a></p></div></section>

<section id="equipo"><div class="wrap duo"><div><h2>Las manos de la casa</h2><p class="lead">Silvia es esteticista y abrió Casa Glamour en 2025. Con ella trabajan Maritza y Jessica. Si ya tienes tu favorita, dilo al pedir cita.</p>
<ul class="team"><li><b>Silvia</b><span>Dueña. Mirada, uñas y depilación</span></li><li><b>Maritza</b><span>Manicurista. Uñas y cabello</span></li><li><b>Jessica</b><span>Uñas, mirada, depilación y cabello</span></li></ul></div>
<div><h2>Antes de venir</h2><div class="faq">${qa(faq)}</div></div></div></section>

<section id="cita"><div class="wrap duo"><div><h2>Pide tu cita</h2><p class="lead">Rellena esto y se abre WhatsApp con el mensaje escrito. Solo tienes que enviarlo.</p>
<div class="ticket"><h3>Tu cita</h3><p id="cita-empty">Todavía no has añadido servicios. Puedes <a href="#carta">elegirlos en la carta</a> o contárnoslo en el mensaje.</p><ul id="cita-list"></ul><p id="cita-total" aria-live="polite"></p></div></div>
<form id="form" novalidate><div class="f"><label for="nombre">Nombre</label><input id="nombre" name="nombre" autocomplete="given-name" required aria-describedby="nombre-e"><p class="e" id="nombre-e" role="alert"></p></div>
<div class="f"><label for="dia">Día que te iría bien</label><input id="dia" name="dia" type="date" required aria-describedby="dia-h dia-e"><p class="h" id="dia-h">De lunes a sábado. Confirmamos la hora por WhatsApp.</p><p class="e" id="dia-e" role="alert"></p></div>
<div class="f"><label for="franja">Momento del día</label><select id="franja" name="franja"><option value="cualquier hora">Me da igual</option><option value="por la mañana">Mañana, de 9:00 a 13:00</option><option value="al mediodía">Mediodía, de 13:00 a 16:00</option><option value="por la tarde">Tarde, de 16:00 a 19:00</option></select></div>
<div class="f"><label for="nota">Algo que debamos saber (opcional)</label><textarea id="nota" name="nota" rows="3" aria-describedby="nota-h"></textarea><p class="h" id="nota-h">Con quién quieres la cita, qué diseño tienes en mente.</p></div>
<button class="btn" type="submit">Abrir WhatsApp con mi cita</button><p class="fine">Esta web no guarda tus datos: viajan en el mensaje que envías tú. <a href="privacidad.html">Privacidad</a></p>
<p id="form-ok" role="status" hidden>Mensaje preparado. La cita queda confirmada cuando te contestemos. <a id="form-link" href="#">Si no se ha abierto WhatsApp, pulsa aquí</a>.</p></form></div></section>

<section id="visita"><div class="wrap duo"><div><h2>Rambla de Sant Domènec, 10</h2><p class="lead">Bajos, ${site.zip} ${site.city}. Busca el arco de flores en la puerta.</p><p id="estado"></p><div class="ctas"><a class="btn" href="${site.maps}">Cómo llegar</a><a class="btn ghost" href="tel:${site.phone}">Llamar al ${site.phoneText}</a></div></div>
<table class="hours"><caption class="vh">Horario</caption><tbody>${[['Lunes', 1], ['Martes', 2], ['Miércoles', 3], ['Jueves', 4], ['Viernes', 5]].map(([d, n]) => `<tr data-day="${n}"><th scope="row">${d}</th><td>9:00 a 19:00</td></tr>`).join('')}<tr data-day="6"><th scope="row">Sábado</th><td>10:00 a 14:00</td></tr><tr data-day="0"><th scope="row">Domingo</th><td>Cerrado</td></tr></tbody></table></div></section>`;

/* ---------------- Páginas de servicio ---------------- */
const servicePage = (r) => {
  const gs = groups.filter((g) => g.room === r.id), file = r.slug + '.html', others = rooms.filter((x) => x !== r);
  return page({ file, title: `${r.title} | Casa Glamour`, desc: r.meta, cls: 'inner', ld: [salonLd, crumbsLd(r.name, file), faqLd(r.faq), { '@type': 'Service', name: `${r.name} en Vic`, provider: ORG, areaServed: 'Vic', url: `${site.url}/${file}`, hasOfferCatalog: { '@type': 'OfferCatalog', name: r.name, itemListElement: gs.flatMap((g) => g.items.map(offer)) } }],
    body: `<section class="svc-hero"><div class="wrap duo"><div><nav class="crumbs" aria-label="Migas de pan"><a href="index.html">Inicio</a><span aria-hidden="true">/</span><span aria-current="page">${r.name}</span></nav><h1>${r.title}</h1><p class="lead">${r.lead}</p><p>${r.text}</p><div class="ctas"><a class="btn" href="${wa(`Hola, quiero pedir cita para ${r.name.toLowerCase()} en Casa Glamour.`)}">Pedir cita por WhatsApp</a></div></div>${r.id === 'mirada' ? `<figure class="lens">${img(...real.mirada)}</figure>` : `<div class="arch open ${r.id}"><span class="frame"><span class="inside">${inArch(r.id)}</span><span class="leaf l"></span><span class="leaf r"></span></span></div>`}</div></section>${r.id === 'unas' ? `<section class="strip"><div class="hand">${photos.slice(0, 5).map((p) => `<div class="finger">${nail(p)}</div>`).join('')}</div></section>` : ''}
<section class="pale"><div class="wrap"><h2>Precios</h2><div class="menu">${gs.map((g) => `<div class="menu-group"><h3>${g.title}</h3><ul>${g.items.map((i) => item(i)).join('')}</ul></div>`).join('')}</div></div></section>
<section class="rosy"><div class="wrap duo"><div><h2>¿Cuál te conviene?</h2><ul class="good">${r.good.map((g) => { const [a, b] = g.split(': '); return `<li><span>${a}</span><b>${b}</b></li>`; }).join('')}</ul></div><div><h2>Preguntas frecuentes</h2><div class="faq">${qa(r.faq)}</div></div></div></section>
<section class="more"><div class="wrap"><h2>Otras puertas de la casa</h2><div class="doors">${others.map((o) => `<a href="${o.slug}.html">${o.name}<span>desde ${from(o.id)}</span></a>`).join('')}</div></div></section>` });
};

/* ---------------- Legales (borrador) ---------------- */
const draft = '<p class="draft">Borrador. Completa los campos [DATO] y haz que lo revise una asesoría antes de publicar.</p>';
const legal = {
  'aviso-legal.html': ['Aviso legal', `<h2>Titular de la web</h2><p>Titular: [DATO: nombre completo o razón social]<br>NIF: [DATO]<br>Domicilio: ${site.street}, ${site.zip} ${site.city} (Barcelona)<br>Teléfono: ${site.phoneText}<br>Correo: [DATO]</p><h2>Objeto</h2><p>Esta web informa sobre los servicios de Casa Glamour y facilita el contacto para pedir cita. Usarla implica aceptar este aviso.</p><h2>Precios y citas</h2><p>Los precios se muestran en euros. Impuestos: [DATO: confirmar IVA incluido]. Enviar una solicitud por WhatsApp no confirma la cita: queda confirmada cuando el salón responde. Cancelaciones: [DATO: política de cancelación].</p><h2>Propiedad intelectual</h2><p>El diseño, los textos y las ilustraciones de esta web pertenecen a su titular o se usan con permiso. No se pueden reproducir sin autorización.</p><h2>Enlaces externos</h2><p>Enlazamos a WhatsApp, Google Maps, Instagram, Facebook y Treatwell. Cada servicio se rige por sus propias condiciones.</p><h2>Ley aplicable</h2><p>Se aplica la legislación española. Si eres consumidora o consumidor, puedes acudir a los juzgados de tu domicilio.</p>`],
  'privacidad.html': ['Política de privacidad', `<h2>Responsable</h2><p>[DATO: nombre o razón social], NIF [DATO], ${site.street}, ${site.zip} ${site.city}. Correo: [DATO].</p><h2>Qué datos tratamos</h2><p>La web no envía ni guarda el formulario en ningún servidor propio. Lo que escribes se convierte en un mensaje de WhatsApp que envías tú. Al recibirlo tratamos tu nombre, tu teléfono y lo que nos cuentes.</p><h2>Para qué y con qué base</h2><p>Para gestionar tu cita y responderte, a petición tuya y para prestarte el servicio (artículo 6.1.b del RGPD). Si nos cuentas alergias, embarazo o medicación, son datos de salud: necesitamos tu consentimiento explícito (artículo 9.2.a). [DATO: cómo se recoge ese consentimiento en el salón].</p><h2>Cuánto tiempo</h2><p>[DATO: plazo de conservación de mensajes y fichas].</p><h2>Quién más los ve</h2><p>WhatsApp (Meta) trata los mensajes según su propia política y puede transferir datos fuera de la UE. Proveedor de alojamiento de la web: [DATO].</p><h2>Tus derechos</h2><p>Puedes pedir acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a [DATO: correo]. También puedes reclamar ante la Autoritat Catalana de Protecció de Dades o la Agencia Española de Protección de Datos, según corresponda.</p>`],
  'cookies.html': ['Política de cookies', `<h2>Esta web no usa cookies</h2><p>No hay analítica, publicidad ni contenido incrustado de terceros. Por eso no ves un aviso de cookies.</p><h2>Qué guarda tu navegador</h2><table><thead><tr><th scope="col">Nombre</th><th scope="col">Tipo</th><th scope="col">Para qué</th><th scope="col">Duración</th></tr></thead><tbody><tr><td>cita</td><td>sessionStorage, técnico</td><td>Recordar los servicios que añades mientras navegas</td><td>Hasta cerrar la pestaña</td></tr></tbody></table><h2>Si esto cambia</h2><p>Si se añade analítica, un mapa incrustado o vídeos, habrá que actualizar esta página y pedir consentimiento antes de cargarlos.</p>`],
};

/* ---------------- Escritura ---------------- */
await mkdir(`${OUT}/fonts`, { recursive: true });
await cp('src/fotos', `${OUT}/fotos`, { recursive: true });
const F = 'node_modules/@fontsource';
const w = (f, s) => writeFile(`${OUT}/${f}`, s);
await Promise.all([
  copyFile(`${F}-variable/kalnia/files/kalnia-latin-standard-normal.woff2`, `${OUT}/fonts/kalnia.woff2`),
  copyFile(`${F}-variable/albert-sans/files/albert-sans-latin-wght-normal.woff2`, `${OUT}/fonts/albert.woff2`),
  copyFile('src/style.css', `${OUT}/style.css`),
  copyFile('src/og.jpg', `${OUT}/og.jpg`).catch(() => console.warn('Falta src/og.jpg')),
  build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2022', outfile: `${OUT}/app.js` }),
  w('icon.svg', tiara.replace('<svg class="tiara" viewBox="0 0 960 568"', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-160 -356 1280 1280" color="#e2c068"').replace('<path', '<circle cx="480" cy="284" r="640" fill="#0b2b1d"/><path')),
  w('index.html', page({ file: 'index.html', title: 'Uñas, pestañas y micropigmentación en Vic | Casa Glamour', desc: 'Centro de estética en Vic. Manicura semipermanente desde 14,90 €, extensiones de pestañas, cejas y micropigmentación. Mira la carta y pide cita por WhatsApp.', body: home, cls: 'home', canvas: '<canvas id="gl" aria-hidden="true"></canvas>', ld: [{ ...salonLd, hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Carta de servicios', itemListElement: groups.map((g) => ({ '@type': 'OfferCatalog', name: g.title, itemListElement: g.items.map(offer) })) } }, { '@type': 'WebSite', url: site.url + '/', name: site.name, inLanguage: 'es' }, faqLd(faq)] })),
  ...rooms.map((r) => w(r.slug + '.html', servicePage(r))),
  ...Object.entries(legal).map(([f, [t, b]]) => w(f, page({ file: f, title: `${t} | Casa Glamour`, desc: `${t} de Casa Glamour, centro de estética en Vic.`, cls: 'inner legal', index: false, body: `<section class="pale"><div class="wrap prose"><nav class="crumbs" aria-label="Migas de pan"><a href="index.html">Inicio</a><span aria-hidden="true">/</span><span aria-current="page">${t}</span></nav><h1>${t}</h1>${draft}${b}</div></section>` }))),
  w('404.html', page({ file: '404.html', title: 'Página no encontrada | Casa Glamour', desc: 'Esta página no existe.', index: false, bare: true, cls: 'solo', base: `<base href="${new URL(site.url + '/').pathname}">`, body: `<div class="solo-art">${broken}</div><div><h1>Se nos ha roto una uña</h1><p>Esta página no existe o ha cambiado de sitio. Lo demás sigue en pie.</p><div class="ctas"><a class="btn" href="index.html">Volver al inicio</a><a class="btn ghost" href="index.html#carta">Ver carta y precios</a></div><nav class="solo-links" aria-label="Servicios">${rooms.map((r) => `<a href="${r.slug}.html">${r.name}</a>`).join('')}</nav></div>` })),
  w('mantenimiento.html', page({ file: 'mantenimiento.html', title: 'Volvemos enseguida | Casa Glamour', desc: 'La web de Casa Glamour vuelve enseguida.', index: false, bare: true, cls: 'solo', body: `<div class="solo-art"><div class="arch shut unas"><span class="frame"><span class="inside">${art.unas}</span><span class="leaf l"></span><span class="leaf r"></span></span></div></div><div><h1>La web se está secando</h1><p>No la toques todavía. El salón sigue abierto: de lunes a viernes de 9:00 a 19:00 y sábados de 10:00 a 14:00.</p><div class="ctas"><a class="btn" href="${waHola}">Pedir cita por WhatsApp</a><a class="btn ghost" href="tel:${site.phone}">Llamar al ${site.phoneText}</a></div></div>` })),
  w('.nojekyll', ''),
  w('robots.txt', `User-agent: *\nAllow: /\nDisallow: /mantenimiento.html\n\nSitemap: ${site.url}/sitemap.xml\n`),
  w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...rooms.map((r) => r.slug + '.html')].map((u) => `  <url><loc>${site.url}/${u}</loc></url>`).join('\n')}\n</urlset>\n`),
]);
console.log(`Listo: ${all.length} servicios, ${rooms.length} páginas de servicio.`);
