/* HZ Training Board – planificador de sesiones: semana de lunes a viernes, sesión de 90 min, hoja para imprimir y modo «En cancha» */
{
  const { D, S, V, h, $, $$, lsGet, lsSet, boardIn, catName, lid2hash, MOM } = window.HZ;
  const APP_URL = 'https://jherazolol15.github.io/hz-training-board/';
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  /* ---------- fechas (siempre en hora local) ---------- */
  const p2 = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const deIso = s => { const [a, b, c] = String(s).split('-').map(Number); return new Date(a, b - 1, c, 12); };
  const mas = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); };
  const lunesDe = s => mas(s, -((deIso(s).getDay() + 6) % 7));
  const esIso = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(deIso(s)) === s;
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const largo = s => cap(deIso(s).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }));
  const corto = s => deIso(s).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  const lunesInicial = () => { const hoy = iso(new Date()), d = new Date().getDay(); return d === 6 || d === 0 ? mas(lunesDe(hoy), 7) : lunesDe(hoy); };

  /* ---------- semana ---------- */
  const DIA = {
    rec: { n: 'Recuperación', carga: 'baja', est: 'ag', t: 'Quien jugó recupera con carga suave; quien jugó poco completa el trabajo. Buen día para corregir lo que dejó el partido.', tam: [], cg: ['baja', 'media'] },
    sub: { n: 'Por sectores', carga: 'media', est: 'gag', t: 'Trabajo por líneas o por zonas del campo, sin buscar el esfuerzo máximo.', tam: ['S'], cg: ['media', 'baja'] },
    ten: { n: 'Tensión', carga: 'alta', est: 'ssg', t: 'Espacios reducidos, duelos, frenadas y cambios de dirección. Series cortas con buena pausa.', tam: ['R'], cg: ['alta', 'media'] },
    dur: { n: 'Duración', carga: 'alta', est: 'gag', t: 'Espacios amplios y muchos jugadores: los principios del equipo completo.', tam: ['A', 'S'], cg: ['alta', 'media'] },
    vel: { n: 'Velocidad', carga: 'media', est: 'gag', t: 'Acciones cortas a máxima velocidad con pausas completas, finalización y balón parado.', tam: ['R', 'S'], cg: ['media', 'baja'] },
    act: { n: 'Activación', carga: 'baja', est: 'ag', t: 'Poco volumen: reacción, balón parado y repaso del plan de partido. Que terminen frescos.', tam: ['B', 'S'], cg: ['baja', 'media'] },
    par: { n: 'Partido', carga: 'alta', est: 'ag', t: 'Hoy se juega. La carga del día es el partido.', tam: ['B'], cg: ['baja', 'media'] }
  };
  const SEMANA = { sab: ['rec', 'ten', 'dur', 'vel', 'act'], dom: ['rec', 'sub', 'ten', 'dur', 'vel'], no: ['sub', 'ten', 'dur', 'vel', 'sub'] };
  const PART = { sab: 'Sábado', dom: 'Domingo', no: 'Sin partido' };
  const CARGA = { alta: 'Carga alta', media: 'Carga media', baja: 'Carga baja' };
  const ENTRE = { 0: 'No', 1: 'Martes', 2: 'Miércoles', 3: 'Jueves' }; // partido entre semana (índice del día; 0 = no hay)
  const entreOk = x => ENTRE[x] ? +x : 0, dia = f => (deIso(f).getDay() + 6) % 7, finde = p => p === 'sab' ? 5 : p === 'dom' ? 6 : null;
  const faltan = (fecha, partido, entre) => { const i = dia(fecha), e = finde(partido); return entre && i <= entre ? entre - i : e == null ? null : e - i; };
  const faltaTxt = n => n == null ? 'Sin más partidos esta semana' : n <= 0 ? 'Día de partido' : n === 1 ? 'Falta 1 día para el partido' : `Faltan ${n} días para el partido`;
  // con dos partidos la semana se vuelve recuperar y preparar: no hay días de tensión ni de duración antes del segundo
  const tipoDia = (fecha, partido, entre) => {
    const i = dia(fecha), e = finde(partido);
    if (!entre || i > 4) return (SEMANA[partido] || SEMANA.sab)[i] || 'act';
    if (i === entre) return 'par';
    if (i === 0 || i === entre + 1) return 'rec';
    if (i === entre - 1) return 'act';
    if (i < entre) return 'sub';
    if (e == null) return i === entre + 2 ? 'ten' : 'dur';
    return e - i === 1 ? 'act' : e - i === 2 ? 'vel' : 'sub';
  };

  /* ---------- partes de la sesión (estructura de Juan) ---------- */
  const PARTES = { cal: 'Entrada en calor', pri: 'Trabajo principal', lib: 'Juego libre', cie: 'Cierre' };
  const EST = {
    gag: { n: 'Global – analítico – global', b: [['Global', 10], ['Analítico', 10], ['Global', 20]] },
    ag: { n: 'Analítico – global', b: [['Analítico', 15], ['Global', 25]] },
    ssg: { n: 'Juegos reducidos (small sided games)', b: [['Juego reducido', 20], ['Juego reducido', 20]] }
  };
  const TIPOS = ['Global', 'Analítico', 'Juego reducido'];
  const TIPOT = { 'Global': 'el juego completo o casi completo', 'Analítico': 'una parte del juego, aislada', 'Juego reducido': 'pocos jugadores en poco espacio' };
  const IDEAS = {
    cal: ['Movilidad y activación con balón por parejas', 'FIFA 11+ (completo: unos 20 minutos)', 'Rondos 5 contra 2 con cambio al perder', 'Juego de persecución y cambios de dirección', 'Rueda de pases con orientación del cuerpo'],
    lib: ['Partido libre, sin correcciones del entrenador', 'Torneo corto de cuatro equipos', '1 contra 1 y 2 contra 2 a elección', 'Partido con capitanes que arman los equipos'],
    cie: ['Vuelta a la calma y movilidad suave', 'Charla corta: qué salió bien y qué mejoramos', 'Dos preguntas al grupo sobre el tema del día', 'Penales y despedida', 'Recoger el material entre todos']
  };
  /* dos grupos (Juan, 29/12/2026): tras un partido separa a los que jugaron más de los que jugaron poco para nivelar cargas */
  const GR = { A: 'Jugaron más', B: 'Jugaron poco' };
  const IDEAS_A = ['Movilidad, trote suave y estiramientos', 'Rondo suave, sin presión fuerte', 'Fútbol-tenis por parejas o tríos', 'Técnica por parejas sin oposición', 'Trabajo suave en el gimnasio: movilidad y bandas'];
  const ideasDe = b => b.g === 'A' ? IDEAS_A : IDEAS[b.p];
  const jugDe = (s, b) => { const a = Math.min(+s.ga || 0, +s.jug || 0); return !s.dos || !b.g ? +s.jug || 0 : b.g === 'A' ? a : (+s.jug || 0) - a; };
  const bloque = (p, min, g, x) => ({ p, min, nombre: '', nota: '', ref: null, ...(g ? { g } : {}), ...x });
  // en cada parte: primero los que jugaron más, luego los que jugaron poco y al final lo que hacen juntos
  const ordena = s => { const P = Object.keys(PARTES), G = b => b.g === 'A' ? 0 : b.g === 'B' ? 1 : 2; s.bloques = s.bloques.map((b, i) => [b, i]).sort((x, y) => P.indexOf(x[0].p) - P.indexOf(y[0].p) || G(x[0]) - G(y[0]) || x[1] - y[1]).map(x => x[0]); };
  const separar = s => { const min = p => s.bloques.filter(b => b.p === p && b.g === 'B').reduce((a, b) => a + (+b.min || 0), 0); s.dos = true; if (!s.ga) s.ga = Math.min(14, Math.ceil((+s.jug || 0) * .6)); s.bloques.forEach(b => { if (b.p === 'pri' || b.p === 'lib') b.g = 'B'; }); if (min('pri')) s.bloques.push(bloque('pri', min('pri'), 'A', { tipo: 'Analítico' })); if (min('lib')) s.bloques.push(bloque('lib', min('lib'), 'A')); ordena(s); return s; };
  const juntar = s => { s.dos = false; s.bloques = s.bloques.filter(b => b.g !== 'A'); s.bloques.forEach(b => { delete b.g; }); return s; };
  const estructura = e => EST[e].b.map(([t, min]) => ({ p: 'pri', tipo: t, min, nombre: '', nota: '', ref: null }));
  const nuevaSesion = (fecha, cat, partido, entre) => {
    const rec = tipoDia(fecha, partido, entre) === 'rec', e = rec ? 'ssg' : DIA[tipoDia(fecha, partido, entre)].est;
    const s = { id: fecha + '_' + cat, fecha, cat, partido, entre, hora: lsGet('sesHora', ''), jug: lsGet('sesJug', 25), total: 90, objetivo: '', est: e, extra: '', notas: '',
      bloques: [{ p: 'cal', min: 15, nombre: '', nota: '', ref: null }, ...estructura(e), { p: 'lib', min: 25, nombre: '', nota: '', ref: null }, { p: 'cie', min: 10, nombre: '', nota: '', ref: null }], reg: {} };
    return rec ? separar(s) : s;
  };
  // orden fijo de las partes; dentro de cada una se respeta el orden del entrenador
  const nombrePrincipal = b => (b.p === 'pri' ? b.tipo || 'Trabajo principal' : PARTES[b.p]) + (b.g ? ' · ' + GR[b.g] : '');
  // los bloques seguidos con grupo corren al mismo tiempo; cada grupo lleva su propia cuenta
  function linea(s) {
    let t = 0, tr = null; const pos = [], tramos = [];
    s.bloques.forEach((b, i) => { const m = +b.min || 0; if (s.dos && b.g) { if (!tr) { tr = { a: t, A: 0, B: 0, idx: [] }; tramos.push(tr); } pos.push([tr.a + tr[b.g], tr.a + tr[b.g] + m]); tr[b.g] += m; tr.idx.push(i); t = tr.a + Math.max(tr.A, tr.B); } else { tr = null; pos.push([t, t + m]); t += m; tramos.push({ idx: [i], min: m }); } });
    return { pos, tramos, total: t };
  }
  const suma = s => linea(s).total;
  const minDe = (s, g) => s.bloques.filter(b => !b.g || b.g === g).reduce((a, b) => a + (+b.min || 0), 0);
  const horario = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s.hora || ''), b0 = m ? +m[1] * 60 + +m[2] : null; const f = x => b0 == null ? x + "'" : `${Math.floor((b0 + x) / 60) % 24}:${p2((b0 + x) % 60)}`; return linea(s).pos.map(([a, b]) => f(a) + ' – ' + f(b)); };
  // esfuerzo de la sesión: promedio de los dos grupos si se anotaron ambos
  const rpeDe = s => { const a = +((s.reg || {}).rpe) || 0, b = +((s.reg || {}).rpeB) || 0; return s.dos && b ? (a ? (a + b) / 2 : b) : a; };

  /* ---------- catálogo de ejercicios ----------
     tamaño (R reducido, S por sectores, A amplio, B balón parado) y jugadores que ocupa un grupo, porteros incluidos */
  const LEC = { m1: 'R8', m2: 'S17', m3: 'S12', '1.1': 'R12', '1.2': 'S13', '1.3': 'S14', '1.4': 'S10', '1.5': 'A20', '1.6': 'A17', '1.7': 'S14', '1.8': 'S15', '1.9': 'S14', '1.10': 'R10', '1.11': 'S7', '1.12': 'A19', '1.13': 'S11', '1.14': 'R14', '1.15': 'S14', '2.1': 'A18', '2.2': 'R12', '2.3': 'R7', '2.4': 'R7', '2.5': 'A20', '3.1': 'S12', '3.2': 'A19', '3.3': 'S17', '3.4': 'A17', '3.5': 'R10', '3.6': 'S12', '3.7': 'S9', '4.1': 'R11', '4.2': 'R7', '4.3': 'R11', '5.1': 'B16', '5.2': 'B18', '5.3': 'B13', '5.4': 'B11', '5.5': 'B0', '5.6': 'B18', e1: 'A20', e2: 'A20', e3: 'A18', t1: 'R7', t2: 'R11', t3: 'R10', t4: 'A16', t5: 'S11' };
  const PUE = { 1: 'S11', 2: 'S15', 3: 'S15', 4: 'R10', 5: 'R10', 6: 'S11', 7: 'S13', 8: 'S14', 9: 'S14', 10: 'S13', 11: 'S13' };
  const TAM = { R: 'Reducidos', S: 'Por sectores', A: 'Amplios', B: 'Balón parado' };
  const campoDe = e => { const s = e.espacio, f = e.frame; if (!Array.isArray(s) || !f) return null; const q = (f.eq || []).concat(f.rv || [], f.material || []); return q.length && Math.max(...q.map(x => +x.x || 0)) <= s[0] + 2 && Math.max(...q.map(x => +x.y || 0)) <= s[1] + 2 ? { w: s[0], h: s[1] } : null; };
  const deEj = (e, x) => Object.assign({ nombre: e.nombre, objetivo: e.objetivo, jugadores: e.jugadores, espacio: Array.isArray(e.espacio) ? e.espacio.join(' × ') + ' m' : '', duracion: e.duracion, reglas: e.reglas || [], puntuacion: e.puntuacion, progresiones: e.progresiones || [], regresiones: e.regresiones || [], material: e.material || [], carga: e.carga || '', frames: e.frame ? [e.frame] : [], campo: campoDe(e) }, x);
  let mias = { tareas: [], pizarras: [] };
  const lineas = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
  function catalogo() {
    const out = [];
    D.lecciones.forEach(l => { const e = l.ejercicio; if (!e || !e.nombre) return; const c = LEC[l.id] || 'S0'; out.push(deEj(e, { k: 'l', id: l.id, tam: c[0], n: +c.slice(1), tema: MOM[l.momento] || '', mom: l.momento, de: l.titulo, href: '#' + lid2hash(l.id), noCat: Object.keys(l.categorias || {}).filter(x => String(l.categorias[x]).trim() === '—') })); });
    ((D.puestos && D.puestos.puestos) || []).forEach(p => { const e = p.ejercicio; if (!e) return; const c = PUE[p.id] || 'S0'; out.push(deEj(e, { k: 'p', id: String(p.id), tam: c[0], n: +c.slice(1), tema: 'Por puesto', mom: 'puesto', de: p.nombre + ' (' + p.id + ')', href: '#puesto/' + p.id, noCat: [] })); });
    (D.abp || []).forEach(a => out.push({ k: 'a', id: a.id, tam: 'B', n: 0, mom: 'bp', tema: a.tipo === 'def' ? 'Balón parado defensivo' : 'Balón parado ofensivo', nombre: a.nombre, objetivo: a.resumen, reglas: (a.roles || []).map(r => `${r.r}: ${r.tarea}`), rolesABP: true, senal: a.senal, progresiones: [], regresiones: [], material: [], carga: 'baja', frames: a.frames || [], campo: null, zoom: 'area', de: 'ABP', href: '#abp/' + a.id, noCat: [] }));
    mias.tareas.forEach(t => out.push({ k: 't', id: t.id, tam: '', n: 0, mom: 'mias', tema: 'Tarea del laboratorio', nombre: t.nombre, objetivo: t.objetivo, jugadores: t.jugadores, espacio: t.largo ? `${t.largo} × ${t.ancho} m` : '', duracion: t.series ? `${t.series} × ${t.dur}' / ${t.pausa}' rec.` : '', reglas: lineas(t.reglas), puntuacion: t.puntuacion, progresiones: lineas(t.progresion), regresiones: lineas(t.regresion), material: String(t.material || '').split(',').map(x => x.trim()).filter(Boolean), carga: '', frames: [], campo: null, de: 'Laboratorio', href: '#laboratorio', noCat: [] }));
    mias.pizarras.forEach(p => out.push({ k: 'z', id: p.id, tam: '', n: 0, mom: 'mias', tema: 'Pizarra guardada', nombre: p.titulo || 'Pizarra', objetivo: ((p.frames || [])[0] || {}).texto || '', reglas: [], progresiones: [], regresiones: [], material: [], carga: '', frames: p.frames || [], campo: p.campo || null, de: 'Pizarra', href: '#pizarra', noCat: [] }));
    return out;
  }
  // una tarea propia viaja copiada dentro de la sesión; lo demás se busca por su id
  const resolver = ref => { if (!ref) return null; const e = catalogo().find(x => x.k === ref.k && x.id === ref.id); return e || (ref.copia ? Object.assign({ reglas: [], progresiones: [], regresiones: [], material: [], frames: [] }, ref.copia, { k: ref.k, id: ref.id }) : null); };
  const refDe = e => { const r = { k: e.k, id: e.id }; if (e.k === 't') { r.copia = {}; ['nombre', 'objetivo', 'jugadores', 'espacio', 'duracion', 'reglas', 'puntuacion', 'progresiones', 'regresiones', 'material', 'tema'].forEach(k => r.copia[k] = e[k]); } if (e.k === 'z') r.copia = { nombre: e.nombre, objetivo: e.objetivo, tema: e.tema }; return r; };
  const grupos = (n, jug) => { if (!n || !jug) return ''; const g = Math.floor(jug / n), r = jug % n; if (!g) return `Pide ${n} jugadores y hay ${jug}: ajusta los equipos.`; return `Con ${jug}: ${g === 1 ? 'un grupo' : g + ' grupos'} de ${n}${r ? ` y ${r === 1 ? 'queda 1' : 'quedan ' + r} (comodín, rotación u otra estación)` : ' exactos'}.`; };

  /* ---------- guardado: compartido en Claude, en el dispositivo en la app ---------- */
  const nube = () => !!(S.db && S.uid);
  const limpio = o => JSON.parse(JSON.stringify(o));
  const guardaLocal = (k, id, v) => { const o = lsGet(k, {}); if (v == null) delete o[id]; else o[id] = v; try { localStorage.setItem('hz:' + k, JSON.stringify(o)); dispatchEvent(new CustomEvent('hz:guardado', { detail: k })); return true; } catch { return false; } };
  const leer = async (col, id) => { if (nube()) { try { const s = await S.db.doc(col + '/' + id).get(); return s.exists ? limpio(s.data()) : null; } catch { return undefined; } } return lsGet(col, {})[id] || null; };
  const escribir = async (col, id, v) => { if (nube()) { try { await S.db.doc(col + '/' + id).set(limpio(v)); return true; } catch { return false; } } return guardaLocal(col, id, limpio(v)); };
  const borrar = async (col, id) => { if (nube()) { try { await S.db.doc(col + '/' + id).delete(); return true; } catch { return false; } } return guardaLocal(col, id, null); };
  async function cargaMias() {
    if (nube()) { for (const c of ['tareas', 'pizarras']) { try { const s = await S.db.collection(c).orderBy('t', 'desc').limit(60).get(); mias[c] = s.docs.map(d => ({ id: d.id, ...limpio(d.data()) })); } catch { } } }
    else { mias.tareas = lsGet('tareas', []).map(t => ({ ...t, id: t.id || 't' + t.t })); mias.pizarras = lsGet('pizarras', []); }
  }
  async function todas() {
    if (nube()) { try { const s = await S.db.collection('sesiones').orderBy('fecha', 'desc').limit(60).get(); return s.docs.map(d => limpio(d.data())); } catch { return []; } }
    return Object.values(lsGet('sesiones', {})).sort((a, b) => a.fecha < b.fecha ? 1 : -1);
  }
  let pend = null, curso = null; // guardado automático en espera y en curso
  const vacia = () => { if (pend) { const f = pend; pend = null; clearTimeout(f.t); curso = f.fn(); } return curso; };
  window.addEventListener('hashchange', vacia); window.addEventListener('pagehide', vacia);
  document.addEventListener('visibilitychange', () => { if (document.hidden) vacia(); });

  /* ---------- pasar la sesión a otro equipo por enlace ---------- */
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const db64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  const enlace = s => { const o = limpio(s); delete o.reg; delete o.bal; delete o.autor; delete o.t; return APP_URL + '#sesiones/ver/' + b64(JSON.stringify(o)); };
  const txt = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  // lo que llega por enlace se valida campo por campo
  function revisa(o) {
    if (!o || !esIso(o.fecha) || !Array.isArray(o.bloques)) return null;
    const cat = (D.categorias.find(c => c.id === o.cat) || {}).id || S.cat, L = a => (Array.isArray(a) ? a : []).slice(0, 30).map(x => txt(x, 500)).filter(Boolean);
    return { id: o.fecha + '_' + cat, fecha: o.fecha, cat, partido: PART[o.partido] ? o.partido : 'sab', entre: entreOk(o.entre), hora: /^\d{1,2}:\d{2}$/.test(o.hora) ? o.hora : '', jug: Math.max(0, Math.min(99, +o.jug || 25)), total: Math.max(10, Math.min(240, +o.total || 90)), objetivo: txt(o.objetivo, 500), est: EST[o.est] ? o.est : 'gag', extra: txt(o.extra, 500), notas: txt(o.notas, 2000), reg: {}, dos: o.dos === true, ga: Math.max(0, Math.min(99, +o.ga || 0)),
      bloques: o.bloques.slice(0, 20).map(b => { b = b || {}; const r = b.ref, c = r && r.copia; return { ...(o.dos === true && GR[b.g] && (b.g === 'A' || b.g === 'B') ? { g: b.g } : {}), p: PARTES[b.p] ? b.p : 'pri', tipo: TIPOS.includes(b.tipo) ? b.tipo : b.p === 'pri' ? 'Global' : undefined, min: Math.max(0, Math.min(180, +b.min || 0)), nombre: txt(b.nombre, 200), nota: txt(b.nota, 1500), ref: r && /^[lpatz]$/.test(r.k) ? { k: r.k, id: txt(String(r.id), 60), ...(c ? { copia: { nombre: txt(c.nombre, 200), objetivo: txt(c.objetivo, 500), jugadores: txt(String(c.jugadores || ''), 80), espacio: txt(c.espacio, 40), duracion: txt(c.duracion, 60), reglas: L(c.reglas), puntuacion: txt(c.puntuacion, 500), progresiones: L(c.progresiones), regresiones: L(c.regresiones), material: L(c.material), tema: txt(c.tema, 60) } } : {}) } : null }; }) };
  }

  /* ---------- piezas comunes ---------- */
  const ul = a => `<ul class="clean">${a.map(x => `<li>${h(x)}</li>`).join('')}</ul>`;
  const titulo = (b, e) => b.nombre || (e && e.nombre) || '';
  const materialDe = s => { const v = new Map(); const mete = x => { x = String(x).trim().replace(/\.$/, ''); const k = x.toLowerCase(); if (x && !v.has(k)) v.set(k, cap(x)); }; s.bloques.forEach(b => { const e = resolver(b.ref); if (e) (e.material || []).forEach(mete); }); String(s.extra || '').split(',').forEach(mete); return [...v.values()]; };
  const datos = (e) => [e.jugadores && ['Jugadores', e.jugadores], e.espacio && ['Espacio', e.espacio], e.duracion && ['Series', e.duracion]].filter(Boolean);
  const ficha = (e, jug, todo) => `${e.objetivo ? `<p>${h(e.objetivo)}</p>` : ''}${datos(e).length ? `<dl class="ses-d">${datos(e).map(([a, b]) => `<div><dt>${a}</dt><dd>${h(b)}</dd></div>`).join('')}</dl>` : ''}${e.n ? `<p class="ses-g">${h(grupos(e.n, +jug))}</p>` : ''}${e.senal ? `<p><strong>Señal:</strong> ${h(e.senal)}</p>` : ''}${e.reglas.length ? `<h4>${e.rolesABP ? 'Roles' : 'Reglas'}</h4>${ul(e.reglas)}` : ''}${e.puntuacion ? `<p><strong>Puntuación:</strong> ${h(e.puntuacion)}</p>` : ''}${todo && e.progresiones.length ? `<h4>Más difícil</h4>${ul(e.progresiones)}` : ''}${todo && e.regresiones.length ? `<h4>Más fácil</h4>${ul(e.regresiones)}` : ''}`;
  const pinta = (el, e, o = {}) => { if (el && e && e.frames.length) boardIn(el, limpio(e.frames), Object.assign({ controls: e.frames.length > 1, abrir: true, titulo: e.nombre, campo: e.campo || undefined }, o)); };
  const textoPlano = s => { const H = horario(s); return [`*${largo(s.fecha)}* · ${catName(s.cat)}`, s.objetivo && 'Objetivo: ' + s.objetivo, '', ...s.bloques.map((b, i) => { const e = resolver(b.ref); return `*${H[i]}* ${nombrePrincipal(b)}: ${titulo(b, e) || '—'}${e && e.duracion ? ` (${e.duracion})` : ''}${b.nota ? '\n   ' + b.nota.replace(/\n/g, '\n   ') : ''}`; }), '', materialDe(s).length ? 'Material: ' + materialDe(s).join(', ') : ''].filter((x, i, a) => x !== false && x !== undefined && !(x === '' && a[i - 1] === '')).join('\n').trim(); };
  const copiar = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };

  /* ---------- vista: semana ---------- */
  async function semana(m, lunes) {
    const cat = S.cat, tk = m._tk = {};
    const sid = lunes + '_' + cat;
    const [sm, ...ss] = await Promise.all([leer('semanas', sid), ...[0, 1, 2, 3, 4].map(i => leer('sesiones', mas(lunes, i) + '_' + cat))]);
    if (m._tk !== tk || !m.isConnected) return;
    const W = Object.assign({ id: sid, lunes, cat, partido: lsGet('sesPartido', 'sab'), rival: '', entre: 0, rival2: '' }, sm || {}); W.entre = entreOk(W.entre);
    if (!PART[W.partido]) W.partido = 'sab';
    const esta = lunes === lunesDe(iso(new Date())), hoy = iso(new Date());
    const min = ss.reduce((a, s) => a + (s ? suma(s) : 0), 0), n = ss.filter(Boolean).length;
    const reg = ss.filter(s => s && rpeDe(s)), ua = Math.round(reg.reduce((a, s) => a + rpeDe(s) * (+s.reg.min || suma(s)), 0));
    m.innerHTML = `<section class="band"><h1>Sesiones de entrenamiento</h1><p class="lead">La semana de lunes a viernes, pensada desde el día del partido. Arma cada sesión, imprímela o llévala en el celular a la cancha.</p></section>
      <div class="ses-nav"><button class="btn ghost small" id="ant" aria-label="Semana anterior">←</button><div><h2>Semana del ${h(corto(lunes))} al ${h(corto(mas(lunes, 4)))}</h2><p class="muted">${h(catName(cat))}${esta ? ' · esta semana' : ''}</p></div><button class="btn ghost small" id="sig" aria-label="Semana siguiente">→</button></div>
      <div class="ses-par"><div><label>Partido</label><div class="chips" id="pa" style="margin:0">${Object.entries(PART).map(([k, t]) => `<button class="chip${k === W.partido ? ' on' : ''}" data-k="${k}" aria-pressed="${k === W.partido}">${t}</button>`).join('')}</div></div><div style="flex:1 1 220px"><label for="rv">Rival (opcional)</label><input id="rv" maxlength="80" value="${h(W.rival)}"></div></div>
      <div class="ses-par"><div><label>Partido entre semana</label><div class="chips" id="en" style="margin:0">${Object.entries(ENTRE).map(([k, t]) => `<button class="chip${+k === W.entre ? ' on' : ''}" data-k="${k}" aria-pressed="${+k === W.entre}">${t}</button>`).join('')}</div></div>${W.entre ? `<div style="flex:1 1 220px"><label for="rv2">Rival entre semana (opcional)</label><input id="rv2" maxlength="80" value="${h(W.rival2)}"></div>` : ''}</div>
      <div class="ses-sem">${[0, 1, 2, 3, 4].map(i => { const f = mas(lunes, i), s = ss[i], t = DIA[tipoDia(f, W.partido, W.entre)]; if (i === W.entre && W.entre) return `<div class="ses-dia ses-match${f === hoy ? ' hoy' : ''}" data-m="2"><span class="ses-f">${ENTRE[i]} ${deIso(f).getDate()}</span><h3>Partido</h3><p class="ses-rv">${h(W.rival2)}</p>${s ? `<a class="ses-x" href="#sesiones/${f}">Ver la sesión guardada</a>` : ''}</div>`; return `<a class="ses-dia ${t.carga}${f === hoy ? ' hoy' : ''}" href="#sesiones/${f}"><span class="ses-f">${h(cap(DIAS[deIso(f).getDay()]))} ${deIso(f).getDate()}</span><h3>${h(t.n)}</h3><span class="ses-c"><i></i>${CARGA[t.carga]}</span>${s ? `<p class="ses-o">${h(s.objetivo || 'Sin objetivo escrito')}</p><ol>${s.bloques.filter(b => b.p === 'pri').map(b => `<li>${b.g ? `<small>${GR[b.g]}:</small> ` : ''}${h(titulo(b, resolver(b.ref)) || b.tipo || 'Por definir')}</li>`).join('')}</ol><span class="ses-x">${suma(s)} min${s.dos ? ' · dos grupos' : ''}${rpeDe(s) ? ` · esfuerzo ${rpeDe(s)}/10` : ''}</span>` : `<p class="muted">${h(t.t)}</p><span class="ses-x">+ Planear</span>`}</a>`; }).join('')}
      <div class="ses-dia ses-match" data-m="1"><span class="ses-f">${W.partido === 'no' ? 'Fin de semana' : PART[W.partido] + ' ' + deIso(mas(lunes, W.partido === 'sab' ? 5 : 6)).getDate()}</span><h3>${W.partido === 'no' ? 'Sin partido' : 'Partido'}</h3><p class="ses-rv">${W.partido === 'no' ? '' : h(W.rival)}</p></div></div>
      <p class="muted">${n ? `${n} ${n === 1 ? 'sesión planeada' : 'sesiones planeadas'}, ${min} minutos en total. ` : ''}${ua ? `Carga registrada: ${ua} (esfuerzo del 1 al 10 por los minutos de cada sesión, en ${reg.length} ${reg.length === 1 ? 'sesión' : 'sesiones'}). ` : ''}El tipo de día es una guía y no obliga: ${W.entre && W.partido !== 'no' ? 'con dos partidos, la semana es para recuperar y llegar fresco, sin días de carga alta entre ellos' : 'sigue el orden recuperación, tensión, duración, velocidad y activación'}. Ajústalo al calor y a cómo llega el grupo.</p>
      <h2>Otras sesiones guardadas</h2><div id="hi"><p class="muted">Buscando…</p></div>`;
    $('#ant', m).onclick = () => { location.hash = 'sesiones/semana/' + mas(lunes, -7); };
    $('#sig', m).onclick = () => { location.hash = 'sesiones/semana/' + mas(lunes, 7); };
    const guardaW = () => escribir('semanas', sid, { ...W, t: Date.now() });
    const toma = () => { W.rival = $('#rv', m).value.trim(); const x = $('#rv2', m); if (x) W.rival2 = x.value.trim(); };
    $$('#pa .chip', m).forEach(b => b.onclick = async () => { toma(); W.partido = b.dataset.k; lsSet('sesPartido', W.partido); await guardaW(); semana(m, lunes); });
    $$('#en .chip', m).forEach(b => b.onclick = async () => { toma(); W.entre = entreOk(b.dataset.k); await guardaW(); semana(m, lunes); });
[['#rv', '1'], ['#rv2', '2']].forEach(([q, k]) => { const x = $(q, m); if (x) x.onchange = () => { toma(); guardaW(); const p = $(`[data-m="${k}"] .ses-rv`, m); if (p) p.textContent = x.value.trim(); }; });
    const otras = (await todas()).filter(s => s && esIso(s.fecha) && !(s.cat === cat && lunesDe(s.fecha) === lunes));
    if (m._tk !== tk || !$('#hi', m)) return;
    $('#hi', m).innerHTML = otras.length ? `<ul class="ses-l">${otras.slice(0, 40).map(s => `<li><a href="#sesiones/${h(s.fecha)}" data-c="${h(s.cat)}"><strong>${h(largo(s.fecha))}</strong><span>${h(s.objetivo || 'Sin objetivo escrito')}</span><small>${h(catName(s.cat))} · ${suma(s)} min</small></a></li>`).join('')}</ul>` : '<p class="muted">Aquí aparecerán las sesiones de otras semanas y categorías.</p>';
    $$('#hi a', m).forEach(a => a.onclick = () => cambiaCat(a.dataset.c));
  }
  const cambiaCat = c => { if (c && c !== S.cat && D.categorias.some(x => x.id === c)) { S.cat = c; lsSet('cat', c); const el = $('#cat'); if (el) el.value = c; } };

  /* ---------- vista: una sesión ---------- */
  async function editor(m, fecha) {
    const cat = S.cat, tk = m._tk = {}, lunes = lunesDe(fecha), id = fecha + '_' + cat;
    const [sm, g] = await Promise.all([leer('semanas', lunes + '_' + cat), leer('sesiones', id), cargaMias()]);
    if (m._tk !== tk || !m.isConnected) return;
    if (g === undefined) { m.innerHTML = `<div class="empty">No se pudo leer esta sesión. Revisa la conexión y vuelve a intentarlo.</div>`; return; }
    const partido = (sm && PART[sm.partido] && sm.partido) || lsGet('sesPartido', 'sab'), entre = entreOk(sm && sm.entre);
    let s = g || nuevaSesion(fecha, cat, partido, entre), existe = !!g; s.partido = partido; s.entre = entre; s.reg = s.reg || {};
    const T = DIA[tipoDia(fecha, partido, entre)], fin = deIso(fecha).getDay() % 6 === 0;
    m.innerHTML = `<p style="margin:0 0 6px"><a href="#sesiones/semana/${lunes}">← Semana</a></p><h1 class="ses-h1">${h(largo(fecha))}</h1>
      <p class="ses-sub"><span class="ses-c ${T.carga}"><i></i>${fin ? '' : h(T.n) + ' · '}${CARGA[T.carga]}</span><span>${h(faltaTxt(faltan(fecha, partido, entre)))}</span><span>${h(catName(cat))}</span></p>
      <p class="muted">${h(T.t)}</p>
      <div class="ses-cab"><div class="ses-obj"><label for="ob">Objetivo de la sesión</label><input id="ob" maxlength="300" value="${h(s.objetivo)}" placeholder="Qué queremos que aprendan hoy"></div><div><label for="ju">Jugadores</label><input id="ju" type="number" min="1" max="99" value="${h(s.jug)}"></div><div><label for="to">Minutos</label><input id="to" type="number" min="10" max="240" step="5" value="${h(s.total)}"></div><div><label for="ho">Hora de inicio</label><input id="ho" type="time" value="${h(s.hora ? s.hora.padStart(5, '0') : '')}"></div></div>
      <div class="ses-bar"><a class="btn" id="cancha" href="#sesiones/${fecha}/cancha">Llevar a la cancha</a><button class="btn ghost" id="imp">Imprimir o PDF</button><button class="btn ghost" id="env">Enviar</button><span class="muted" id="st" role="status">${existe ? 'Guardada' : 'Se guarda sola cuando empieces a escribir'}</span></div><div id="envb"></div>
      <div id="gr"></div>
      <div class="ses-tiempo" id="ti"></div>
      <div id="bl"></div>
      <h2>Material</h2><div id="ma"></div><label for="ex">Agregar material (separado por comas)</label><input id="ex" maxlength="400" value="${h(s.extra)}">
      <h2>Después de entrenar</h2><div class="ses-cab ses-reg"><div><label for="ra">Asistieron</label><input id="ra" type="number" min="0" max="99" value="${h(s.reg.asis || '')}"></div><div><label for="rm">Minutos reales</label><input id="rm" type="number" min="0" max="240" value="${h(s.reg.min || '')}"></div><div><label for="rr" id="rrl"></label><input id="rr" type="number" min="1" max="10" value="${h(s.reg.rpe || '')}"></div><div id="rbx"><label for="rb">Esfuerzo de los que jugaron poco (1 a 10)</label><input id="rb" type="number" min="1" max="10" value="${h(s.reg.rpeB || '')}"></div></div><label for="rn" style="margin-top:10px">Cómo salió y qué corregir la próxima vez</label><textarea id="rn" maxlength="2000">${h(s.notas)}</textarea>
      <h2>Más opciones</h2><div class="row"><button class="btn ghost small" id="du">Copiar a otro día</button><button class="btn ghost small" id="ia">Pedir ideas al asistente</button><button class="btn ghost small" id="bo">Borrar sesión</button></div><div id="mas"></div>`;
    const st = t => { const e = $('#st', m); if (e) e.textContent = t; };
    const guarda1 = async () => { const v = { ...s, id, t: Date.now() }; if (S.uid) v.autor = S.uid; const ok = await escribir('sesiones', id, v); if (ok) existe = true; st(ok ? (nube() ? 'Guardada y compartida con el cuerpo técnico' : 'Guardada en este dispositivo') : 'No se pudo guardar. Revisa la conexión o el espacio.'); return ok; };
    // un guardado a la vez, para que no se crucen dos escrituras de la misma sesión
    const guarda = () => (curso = Promise.resolve(curso).catch(() => {}).then(guarda1));
    const cambio = () => { st('Guardando…'); if (pend) clearTimeout(pend.t); pend = { fn: guarda, t: setTimeout(() => { pend = null; guarda(); }, 900) }; };
    const pide = (msg, si) => { const c = $('#mas', m); c.innerHTML = `<div class="note"><p>${h(msg)}</p><div class="row"><button class="btn small" id="si">Sí</button><button class="btn ghost small" id="no">Cancelar</button></div></div>`; $('#no', c).onclick = () => { c.innerHTML = ''; }; $('#si', c).onclick = () => { c.innerHTML = ''; si(); }; c.scrollIntoView({ block: 'nearest' }); };

    // carga = minutos × esfuerzo; se suman el partido y la sesión de hoy para comparar los dos grupos
    const nivel = () => {
      const el = $('#nv', m); if (!el) return; const b = s.bal || {}, n = (k, d) => b[k] === undefined || b[k] === '' ? d : +b[k] || 0;
      if (!n('ma', 0) || !n('ea', 0)) { el.innerHTML = '<p class="muted">Escribe al menos los minutos y el esfuerzo del partido de los que jugaron más.</p>'; return; }
      const ha = +s.reg.rpe || n('ha', 3), hb = +s.reg.rpeB || n('hb', 7), pa = n('ma', 0) * n('ea', 0), pb = n('mb', 0) * n('eb', 0), A = pa + minDe(s, 'A') * ha, B = pb + minDe(s, 'B') * hb, f = A - B, q = faltan(fecha, partido, entre);
      const mm = hb ? Math.round(Math.abs(f) / hb) : 0, may = Math.max(A, B, 1);
      el.innerHTML = `${[['A', A, pa], ['B', B, pb]].map(([g, v, y]) => `<div class="ses-ba"><span>${GR[g]}</span><div><i style="width:${y / may * 100}%"></i><i class="hoy" style="width:${(v - y) / may * 100}%"></i></div><strong>${v}</strong></div>`).join('')}<p class="muted">Azul, el partido. Verde, la sesión de hoy.</p><p><strong>${Math.abs(f) <= may * .1 ? 'Los dos grupos quedan parejos.' : f > 0 ? `A los que jugaron poco les faltan ${f} puntos: unos ${mm} minutos más a ese esfuerzo.` : `Los que jugaron poco quedan ${-f} puntos por encima: bájales unos ${mm} minutos o el esfuerzo.`}</strong>${f > may * .1 ? (q != null && q <= 2 ? ' El próximo partido está cerca: no lo compenses todo hoy.' : mm > 20 ? ' Es mucho para un solo día: repártelo en la semana.' : '') : ''}</p>`;
    };
    const panel = () => {
      const b = s.bal || {}, c = (k, t, d, x) => `<td><input type="number" min="0" max="${x}" data-b="${k}" aria-label="${t}" value="${h(b[k] === undefined ? d : b[k])}"></td>`;
      $('#rrl', m).textContent = s.dos ? 'Esfuerzo de los que jugaron más (1 a 10)' : 'Esfuerzo del grupo (1 a 10)'; $('#rbx', m).classList.toggle('hidden', !s.dos);
      const ab = $('#gr details', m) && $('#gr details', m).open;
      $('#gr', m).innerHTML = `<div class="ses-gr"><label class="ses-ck"><input type="checkbox" id="ds"${s.dos ? ' checked' : ''}> Separar en dos grupos: los que jugaron más y los que jugaron poco</label>${s.dos ? `<div class="ses-gn"><label for="ga">Jugaron más</label><input id="ga" type="number" min="0" max="99" value="${h(s.ga)}"><span id="gb"></span></div>
        <details${ab ? ' open' : ''}><summary>Comparar la carga de los dos grupos</summary><div class="tbl"><table class="ses-nt"><thead><tr><th></th><th>Minutos jugados (promedio)</th><th>Esfuerzo del partido (1 a 10)</th><th>Esfuerzo previsto hoy (1 a 10)</th></tr></thead><tbody><tr><th>${GR.A}</th>${c('ma', 'Minutos jugados, jugaron más', '', 120)}${c('ea', 'Esfuerzo del partido, jugaron más', '', 10)}${c('ha', 'Esfuerzo de hoy, jugaron más', 3, 10)}</tr><tr><th>${GR.B}</th>${c('mb', 'Minutos jugados, jugaron poco', '', 120)}${c('eb', 'Esfuerzo del partido, jugaron poco', '', 10)}${c('hb', 'Esfuerzo de hoy, jugaron poco', 7, 10)}</tr></tbody></table></div><div id="nv"></div><p class="muted">Carga: minutos por esfuerzo. Es una guía con promedios. Mira aparte a quien vuelve de una lesión o está en pleno estirón.</p></details>` : ''}</div>`;
      const quedan = () => { const e = $('#gb', m); if (e) e.textContent = `Jugaron poco: ${jugDe(s, { g: 'B' })}`; }; quedan();
      $('#ds', m).onchange = e => {
        if (e.target.checked) { separar(s); if (T === DIA.rec && !s.bloques.some(b => b.g === 'B' && (b.ref || b.nombre)) && s.est === 'ag') { s.bloques = s.bloques.filter(b => !(b.p === 'pri' && b.g === 'B')).concat(estructura('ssg').map(b => ({ ...b, g: 'B' }))); s.est = 'ssg'; ordena(s); } rehace(); return; }
        const pon = () => { juntar(s); rehace(); };
        if (s.bloques.some(b => b.g === 'A' && (b.ref || b.nombre || b.nota))) { e.target.checked = true; pide('Se quitará el trabajo de los que jugaron más y todos harán el del otro grupo. ¿Juntar los grupos?', pon); } else pon();
      };
      const ga = $('#ga', m); if (ga) { ga.oninput = () => { s.ga = Math.max(0, Math.min(99, +ga.value || 0)); quedan(); cambio(); }; ga.onchange = () => { bloques(); tiempo(); }; }
      $$('[data-b]', m).forEach(x => x.oninput = () => { s.bal = s.bal || {}; s.bal[x.dataset.b] = x.value === '' ? '' : Math.max(0, Math.min(+x.max, +x.value || 0)); nivel(); cambio(); });
      nivel();
    };
    const rehace = () => { panel(); bloques(); tiempo(); mater(); cambio(); };
    const q0 = faltan(fecha, partido, entre), TB = q0 != null && q0 <= 2 ? { carga: 'media', tam: ['R', 'S'], cg: ['media', 'alta'] } : { carga: 'alta', tam: ['R', 'S'], cg: ['alta', 'media'] };
    const diaDe = b => s.dos && b.g === 'B' ? TB : T;
    const tiempo = () => {
      const L = linea(s), x = L.total, d = x - s.total, H = horario(s), fin = L.tramos.filter(t => t.a != null && t.A !== t.B);
      const ti = b => `<i class="${b.p}" style="flex:${+b.min || 0} 0 0"></i>`;
      $('#ti', m).innerHTML = `<div class="ses-tl${s.dos ? ' dos' : ''}" aria-hidden="true">${L.tramos.map(t => t.a == null ? ti(s.bloques[t.idx[0]]) : `<div style="flex:${Math.max(t.A, t.B)} 0 0">${['A', 'B'].map(g => `<span>${t.idx.filter(i => s.bloques[i].g === g).map(i => ti(s.bloques[i])).join('')}<i style="flex:${Math.max(t.A, t.B) - t[g]} 0 0;background:none"></i></span>`).join('')}</div>`).join('')}</div><p><strong>${x} de ${h(s.total)} minutos.</strong> ${d > 0 ? `<span class="ses-mal">Te pasas ${d} min.</span>` : d < 0 ? `Quedan ${-d} min libres.` : 'El tiempo cuadra.'} ${fin.map(t => `<span class="ses-mal">«${GR[t.A < t.B ? 'A' : 'B']}» termina ${Math.abs(t.A - t.B)} min antes que el otro grupo.</span>`).join(' ')} <span class="muted">Cuenta dentro de cada parte las pausas y la hidratación.</span></p>`;
      nivel();
      $$('.ses-b', m).forEach((el, i) => { const t = $('.ses-hr', el); if (t) t.textContent = H[i]; });
    };
    const mater = () => { const l = materialDe(s); $('#ma', m).innerHTML = l.length ? `<p>${l.map(h).join(' · ')}</p>` : '<p class="muted">Se llena solo con los ejercicios que elijas.</p>'; };
    const abiertos = new Set();
    const bloques = () => {
      const box = $('#bl', m); let ant = '';
      box.innerHTML = s.bloques.map((b, i) => {
        const e = resolver(b.ref), nuevo = b.p !== ant; ant = b.p;
        const cab = nuevo ? `<div class="ses-ph ${b.p}"><h2>${PARTES[b.p]}</h2>${b.p === 'pri' ? `<div class="ses-est"><label for="es">${s.dos ? 'Estructura (jugaron poco)' : 'Estructura'}</label><select id="es">${Object.entries(EST).map(([k, x]) => `<option value="${k}"${k === s.est ? ' selected' : ''}>${x.n}</option>`).join('')}</select></div>` : ''}</div>` : '';
        const avisa = e && e.carga === 'alta' && diaDe(b).carga === 'baja' ? '<p class="ses-mal">Es un ejercicio de carga alta en un día de carga baja: usa menos series o elige otro.</p>' : '';
        const ult = s.bloques.map(x => x.p).lastIndexOf(b.p) === i, par = x => x && x.p === b.p && x.g === b.g;
        return `${cab}<section class="ses-b ${b.p}${b.g ? ' g' + b.g : ''}" data-i="${i}"><div class="ses-bh"><span class="ses-hr"></span>${s.dos ? `<select class="ses-tp gg" aria-label="Quiénes lo hacen"><option value="">Todos</option>${Object.entries(GR).map(([k, t]) => `<option value="${k}"${k === b.g ? ' selected' : ''}>${t}</option>`).join('')}</select>` : ''}${b.p === 'pri' ? `<select class="ses-tp tt" aria-label="Tipo de trabajo">${TIPOS.map(t => `<option${t === b.tipo ? ' selected' : ''}>${t}</option>`).join('')}</select>` : ''}<span class="ses-min"><input type="number" class="mi" min="0" max="180" value="${h(b.min)}" aria-label="Minutos"> min</span><span class="ses-mv${s.bloques.filter(par).length < 2 ? ' uno' : ''}"><button class="ico up" aria-label="Subir"${par(s.bloques[i - 1]) ? '' : ' disabled'}>↑</button><button class="ico dn" aria-label="Bajar"${par(s.bloques[i + 1]) ? '' : ' disabled'}>↓</button><button class="ico rm" aria-label="Quitar esta parte">×</button></span></div>
          <input class="no" maxlength="200" value="${h(titulo(b, e))}" placeholder="${b.p === 'pri' ? 'Escribe el ejercicio o elige uno' : 'Escribe la actividad o elige una'}" aria-label="Nombre del ejercicio">
          <div class="row ses-ac"><button class="btn small ${b.ref ? 'ghost' : ''} el">${b.p !== 'pri' || b.g === 'A' ? 'Ver ideas y ejercicios' : b.ref ? 'Cambiar ejercicio' : 'Elegir ejercicio'}</button>${e ? `<button class="btn ghost small ve" aria-expanded="${abiertos.has(b)}">${abiertos.has(b) ? 'Ocultar detalle' : 'Ver detalle'}</button><span class="muted">${[e.duracion, e.espacio].filter(Boolean).map(h).join(' · ')}</span>` : ''}</div>
          ${b.ref && !e ? '<p class="ses-mal">El ejercicio original ya no está disponible.</p>' : ''}${e && e.n ? `<p class="ses-g">${h(grupos(e.n, jugDe(s, b)))}</p>` : ''}${avisa}
          <div class="ses-pk"></div>${e && abiertos.has(b) ? `<div class="ses-fi two"><div>${ficha({ ...e, n: 0 }, 0, true)}${e.href ? `<p><a href="${h(e.href)}">Ver de dónde sale: ${h(e.de)}</a></p>` : ''}</div><div class="ses-bd"></div></div>` : ''}
          <textarea class="nt" maxlength="1500" placeholder="Consignas, grupos o lo que quieras corregir" aria-label="Notas de esta parte">${h(b.nota)}</textarea></section>${ult ? `<button class="btn ghost small ses-add" data-p="${b.p}">+ Agregar otra actividad en ${h(PARTES[b.p].toLowerCase())}</button>` : ''}`;
      }).join('') + Object.keys(PARTES).filter(p => !s.bloques.some(b => b.p === p)).map(p => `<button class="btn ghost small ses-add" data-p="${p}">+ Agregar ${h(PARTES[p].toLowerCase())}</button> `).join('');
      const redo = () => { bloques(); tiempo(); mater(); cambio(); };
      $$('.ses-b', box).forEach(el => {
        const i = +el.dataset.i, b = s.bloques[i], e = resolver(b.ref);
        $('.mi', el).oninput = x => { b.min = Math.max(0, Math.min(180, +x.target.value || 0)); tiempo(); cambio(); };
        $('.no', el).oninput = x => { b.nombre = x.target.value; cambio(); };
        $('.nt', el).oninput = x => { b.nota = x.target.value; cambio(); };
        const gg = $('.gg', el); if (gg) gg.onchange = () => { if (gg.value) b.g = gg.value; else delete b.g; ordena(s); redo(); };
        const tp = $('.tt', el); if (tp) tp.onchange = () => { b.tipo = tp.value; cambio(); };
        const mv = d => { const [q] = s.bloques.splice(i, 1); s.bloques.splice(i + d, 0, q); redo(); };
        $('.up', el).onclick = () => mv(-1); $('.dn', el).onclick = () => mv(1);
        $('.rm', el).onclick = () => { const ya = $('.rm', el); if ((b.ref || b.nombre || b.nota) && !ya.dataset.ok) { ya.dataset.ok = 1; ya.textContent = '¿Quitar?'; ya.classList.add('ses-sure'); return; } s.bloques.splice(i, 1); redo(); };
        $('.el', el).onclick = () => { const c = $('.ses-pk', el); if (c.innerHTML) { c.innerHTML = ''; return; } $$('.ses-pk', box).forEach(x => { x.innerHTML = ''; }); elegir(c, b, diaDe(b), s, () => { abiertos.add(b); redo(); }); };
        const ve = $('.ve', el); if (ve) ve.onclick = () => { abiertos.has(b) ? abiertos.delete(b) : abiertos.add(b); bloques(); tiempo(); };
        if (e && abiertos.has(b)) pinta($('.ses-bd', el), e);
      });
      $$('.ses-add', box).forEach(x => x.onclick = () => { const p = x.dataset.p, orden = Object.keys(PARTES); let k = s.bloques.findIndex(b => orden.indexOf(b.p) > orden.indexOf(p)); if (k < 0) k = s.bloques.length; s.bloques.splice(k, 0, { p, ...(p === 'pri' ? { tipo: 'Global' } : {}), min: 10, nombre: '', nota: '', ref: null }); ordena(s); redo(); });
      const es = $('#es', box); if (es) es.onchange = () => {
        const nv = estructura(es.value), mio = b => b.p === 'pri' && b.g !== 'A' && (!s.dos || b.g === 'B'), viejos = s.bloques.filter(mio), llenos = viejos.filter(b => b.ref || b.nombre || b.nota);
        const pon = () => { llenos.slice(0, nv.length).forEach((b, i) => { nv[i].ref = b.ref; nv[i].nombre = b.nombre; nv[i].nota = b.nota; }); s.bloques = s.bloques.filter(b => !mio(b)).concat(nv.map(b => s.dos ? { ...b, g: 'B' } : b)); ordena(s); s.est = es.value; redo(); };
        if (llenos.length > nv.length) { const v = es.value; es.value = s.est; const falta = llenos.length - nv.length; pide(`Con «${EST[v].n}» ${falta === 1 ? 'sobra 1 ejercicio y se quitará' : `sobran ${falta} ejercicios y se quitarán`} (el último). ¿Cambiar la estructura?`, () => { es.value = v; pon(); }); } else pon();
      };
    };
    panel(); bloques(); tiempo(); mater();
    const campo = (q, f) => { $(q, m).oninput = e => { f(e.target.value); cambio(); }; };
    campo('#ob', v => { s.objetivo = v; });
    campo('#ju', v => { s.jug = Math.max(0, Math.min(99, +v || 0)); if (s.jug) lsSet('sesJug', s.jug); });
    $('#ju', m).onchange = () => { panel(); bloques(); tiempo(); };
    campo('#to', v => { s.total = Math.max(0, Math.min(240, +v || 0)); tiempo(); });
    campo('#ho', v => { s.hora = v; lsSet('sesHora', v); tiempo(); });
    campo('#ex', v => { s.extra = v; mater(); });
    campo('#ra', v => { s.reg.asis = +v || 0; }); campo('#rm', v => { s.reg.min = +v || 0; }); campo('#rr', v => { s.reg.rpe = Math.max(0, Math.min(10, +v || 0)); nivel(); }); campo('#rb', v => { s.reg.rpeB = Math.max(0, Math.min(10, +v || 0)); nivel(); });
    campo('#rn', v => { s.notas = v; });
    $('#cancha', m).onclick = async e => { if (!existe || pend) { e.preventDefault(); if (pend) { clearTimeout(pend.t); pend = null; } if (await guarda()) location.hash = `sesiones/${fecha}/cancha`; } };
    $('#imp', m).onclick = () => imprimir(s);
    $('#env', m).onclick = () => { const c = $('#envb', m); if (c.innerHTML) { c.innerHTML = ''; return; } envio(c, s); };
    $('#ia', m).onclick = () => { S.chatSeed = `Ayúdame con esta sesión de ${catName(cat)}. Día: ${T.n} (${CARGA[T.carga].toLowerCase()}), ${faltaTxt(faltan(fecha, partido, entre)).toLowerCase()}. Jugadores: ${s.jug}${s.dos ? ` (${jugDe(s, { g: 'A' })} jugaron más y ${jugDe(s, { g: 'B' })} jugaron poco; hacen trabajos distintos a la vez para nivelar cargas)` : ''}. Dime si los ejercicios sirven al objetivo y propón un cambio por parte si hace falta:\n` + textoPlano(s); location.hash = 'asistente'; };
    $('#bo', m).onclick = () => pide('Se borrará esta sesión con sus notas. ¿Borrarla?', async () => { if (pend) { clearTimeout(pend.t); pend = null; } if (await borrar('sesiones', id)) location.hash = 'sesiones/semana/' + lunes; else st('No se pudo borrar.'); });
    $('#du', m).onclick = () => { const c = $('#mas', m); c.innerHTML = `<div class="note"><label for="fd">¿A qué día la copio?</label><div class="row"><input id="fd" type="date" value="${mas(fecha, 7)}" style="width:auto"><button class="btn small" id="cd">Copiar</button></div><p class="muted" id="cm2"></p></div>`; let seguro = '';
      $('#cd', c).onclick = async () => { const f = $('#fd', c).value; if (!esIso(f) || f === fecha) { $('#cm2', c).textContent = 'Elige otra fecha.'; return; } const ya = await leer('sesiones', f + '_' + cat); if (ya === undefined) { $('#cm2', c).textContent = 'No se pudo revisar ese día. Intenta de nuevo.'; return; } if (ya && seguro !== f) { seguro = f; $('#cm2', c).textContent = 'Ese día ya tiene una sesión. Toca «Copiar» otra vez para reemplazarla.'; return; } const n = { ...limpio(s), id: f + '_' + cat, fecha: f, notas: '', reg: {}, bal: {}, t: Date.now() }; if (S.uid) n.autor = S.uid; if (await escribir('sesiones', n.id, n)) location.hash = 'sesiones/' + f; else $('#cm2', c).textContent = 'No se pudo copiar.'; }; };
  }

  /* ---------- elegir un ejercicio ---------- */
  function elegir(c, b, T, s, listo) {
    const quiere = b.p === 'pri' ? (b.tipo === 'Juego reducido' ? ['R'] : b.tipo === 'Global' ? ['A', 'S'] : ['S', 'B', 'R']) : [];
    const dia = b.p === 'pri' && b.g !== 'A', jug = jugDe(s, b); let f = dia ? 'va' : 'ideas', q = '', otros = false;
    const pts = e => (quiere.includes(e.tam) ? 3 - quiere.indexOf(e.tam) * .5 : 0) + (T.tam.includes(e.tam) ? 1.5 : 0) + (T.cg.includes(e.carga) ? 2 - T.cg.indexOf(e.carga) : 0) - (T.carga === 'baja' && e.carga === 'alta' ? 4 : 0);
    const F = [...(dia ? [['va', 'Van con este día']] : [['ideas', 'Ideas']]), ['todos', 'Todos'], ['of', 'Ofensivos'], ['def', 'Defensivos'], ['tr', 'Transiciones'], ['bp', 'Balón parado'], ['puesto', 'Por puesto'], ['mias', 'Míos']];
    const nm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    c.innerHTML = `<div class="ses-pick"><div class="row"><input class="bq" type="search" placeholder="Buscar por nombre u objetivo" aria-label="Buscar ejercicio" style="flex:1 1 200px"></div><div class="chips">${F.map(([k, t]) => `<button class="chip" data-f="${k}">${t}</button>`).join('')}</div><div class="ses-li"></div></div>`;
    const dib = () => {
      $$('.chip', c).forEach(x => x.classList.toggle('on', x.dataset.f === f));
      if (f === 'ideas' && !q) { $('.ses-li', c).innerHTML = ideasDe(b).map((t, i) => `<button class="ses-it" data-i="${i}"><strong>${h(t)}</strong></button>`).join(''); $$('.ses-it', c).forEach(x => x.onclick = () => { b.ref = null; b.nombre = ideasDe(b)[+x.dataset.i]; listo(); }); return; }
      let l = catalogo(); const w = nm(q).split(/\s+/).filter(Boolean);
      if (w.length) l = l.filter(e => { const t = nm([e.nombre, e.objetivo, e.de, e.tema].join(' ')); return w.every(x => t.includes(x)); });
      else if (f === 'va') l = l.filter(e => pts(e) >= 3 && e.k !== 'z' && !(e.k === 'a')); else if (f === 'tr') l = l.filter(e => e.mom === 'tad' || e.mom === 'tda'); else if (f !== 'todos') l = l.filter(e => e.mom === f);
      const fuera = l.filter(e => (e.noCat || []).includes(S.cat)); if (!otros) l = l.filter(e => !fuera.includes(e));
      if (b.p === 'pri') l = l.map((e, i) => [e, pts(e), i]).sort((x, y) => y[1] - x[1] || x[2] - y[2]).map(x => x[0]);
      $('.ses-li', c).innerHTML = (l.length ? l.map(e => `<button class="ses-it" data-k="${h(e.k)}" data-id="${h(e.id)}"><strong>${h(e.nombre)}</strong><span>${h(e.objetivo)}</span><small>${[e.tema, TAM[e.tam] !== e.tema && e.tam !== 'B' && TAM[e.tam], e.carga && CARGA[e.carga], e.duracion, e.n && jug ? grupos(e.n, jug) : ''].filter(Boolean).map(h).join(' · ')}</small></button>`).join('') : `<p class="muted">${f === 'mias' && !q ? 'Aún no tienes tareas del <a href="#laboratorio">laboratorio</a> ni pizarras guardadas.' : 'No hay ejercicios con esa búsqueda.'}</p>`) + (fuera.length && !otros ? `<button class="btn ghost small ot">Mostrar ${fuera.length} no previstos para ${h(catName(S.cat))}</button>` : '');
      $$('.ses-it', c).forEach(x => x.onclick = () => { const e = catalogo().find(z => z.k === x.dataset.k && z.id === x.dataset.id); if (!e) return; b.ref = refDe(e); b.nombre = ''; listo(); });
      const ot = $('.ot', c); if (ot) ot.onclick = () => { otros = true; dib(); };
    };
    $$('.chip', c).forEach(x => x.onclick = () => { f = x.dataset.f; q = ''; $('.bq', c).value = ''; dib(); });
    $('.bq', c).oninput = e => { q = e.target.value; dib(); }; dib();
  }

  /* ---------- enviar e imprimir ---------- */
  function envio(c, s) {
    const u = enlace(s);
    c.innerHTML = `<div class="note"><p><strong>Enviar la sesión.</strong> El enlace la abre completa en la app, en cualquier celular y sin cuenta. No incluye tus notas de después de entrenar. Las pizarras guardadas van solo con su nombre.</p><div class="row"><button class="btn small" id="cl">Copiar enlace</button><button class="btn ghost small" id="ct">Copiar como texto</button><a class="btn ghost small" href="${h(u)}" target="_blank" rel="noopener">Abrir en la app</a></div><p class="muted" id="cs" role="status"></p></div>`;
    const di = (ok, t) => { $('#cs', c).textContent = ok ? t : 'Este navegador no dejó copiar. Usa «Abrir en la app» y copia la dirección.'; };
    $('#cl', c).onclick = async () => di(await copiar(u), 'Enlace copiado. Pégalo en WhatsApp o en un correo.');
    $('#ct', c).onclick = async () => di(await copiar(textoPlano(s)), 'Texto copiado. Pégalo en WhatsApp.');
  }
  function imprimir(s) {
    const old = $('#hoja'); if (old) old.remove();
    const H = horario(s), mt = materialDe(s), n = faltan(s.fecha, s.partido, entreOk(s.entre)), T = DIA[tipoDia(s.fecha, s.partido, entreOk(s.entre))];
    const el = document.createElement('div'); el.id = 'hoja';
    el.innerHTML = `<header><div><h1>${h(largo(s.fecha))}</h1><p>${[catName(s.cat), s.jug + ' jugadores' + (s.dos ? ` (${jugDe(s, { g: 'A' })} jugaron más, ${jugDe(s, { g: 'B' })} jugaron poco)` : ''), suma(s) + ' min', T.n + ' (' + CARGA[T.carga].toLowerCase() + ')', faltaTxt(n)].map(h).join(' · ')}</p></div><img src="img/hz-logo.svg" alt=""></header>${s.objetivo ? `<p class="hj-o"><strong>Objetivo:</strong> ${h(s.objetivo)}</p>` : ''}${s.bloques.map((b, i) => { const e = resolver(b.ref), hay = e && e.frames.length; return `<section class="${b.p}${hay ? ' con' : ''}"><div class="hj-t"><strong>${h(H[i])}</strong><span>${h(b.min)} min</span></div><div><h2><small>${h(nombrePrincipal(b))}</small>${h(titulo(b, e) || ' ')}</h2>${e ? ficha(e, jugDe(s, b), false) : ''}${b.nota ? `<p class="hj-n">${h(b.nota).replace(/\n/g, '<br>')}</p>` : ''}${!e && !b.nota ? '<div class="hj-l"></div>' : ''}</div>${hay ? `<div class="hj-b" data-i="${i}"></div>` : ''}</section>`; }).join('')}${mt.length ? `<p><strong>Material:</strong> ${mt.map(h).join(' · ')}</p>` : ''}<p><strong>Notas:</strong></p><div class="hj-l"></div><div class="hj-l"></div>`;
    document.body.appendChild(el);
    $$('.hj-b', el).forEach(x => { const e = resolver(s.bloques[+x.dataset.i].ref); boardIn(x, [limpio(e.frames[0])], { controls: false, abrir: false, horizontal: true, campo: e.campo || undefined }); });
    const quita = () => { document.body.classList.remove('imprime'); el.remove(); window.removeEventListener('afterprint', quita); };
    document.body.classList.add('imprime'); window.addEventListener('afterprint', quita);
    const logo = $('header img', el), va = () => setTimeout(() => { try { window.print(); } catch { } }, 150);
    if (logo.complete) va(); else { logo.onload = va; logo.onerror = va; }
    if (window.claude && window.claude.use) { const c = $('#envb'); if (c && !c.innerHTML) { envio(c, s); const p = document.createElement('p'); p.textContent = 'Si no se abre la ventana de impresión, toca «Abrir en la app» e imprime desde allí.'; $('.note', c).prepend(p); } }
  }

  /* ---------- vista: en cancha ---------- */
  async function cancha(m, fecha) {
    const cat = S.cat, tk = m._tk = {}; const [s] = await Promise.all([leer('sesiones', fecha + '_' + cat), cargaMias()]);
    if (m._tk !== tk || !m.isConnected) return;
    if (!s || !s.bloques || !s.bloques.length) { m.innerHTML = `<div class="empty">No hay una sesión guardada para este día. <a href="#sesiones/${h(fecha)}">Armarla</a></div>`; return; }
    const K = 'sesReloj', id = fecha + '_' + cat; let R = lsGet(K, null);
    // cada bloque tiene su reloj, guardado por hora real: sigue bien aunque se bloquee el celular
    if (!R || R.v !== 2 || R.id !== id || R.n !== s.bloques.length || !s.bloques[R.pos.A] || !s.bloques[R.pos.B]) R = { v: 2, id, n: s.bloques.length, g: 'B', pos: null, c: {} };
    const sec = g => s.bloques.map((b, i) => i).filter(i => !s.dos || !s.bloques[i].g || s.bloques[i].g === g), otro = g => g === 'A' ? 'B' : 'A';
    if (!R.pos) R.pos = { A: sec('A')[0] || 0, B: sec('B')[0] || 0 };
    const H = horario(s); let iv = null, lock = null, ctx = null;
    const g = () => lsSet(K, R), cl = i => R.c[i] || (R.c[i] = { fin: 0, resta: null, son: 0 }), quieto = i => !R.c[i] || (!R.c[i].fin && R.c[i].resta == null);
    const queda = i => { const c = cl(i); return c.fin ? c.fin - Date.now() : c.resta != null ? c.resta : (+s.bloques[i].min || 0) * 60000; };
    const reloja = x => { const t = Math.abs(Math.ceil(x / 1000)); return (x <= -1000 ? '+' : '') + Math.floor(t / 60) + ':' + p2(t % 60); };
    const despierta = async () => { try { if (navigator.wakeLock && !document.hidden) lock = await navigator.wakeLock.request('screen'); } catch { } };
    const pita = () => { try { navigator.vibrate && navigator.vibrate([400, 150, 400, 150, 400]); } catch { } if (!ctx) return; try { [0, .35, .7].forEach(t => { const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = 1400; v.gain.value = .5; o.connect(v); v.connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + .22); }); } catch { } };
    const reloj = () => {
      const el = $('#rl', m); if (!el) { fuera(); return; }
      const i = R.pos[R.g], x = queda(i), c = cl(i); el.textContent = reloja(x);
      el.classList.toggle('pasado', x <= 0); $('#ba', m).textContent = c.fin ? 'Pausar' : (c.resta != null ? 'Seguir' : 'Empezar');
      const o = $('#ot', m); if (o) { const j = R.pos[otro(R.g)], y = queda(j); $('b', o).textContent = reloja(y); o.classList.toggle('pasado', y <= 0); }
      Object.keys(R.c).forEach(j => { const k = R.c[j]; if (!k.fin || k.son || !s.bloques[j]) return; const y = queda(j); if (y <= 0) { k.son = 1; g(); if (y > -5000) pita(); } });
    };
    const pon = () => {
      const L = sec(R.g), i = R.pos[R.g], k = L.indexOf(i), b = s.bloques[i], e = resolver(b.ref), sig = s.bloques[L[k + 1]], j = R.pos[otro(R.g)], ob = s.dos && b.g && s.bloques[j].g ? s.bloques[j] : null;
      m.innerHTML = `<div class="can"><div class="can-t"><a href="#sesiones/${fecha}" aria-label="Salir del modo cancha">× Salir</a><span>${k + 1} de ${L.length}</span></div>${s.dos ? `<div class="chips" id="cg">${Object.entries(GR).map(([x, t]) => `<button class="chip${x === R.g ? ' on' : ''}" data-g="${x}" aria-pressed="${x === R.g}">${t}</button>`).join('')}</div>` : ''}
        <div class="can-k ${b.p}"><p>${h(nombrePrincipal(b))} · ${h(H[i])}</p><h1>${h(titulo(b, e) || nombrePrincipal(b))}</h1>${e && e.duracion ? `<p class="can-s">${h(e.duracion)}</p>` : ''}</div>
        <div class="can-r"><div id="rl" role="timer"></div><div class="row"><button class="btn" id="ba"></button><button class="btn ghost" id="rei">Reiniciar</button></div>${ob ? `<button id="ot">${GR[ob.g]}: ${h(titulo(ob, resolver(ob.ref)) || nombrePrincipal({ ...ob, g: '' }))} <b></b></button>` : ''}</div>
        ${b.nota ? `<p class="can-n">${h(b.nota).replace(/\n/g, '<br>')}</p>` : ''}${e && e.frames.length ? '<div id="cb"></div>' : ''}${e ? `<div class="can-f">${ficha(e, s.dos && b.g ? jugDe(s, b) : s.reg && s.reg.asis || s.jug, true)}</div>` : ''}
        ${s.objetivo ? `<p class="muted">Objetivo de la sesión: ${h(s.objetivo)}</p>` : ''}
        <div class="can-p"><button class="btn ghost" id="pv"${k ? '' : ' disabled'}>← Anterior</button>${sig ? `<button class="btn" id="nx">Siguiente →</button>` : `<a class="btn" href="#sesiones/${fecha}">Terminar</a>`}</div>${sig ? `<p class="muted can-sg">Sigue: ${h(titulo(sig, resolver(sig.ref)) || nombrePrincipal(sig))} (${h(sig.min)} min)</p>` : ''}</div>`;
      if (e) pinta($('#cb', m), e, { abrir: false });
      $('#ba', m).onclick = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { } } if (ctx && ctx.state === 'suspended') ctx.resume();
        const c = cl(i); if (c.fin) { c.resta = c.fin - Date.now(); c.fin = 0; } else { const par = ob && quieto(i) && quieto(j); [i, ...(par ? [j] : [])].forEach(q => { const z = cl(q); z.fin = Date.now() + queda(q); z.resta = null; }); } g(); reloj(); despierta(); };
      $('#rei', m).onclick = () => { delete R.c[i]; g(); reloj(); };
      // al entrar o salir de un trabajo separado se mueven los dos grupos; dentro de él, solo el que se está viendo
      const ir = d => { const o = otro(R.g), n = L[k + d], junto = q => !s.dos || !s.bloques[q].g; delete R.c[i]; delete R.c[n]; if (junto(n)) { R.pos = { A: n, B: n }; R.c = {}; } else if (junto(i)) { const l = sec(o), z = l[l.indexOf(i) + d]; if (z !== undefined) { R.pos[o] = z; delete R.c[z]; } } R.pos[R.g] = n; g(); pon(); window.scrollTo(0, 0); };
      const cambiaG = x => { R.g = x; g(); pon(); }; $$('#cg .chip', m).forEach(x => x.onclick = () => cambiaG(x.dataset.g)); const ot = $('#ot', m); if (ot) ot.onclick = () => cambiaG(ob.g);
      $('#pv', m).onclick = () => ir(-1); const nx = $('#nx', m); if (nx) nx.onclick = () => ir(1);
      reloj();
    };
    const vis = () => { if (!document.hidden) { despierta(); reloj(); } };
    const fuera = () => { clearInterval(iv); document.removeEventListener('visibilitychange', vis); window.removeEventListener('hashchange', fuera); try { lock && lock.release(); } catch { } try { ctx && ctx.close(); } catch { } ctx = null; };
    window.addEventListener('hashchange', fuera); document.addEventListener('visibilitychange', vis);
    pon(); iv = setInterval(reloj, 250); despierta();
  }

  /* ---------- vista: sesión recibida por enlace ---------- */
  function recibida(m, cod) {
    let s = null; try { s = revisa(JSON.parse(db64(cod))); } catch { }
    if (!s) { m.innerHTML = '<div class="empty">Este enlace está incompleto. Pide que te lo envíen de nuevo. <a href="#sesiones">Ir a sesiones</a></div>'; return; }
    const H = horario(s);
    m.innerHTML = `<h1 class="ses-h1">${h(largo(s.fecha))}</h1><p class="ses-sub"><span>${h(catName(s.cat))}</span><span>${h(s.jug)} jugadores</span><span>${suma(s)} min</span></p>${s.objetivo ? `<p class="lead">${h(s.objetivo)}</p>` : ''}<div class="ses-bar"><button class="btn" id="gu">Guardar en mis sesiones</button><button class="btn ghost" id="im">Imprimir o PDF</button><span class="muted" id="gs" role="status"></span></div>
      ${s.bloques.map((b, i) => { const e = resolver(b.ref); return `<section class="ses-b ${b.p}"><div class="ses-bh"><span class="ses-hr">${h(H[i])}</span><span>${h(nombrePrincipal(b))}</span></div><h3>${h(titulo(b, e) || 'Por definir')}</h3>${b.nota ? `<p>${h(b.nota).replace(/\n/g, '<br>')}</p>` : ''}${e ? `<div class="ses-fi two"><div>${ficha(e, jugDe(s, b), true)}</div><div class="ses-bd" data-i="${i}"></div></div>` : ''}</section>`; }).join('')}${materialDe(s).length ? `<h2>Material</h2><p>${materialDe(s).map(h).join(' · ')}</p>` : ''}`;
    $$('.ses-bd', m).forEach(x => pinta(x, resolver(s.bloques[+x.dataset.i].ref)));
    $('#im', m).onclick = () => imprimir(s);
    let seguro = false;
    $('#gu', m).onclick = async () => { const ya = await leer('sesiones', s.id); if (ya && !seguro) { seguro = true; $('#gs', m).textContent = 'Ese día ya tienes una sesión. Toca otra vez para reemplazarla.'; return; } cambiaCat(s.cat); const sw = lunesDe(s.fecha) + '_' + s.cat; if (!(await leer('semanas', sw))) await escribir('semanas', sw, { id: sw, lunes: lunesDe(s.fecha), cat: s.cat, partido: s.partido, entre: s.entre, rival: '', rival2: '', t: Date.now() }); if (await escribir('sesiones', s.id, { ...s, t: Date.now() })) location.hash = 'sesiones/' + s.fecha; else $('#gs', m).textContent = 'No se pudo guardar.'; };
  }

  V.sesiones = async (m) => {
    const [a, b] = decodeURIComponent(location.hash.slice(1)).split('/').slice(1);
    m.innerHTML = '<p class="muted">Cargando…</p>'; const t0 = m._tk = {};
    try { await vacia(); } catch { }
    if (window.HZ.loadPuestos) await window.HZ.loadPuestos();
    if (m._tk !== t0) return;
    if (a === 'ver') return recibida(m, b || '');
    if (a === 'semana' && esIso(b)) return semana(m, lunesDe(b));
    if (a && esIso(a)) return b === 'cancha' ? cancha(m, a) : editor(m, a);
    return semana(m, lunesInicial());
  };
}
