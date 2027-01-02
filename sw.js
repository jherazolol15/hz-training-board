/* HZ Training Board – service worker: funciona sin conexión */
const V = 'hz-c4da3548df';
const CORE = ["./", "css/app.css", "data/abp.json", "data/categorias.json", "data/consejos.json", "data/contexto.json", "data/enfrentar.json", "data/formaciones.json", "data/lecciones_def.json", "data/lecciones_es.json", "data/lecciones_of.json", "data/lecciones_tr.json", "data/movimientos.json", "data/nube.txt", "data/puestos.json", "data/recursos.json", "data/ruta.json", "data/x/i01-investigacion.json", "data/x/i02-investigacion.json", "data/x/i03-investigacion.json", "data/x/i04-investigacion.json", "data/x/i05-investigacion.json", "data/x/index.json", "data/x/l01-recursos.json", "data/x/l02-masterclass.json", "data/x/l03-masterclass.json", "data/x/l04-cruces.json", "data/x/l05-cruces.json", "data/x/l06-errores.json", "data/x/l07-errores.json", "data/x/l08-errores.json", "data/x/l09-errores.json", "data/x/l10-roles.json", "data/x/l11-preguntas.json", "data/x/l12-preguntas.json", "data/x/v01-videos.json", "data/x/v02-videos.json", "data/x/v03-videos.json", "data/x/v04-videos.json", "data/zonas.json", "i18n/en/datos.json", "i18n/en/ui.json", "img/apple-touch-icon.png", "img/favicon-32.png", "img/favicon.svg", "img/header-mark.txt", "img/hz-logo.svg", "img/icon-192.png", "img/icon-512.png", "img/maskable-512.png", "index.html", "js/app.js", "js/board.js", "js/buscar.js", "js/enfrentar.js", "js/estudio.js", "js/extras.js", "js/idioma.js", "js/nube.js", "js/perfil.js", "js/present.js", "js/puestos.js", "js/sesiones.js", "js/views.js", "js/views2.js", "manifest.webmanifest"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k.startsWith('hz-')).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // copia guardada al instante; se actualiza en segundo plano
    e.respondWith(caches.open(V).then(c => c.match(r, { ignoreSearch: true }).then(hit => {
      const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit || (r.mode === 'navigate' ? c.match('./') : undefined));
      return hit || net;
    })));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(V + '-f').then(c => c.match(r).then(hit => hit || fetch(r).then(res => { c.put(r, res.clone()); return res; }))));
  }
});
