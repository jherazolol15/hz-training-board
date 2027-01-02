/* HZ Training Board – nube de la app: el progreso se guarda en una hoja de Google del propio entrenador (código en data/nube.txt).
   Solo en la app; en Claude el guardado lo hace la cuenta. El enlace y la clave viven en el dispositivo, nunca en el repositorio. */
{
  const { S, h, $, lsGet, lsSet } = window.HZ;
  const KEYS = ['P', 'pizarras', 'tareas', 'rivales', 'abpMias', 'sesiones', 'semanas', 'modelo', 'nombre', 'cat', 'year', 'dias'];
  const enApp = () => !(window.claude && window.claude.use);
  const URLOK = /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
  const esO = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const txt = x => Array.isArray(x) ? '[' + x.map(txt).join() + ']' : esO(x) ? '{' + Object.keys(x).sort().filter(k => x[k] !== undefined).map(k => JSON.stringify(k) + ':' + txt(x[k])).join() + '}' : JSON.stringify(x === undefined ? null : x);
  const ig = (a, b) => (a === undefined || b === undefined) ? a === b : txt(a) === txt(b);

  /* ---------- unir: base = lo último sincronizado, a = este dispositivo, b = la nube ---------- */
  const fecha = x => esO(x) ? (+x.t || +x.due || 0) : 0;
  const ident = x => esO(x) ? x.id || x.k || x.t : undefined;
  const esLista = x => Array.isArray(x) && x.every(i => ident(i) != null);
  function unir(base, a, b, hondo, clave) {
    if (ig(a, b)) return a;
    if (ig(a, base)) return b;
    if (ig(b, base)) return a;
    if (a === undefined) return b; // borrado en un lado y cambiado en el otro: se conserva
    if (b === undefined) return a;
    if (hondo && clave !== 'item' && esLista(a) && esLista(b)) {
      const m = l => new Map((esLista(l) ? l : []).map(x => [String(ident(x)), x])), A = m(a), B = m(b), Z = m(base);
      const o = [...new Set([...A.keys(), ...B.keys()])].map(k => unir(Z.get(k), A.get(k), B.get(k), 0, 'item')).filter(x => x !== undefined);
      return o.every(x => x.t) ? o.sort((x, y) => y.t - x.t) : o;
    }
    if (hondo && esO(a) && esO(b)) {
      const z = esO(base) ? base : {}, o = {}, nuevo = fecha(b) > fecha(a);
      new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { const v = (k === 'nivel' || k === 'n') && +a[k] && +b[k] && !ig(a[k], z[k]) && !ig(b[k], z[k]) ? Math.max(a[k], b[k]) : nuevo ? unir(z[k], b[k], a[k], hondo - 1, clave === 'notas' ? 'nota' : k) : unir(z[k], a[k], b[k], hondo - 1, clave === 'notas' ? 'nota' : k); if (v !== undefined) o[k] = v; });
      return o;
    }
    if (clave === 'nota' && typeof a === 'string' && typeof b === 'string' && a.trim() && b.trim()) return (a.includes(b) ? a : b.includes(a) ? b : a + '\n\n' + b).slice(0, 2000);
    if (a === '') return b;
    return fecha(b) > fecha(a) ? b : a;
  }
  const HONDO = { P: 5, sesiones: 1, semanas: 1, pizarras: 1, tareas: 1, rivales: 1, abpMias: 1 };
  const unirTodo = (base, a, b) => { const o = {}; KEYS.forEach(k => { const v = unir((base || {})[k], a[k], b[k], HONDO[k] || 0, k); if (v !== undefined) o[k] = v; }); return o; };

  const local = () => { const o = {}; KEYS.forEach(k => { const v = lsGet(k, undefined); if (v !== undefined && v !== null) o[k] = v; }); return o; };
  // si el dispositivo no tiene espacio, falla en voz alta: así nunca se confunde con un borrado
  const ponerLocal = (o, antes) => {
    let cambio = false;
    KEYS.forEach(k => { if (ig(o[k], antes[k])) return; cambio = true; if (o[k] === undefined) localStorage.removeItem('hz:' + k); else localStorage.setItem('hz:' + k, JSON.stringify(o[k])); });
    if (cambio) { S.P = Object.assign({ lecciones: {}, fallos: [], notas: {} }, o.P || {}); if (typeof o.cat === 'string' && o.cat !== S.cat) { S.cat = o.cat; const c = $('#cat'); if (c) c.value = o.cat; } }
    return cambio;
  };

  /* ---------- sincronizar ---------- */
  const cfg = () => { const c = lsGet('nube', null); return c && URLOK.test(c.url || '') && c.clave ? c : null; };
  let est = { k: 'espera' }, yendo = null, otra = false, tmr = null;
  const pone = (k, d) => { est = { k, d }; document.querySelectorAll('.nu-est').forEach(pintaEst); };
  const fallo = (k, d) => Object.assign(new Error(k), { k, d });
  async function pide(c, cuerpo) {
    const ab = new AbortController(), t = setTimeout(() => ab.abort(), 40000); let r;
    // texto plano: Google no responde la consulta previa que exige el JSON entre sitios
    try { r = await fetch(c.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...cuerpo, clave: c.clave }), signal: ab.signal }); r = await r.json(); }
    catch { throw fallo(navigator.onLine === false ? 'sinred' : 'acceso'); } finally { clearTimeout(t); }
    if (!r || !r.ok && !r.conflicto) throw fallo(r && r.error === 'clave' ? 'clave' : 'servidor', r && r.detalle);
    return r;
  }
  async function vuelta() {
    const c = cfg(); if (!c) return false;
    let r = await pide(c, { accion: 'leer' }), cambio = false;
    for (let i = 0; i < 5; i++) {
      const g = lsGet('nubeBase', null), nube = esO(r.datos) ? r.datos : {};
      // una hoja vacía o devuelta a una versión anterior no borra nada: se une todo de nuevo
      const base = g && g.url === c.url && r.v && g.v <= r.v ? g.datos : {};
      const a = local(), u = unirTodo(base, a, nube);
      if (ponerLocal(u, a)) cambio = true;
      let v = r.v;
      if (!r.v || !ig(u, nube)) { const w = await pide(c, { accion: 'guardar', v: r.v, datos: u }); if (w.conflicto) { r = w; continue; } v = w.v; }
      if (!cfg() || cfg().url !== c.url) return cambio; // se desconectó a mitad de camino
      lsSet('nubeBase', { url: c.url, v, datos: u }); lsSet('nube', { ...c, hoja: /^https:\/\/docs\.google\.com\//.test(r.hoja || '') ? r.hoja : '', t: Date.now() });
      if (!ig(local(), u)) otra = true;
      return cambio;
    }
    throw fallo('servidor');
  }
  function sync() {
    if (!enApp() || !cfg()) return Promise.resolve(false);
    if (yendo) { otra = true; return yendo; }
    clearTimeout(tmr); pone('va');
    yendo = vuelta().then(c => { pone('ok'); if (c) refresca(); return true; }, e => { pone(e.k || 'servidor', e.d); if (!['clave'].includes(e.k)) { clearTimeout(tmr); tmr = setTimeout(sync, 60000); } return false; }).finally(() => { yendo = null; if (otra) { otra = false; if (est.k === 'ok') pronto(); } });
    return yendo;
  }
  const pronto = () => { clearTimeout(tmr); tmr = setTimeout(sync, 2500); };
  // solo se repinta donde no se pierde nada de lo que se está escribiendo
  function refresca() { const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; if (/^#?(inicio|academia|perfil|ruta)?$/.test(location.hash)) { const y = scrollY; window.HZ.route(); requestAnimationFrame(() => scrollTo(0, y)); } }

  /* ---------- pantalla ---------- */
  const MSG = { espera: 'Conectada.', va: 'Guardando…', sinred: 'Sin conexión. Tu avance está en este dispositivo y subirá solo cuando vuelva internet.', acceso: 'No se pudo llegar a tu hoja. Revisa internet y que la implementación diga «Cualquier persona» en quién tiene acceso.', clave: 'La clave no coincide con la del código que pegaste en Google. Desconecta y vuelve a conectar.', servidor: 'Google respondió con un error. Se intentará de nuevo en un minuto.' };
  function pintaEst(el) { const c = cfg(); el.className = 'nu-est ' + (est.k === 'ok' || est.k === 'espera' ? 'ok' : est.k === 'va' ? '' : 'mal'); el.innerHTML = est.k === 'ok' && c && c.t ? `<span>Guardado en tu Google Drive</span> · <span data-no-tr>${h(new Date(c.t).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))}</span>` : `<span>${MSG[est.k] || MSG.servidor}</span>`; }
  const clave = () => { const k = lsGet('nubeClave', ''); if (k) return k; const n = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join(''); lsSet('nubeClave', n); return n; };
  const b64 = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const copia = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };
  const conecta = (url, k) => { lsSet('nube', { url, clave: k }); try { localStorage.removeItem('hz:nubeBase'); } catch { } return sync(); };

  function tarjeta(el) {
    if (!el) return;
    const c = cfg();
    if (c) {
      el.innerHTML = `<h2>Mi nube</h2><div class="card"><p class="nu-est" role="status"></p><p>Lo que estudias, tus sesiones, pizarras, tareas, rivales y balón parado se guardan solos en una hoja de tu Google Drive.</p><div class="row"><button class="btn" data-n="ya">Guardar ahora</button><button class="btn ghost" data-n="otro">Conectar otro dispositivo</button>${c.hoja ? `<a class="btn ghost" href="${h(c.hoja)}" target="_blank" rel="noopener">Ver la hoja</a>` : ''}<button class="btn ghost" data-n="no">Desconectar</button></div><p class="muted nu-msg" role="status"></p></div>`;
      pintaEst($('.nu-est', el)); const msg = t => $('.nu-msg', el).textContent = t;
      $('[data-n=ya]', el).onclick = () => sync();
      $('[data-n=otro]', el).onclick = async () => { const l = location.href.split('#')[0] + '#perfil/conectar/' + b64(JSON.stringify([c.url, c.clave])); if (await copia(l)) msg('Enlace copiado. Ábrelo en el otro dispositivo. Es como tu llave: mándatelo solo a ti.'); else prompt('Copia este enlace y ábrelo en el otro dispositivo:', l); };
      let seguro = false; $('[data-n=no]', el).onclick = () => { if (!seguro) { seguro = true; msg('Este dispositivo dejará de guardar en la nube; lo guardado no se borra. Toca otra vez para confirmar.'); return; } clearTimeout(tmr); ['nube', 'nubeBase'].forEach(k => localStorage.removeItem('hz:' + k)); tarjeta(el); };
      return;
    }
    el.innerHTML = `<h2>Mi nube</h2><div class="card"><p>Ahora tu avance está solo en este dispositivo. Conéctalo una vez a tu Google Drive y se guardará solo. Es más cómodo hacerlo en un computador.</p>
      <ol class="nu-pasos"><li><button class="btn" data-n="cod">Copiar el código</button></li><li><span>Abre</span> <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">un proyecto nuevo de Google Apps Script</a><span>, borra lo que trae, pega el código y guarda.</span></li><li>Toca «Implementar», «Nueva implementación» y elige el tipo «Aplicación web». En «Ejecutar como» deja «Yo» y en «Quién tiene acceso» elige «Cualquier persona».</li><li>Toca «Implementar» y autoriza con tu cuenta. Google avisa que no verificó la app: es tu propio código. Entra por «Configuración avanzada» y continúa.</li><li><label for="nuU">Copia la URL de la aplicación web y pégala aquí</label><div class="row"><input id="nuU" inputmode="url" autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec" data-no-tr><button class="btn" data-n="con">Conectar</button></div></li></ol><p class="muted nu-msg" role="status"></p></div>`;
    const msg = t => $('.nu-msg', el).textContent = t;
    $('[data-n=cod]', el).onclick = async () => { let t = ''; try { const r = await fetch('data/nube.txt'); if (r.ok) t = (await r.text()).replace('__CLAVE__', clave()); } catch { } msg(t && await copia(t) ? 'Código copiado, con tu clave adentro. No lo compartas.' : 'No se pudo copiar el código. Revisa la conexión e inténtalo de nuevo.'); };
    $('[data-n=con]', el).onclick = async e => {
      const u = $('#nuU', el).value.trim(); if (!URLOK.test(u)) { msg('Ese no es el enlace. Debe empezar por https://script.google.com y terminar en /exec.'); return; }
      const b = e.currentTarget; b.disabled = true; msg('Conectando…');
      if (await conecta(u, clave())) { if (el.isConnected) tarjeta(el); return; }
      const k = est.k; ['nube', 'nubeBase'].forEach(x => localStorage.removeItem('hz:' + x)); clearTimeout(tmr); b.disabled = false; msg(k === 'clave' ? 'La clave no coincide: copia el código otra vez con el botón, pégalo completo y crea una implementación nueva.' : MSG[k] || MSG.servidor);
    };
  }
  // enlace para otro dispositivo: se pregunta antes, porque decide a qué hoja van los datos
  function porEnlace() {
    const x = location.hash.match(/^#perfil\/conectar\/([\w-]+)$/); if (!x || !enApp()) return;
    history.replaceState(null, '', '#perfil');
    let c = null; try { c = JSON.parse(atob(x[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { }
    if (!Array.isArray(c) || !URLOK.test(c[0]) || !/^[0-9a-f]{48}$/.test(c[1])) { alert('Ese enlace está incompleto. Cópialo de nuevo desde Mi perfil.'); return; }
    if (!confirm('¿Conectar este dispositivo a tu nube de HZ Training Board? Acepta solo si tú mismo creaste el enlace.')) return;
    lsSet('nubeClave', c[1]); conecta(c[0], c[1]).then(() => { if (/^#perfil/.test(location.hash)) window.HZ.route(); });
  }

  window.HZN = { KEYS, tarjeta, sync, unirTodo, local, ponerLocal, on: () => enApp() && !!cfg() };
  if (enApp()) {
    porEnlace(); window.addEventListener('hashchange', porEnlace);
    window.addEventListener('hz:guardado', e => { if (KEYS.includes(e.detail) && cfg()) pronto(); });
    window.addEventListener('online', sync);
    document.addEventListener('visibilitychange', () => { const c = cfg(); if (!c) return; const g = lsGet('nubeBase', null); if (document.hidden ? !g || !ig(local(), g.datos) : Date.now() - (c.t || 0) > 60000) sync(); });
    window.addEventListener('load', () => setTimeout(sync, 800));
  }
}
