import { createScene } from './scene.js';
import { drawEye } from './eye.js';
import { euro, duration, totals, message, openStatus, dayError } from './logic.mjs';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const PHONE = '34623156675';
const wa = (text) => `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;
root.classList.add('js');

/* ---------- Cita: lo elegido vive en esta pestaña (sessionStorage) ---------- */
const store = {
  read() { try { return JSON.parse(sessionStorage.getItem('cita')) || []; } catch { return []; } },
  write(v) { try { sessionStorage.setItem('cita', JSON.stringify(v)); } catch { /* modo privado: la cita dura lo que dure la página */ } },
};
let cita = store.read();
const tray = $('#tray');
function paintCita() {
  const t = totals(cita);
  $$('[data-add]').forEach((b) => {
    const on = cita.some((i) => i.name === b.dataset.add);
    b.setAttribute('aria-pressed', on);
    b.querySelector('span').textContent = on ? 'Añadido' : 'Añadir';
  });
  if (tray) {
    tray.classList.toggle('on', cita.length > 0);
    tray.inert = cita.length === 0;
    $('#tray-n').textContent = cita.length === 1 ? '1 servicio' : `${cita.length} servicios`;
    $('#tray-t').textContent = cita.length ? `${duration(t.min)}, ${t.price}` : '';
  }
  const list = $('#cita-list');
  if (list) {
    list.replaceChildren(...cita.map((i) => {
      const li = document.createElement('li'), b = document.createElement('button');
      li.append(Object.assign(document.createElement('span'), { textContent: i.name }), Object.assign(document.createElement('b'), { textContent: i.max ? `${i.price}–${euro(i.max)}` : euro(i.price) }), b);
      b.type = 'button'; b.textContent = 'Quitar'; b.setAttribute('aria-label', `Quitar ${i.name}`);
      b.onclick = () => toggle(i);
      return li;
    }));
    $('#cita-empty').hidden = cita.length > 0;
    $('#cita-total').textContent = cita.length ? `${duration(t.min)} aproximadamente, ${t.price}` : '';
  }
}
function toggle(item) {
  cita = cita.some((i) => i.name === item.name) ? cita.filter((i) => i.name !== item.name) : [...cita, item];
  store.write(cita);
  paintCita();
}
$$('[data-add]').forEach((b) => b.addEventListener('click', () => toggle({ name: b.dataset.add, min: +b.dataset.min, price: +b.dataset.price, max: +b.dataset.max || null })));
paintCita();

// La bandeja sobra cuando ya estás en el formulario
const citaBox = $('#cita');
if (citaBox && tray) new IntersectionObserver(([e]) => tray.classList.toggle('away', e.isIntersecting), { rootMargin: '0px 0px -25% 0px' }).observe(citaBox);

/* ---------- Formulario ---------- */
const form = $('#form');
if (form) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
  form.dia.min = today;
  const err = (f, msg) => {
    f.setAttribute('aria-invalid', !!msg);
    $(`#${f.id}-e`).textContent = msg;
    return !msg;
  };
  const checks = [
    () => err(form.nombre, form.nombre.value.trim() ? '' : 'Escribe tu nombre para saber quién viene.'),
    () => err(form.dia, dayError(form.dia.value, today)),
  ];
  form.nombre.addEventListener('blur', () => form.nombre.value && checks[0]());
  form.dia.addEventListener('change', checks[1]);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!checks.map((c) => c()).every(Boolean)) return $('[aria-invalid=true]', form).focus();
    const day = new Date(form.dia.value + 'T12:00:00Z').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    const url = wa(message({ items: cita, name: form.nombre.value, day, slot: form.franja.value, note: form.nota.value }));
    window.open(url, '_blank', 'noopener');
    $('#form-ok').hidden = false;
    $('#form-link').href = url;
  });
}

/* ---------- Carta: filtro y buscador ---------- */
const search = $('#buscar');
if (search) {
  const chips = $$('[data-room]'), blocks = $$('.menu-group');
  const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  let room = 'unas';
  const apply = () => {
    const q = plain(search.value.trim());
    let n = 0, first = true;
    blocks.forEach((g) => {
      let any = 0;
      $$('.item', g).forEach((r) => {
        const show = q ? plain(r.dataset.q).includes(q) : g.dataset.in === room;
        r.hidden = !show; any += show; n += show;
      });
      g.hidden = !any;
      if (any) { g.open = !!q || first; first = false; }
    });
    chips.forEach((c) => c.setAttribute('aria-pressed', !q && c.dataset.room === room));
    $('#menu-none').hidden = n > 0;
    $('#menu-count').textContent = q ? (n === 1 ? '1 resultado' : `${n} resultados`) : '';
    measure();
  };
  chips.forEach((c) => c.addEventListener('click', () => { room = c.dataset.room; search.value = ''; apply(); }));
  search.addEventListener('input', apply);
  $$('[data-goroom]').forEach((a) => a.addEventListener('click', () => { room = a.dataset.goroom; search.value = ''; apply(); }));
  queueMicrotask(apply);
}

/* ---------- Comparador semipermanente / tradicional ---------- */
$$('[data-kind]').forEach((b) => b.addEventListener('click', () => {
  $$('[data-kind]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  $('#compara').dataset.show = b.dataset.kind;
}));

/* ---------- Abierto o cerrado, hora de Vic ---------- */
const st = $('#estado');
if (st) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  const d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), s = openStatus(d, +p.hour * 60 + +p.minute);
  st.textContent = s.text;
  st.classList.toggle('open', s.open);
  $(`[data-day="${d}"]`)?.classList.add('today');
}

/* ---------- Menú móvil ---------- */
const nav = $('#nav-dialog');
$('#nav-open')?.addEventListener('click', () => nav.showModal());
nav?.addEventListener('click', (e) => { if (e.target === nav || e.target.closest('a,button')) nav.close(); });

/* ---------- Titular que engorda cerca del cursor ---------- */
const letters = [];
$$('[data-kinetic]').forEach((el) => {
  const text = el.textContent;
  el.setAttribute('aria-label', text);
  el.innerHTML = text.split(' ').map((w) => `<span class="w" aria-hidden="true">${[...w].map((c) => `<i>${c}</i>`).join('')}</span>`).join(' ');
  $$('i', el).forEach((i, n) => { i.style.setProperty('--n', n); letters.push(i); });
});
if (!calm && matchMedia('(hover: hover)').matches && letters.length) {
  let queued = false;
  addEventListener('pointermove', (e) => {
    if (queued || scrollY > innerHeight) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const boxes = letters.map((l) => l.getBoundingClientRect());
      boxes.forEach((r, i) => {
        const d = Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2);
        letters[i].style.fontVariationSettings = `"wght" ${Math.round(280 + 420 * Math.pow(clamp(1 - d / 420), 1.5))}`;
      });
    });
  }, { passive: true });
}

/* ---------- Botones magnéticos ---------- */
if (!calm && matchMedia('(hover: hover)').matches) {
  $$('.btn').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.x - r.width / 2) * 0.16}px ${(e.clientY - r.y - r.height / 2) * 0.26}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });
}

/* ---------- Escena y scroll ---------- */
let scene = null;
const gl = $('#gl');
if (gl) {
  try { scene = createScene(gl, { calm }); } catch { root.classList.add('no-gl'); }
}
const S = Object.fromEntries(['hero', 'tuya', 'mirada'].map((id) => [id, $('#' + id)]));
let M = {};
function measure() {
  for (const k in S) if (S[k]) { const r = S[k].getBoundingClientRect(); M[k] = { top: r.top + scrollY, h: r.height }; }
}
const near = (k) => M[k] && scrollY + innerHeight > M[k].top - 50 && scrollY < M[k].top + M[k].h + 50;

const logo = $('.brand .tiara');
const eye = $('#eye'), ectx = eye?.getContext('2d'), looks = $$('#mirada .look'), lookBtns = $$('#mirada [data-level]');
const pointer = { x: 0, y: 0 };
let dock = { x: -0.9, y: 0.9, w: 0.03 };
let blink = 0, nextBlink = 3, tNow = 0, eyeLevel = 0, wantLevel = 0, mood = '';
addEventListener('pointermove', (e) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

function sizes() {
  scene?.resize();
  if (eye) { const d = Math.min(devicePixelRatio, 1.75); eye.width = eye.clientWidth * d; eye.height = eye.clientHeight * d; }
  const b = logo.getBoundingClientRect();
  dock = { x: ((b.x + b.width / 2) / innerWidth) * 2 - 1, y: 1 - (b.bottom / innerHeight) * 2, w: b.width / innerWidth };
  measure();
}
let lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lastW || matchMedia('(hover: hover)').matches) { lastW = innerWidth; sizes(); } });
sizes();
addEventListener('load', measure);
document.fonts?.ready.then(() => {
  measure();
  // El filtro de la carta cambia el alto de la página: recoloca los enlaces con ancla
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
});
new ResizeObserver(measure).observe(document.body);

const setMood = (m) => { if (m !== mood) { mood = m; document.body.dataset.mood = m; } };
const active = (els, n) => els.forEach((e, i) => e.classList.toggle('on', i === n));

let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now; tNow += dt;

  const heroP = clamp((scrollY - innerHeight * 0.12) / (innerHeight * 0.7)), end = M.tuya.top + M.tuya.h;
  logo.style.opacity = heroP > 0.78 || !scene ? 1 : 0;
  gl.style.visibility = scrollY < end ? 'visible' : 'hidden';
  if (scrollY < end) {
    const exit = Math.max(0, scrollY - (innerWidth / innerHeight > 0.95 ? M.tuya.top : end - innerHeight));
    scene?.render({ hero: heroP, exit, panel: clamp((scrollY + innerHeight - M.tuya.top) / innerHeight), px: pointer.x, py: pointer.y, dock }, dt);
    setMood(heroP > 0.6 ? 'laca' : 'musgo');
    S.hero.style.setProperty('--p', heroP);
  }
  if (near('mirada')) {
    eyeLevel += (wantLevel - eyeLevel) * (1 - Math.exp(-dt * 6));
    if (!calm && tNow > nextBlink) { const q = (tNow - nextBlink) / 0.28; blink = q < 1 ? Math.sin(q * Math.PI) : 0; if (q >= 1) nextBlink = tNow + 3 + Math.random() * 3; }
    drawEye(ectx, eye.clientWidth, eye.clientHeight, { level: eyeLevel, blink, lx: pointer.x, ly: pointer.y });
  }
  requestAnimationFrame(frame);
}
if (S.hero) requestAnimationFrame(frame);

const choose = (btns, panels, then) => btns.forEach((b, i) => b.addEventListener('click', () => {
  btns.forEach((x) => x.setAttribute('aria-pressed', x === b));
  active(panels, i);
  then(i);
}));
choose(lookBtns, looks, (i) => { wantLevel = i; });
const face = $('#face');
choose($$('#micro [data-act]'), $$('#micro .act'), (i) => { face.dataset.paso = i; });

/* Al asomar en pantalla: las puertas se abren y las cejas se dibujan */
const seen = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  seen.unobserve(e.target);
  if (e.target === face) face.dataset.paso ??= 0; else e.target.classList.add('open');
}), { threshold: 0.45 });
$$('#casa .arch, #face').forEach((el) => seen.observe(el));

/* Girar la tiara arrastrando */
let drag = null;
S.hero?.addEventListener('pointerdown', (e) => { if (!e.target.closest('a,button')) drag = e.clientX; });
addEventListener('pointermove', (e) => { if (drag !== null) { scene?.push((e.clientX - drag) * 0.05); drag = e.clientX; } }, { passive: true });
['pointerup', 'pointercancel'].forEach((t) => addEventListener(t, () => { drag = null; }));

/* ---------- Tu uña: la web se pinta del mismo color ---------- */
const mine = { color: 'Buganvilla', forma: 'almendra', acabado: 'brillo' };
function paintMine() {
  const el = $('#tuya-res');
  if (!el) return;
  el.textContent = `${mine.color}, ${mine.forma}, ${mine.acabado}`;
  $('#tuya-wa').href = wa(`Hola, he diseñado esta uña en vuestra web: color ${mine.color.toLowerCase()}, forma ${mine.forma}, acabado ${mine.acabado}. ¿Me la podéis hacer? ¿Qué día tenéis hueco?`);
}
const press = (sel, b) => $$(sel).forEach((x) => x.setAttribute('aria-pressed', x === b));
$$('[data-color]').forEach((b) => b.addEventListener('click', () => {
  press('[data-color]', b);
  mine.color = b.dataset.name;
  root.style.setProperty('--laca', b.dataset.color);
  root.style.setProperty('--sobre-laca', b.dataset.ink);
  scene?.color(b.dataset.color);
  paintMine();
}));
$$('[data-shape]').forEach((b) => b.addEventListener('click', () => { press('[data-shape]', b); mine.forma = b.dataset.shape; scene?.shape(b.dataset.shape); paintMine(); }));
$$('[data-finish]').forEach((b) => b.addEventListener('click', () => { press('[data-finish]', b); mine.acabado = b.dataset.finish; scene?.finish(b.dataset.finish); paintMine(); }));
paintMine();

/* ---------- Guiños: escribe «glamour» o «voltereta», o toca la corona 5 veces ---------- */
let typed = '', taps = 0;
const party = () => { scene?.burst(); if (scrollY > innerHeight && S.hero) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); };
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,textarea,select') || e.key.length > 1) return;
  typed = (typed + e.key.toLowerCase()).slice(-10);
  if (typed.endsWith('glamour')) party();
  if (typed.endsWith('voltereta') && !calm) document.body.animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 1400, easing: 'cubic-bezier(.6,0,.2,1)' });
});
$('.brand')?.addEventListener('click', () => { if (++taps % 5 === 0) party(); });
