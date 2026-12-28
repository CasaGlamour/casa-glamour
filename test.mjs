// node test.mjs
import assert from 'node:assert/strict';
import { euro, duration, totals, message, openStatus, dayError } from './src/logic.mjs';
import { groups } from './src/data.mjs';
assert.equal(euro(14.9), '14,90 €'); assert.equal(duration(105), '1 h 45 min'); assert.equal(duration(120), '2 h');
assert.deepEqual(totals([{ min: 40, price: 14.9 }, { min: 45, price: 13, max: 20 }]), { min: 85, price: 'de 27,90 € a 34,90 €' });
assert.match(message({ name: ' Ana ', day: 'martes', slot: 'por la tarde' }), /soy Ana .*\nDía: martes, por la tarde/s);
assert.equal(openStatus(1, 540).open, true); assert.equal(openStatus(1, 1140).open, false);
assert.equal(openStatus(6, 900).text, 'Cerrado, abrimos el lunes a las 9:00');
assert.equal(openStatus(0, 600).text, 'Cerrado, abrimos mañana a las 9:00');
assert.equal(openStatus(6, 500).text, 'Cerrado, abrimos hoy a las 10:00');
assert.ok(dayError('', '2026-12-28')); assert.ok(dayError('2026-12-27', '2026-12-28')); assert.ok(dayError('2027-01-03', '2026-12-28')); assert.equal(dayError('2027-01-04', '2026-12-28'), '');
const names = groups.flatMap((g) => g.items.map((i) => i[0]));
assert.equal(new Set(names).size, names.length); assert.equal(names.length, 57);
console.log('ok');
