// Aplica los cambios de Lío sobre una copia de ranuts/document.
// Uso: node aplicar.mjs <carpeta-de-la-copia>
import { readFileSync, writeFileSync, copyFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync, gzipSync } from 'node:zlib';

const aqui = dirname(fileURLToPath(import.meta.url));
const base = process.argv[2];

// Cambia un texto y se detiene si ya no existe, para no publicar algo a medias.
function cambiar(archivo, buscar, poner) {
  const ruta = join(base, archivo);
  const antes = readFileSync(ruta, 'utf8');
  const despues = antes.replace(buscar, poner);
  if (antes === despues) throw new Error(`No se pudo aplicar un cambio en ${archivo}`);
  writeFileSync(ruta, despues);
}

// 1. Portada e iconos
const logo = readFileSync(join(aqui, "iconos/simbolo.png")).toString("base64");
writeFileSync(join(base, "index.html"), readFileSync(join(aqui, "inicio.html"), "utf8").replace("/icons/simbolo.png", `data:image/png;base64,${logo}`));
for (const icono of readdirSync(join(aqui, 'iconos'))) {
  copyFileSync(join(aqui, 'iconos', icono), join(base, 'public/icons', icono));
}

// 2. No regenerar la portada original al compilar
cambiar('vite.config.ts', /const outputs = generatePages\(\);[\s\S]*?return outputs\.length;/, 'return 0;');

// 3. Quitar las analíticas del autor original
for (const pagina of ['editor.html', 'history.html']) {
  cambiar(pagina, /<script>(?:(?!<\/script>)[\s\S])*?googletagmanager(?:(?!<\/script>)[\s\S])*?<\/script>/, '');
}

// 4. Nombre e iconos de la app
const manifiesto = JSON.parse(readFileSync(join(base, 'public/manifest.json'), 'utf8'));
Object.assign(manifiesto, {
  name: 'Lío', short_name: 'Lío', lang: 'es',
  description: 'Word, Excel, PowerPoint y PDF en tu dispositivo.',
  background_color: '#f6f8fb', theme_color: '#f6f8fb',
});
writeFileSync(join(base, 'public/manifest.json'), JSON.stringify(manifiesto, null, 2));
cambiar('editor.html', '<title>Document Editor</title>', '<title>Lío</title>');
cambiar('editor.html', /<link rel="icon" type="image\/svg\+xml"[^>]*>/, '');

// 5. Celular: quitar la barra lateral izquierda
cambiar('lib/onlyoffice/viewport.ts', 'compactHeader: true,', 'compactHeader: true,\n    layout: { leftMenu: false },');
cambiar('lib/onlyoffice/guards/chrome.ts', `'  [data-layout-name="rightMenu"] { display: none !important; }',`,
  `'  [data-layout-name="rightMenu"] { display: none !important; }',\n      '  [data-layout-name="leftMenu"] { display: none !important; }',`);

// 6. GitHub Pages no puede avisar que el convertidor viene en brotli.
// Se guarda en gzip y lo descomprime el navegador.
const convertidor = join(base, 'public/sdkjs/common/wasm/x2t/x2t.wasm.br');
writeFileSync(convertidor, gzipSync(brotliDecompressSync(readFileSync(convertidor)), { level: 9 }));
cambiar('public/sdkjs/common/wasm/x2t/x2t_helper.js', 'if (response.ok) return response;',
  "if (response.ok) return new Response(response.body.pipeThrough(new DecompressionStream('gzip')));");

// 7. El botón de volver regresa a la portada de Lío, esté en la raíz o en una subcarpeta
cambiar('lib/onlyoffice-editor.ts', "new URL('/', location.href)", "new URL('./', location.href)");
cambiar('packages/shared/src/document-utils.ts', "// Docker or other deployments use root path\n  return '/';",
  "return new URL('./', window.location.href).pathname;");

console.log('Cambios de Lío aplicados.');
