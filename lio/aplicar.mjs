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
copyFileSync(join(aqui, 'inicio.html'), join(base, 'index.html'));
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
  background_color: '#0d1220', theme_color: '#0d1220',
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

// 8. Fuentes del usuario (se agregan en Ajustes)
// 8a. El catálogo del editor las suma al arrancar.
const catalogo = join(base, 'public/sdkjs/common/AllFonts.js');
writeFileSync(catalogo, readFileSync(catalogo, 'utf8') + `
;(function () {
  var archivos = window["__fonts_files"], familias = window["__fonts_infos"], mias = [];
  window.__lioFuentes = familias.length;
  try { mias = JSON.parse(localStorage.getItem("lio-fuentes")) || []; } catch (e) {}
  // Estilo: 0 normal, 1 negrita, 2 cursiva, 3 ambas. Posición de cada uno en el catálogo:
  var lugar = [1, 5, 3, 7];
  mias.forEach(function (f) {
    var fila = familias.filter(function (x) { return x[0] === f.familia; })[0];
    if (!fila) familias.push(fila = [f.familia, -1, -1, -1, -1, -1, -1, -1, -1]);
    fila[lugar[f.estilo]] = archivos.push(f.archivo) - 1;
    fila[lugar[f.estilo] + 1] = 0;
  });
  // El editor escoge la fuente por su ficha: se agrega una por archivo al final de la lista.
  if (!mias.length) return;
  var datos = atob(window["g_fonts_selection_bin"]);
  function n4(n) { return String.fromCharCode(n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255); }
  function n2(n) { return String.fromCharCode(n & 255, (n >>> 8) & 255); }
  function texto(t) { t = unescape(encodeURIComponent(t)); return n4(t.length) + t; }
  var total = (datos.charCodeAt(0) | (datos.charCodeAt(1) << 8) | (datos.charCodeAt(2) << 16)) + mias.length;
  datos = n4(total) + datos.slice(4);
  mias.forEach(function (f) {
    var ficha = texto(f.familia) + n4(0) + texto(f.archivo) + n4(0) + n4(f.estilo >> 1) + n4(f.estilo & 1) + n4(f.fija) +
      n4(10) + String.fromCharCode.apply(null, f.panose) + f.alfabetos.map(n4).join("") + f.medidas.map(n2).join("") + n2(0);
    datos += n4(ficha.length + 4) + ficha;
  });
  window["g_fonts_selection_bin"] = btoa(datos);
})();
`);
// 8b. Se entregan desde el dispositivo.
cambiar('public/sw.js', '  if (isVendorAsset(event.request)) {', () => `  const mia = /\\/fonts\\/(lio-[a-z0-9]+)$/.exec(url.pathname);
  if (mia) {
    respondWith(
      new Promise((ok, mal) => {
        const abrir = indexedDB.open('lio', 1);
        abrir.onupgradeneeded = () => abrir.result.createObjectStore('fuentes');
        abrir.onerror = () => mal(abrir.error);
        abrir.onsuccess = () => {
          const db = abrir.result;
          const pedido = db.transaction('fuentes').objectStore('fuentes').get(mia[1]);
          pedido.onsuccess = () => { db.close(); ok(new Response(pedido.result || null, { status: pedido.result ? 200 : 404 })); };
          pedido.onerror = () => { db.close(); mal(pedido.error); };
        };
      }),
    );
    return;
  }
  if (isVendorAsset(event.request)) {`);
// 8c. En la lista del editor van primero y con su nombre escrito (las demás usan una imagen).
for (const editor of ['documenteditor', 'spreadsheeteditor', 'presentationeditor']) {
  const app = `public/web-apps/apps/${editor}/main/app.js`;
  cambiar(app, /var (\w)=i\.spriteThumbs\.getImage\(s\);(?=i\.tiles\[(\w)\])/, (_, m, n) =>
    `var ${m};if(i.store.at(${n}).get("imgidx")>=window.__lioFuentes){${m}=document.createElement("span");${m}.textContent=i.store.at(${n}).get("name");${m}.style.cssText="font-size:14px;line-height:20px;margin-left:18px"}else ${m}=i.spriteThumbs.getImage(s);`);
  cambiar(app, /\(t=this\.getCollection\("Common\.Collections\.Fonts"\)\)&&t\.add\((\w)\)/, (_, n) =>
    `(${n}=${n}.filter(function(x){return x.imgidx>=window.__lioFuentes}).concat(${n}.filter(function(x){return!(x.imgidx>=window.__lioFuentes)})),t=this.getCollection("Common.Collections.Fonts"))&&t.add(${n})`);
}

// 9. Regresar siempre a la portada de Lío, no a la raíz del sitio
cambiar('index.ts', /window\.location\.replace\('\/'\)/g, "window.location.replace('./')");
cambiar('history.html', '<a class="brand" href="/">', '<a class="brand" href="./">');

// 10. "Usar sin internet" abre cada editor en un marco oculto de la portada
cambiar('index.ts', 'if (createNewOnLoad && !isEmbedded)', "if (createNewOnLoad && (!isEmbedded || params['preparar'] === '1'))");

// 11. Sin internet, si falta una fuente se usa Arial (062) para que el archivo abra igual
cambiar('public/sw.js', '          return fetch(event.request).then((networkResponse) => {', () =>
  `          const pedido = url.pathname.includes('/fonts/')
            ? fetch(event.request).catch(async (error) => {
                const parecida = await caches.match(new URL('062', event.request.url).href, { cacheName: RUNTIME_CACHE });
                if (!parecida) throw error;
                return new Response(parecida.body, { status: 200 });
              })
            : fetch(event.request);
          return pedido.then((networkResponse) => {`);

// 12. Error de la base: al decidir qué estilos descargar confunde negrita (1) con cursiva (2),
// y las fuentes sin cursiva salían con las letras de la negrita encimadas.
for (const editor of ['word', 'cell', 'slide']) {
  cambiar(`public/sdkjs/${editor}/sdk-all.js`, /(\w)\[1\]&&\(this\.needI=!0\);\s*\w\[2\]&&\(this\.needB=!0\)/,
    (_, w) => `${w}[1]&&(this.needB=!0);${w}[2]&&(this.needI=!0)`);
}

// 13. Las imágenes de la portada también se guardan para usar sin internet
cambiar('public/sw.js', "  './icons/document-maskable-512.png',", "  './icons/document-maskable-512.png',\n  './icons/simbolo.png',\n  './icons/rf.webp',\n  './themes.json',");

// 14. Temas de color propios: parten del tema clásico y cambian solo lo necesario
const css = readFileSync(join(base, 'public/web-apps/apps/documenteditor/main/resources/css/app.css'), 'utf8');
const clasico = Object.fromEntries(
  [.../\.theme-classic-light\{([^}]+)\}/.exec(css)[1].matchAll(/--([\w-]+):([^;]+)/g)].map((x) => [x[1], x[2]]),
);
const APPS = ['document', 'spreadsheet', 'presentation', 'pdf', 'visio'];
const tema = (id, name, color, oscuro, barra, lienzo, extra = {}) => ({
  id: `theme-lio-${id}`, name, type: 'light',
  colors: {
    ...clasico,
    ...Object.fromEntries(APPS.flatMap((a) => [
      [`toolbar-header-${a}`, color],
      [`text-toolbar-header-on-background-${a}`, oscuro],
      [`highlight-toolbar-tab-underline-${a}`, color],
    ])),
    'background-accent-button': color, 'background-primary-dialog-button': color,
    'highlight-primary-dialog-button-hover': oscuro, 'highlight-button-pressed': color, 'highlight-button-pressed-hover': oscuro,
    'border-control-focus': color, 'border-preview-select': color, 'text-link': oscuro, 'text-link-hover': oscuro,
    'background-toolbar': barra, 'background-toolbar-additional': barra, 'canvas-background': lienzo,
    ...extra,
  },
});
writeFileSync(join(base, 'public/themes.json'), JSON.stringify({ themes: [
  tema('azul', 'Azul Lío', '#2c69dc', '#1c4ba6', '#eff4fd', '#d9e4f7'),
  tema('violeta', 'Violeta / Índigo', '#7437e6', '#5320b3', '#f5f0fe', '#e4daf8'),
  tema('verde', 'Verde Bosque', '#0a7a55', '#06573c', '#ecf7f2', '#d2e9df'),
  tema('naranja', 'Naranja Coral', '#c24d0b', '#8f3606', '#fdf3ec', '#f3dfd1'),
  tema('rojo', 'Rojo Ladrillo', '#c92626', '#961818', '#fdf1f1', '#f3dada'),
  tema('sepia', 'Sepia / Lectura', '#6b4632', '#4a2f21', '#f6ebdc', '#e8d8c1', {
    'background-normal': '#fdf7ee', 'text-normal': '#38261c', 'icon-normal': '#4a3527', 'border-toolbar': '#dcc9b0', 'border-divider': '#dcc9b0', 'border-regular-control': '#d3bfa5',
    'highlight-button-hover': '#e9d9c3', 'canvas-content-background': '#fbf3e6', 'canvas-ruler-background': '#fbf3e6', 'canvas-ruler-margins-background': '#e0cfb8', 'canvas-cell-title-background': '#f3e6d3', 'canvas-page-border': '#d3bfa5',
  }),
] }));

// 15. Recibir archivos de otras aplicaciones: "Compartir" en Android y "Abrir con" en computadora
const TIPOS = {
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
  'application/msword': ['.doc'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.ms-powerpoint': ['.ppt'],
  'application/pdf': ['.pdf'],
  'text/csv': ['.csv'],
};
Object.assign(manifiesto, {
  share_target: {
    action: './compartir', method: 'POST', enctype: 'multipart/form-data',
    params: { files: [{ name: 'archivo', accept: Object.entries(TIPOS).flatMap(([tipo, ext]) => [tipo, ...ext]) }] },
  },
  file_handlers: [{ action: './?abrir=1', accept: TIPOS }],
  launch_handler: { client_mode: 'navigate-new' },
});
writeFileSync(join(base, 'public/manifest.json'), JSON.stringify(manifiesto, null, 2));
cambiar('public/sw.js', "self.addEventListener('fetch', (event) => {", () => `// Lío: archivo que llega desde "Compartir". Se deja donde lo busca el editor (lib/pending-open.ts).
const TIPOS_LIO = ${JSON.stringify(Object.fromEntries(Object.entries(TIPOS).map(([t, e]) => [t, e[0]])))};
async function recibirCompartido(request) {
  const portada = self.registration.scope;
  try {
    const archivo = (await request.formData()).get('archivo');
    if (!archivo || !archivo.size) throw new Error('vacio');
    let nombre = archivo.name || 'Documento';
    if (!/\\.(docx?|xlsx?|pptx?|pdf|csv)$/i.test(nombre)) {
      if (!TIPOS_LIO[archivo.type]) throw new Error('tipo');
      nombre += TIPOS_LIO[archivo.type];
    }
    const bytes = new Uint8Array(await archivo.arrayBuffer());
    await new Promise((ok, mal) => {
      const abrir = indexedDB.open('document-handoff', 1);
      abrir.onupgradeneeded = () => abrir.result.createObjectStore('files');
      abrir.onerror = () => mal(abrir.error);
      abrir.onsuccess = () => {
        const db = abrir.result;
        const t = db.transaction('files', 'readwrite');
        t.objectStore('files').put({ name: nombre, type: archivo.type, lastModified: Date.now(), bytes }, 'pending');
        t.oncomplete = () => { db.close(); ok(); };
        t.onerror = t.onabort = () => { db.close(); mal(t.error); };
      };
    });
    return Response.redirect(new URL('editor?locale=es&open=local', portada).href, 303);
  } catch {
    return Response.redirect(new URL('?abrir=error', portada).href, 303);
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method === 'POST' && event.request.url === new URL('compartir', self.registration.scope).href) {
    event.respondWith(recibirCompartido(event.request));
    return;
  }`);

console.log('Cambios de Lío aplicados.');
