// Convierte el logo oficial (PNG dorado sobre hojas) en trazos SVG: src/logo.mjs
// Uso: node vectorizar.mjs mascara-tiara.png mascara-rotulo.png
import potrace from 'potrace';
import { writeFile } from 'node:fs/promises';

const trace = (file, turdSize) => new Promise((ok, ko) => {
  const t = new potrace.Potrace({ threshold: 128, blackOnWhite: false, turdSize, optTolerance: 0.6, alphaMax: 1.1 });
  t.loadImage(file, (e) => (e ? ko(e) : ok({ d: t.getPathTag().match(/ d="([^"]+)"/)[1].replace(/(\d+\.\d)\d+/g, '$1'), w: t._luminanceData.width, h: t._luminanceData.height })));
});
const [tiara, rotulo] = await Promise.all([trace(process.argv[2], 60), trace(process.argv[3], 60)]);
await writeFile('src/logo.mjs', `// Generado por vectorizar.mjs a partir del logo oficial del salón.\nexport const tiaraLogo = ${JSON.stringify(tiara)};\nexport const rotuloLogo = ${JSON.stringify(rotulo)};\n`);
console.log(tiara.w, tiara.h, tiara.d.length, (tiara.d.match(/M/g) || []).length, '|', rotulo.w, rotulo.h, rotulo.d.length);
