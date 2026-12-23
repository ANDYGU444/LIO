// Adapta la compilación para vivir en una subcarpeta, como /LIO/.
// Uso: node ruta.mjs <carpeta> <prefijo>   (prefijo vacío = raíz del sitio)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const [carpeta, prefijo = ''] = process.argv.slice(2);
if (!prefijo) {
  console.log('Lío irá en la raíz del sitio.');
  process.exit(0);
}

const nombres =
  'editor(?:\\.html)?|index\\.html|history|assets|icons|fonts|sdkjs|web-apps|ranui|ran-fonts|ran-tokens|app-tokens|' +
  'sw\\.js|sw-register\\.js|open-local\\.js|manifest\\.json|build-identity\\.json|LICENSE|NOTICE';
const literal = new RegExp(`(["'\`])/(?=(?:${nombres})(?:["'\`/?.]))`, 'g');

function adaptar(archivo, extra = (texto) => texto) {
  const ruta = join(carpeta, archivo);
  const antes = readFileSync(ruta, 'utf8');
  writeFileSync(ruta, extra(antes.replace(literal, `$1${prefijo}/`)));
}

// En el archivo del modo sin internet también hay reglas escritas como patrones.
adaptar('sw.js', (texto) => {
  const p = prefijo.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
  const con = texto.replace(/\^\\\//g, `^${p}\\/`).replaceAll(`path.replace('${prefijo}/index.html'`, `path.replace('/index.html'`).replace("url.pathname === '/'", `url.pathname === '${prefijo}/'`);
  if (con === texto) throw new Error('No se pudieron adaptar las reglas de sw.js');
  return con;
});
for (const archivo of ['index.html', 'editor.html', 'history.html', 'sw-register.js', 'open-local.js', 'landing-prefetch.js', 'history-recent.js']) {
  adaptar(archivo);
}
for (const archivo of readdirSync(join(carpeta, 'assets'))) {
  if (/\.m?js$/.test(archivo)) adaptar(`assets/${archivo}`);
}
console.log(`Lío irá en ${prefijo}/`);
