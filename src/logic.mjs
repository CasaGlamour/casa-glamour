// Lógica pura, sin DOM. Se prueba en test.mjs.
export const euro = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')) + ' €';

export const duration = (min) => {
  const h = Math.floor(min / 60), m = min % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ') || '0 min';
};

export function totals(items) {
  const min = items.reduce((s, i) => s + i.min, 0), low = items.reduce((s, i) => s + i.price, 0), high = items.reduce((s, i) => s + (i.max || i.price), 0);
  const r = (n) => Math.round(n * 100) / 100;
  return { min, price: r(low) === r(high) ? euro(r(low)) : `de ${euro(r(low))} a ${euro(r(high))}` };
}

export function message({ items = [], name = '', day = '', slot = '', note = '' }) {
  const out = [`Hola, soy ${name.trim() || '[mi nombre]'} y quiero pedir cita en Casa Glamour.`];
  if (items.length) {
    const t = totals(items);
    out.push('', ...items.map((i) => `• ${i.name}`), '', `Tiempo aproximado: ${duration(t.min)}`, `Precio en la web: ${t.price}`);
  }
  if (day) out.push(`Día: ${day}${slot ? `, ${slot}` : ''}`);
  if (note.trim()) out.push('', note.trim());
  return out.join('\n');
}

// Horario en minutos desde medianoche. 0 = domingo.
export const HOURS = [null, [540, 1140], [540, 1140], [540, 1140], [540, 1140], [540, 1140], [600, 840]];
const NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const hm = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

export function openStatus(day, min) {
  const h = HOURS[day];
  if (h && min >= h[0] && min < h[1]) return { open: true, text: `Abierto ahora, hasta las ${hm(h[1])}` };
  if (h && min < h[0]) return { open: false, text: `Cerrado, abrimos hoy a las ${hm(h[0])}` };
  let d = 1;
  while (!HOURS[(day + d) % 7]) d++;
  const n = (day + d) % 7;
  return { open: false, text: `Cerrado, abrimos ${d === 1 ? 'mañana' : `el ${NAMES[n]}`} a las ${hm(HOURS[n][0])}` };
}

// iso = 'AAAA-MM-DD'. Devuelve un error legible o ''.
export function dayError(iso, todayIso) {
  if (!iso) return 'Elige un día para que busquemos hueco.';
  if (iso < todayIso) return 'Ese día ya ha pasado. Elige otro.';
  if (new Date(iso + 'T12:00:00Z').getUTCDay() === 0) return 'Los domingos cerramos. Elige de lunes a sábado.';
  return '';
}
