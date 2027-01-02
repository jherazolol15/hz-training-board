/* HZ Training Board – núcleo: datos, progreso, rutas, academia, lecciones, evaluación */
{
  const h = window.hzEsc;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const url = u => (typeof u === 'string' && /^https:\/\//.test(u)) ? u : '';
  const lsGet = (k, d) => { try { const v = localStorage.getItem('hz:' + k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem('hz:' + k, JSON.stringify(v)); dispatchEvent(new CustomEvent('hz:guardado', { detail: k })); } catch { } };

  const CATS = [
    { id: 'bf', nombre: 'Baby Fútbol', n: 12 }, { id: 's13', nombre: 'Sub-13', n: 13 }, { id: 's15', nombre: 'Sub-15', n: 15 },
    { id: 's17', nombre: 'Sub-17', n: 17 }, { id: 's20', nombre: 'Supercopa Juvenil (Sub-19/20)', n: 19 }, { id: 's23', nombre: 'Sub-23 (referencia)', n: 23 }, { id: 'pro', nombre: 'Profesional', n: null }
  ];
  const MOM = {
    mod: 'Nuestro modelo', of: 'Organización ofensiva', tad: 'Transición ataque-defensa', def: 'Organización defensiva',
    tda: 'Transición defensa-ataque', bp: 'Balón parado', es: 'Estrategia de partido', tr: 'Transversales'
  };
  const MOM_ORDER = ['mod', 'of', 'tad', 'def', 'tda', 'bp', 'es', 'tr'];
  const VUELTAS = { 1: 'Fundamentos', 2: 'Núcleo', 3: 'Variantes', 4: 'Estrategia' };

  const D = { lecciones: [], formaciones: [], consejos: [], recursos: [], categorias: [], contexto: { secciones: [] } };
  const S = { db: null, user: null, uid: null, P: { lecciones: {}, fallos: [], notas: {} }, cat: lsGet('cat', 's17'), year: lsGet('year', new Date().getFullYear()), chatSeed: null, boardSeed: null };

  /* ---------- datos ---------- */
  const files = ['lecciones_es', 'lecciones_of', 'lecciones_def', 'lecciones_tr', 'formaciones', 'consejos', 'recursos', 'categorias', 'contexto'];
  async function loadData() {
    const res = await Promise.allSettled(files.map(f => fetch('data/' + f + '.json').then(r => r.ok ? r.json() : null)));
    res.forEach((r, i) => {
      const v = r.status === 'fulfilled' ? r.value : null; if (!v) return;
      const f = files[i];
      if (f.startsWith('lecciones')) D.lecciones.push(...(Array.isArray(v) ? v : []));
      else if (f === 'contexto') D.contexto = v && v.secciones ? v : { secciones: [] };
      else D[f] = Array.isArray(v) ? v : [];
    });
    const seen = new Set();
    D.lecciones = D.lecciones.filter(l => l && l.id && !seen.has(l.id) && seen.add(l.id));
    D.lecciones.sort((a, b) => (MOM_ORDER.indexOf(a.momento) - MOM_ORDER.indexOf(b.momento)) || String(a.id).localeCompare(String(b.id), 'es', { numeric: true }));
    if (!D.categorias.length) D.categorias = CATS;
    try { if (window.HZX) await HZX.load(D); } catch { }
    try { const [z, mv, ab] = await Promise.all(['zonas', 'movimientos', 'abp'].map(f => fetch('data/' + f + '.json').then(r => r.ok ? r.json() : null).catch(() => null))); D.zonas = z && z.contenido ? z : { franjas: [], carriles: [], contenido: {} }; D.movimientos = Array.isArray(mv) ? mv : []; D.abp = Array.isArray(ab) ? ab : []; D._v2 = true; } catch { }
  }
  const catName = id => (D.categorias.find(c => c.id === id) || CATS.find(c => c.id === id) || {}).nombre || id;
  const lid2hash = id => 'l-' + String(id).replace(/[^A-Za-z0-9]/g, '-');
  const findL = hash => D.lecciones.find(l => lid2hash(l.id) === hash);

  /* ---------- progreso (db por entrenador; local si no hay db) ---------- */
  async function initStore() {
    const C = window.claude;
    if (!C || !C.use) return;
    try { S.user = await C.use('user'); } catch { }
    try { S.db = await C.use('db'); } catch { }
    try { if (S.user) S.uid = await S.user.id(); } catch { }
    if (S.user) { try { const me = await S.user.me(); const w = $('#who'); if (w && me) w.textContent = me.name || ''; } catch { } }
    if (S.db && S.uid) {
      try {
        const snap = await S.db.doc('progreso/' + S.uid).get();
        if (snap.exists) { const d = snap.data() || {}; S.P = Object.assign({ lecciones: {}, fallos: [], notas: {} }, JSON.parse(JSON.stringify(d.p || {}))); }
      } catch { S.db = S.db; }
    }
  }
  S.P = Object.assign(S.P, lsGet('P', {}));
  let saving = false, again = false, tmr = null;
  function saveP() {
    lsSet('P', S.P);
    clearTimeout(tmr);
    tmr = setTimeout(async function go() {
      if (!S.db || !S.uid) return;
      if (saving) { again = true; return; }
      saving = true;
      try { await S.db.doc('progreso/' + S.uid).set({ p: S.P, resumen: resumen(), t: Date.now() }); } catch (e) { if (e && e.code === 'invalid_argument') S.db = null; }
      saving = false;
      if (again) { again = false; go(); }
    }, 1500);
  }
  function resumen() {
    const L = S.P.lecciones || {};
    const ids = Object.keys(L);
    return { vistas: ids.length, dominadas: ids.filter(k => (L[k].nivel || 0) >= 4).length, nivelMedio: ids.length ? +(ids.reduce((s, k) => s + (L[k].nivel || 0), 0) / ids.length).toFixed(1) : 0, fallosPendientes: (S.P.fallos || []).length };
  }
  function lp(id) { S.P.lecciones = S.P.lecciones || {}; return S.P.lecciones[id] = S.P.lecciones[id] || { nivel: 0, r: {} }; }
  function markSeen(id) { const p = lp(id); if (!p.nivel) { p.nivel = 1; p.t = Date.now(); saveP(); } }
  const qLevel = q => q.nivel || (/fall|error|diagn/i.test(q.enunciado || '') ? 4 : (q.tipo === 'situacion' ? 3 : 2));
  function record(lid, qi, q, ok, conf) {
    const p = lp(lid); p.r = p.r || {};
    p.r[qi] = { ok, conf, n: ((p.r[qi] && p.r[qi].n) || 0) + 1 };
    const L = D.lecciones.find(l => l.id === lid);
    const qs = (L && L.evaluacion) || [];
    const ans = Object.keys(p.r).map(k => ({ ok: p.r[k].ok, lv: qLevel(qs[k] || {}) }));
    const rate = ans.filter(a => a.ok).length / (ans.length || 1);
    let lv = Math.max(1, p.nivel >= 5 ? 5 : 1);
    [2, 3, 4].forEach(n => { if (ans.some(a => a.ok && a.lv >= n) && (n < 3 || rate >= .7)) lv = Math.max(lv, n); });
    if (p.tarea) lv = Math.max(lv, rate >= .7 ? 5 : lv);
    p.nivel = lv; p.t = Date.now();
    const key = lid + '#' + qi;
    S.P.fallos = (S.P.fallos || []).filter(f => f.k !== key || !ok);
    const prev = (S.P.fallos || []).find(f => f.k === key);
    if (!ok && !prev) S.P.fallos.push({ k: key, due: Date.now() + 2 * 864e5, step: 0 });
    if (ok && conf === 'adivino') S.P.fallos.push({ k: key, due: Date.now() + 2 * 864e5, step: 0 });
    saveP();
  }
  function reviewDone(key, ok) {
    const f = (S.P.fallos || []).find(x => x.k === key); if (!f) return;
    if (!ok) { f.step = 0; f.due = Date.now() + 2 * 864e5; }
    else { f.step++; if (f.step > 2) S.P.fallos = S.P.fallos.filter(x => x !== f); else f.due = Date.now() + [2, 7, 21][f.step] * 864e5; }
    saveP();
  }
  const lvlBar = n => `<span class="lvl" title="Nivel ${n} de 5" aria-label="Nivel ${n} de 5">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  const NIVELES = ['Sin empezar', 'Reconoce', 'Explica', 'Aplica en situación nueva', 'Diagnostica y corrige', 'Diseña y transfiere'];

  /* ---------- componentes ---------- */
  // abre una copia editable de cualquier pizarra del sitio
  function abrirPizarra(b) {
    let t = b.o.titulo || '', n = b.el;
    while (!t && n && n.id !== 'main') { let p = n.previousElementSibling; while (p && !t) { const q = /^H[1-4]$/.test(p.tagName) ? p : [...p.querySelectorAll('h1,h2,h3,h4')].pop(); if (q) t = q.textContent; p = p.previousElementSibling; } n = n.parentElement; }
    t = String(t || 'Pizarra').trim().slice(0, 110);
    S.boardSeed = { titulo: t + ' (copia)', copia: t, volver: location.hash || '#inicio', campo: b.o.campo ? { ...b.o.campo } : null, paso: b.i, frames: JSON.parse(JSON.stringify(b.frames)) };
    location.hash = 'pizarra';
  }
  function boardIn(el, frames, opts = {}) { const b = new HZBoard(el, opts); b.load(frames || []); return b; }
  function drillCampo(ej) {
    const e = Array.isArray(ej && ej.espacio) ? ej.espacio : null; if (!e || !ej.frame) return null;
    const f = ej.frame; const xs = [], ys = [];
    (f.eq || []).concat(f.rv || [], f.material || []).forEach(p => { xs.push(+p.x || 0); ys.push(+p.y || 0); });
    const L = +e[0] || 40, W = +e[1] || 30;
    if (xs.length && Math.max(...xs) <= L + 2 && Math.max(...ys) <= W + 2) return { w: L, h: W };
    return null;
  }
  function countPlayers(s) { const m = String(s || '').match(/\d+/g); return m ? m.slice(0, 4).reduce((a, b) => a + +b, 0) : 0; }
  function m2(ej) { const e = ej && ej.espacio; if (!Array.isArray(e)) return null; const n = countPlayers(ej.jugadores); return n ? Math.round(e[0] * e[1] / n) : null; }
  function semaforo(v) {
    if (v == null) return '';
    if (v < 60) return `<span class="light" style="background:#3b82f6"></span>Alta densidad: muchas acciones técnicas y decisiones rápidas, menos carrera`;
    if (v < 120) return `<span class="light" style="background:#14915a"></span>Intermedio: equilibrio entre técnica, intensidad y carrera`;
    if (v < 200) return `<span class="light" style="background:#f59e0b"></span>Espacio amplio: más carrera y carga física`;
    return `<span class="light" style="background:#dc2626"></span>Cerca del partido real (11v11 ≈ 320 m² por jugador): máxima carrera`;
  }

  function shuffleQ(q) {
    const n = (q.opciones || []).length, ord = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    return Object.assign({}, q, { opciones: ord.map(i => q.opciones[i]), correcta: ord.indexOf(+q.correcta) });
  }
  function quiz(el, qs, ctx = {}) {
    if (!qs || !qs.length) { el.innerHTML = '<p class="muted">Esta lección todavía no tiene preguntas.</p>'; return; }
    qs = qs.map(shuffleQ);
    el.innerHTML = qs.map((q, i) => `<div class="q" data-i="${i}">
      <p class="muted">Pregunta ${i + 1} de ${qs.length} · ${h(NIVELES[qLevel(q)] || '')}${ctx.lid ? '' : (q._lid ? ' · ' + h(q._titulo || '') : '')}</p>
      <p><strong class="qen">${h(q.enunciado)}</strong></p>
      ${q.tipo === 'situacion' && q.frame ? '<div class="qb"></div>' : ''}
      <div class="conf" role="group" aria-label="Seguridad"><span class="muted">¿Qué tan seguro estás?</span>${['seguro', 'dudo', 'adivino'].map(c => `<button class="chip" data-c="${c}">${c}</button>`).join('')}</div>
      ${(q.opciones || []).map((o, k) => `<button class="opt" data-k="${k}">${q.tipo === 'situacion' ? `<strong>${k + 1}.</strong> ` : ''}<span class="otx">${h(typeof o === 'string' ? o : o.texto)}</span></button>`).join('')}
      <div class="exp hidden"></div></div>`).join('');
    $$('.q', el).forEach(box => {
      const i = +box.dataset.i, q = qs[i]; let conf = null, done = false, b = null;
      if (q.tipo === 'situacion' && q.frame) {
        b = boardIn($('.qb', box), [q.frame], { controls: false });
        b.setMarks((q.opciones || []).map(o => ({ marca: o.marca || [0, 0] })), k => answer(k));
        // con fichas numeradas, los textos de la pregunta usan los mismos números que la pizarra
        if (b.lbl) { $('.qen', box).textContent = b.lbl(q.enunciado); $$('.opt .otx', box).forEach((sp, k) => { const o = (q.opciones || [])[k]; sp.textContent = b.lbl(typeof o === 'string' ? o : (o && o.texto) || ''); }); }
      }
      const L = t => (b && b.lbl) ? b.lbl(t) : t;
      $$('.conf .chip', box).forEach(c => c.onclick = () => { conf = c.dataset.c; $$('.conf .chip', box).forEach(x => x.classList.toggle('on', x === c)); });
      $$('.opt', box).forEach(btn => btn.onclick = () => answer(+btn.dataset.k));
      function answer(k) {
        if (done) return; done = true;
        const ok = k === +q.correcta;
        $$('.opt', box).forEach(btn => { const kk = +btn.dataset.k; if (kk === +q.correcta) btn.classList.add('ok'); else if (kk === k) btn.classList.add('no'); btn.disabled = true; });
        if (b) b.setMarks((q.opciones || []).map((o, kk) => ({ marca: o.marca || [0, 0], estado: kk === +q.correcta ? 'ok' : (kk === k ? 'no' : '') })), () => { });
        const ex = $('.exp', box); ex.classList.remove('hidden');
        ex.innerHTML = `<strong>${ok ? '¡Bien leído!' : 'No es la mejor opción.'}</strong> ${h(L(q.explicacion || ''))}${conf === 'seguro' && !ok ? '<br><span class="muted">Respondiste "seguro" y fallaste: este error vuelve en tu repaso.</span>' : ''}`;
        const lid = ctx.lid || q._lid, qi = ctx.lid ? i : q._qi;
        if (lid != null) { if (ctx.review) reviewDone(lid + '#' + qi, ok); else record(lid, qi, q, ok, conf); }
        if (ctx.onAnswer) ctx.onAnswer(ok);
      }
    });
  }

  function consejoCard(c) {
    return `<div class="card"><p>${h(c.idea)}</p><p class="muted">— ${h(c.autor)}${c.escuela ? ', ' + h(c.escuela) : ''}${url(c.url) ? ` · <a href="${h(url(c.url))}" target="_blank" rel="noopener">fuente</a>` : ''}${c.estado && c.estado !== 'verificado' ? ' · <span class="tag warn">' + h(c.estado) + '</span>' : ''}</p></div>`;
  }

  /* ---------- vistas ---------- */
  const V = {};
  /* miniatura de pizarra, perezosa */
  const thumbIO = ('IntersectionObserver' in window) ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { thumbIO.unobserve(e.target); const f = e.target._f; if (f) new HZBoard(e.target, { controls: false, horizontal: true, aspect: '16 / 10' }).setFrame(f); } }), { rootMargin: '200px' }) : null;
  function thumb(el, frame) { if (!el || !frame) return; el._f = frame; if (thumbIO) thumbIO.observe(el); else new HZBoard(el, { controls: false, horizontal: true, aspect: '16 / 10' }).setFrame(frame); }
  function lessonTile(l) {
    const p = S.P.lecciones[l.id] || {}; const fr = (l.pizarra && l.pizarra.frames && l.pizarra.frames[l.pizarra.frames.length - 1]) || (l.problema && l.problema.frame);
    return `<a class="tile ${h(l.momento)}" href="#${lid2hash(l.id)}"><div class="thumb" data-th="${h(l.id)}"></div><div class="tb"><span class="tag ${h(l.momento)}">${h(MOM[l.momento] || l.momento)}</span><span class="tag">Vuelta ${h(l.vuelta || 1)}</span>${l.ampliacion ? '<span class="tag">ampliación</span>' : ''}<h3>${h(l.titulo)}</h3><p class="muted">${h(l.resumen)}</p>${lvlBar(p.nivel || 0)}</div></a>`;
  }
  function fillThumbs(root) { $$('[data-th]', root).forEach(el => { const l = D.lecciones.find(x => x.id === el.dataset.th); const fr = l && ((l.pizarra && l.pizarra.frames && l.pizarra.frames[l.pizarra.frames.length - 1]) || (l.problema && l.problema.frame)); thumb(el, fr); }); }

  V.inicio = (m) => {
    const vis = D.lecciones.filter(l => !l.ampliacion);
    const next = vis.find(l => ((S.P.lecciones[l.id] || {}).nivel || 0) < 3 && (l.vuelta || 1) <= 2) || vis[0];
    const cat = D.categorias.find(c => c.id === S.cat) || {};
    const due = (S.P.fallos || []).filter(f => f.due <= Date.now()).length;
    const ver = D.consejos.filter(c => !c.estado || c.estado === 'verificado');
    const cd = ver.length ? ver[Math.floor(Date.now() / 864e5) % ver.length] : null;
    const pr = cat.prioridades || {};
    const f433 = D.formaciones.find(x => x.id === '433');
    const slides = [];
    if (f433 && f433.jugada) slides.push({ t: 'Jugada tipo del 1-4-3-3: ' + f433.jugada.titulo, d: 'Formaciones · nueve sistemas en tres vistas', href: '#f-433', frames: f433.jugada.frames });
    const ab = (D.abp || []).find(a => a.id === 'cor-of-2') || (D.abp || [])[0];
    if (ab) slides.push({ t: ab.nombre, d: 'Balón parado · ' + (D.abp || []).length + ' jugadas con roles y señales', href: '#abp', frames: ab.frames, zoom: 'area' });
    const mv = (D.movimientos || []).find(x => x.id === 'tercer-hombre');
    if (mv) slides.push({ t: 'Movimiento: ' + mv.nombre, d: 'Mapa de zonas · qué debe hacer cada puesto en cada zona', href: '#zonas', frames: mv.frames, grid: true });
    if (next && next.pizarra) slides.push({ t: 'Tu próxima lección: ' + next.titulo, d: 'Academia · ' + D.lecciones.length + ' lecciones en cuatro vueltas', href: '#' + lid2hash(next.id), frames: next.pizarra.frames });
    m.innerHTML = `<section class="band"><div class="hero">
      <div><img class="hero-logo" src="img/hz-logo.svg" alt="HZ Training Board" width="1283" height="256"><h1>Táctica que se ve, se entiende y se entrena</h1>
      <p class="lead">Pizarras animadas, deberes por zona del modelo Jaguares, balón parado y evaluación de lectura de juego para el cuerpo técnico. Trabajando en ${h(catName(S.cat))}.</p>
      <div class="row" style="margin-top:18px"><a class="cta" href="#ruta">Seguir mi ruta</a><a class="ghost-d" href="#pizarra">Abrir la pizarra</a></div></div>
      <div class="car"><div class="car-track" id="ct">${slides.map((s, i) => `<div class="car-slide" data-i="${i}"><div class="cs"></div></div>`).join('')}</div>
        <div class="car-foot"><div class="car-n" id="cn"></div><div class="car-t" id="ctx"></div><button class="arrow" id="cpv" aria-label="Anterior">‹</button><button class="arrow" id="cnx" aria-label="Siguiente">›</button></div>
        <div class="car-prog"><i id="cpg"></i></div></div>
    </div></section>
    <div class="sh"><h2>La academia por vueltas</h2><a href="#academia">Ver la academia</a></div>
    <div class="steps">${[1, 2, 3, 4].map(v => { const ls = vis.filter(l => (l.vuelta || 1) === v); const dn = ls.filter(l => ((S.P.lecciones[l.id] || {}).nivel || 0) >= 4).length; return `<a class="step card" href="#academia" data-vuelta="${v}"><div class="disp" style="font-size:28px">Vuelta ${v}</div><p style="margin:0 0 8px"><strong>${VUELTAS[v]}</strong> · ${ls.length} lecciones · ${dn} dominadas</p><div class="bar"><i style="width:${ls.length ? Math.round(dn / ls.length * 100) : 0}%"></i></div></a>`; }).join('')}</div>
    <div class="sh"><h2>Para seguir</h2><a href="#academia">Todas las lecciones</a></div>
    <div class="grid" id="nx">${vis.filter(l => ((S.P.lecciones[l.id] || {}).nivel || 0) < 4).slice(0, 3).map(lessonTile).join('')}</div>
    <div class="two" style="margin-top:8px"><div>
      <div class="sh"><h2>Prioridades en ${h(catName(S.cat))}</h2></div>
      ${['tactico', 'tecnico', 'fisico', 'psicologico'].map(k => (pr[k] && pr[k].length) ? `<h3>${{ tactico: 'Táctico', tecnico: 'Técnico', fisico: 'Físico', psicologico: 'Psicológico' }[k]}</h3><ul class="clean">${pr[k].map(x => `<li>${h(x)}</li>`).join('')}</ul>` : '').join('') || '<p class="muted">Elige una categoría arriba.</p>'}
      ${cat.formato ? `<p class="muted">Formato: ${h(cat.formato)}${cat.aConfirmar ? ' <span class="tag warn">a confirmar</span>' : ''}</p>` : ''}
    </div><div>
      <div class="sh"><h2>Hoy</h2><a href="#evaluacion">Evaluación</a></div>
      <a class="card" href="#evaluacion" style="margin-bottom:14px"><div class="metric">${due}</div><p style="margin:0">preguntas para repasar hoy</p></a>
      ${cd ? `<h3>Consejo del día</h3>${consejoCard(cd)}` : ''}
    </div></div>`;
    fillThumbs($('#nx', m));
    $$('[data-vuelta]', m).forEach(a => a.onclick = () => { lsSet('acadV', a.dataset.vuelta); });
    if (!slides.length) return;
    const boards = $$('.car-slide .cs', m).map((el, i) => { const b = new HZBoard(el, { controls: false, horizontal: true, zoom: slides[i].zoom, grid: !!slides[i].grid }); b.load(slides[i].frames || []); return b; });
    let cur = 0, loop = null, carVisible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { carVisible = es[0].isIntersecting; }, { threshold: 0.25 }).observe($('#ct', m));
    const show = (i, scroll) => {
      if (!$('#cn', m)) { clearTimeout(loop); boards.forEach(b => b.stop()); return; }
      cur = (i + slides.length) % slides.length; const s = slides[cur];
      $('#cn', m).innerHTML = `${String(cur + 1).padStart(2, '0')}<small> / ${String(slides.length).padStart(2, '0')}</small>`;
      $('#ctx', m).innerHTML = `<a href="${h(s.href)}">${h(s.t)}</a><p>${h(s.d)}</p>`;
      $('#cpg', m).style.width = ((cur + 1) / slides.length * 100) + '%';
      if (scroll) { const tr = $('#ct', m); tr.scrollTo({ left: cur * tr.clientWidth, behavior: 'smooth' }); }
      boards.forEach((b, k) => { if (k !== cur) b.stop(); });
      clearTimeout(loop); const b = boards[cur]; b.go(0, false);
      const run = async () => { if (!document.body.contains(m) || location.hash.replace('#', '') && location.hash !== '#inicio') return; if (!carVisible) { loop = setTimeout(run, 1500); return; } await b.play(); loop = setTimeout(() => { if (cur === boards.indexOf(b)) show(cur + 1, true); }, 2200); };
      loop = setTimeout(run, 500);
    };
    $('#cpv', m).onclick = () => show(cur - 1, true); $('#cnx', m).onclick = () => show(cur + 1, true);
    const tr = $('#ct', m); let st; tr.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => { const i = Math.round(tr.scrollLeft / tr.clientWidth); if (i !== cur) show(i, false); }, 120); });
    tr.tabIndex = 0; tr.setAttribute('aria-label', 'Contenido destacado'); tr.onkeydown = e => { if (e.key === 'ArrowRight') show(cur + 1, true); if (e.key === 'ArrowLeft') show(cur - 1, true); };
    show(0, false);
  };

  V.academia = (m) => {
    let fm = lsGet('acadM', 'todos'), fv = String(lsGet('acadV', 'todas')), mvp = lsGet('acadMvp', false), q = '';
    m.innerHTML = `<section class="band"><h1>Academia táctica</h1><p class="lead">${D.lecciones.length} lecciones en cuatro vueltas. Cada una plantea un problema de juego, lo resuelve en la pizarra y termina en el campo.</p></section>
      <div class="chips" id="fm" style="margin-top:22px">${['todos', ...MOM_ORDER].map(k => `<button class="chip" data-m="${k}">${k === 'todos' ? 'Todos los momentos' : h(MOM[k])}</button>`).join('')}</div>
      <div class="chips" id="fv">${['todas', '1', '2', '3', '4'].map(k => `<button class="chip" data-v="${k}">${k === 'todas' ? 'Todas las vueltas' : 'Vuelta ' + k + ': ' + VUELTAS[k]}</button>`).join('')}<button class="chip" id="mvp">Solo el núcleo</button></div>
      <input id="qs" type="search" placeholder="Buscar: presión, tercer hombre, córner…" aria-label="Buscar lecciones">
      <div id="ls" class="grid" style="margin-top:18px"></div>`;
    const draw = () => {
      $$('#fm .chip', m).forEach(c => c.classList.toggle('on', c.dataset.m === fm));
      $$('#fv .chip[data-v]', m).forEach(c => c.classList.toggle('on', c.dataset.v === fv));
      $('#mvp', m).classList.toggle('on', mvp);
      const qq = q.toLowerCase();
      const ls = D.lecciones.filter(l => (fm === 'todos' || l.momento === fm) && (fv === 'todas' || String(l.vuelta || 1) === fv) && (!mvp || !l.ampliacion) && (!qq || (l.titulo + ' ' + l.resumen + ' ' + (l.claves || []).join(' ')).toLowerCase().includes(qq)));
      $('#ls', m).innerHTML = ls.map(lessonTile).join('') || '<div class="empty">Ninguna lección coincide. Quita un filtro o cambia la búsqueda.</div>';
      fillThumbs($('#ls', m));
    };
    $$('#fm .chip', m).forEach(c => c.onclick = () => { fm = c.dataset.m; lsSet('acadM', fm); draw(); });
    $$('#fv .chip[data-v]', m).forEach(c => c.onclick = () => { fv = c.dataset.v; lsSet('acadV', fv); draw(); });
    $('#mvp', m).onclick = () => { mvp = !mvp; lsSet('acadMvp', mvp); draw(); };
    $('#qs', m).oninput = e => { q = e.target.value; draw(); };
    draw();
  };

  V.leccion = (m, L) => {
    markSeen(L.id);
    const p = S.P.lecciones[L.id] || {};
    const idx = D.lecciones.indexOf(L), prev = D.lecciones[idx - 1], next = D.lecciones[idx + 1];
    const ej = L.ejercicio || {}, f4 = L.ficha4 || {}, comp = L.componentes || {};
    const area = m2(ej);
    const cats = L.categorias || {};
    m.innerHTML = `<section class="band"><p style="margin:0 0 10px"><a href="#academia" style="color:#9cc8ff">Academia</a></p>
      <div><span class="tag ${h(L.momento)}">${h(MOM[L.momento] || L.momento)}</span><span class="tag">Vuelta ${h(L.vuelta || 1)}: ${h(VUELTAS[L.vuelta || 1] || '')}</span>${L.ampliacion ? '<span class="tag">ampliación</span>' : ''}${L.verificado === false ? '<span class="tag warn">contiene datos a confirmar</span>' : ''}</div>
      <h1 style="margin-top:8px">${h(L.titulo)}</h1><p class="lead">${h(L.resumen)}</p>
      <p class="muted" style="margin:0">Tu nivel: ${lvlBar(p.nivel || 0)} ${h(NIVELES[p.nivel || 0])}</p></section>
      <nav class="subtabs" aria-label="Partes de la lección">${[['s-pb', 'El problema', !!L.problema], ['s-pz', 'Pizarra', true], ['s-cp', 'Al campo', true], ['s-ev', 'Evalúate', true], ['s-fu', 'Fuentes', !!(L.fuentes && L.fuentes.length)]].filter(x => x[2]).map(([id, n]) => `<a href="#${lid2hash(L.id)}" data-sec="${id}">${n}</a>`).join('')}</nav>
      ${L.problema ? `<section class="card" id="s-pb" style="margin:16px 0"><h2 style="margin-top:0">Antes de la teoría: ¿qué harías?</h2><div class="two pb"><div id="pbB"></div><div><p><strong>${h(L.problema.enunciado)}</strong></p><label for="pbT">Tu idea (se guarda en tu progreso)</label><textarea id="pbT">${h((S.P.notas || {})[L.id] || '')}</textarea></div></div></section>` : ''}
      <div class="two" id="s-pz"><div>
        <h2>En la pizarra${L.pizarra && L.pizarra.titulo ? ': ' + h(L.pizarra.titulo) : ''}</h2><div id="lb"></div>
        <div class="row" style="margin-top:10px"><button class="btn ghost small" id="toIA">Preguntar al asistente</button></div>
      </div><div>
        <h2>El concepto</h2>${(L.concepto || []).map(t => `<p>${h(t)}</p>`).join('')}
        ${L.claves && L.claves.length ? `<h3>Claves</h3><ul class="clean">${L.claves.map(t => `<li>${h(t)}</li>`).join('')}</ul>` : ''}
      </div></div>
      ${L.errores && L.errores.length ? `<h2>Errores comunes y corrección</h2><ul class="clean">${L.errores.map(t => `<li>${h(t)}</li>`).join('')}</ul>` : ''}
      <div id="xerr"></div>
      <div id="xvid"></div>
      <div id="xinv"></div>
      ${L.roles ? `<h2>Tarjetas de rol</h2><div class="grid">${L.roles.map(r => `<div class="card"><h3>${h(r.puesto)} <span class="tag">${h(r.palabra || '')}</span></h3><div class="xrol" data-p="${h(r.puesto)}"></div>${['ataque', 'defensa', 'transiciones', 'errores'].map(k => r[k] && r[k].length ? `<p class="muted" style="margin:6px 0 2px">${{ ataque: 'Con balón', defensa: 'Sin balón', transiciones: 'Transiciones', errores: 'Errores típicos' }[k]}</p><ul class="clean">${r[k].map(t => `<li>${h(t)}</li>`).join('')}</ul>` : '').join('')}</div>`).join('')}</div>` : ''}
      <h2 id="s-cp">Al campo: ${h(ej.nombre || 'ejercicio')}</h2>
      <div class="two"><div>${ej.frame ? '<div id="eb"></div>' : ''}
        <div class="row" style="margin-top:10px">${area != null ? `<div class="card"><div class="metric">${area} m²</div><p class="muted">por jugador</p></div>` : ''}<div style="flex:1 1 220px">${semaforo(area)}<p class="muted">Orientativo: a más espacio por jugador, más carrera y carga; a menos, más acciones técnicas (Hill-Haas y otros).</p></div></div>
      </div><div>
        <table><tbody>
          ${ej.objetivo ? `<tr><th>Objetivo</th><td>${h(ej.objetivo)}</td></tr>` : ''}
          ${Array.isArray(ej.espacio) ? `<tr><th>Espacio</th><td>${h(ej.espacio[0])} × ${h(ej.espacio[1])} m</td></tr>` : ''}
          ${ej.jugadores ? `<tr><th>Jugadores</th><td>${h(ej.jugadores)}</td></tr>` : ''}${ej.duracion ? `<tr><th>Duración</th><td>${h(ej.duracion)}</td></tr>` : ''}
          ${ej.puntuacion ? `<tr><th>Puntuación</th><td>${h(ej.puntuacion)}</td></tr>` : ''}${ej.material && ej.material.length ? `<tr><th>Material</th><td>${h(ej.material.join(', '))}</td></tr>` : ''}
          ${ej.carga ? `<tr><th>Carga</th><td>${h(ej.carga)}</td></tr>` : ''}
        </tbody></table>
        ${ej.reglas && ej.reglas.length ? `<h3>Reglas</h3><ul class="clean">${ej.reglas.map(t => `<li>${h(t)}</li>`).join('')}</ul>` : ''}
        ${ej.progresiones && ej.progresiones.length ? `<h3>Progresar</h3><ul class="clean">${ej.progresiones.map(t => `<li>${h(t)}</li>`).join('')}</ul>` : ''}
        ${ej.regresiones && ej.regresiones.length ? `<h3>Regresar</h3><ul class="clean">${ej.regresiones.map(t => `<li>${h(t)}</li>`).join('')}</ul>` : ''}
        ${L.avisoCabeceo ? `<div class="note"><strong>Aviso de cabeceo:</strong> ${h(L.avisoCabeceo)}</div>` : ''}
      </div></div>
      ${(f4.tecnica || comp.tecnico) ? `<h2>Las cuatro caras de la tarea</h2><div class="grid">
        ${[['Técnica', f4.tecnica || comp.tecnico], ['Físico', f4.fisico || comp.fisico], ['Cognitivo y emocional', f4.cognitivo || comp.psicologico], ['Consigna al jugador', f4.consigna]].filter(x => x[1]).map(x => `<div class="card"><h3>${x[0]}</h3><p>${h(x[1])}</p></div>`).join('')}</div>` : ''}
      <h2>Por categoría</h2><div class="tbl"><table class="stack"><thead><tr><th>Categoría</th><th>Cómo se trabaja</th></tr></thead><tbody>
        ${CATS.map(c => cats[c.id] ? `<tr class="${c.id === S.cat ? 'hl' : ''}"><td data-l="Categoría"><strong>${h(catName(c.id))}</strong></td><td data-l="Cómo">${h(cats[c.id])}</td></tr>` : '').join('')}
      </tbody></table></div>
      ${L.colombia ? `<div class="note"><strong>En Colombia:</strong> ${h(L.colombia)}</div>` : ''}
      ${L.momento === 'bp' ? '<div class="note">Más jugadas animadas, defensa de ABP y tu constructor en <a href="#abp">Acciones a balón parado</a>.</div>' : ['of', 'def', 'tad', 'tda'].includes(L.momento) ? '<div class="note">Mira qué debe hacer cada puesto según la zona del campo en el <a href="#zonas">Mapa de zonas</a>.</div>' : ''}
      ${L.consejos && L.consejos.length ? `<h2>Lo que dicen los entrenadores</h2><div class="grid">${L.consejos.map(consejoCard).join('')}</div>` : ''}
      <h2 id="s-ev">Evalúate</h2><p class="muted">Lee la situación y elige. En las pizarras puedes tocar los números. Los errores vuelven a tu repaso a los 2, 7 y 21 días.</p><div id="qz"></div>
      <div class="card" style="margin-top:14px"><h3>Nivel 5: diseña y transfiere</h3><p>Crea en el Laboratorio una tarea que provoque este comportamiento, aplícala en el campo y registra lo que pasó.</p><a class="btn small" href="#laboratorio" id="toLab">Diseñar la tarea</a></div>
      ${L.fuentes && L.fuentes.length ? `<h2 id="s-fu">Fuentes</h2><ul class="clean">${L.fuentes.map(s => `<li>${url(s.url) ? `<a href="${h(url(s.url))}" target="_blank" rel="noopener">${h(s.titulo || s.url)}</a>` : h(s.titulo)}</li>`).join('')}</ul>` : ''}
      <div class="row" style="justify-content:space-between;margin-top:24px">${prev ? `<a class="btn ghost" href="#${lid2hash(prev.id)}">← ${h(prev.titulo)}</a>` : '<span></span>'}${next ? `<a class="btn" href="#${lid2hash(next.id)}">${h(next.titulo)} →</a>` : ''}</div>`;
    if (window.HZPresent) $('.band', m).appendChild(HZPresent.buttons('leccion', L.id, null, true));
    if (window.HZE) { HZE.videos($('#xvid', m), { k: 'leccion', id: L.id }); HZE.invRel($('#xinv', m), { k: 'leccion', id: L.id }); }
    if (window.HZX) { HZX.errores($('#xerr', m), L); $$('.xrol', m).forEach(el => HZX.rol(el, el.dataset.p)); }
    if (L.problema && L.problema.frame) boardIn($('#pbB', m), [L.problema.frame], { controls: false, abrir: true, titulo: L.titulo + ': problema' });
    const t = $('#pbT', m); if (t) t.onchange = () => { S.P.notas = S.P.notas || {}; S.P.notas[L.id] = t.value.slice(0, 2000); saveP(); };
    if (L.pizarra && L.pizarra.frames) boardIn($('#lb', m), L.pizarra.frames, { titulo: L.titulo });
    if (ej.frame) boardIn($('#eb', m), [ej.frame], { controls: false, abrir: true, titulo: ej.nombre || L.titulo, campo: drillCampo(ej) });
    quiz($('#qz', m), L.evaluacion || [], { lid: L.id });
    const tabs = $$('.subtabs a', m);
    tabs.forEach(a => a.onclick = e => { e.preventDefault(); const t = $('#' + a.dataset.sec, m); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) tabs.forEach(a => a.classList.toggle('on', a.dataset.sec === en.target.id)); }), { rootMargin: '-140px 0px -60% 0px' }); tabs.forEach(a => { const t = $('#' + a.dataset.sec, m); if (t) io.observe(t); }); }
    $('#toIA', m).onclick = () => { S.chatSeed = `Sobre la lección "${L.titulo}" (${catName(S.cat)}): `; location.hash = 'asistente'; };
    $('#toLab', m).onclick = () => { S.labSeed = { leccion: L.id, objetivo: L.titulo, ej }; };
  };

  V.evaluacion = (m) => {
    const all = [];
    D.lecciones.forEach(l => (l.evaluacion || []).forEach((q, i) => all.push(Object.assign({}, q, { _lid: l.id, _qi: i, _titulo: l.titulo, _m: l.momento, _v: l.vuelta || 1 }))));
    const due = (S.P.fallos || []).filter(f => f.due <= Date.now()).map(f => all.find(q => q._lid + '#' + q._qi === f.k)).filter(Boolean);
    const L = S.P.lecciones || {};
    m.innerHTML = `<section class="band"><h1>Evaluación</h1><p class="lead">Cinco niveles de dominio: reconocer, explicar, aplicar en una situación nueva, diagnosticar y corregir, y diseñar una tarea que funcione en el campo.</p></section>
      <div class="grid">${NIVELES.slice(1).map((n, k) => `<div class="card"><div class="metric">${Object.keys(L).filter(x => (L[x].nivel || 0) === k + 1).length}</div><p>lecciones en nivel ${k + 1}: ${h(n)}</p></div>`).join('')}</div>
      <h2>Repaso de hoy (${due.length})</h2><div id="rv">${due.length ? '' : '<div class="empty">No tienes preguntas pendientes. Los errores vuelven aquí a los 2, 7 y 21 días.</div>'}</div>
      <h2>Prueba de lectura de juego</h2><p class="muted">10 preguntas al azar. Prioriza las pizarras de situación.</p>
      <div class="chips" id="src"><button class="chip on" data-s="todas">Todas</button>${[1, 2, 3, 4].map(v => `<button class="chip" data-s="v${v}">Vuelta ${v}</button>`).join('')}${MOM_ORDER.map(k => `<button class="chip" data-s="${k}">${h(MOM[k])}</button>`).join('')}</div>
      <button class="btn" id="go">Empezar prueba</button><div id="tq"></div>
      <h2>Mi avance por lección</h2><div class="tbl"><table class="stack"><thead><tr><th>Lección</th><th>Momento</th><th>Nivel</th></tr></thead><tbody>
      ${D.lecciones.map(l => `<tr><td data-l="Lección"><a href="#${lid2hash(l.id)}">${h(l.titulo)}</a></td><td data-l="Momento">${h(MOM[l.momento] || '')}</td><td data-l="Nivel">${lvlBar((L[l.id] || {}).nivel || 0)}</td></tr>`).join('')}</tbody></table></div>`;
    if (due.length) quiz($('#rv', m), due.slice(0, 10), { review: true });
    let src = 'todas';
    $$('#src .chip', m).forEach(c => c.onclick = () => { src = c.dataset.s; $$('#src .chip', m).forEach(x => x.classList.toggle('on', x === c)); });
    $('#go', m).onclick = () => {
      let pool = all.filter(q => src === 'todas' || (src[0] === 'v' && String(q._v) === src.slice(1)) || q._m === src);
      pool = pool.map(q => [Math.random() + (q.tipo === 'situacion' ? .4 : 0), q]).sort((a, b) => b[0] - a[0]).map(x => x[1]).slice(0, 10);
      let ok = 0, n = 0;
      quiz($('#tq', m), pool, { onAnswer: r => { n++; if (r) ok++; if (n === pool.length) { const d = document.createElement('div'); d.className = 'card'; d.innerHTML = `<div class="metric">${ok}/${n}</div><p>respuestas correctas. Revisa las explicaciones y vuelve a las lecciones con fallos.</p>`; $('#tq', m).appendChild(d); } } });
    };
  };

  V.videos = m => window.HZE ? HZE.viewVideos(m) : (m.innerHTML = '');
  V.investigacion = m => window.HZE ? HZE.viewInv(m) : (m.innerHTML = '');
  /* ---------- router ---------- */
  window.HZ = { thumb, abrirPizarra, D, S, V, h, $, $$, url, lsGet, lsSet, boardIn, quiz, consejoCard, catName, lid2hash, MOM, MOM_ORDER, CATS, VUELTAS, saveP, lp, record, m2, semaforo, countPlayers, NIVELES, lvlBar };
  function route() {
    const hash = decodeURIComponent(location.hash.slice(1)) || 'inicio';
    const m = $('#main'); m._tk = null;
    let view = hash, L = null;
    if (hash.startsWith('l-')) { L = findL(hash); view = 'academia'; }
    if (hash.startsWith('f-')) view = 'formaciones';
    if (hash.startsWith('inv-')) view = 'investigacion';
    if (hash.startsWith('abp/')) { S.goto = { k: 'abp', id: hash.slice(4) }; view = 'abp'; }
    if (hash.startsWith('mv/')) { S.goto = { k: 'mv', id: hash.slice(3) }; view = 'zonas'; }
    if (hash.startsWith('enf/')) { S.goto = { k: 'enf', id: hash.slice(4) }; view = 'enfrentar'; }
    if (hash.startsWith('puesto/')) { S.goto = { k: 'puesto', id: hash.slice(7) }; view = 'puestos'; }
    if (hash.startsWith('sesiones/')) view = 'sesiones';
    if (hash.startsWith('ruta/')) view = 'ruta';
    if (hash === 'buscar' || hash.startsWith('buscar/')) view = 'buscar';
    $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === view));
    const on = $('#nav a.on'); if (on && on.offsetParent) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    try {
      if (L) V.leccion(m, L);
      else if (hash.startsWith('f-') && V.formacion) V.formacion(m, hash.slice(2));
      else if (hash.startsWith('inv-') && window.HZE) HZE.viewFicha(m, hash.slice(4));
      else if (view === 'buscar' && window.HZS) HZS.view(m, hash.startsWith('buscar/') ? hash.slice(7) : '');
      else if (view === 'abp' || view === 'zonas' || view === 'enfrentar' || view === 'puestos' || view === 'sesiones' || view === 'ruta') V[view](m);
      else (V[hash] || V.inicio)(m);
    } catch (e) { m.innerHTML = `<div class="empty">Algo falló al mostrar esta sección. ${h(e && e.message)}</div>`; console.error(e); }
    window.scrollTo(0, 0);
  }
  window.HZ.route = route;
  async function start() {
    const sel = $('#cat');
    await loadData();
    sel.innerHTML = D.categorias.map(c => `<option value="${h(c.id)}">${h(c.nombre)}</option>`).join('');
    sel.value = S.cat; sel.onchange = () => { S.cat = sel.value; lsSet('cat', S.cat); route(); };
    window.addEventListener('hashchange', route);
    const GROUPS = [['Mi perfil', ['perfil', 'ruta']], ['Aprender', ['inicio', 'academia', 'evaluacion']], ['Táctica', ['pizarra', 'formaciones', 'puestos', 'enfrentar', 'zonas', 'abp']], ['Club', ['sesiones', 'modelo', 'laboratorio', 'equipo']], ['Recursos', ['consejos', 'biblioteca', 'videos', 'investigacion', 'colombia', 'asistente', 'proyeccion']]];
    const names = {}; $$('#nav a').forEach(a => names[a.dataset.v] = a.textContent);
    const dr = $('#drawer'), bg = $('#burger');
    dr.innerHTML = `<div class="dh"><span class="brand">${$('.brand svg') ? $('.brand svg').outerHTML : ''}HZ Training Board</span><button class="x" aria-label="Cerrar menú">×</button></div>` + GROUPS.map(([g, vs]) => `<h4>${g}</h4>` + vs.map(v => `<a href="#${v}" data-v="${v}">${h(names[v] || v)}</a>`).join('')).join('');
    if (window.HZI) $('.dh', dr).insertBefore(HZI.boton(), $('.x', dr));
    const close = () => { dr.classList.add('hidden'); bg.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; };
    bg.onclick = () => { dr.classList.remove('hidden'); bg.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; const v = (location.hash.slice(1) || 'inicio'); $$('a', dr).forEach(a => a.classList.toggle('on', a.dataset.v === v)); $('.x', dr).focus(); };
    $('.x', dr).onclick = close; $$('a', dr).forEach(a => a.addEventListener('click', close));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dr.classList.contains('hidden')) close(); });
    if (window.HZS) HZS.header(GROUPS, names);
    route();
    initStore().then(() => { if (!location.hash || location.hash === '#inicio' || location.hash === '#evaluacion' || location.hash === '#academia' || /^#(sesiones|perfil|ruta)/.test(location.hash)) route(); });
  }
  let started = false;
  const boot = () => { if (started) return; started = true; start(); };
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
}
