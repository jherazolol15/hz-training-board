/* HZ Training Board – modo proyector: presentaciones a pantalla completa para charlas técnicas */
{
  const H = window.HZ, h = H.h;
  const clone = o => JSON.parse(JSON.stringify(o || {}));
  const MOMN = H.MOM;
  const list = (a, cls = '') => a && a.length ? `<ul class="pr-list ${cls}">${a.map(t => `<li>${h(t)}</li>`).join('')}</ul>` : '';
  const ROL = { rematador: 'Rematador', bloqueador: 'Bloqueador', arrastre: 'Arrastre', lanzador: 'Lanzador', rechace: 'Rechace', vigilancia: 'Vigilancia', zonal: 'Zonal', marca: 'Marca', barrera: 'Barrera', portero: 'Portero' };
  const VIEWN = { nominal: 'Nominal', ataque: 'Con balón', defensa: 'Sin balón' };

  /* ---------- constructores de diapositivas ---------- */
  const B = {};
  B.leccion = L => {
    const s = [{ t: 'title', kicker: (MOMN[L.momento] || '') + ' · Vuelta ' + (L.vuelta || 1), title: L.titulo, sub: L.resumen }];
    if (L.problema && L.problema.frame) s.push({ t: 'board', title: '¿Qué harías?', frames: [L.problema.frame], caption: L.problema.enunciado });
    if (L.pizarra && L.pizarra.frames) s.push({ t: 'board', title: L.pizarra.titulo || L.titulo, frames: L.pizarra.frames });
    if (L.claves && L.claves.length) s.push({ t: 'list', title: 'Claves', items: L.claves, cls: 'do' });
    if (window.HZX) s.push(...HZX.slidesErrores(L));
    if (L.errores && L.errores.length) s.push({ t: 'list', title: 'Errores comunes y corrección', items: L.errores, cls: 'dont' });
    const ej = L.ejercicio || {};
    if (ej.nombre) {
      const meta = [Array.isArray(ej.espacio) ? ej.espacio[0] + ' × ' + ej.espacio[1] + ' m' : '', ej.jugadores, ej.duracion].filter(Boolean).join('  ·  ');
      if (ej.frame) s.push({ t: 'board', title: 'Al campo: ' + ej.nombre, frames: [ej.frame], caption: meta + (ej.objetivo ? ' — ' + ej.objetivo : ''), campo: drill(ej) });
      s.push({ t: 'list', title: 'Reglas del ejercicio: ' + ej.nombre, items: (ej.reglas || []).concat(ej.puntuacion ? ['Puntuación: ' + ej.puntuacion] : []), side: (ej.progresiones || []).length ? { title: 'Progresar', items: ej.progresiones } : null });
    }
    if (L.ficha4 && L.ficha4.consigna) s.push({ t: 'quote', title: 'Consigna al jugador', text: L.ficha4.consigna });
    (L.evaluacion || []).filter(q => q.tipo === 'situacion' && q.frame).slice(0, 2).forEach(q => s.push({ t: 'question', q }));
    (L.consejos || []).slice(0, 1).forEach(c => s.push({ t: 'quote', title: 'Lo que dicen los entrenadores', text: c.idea, by: c.autor }));
    return s;
  };
  B.formacion = f => {
    const s = [{ t: 'title', kicker: 'Formación', title: f.nombre, sub: f.resumen }];
    s.push({ t: 'board', title: f.nombre + ': nominal, con balón y sin balón', frames: ['nominal', 'ataque', 'defensa'].map(k => { const b0 = H.lsGet('bq', 'medio'), bq = b0 === 'orig' ? 'medio' : b0, BQ = window.HZ.bloques, eq = f.posiciones[k] || f.posiciones.nominal; return { texto: VIEWN[k] + (bq !== 'orig' ? ' · bloque ' + bq : ''), eq: BQ ? BQ.aplicaBloque(eq, [], bq, k).eq : eq }; }) });
    s.push({ t: 'list', title: 'Con balón', items: [f.ataqueTexto].filter(Boolean), side: { title: 'Sin balón', items: [f.defensaTexto].filter(Boolean) } });
    s.push({ t: 'list', title: 'Fortalezas', items: f.fortalezas, cls: 'do', side: { title: 'Debilidades', items: f.debilidades, cls: 'dont' } });
    if (f.jugada) s.push({ t: 'board', title: 'Jugada tipo: ' + f.jugada.titulo, frames: f.jugada.frames });
    if (window.HZX) s.push(...HZX.slidesCruces(f, id => (H.D.formaciones.find(x => x.id === id) || {}).nombre || id));
    if (f.transicionDefensiva) s.push({ t: 'quote', title: 'Tras pérdida', text: f.transicionDefensiva });
    return s;
  };
  B.movimiento = m => [{ t: 'board', title: m.nombre, frames: m.frames, sub: m.descripcion }, { t: 'list', title: m.nombre + ': claves', items: m.claves, cls: 'do', side: { title: 'Errores', items: m.errores, cls: 'dont' } }];
  B.abp = a => [
    { t: 'board', title: a.nombre, frames: a.frames, zoom: 'area', sub: a.resumen + (a.senal ? '  ·  Señal: ' + a.senal : '') },
    { t: 'roles', title: a.nombre + ': roles', roles: a.roles || [] },
    { t: 'list', title: 'Claves', items: a.claves, cls: 'do', side: { title: 'Errores', items: a.errores, cls: 'dont' } }
  ];
  B.pizarra = p => [{ t: 'board', title: p.titulo || 'Pizarra', frames: p.frames, campo: p.campo }];
  B.zona = z => [{ t: 'zone', ...z }];
  function drill(ej) { const e = ej.espacio, f = ej.frame; if (!Array.isArray(e) || !f) return null; const xs = (f.eq || []).concat(f.rv || [], f.material || []); return xs.length && Math.max(...xs.map(p => +p.x || 0)) <= e[0] + 2 && Math.max(...xs.map(p => +p.y || 0)) <= e[1] + 2 ? { w: e[0], h: e[1] } : null; }

  /* ---------- lista de proyección ---------- */
  const Q = { get: () => H.lsGet('queue', []), set: v => H.lsSet('queue', v) };
  function resolve(it) {
    const D = H.D;
    if (it.k === 'leccion') { const L = D.lecciones.find(x => x.id === it.id); return L && { name: L.titulo, slides: B.leccion(L) }; }
    if (it.k === 'formacion') { const f = D.formaciones.find(x => x.id === it.id); return f && { name: f.nombre, slides: B.formacion(f) }; }
    if (it.k === 'movimiento') { const m = (D.movimientos || []).find(x => x.id === it.id); return m && { name: m.nombre, slides: B.movimiento(m) }; }
    if (it.k === 'abp') { const a = (D.abp || []).find(x => x.id === it.id); return a && { name: a.nombre, slides: B.abp(a) }; }
    if (it.k === 'pizarra') return it.data && { name: it.data.titulo || 'Pizarra', slides: B.pizarra(it.data) };
    return null;
  }
  function addToQueue(it) { const q = Q.get(); if (!q.some(x => x.k === it.k && x.id === it.id && !it.data)) q.push(it); Q.set(q.slice(-40)); toast('Añadido a la lista de proyección (' + q.length + ')'); }
  function toast(t) { let el = document.querySelector('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2200); }

  /* ---------- reproductor ---------- */
  let ov = null, S = null;
  function open(slides, title) {
    if (!slides || !slides.length) return;
    close();
    S = { slides, i: 0, title: title || '', board: null, black: false, turf: H.lsGet('prTurf', false), grid: false, reveal: false };
    ov = document.createElement('div');
    ov.className = 'pr' + (S.turf ? ' turf' : ''); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Modo proyector');
    ov.innerHTML = `<div class="pr-top"><span class="pr-t"></span><span class="pr-n"></span>
      <button class="pr-b" data-a="zout" title="Alejar (−)" aria-label="Alejar">−</button><button class="pr-b" data-a="zin" title="Acercar (+)" aria-label="Acercar">+</button><button class="pr-b" data-a="grid" title="Zonas (G)" aria-label="Mostrar zonas">▦</button><button class="pr-b" data-a="turf" title="Césped u oscuro (T)" aria-label="Cambiar fondo de la pizarra">◐</button><button class="pr-b" data-a="fs" title="Pantalla completa (F)" aria-label="Pantalla completa">⛶</button><button class="pr-b" data-a="help" title="Atajos (?)" aria-label="Atajos de teclado">?</button><button class="pr-b" data-a="close" title="Salir (Esc)" aria-label="Salir del modo proyector">✕</button></div>
      <div class="pr-stage"></div>
      <div class="pr-foot"><button class="pr-nav" data-a="prev" aria-label="Anterior">‹</button><div class="pr-prog"><i></i></div><button class="pr-b" data-a="play" title="Reproducir (P)" aria-label="Reproducir">▶</button><button class="pr-nav" data-a="next" aria-label="Siguiente">›</button></div>
      <div class="pr-help hidden"><div><h2>Atajos</h2><p><b>→ / Espacio / AvPág</b> siguiente paso o diapositiva · <b>← / RePág</b> anterior</p><p><b>P</b> reproducir la jugada · <b>R</b> mostrar la respuesta · <b>G</b> zonas · <b>Z</b> vista · <b>+ / −</b> acercar y alejar (arrastra para moverte, 0 restablece) · <b>T</b> césped u oscuro</p><p><b>B</b> pantalla en negro · <b>F</b> pantalla completa · <b>Inicio / Fin</b> primera y última · <b>Esc</b> salir</p><p class="muted">Los controles de presentación (clickers) funcionan: envían AvPág y RePág.</p><button class="cta" data-a="help">Entendido</button></div></div>
      <div class="pr-black hidden"></div>`;
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    ov.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a) act(a.dataset.a); });
    document.addEventListener('keydown', key);
    window.addEventListener('resize', fit);
    let idle; ov.addEventListener('mousemove', () => { ov.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => ov && ov.classList.add('idle'), 2500); });
    window.addEventListener('hashchange', close, { once: true });
    render();
    if (!H.lsGet('prHelpSeen', false)) { H.lsSet('prHelpSeen', true); ov.querySelector('.pr-help').classList.remove('hidden'); }
  }
  function close() {
    if (!ov) return;
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch { }
    if (S && S.board) S.board.stop();
    document.removeEventListener('keydown', key); window.removeEventListener('resize', fit);
    ov.remove(); ov = null; S = null; document.body.style.overflow = '';
  }
  function key(e) {
    if (!ov) return;
    const k = e.key;
    const map = { ArrowRight: 'next', PageDown: 'next', ' ': 'next', Enter: 'next', ArrowLeft: 'prev', PageUp: 'prev', Backspace: 'prev', Home: 'first', End: 'last', Escape: 'close', p: 'play', P: 'play', r: 'reveal', R: 'reveal', g: 'grid', G: 'grid', z: 'zoom', Z: 'zoom', '+': 'zin', '=': 'zin', '-': 'zout', '_': 'zout', 0: 'zreset', t: 'turf', T: 'turf', b: 'black', B: 'black', '.': 'black', f: 'fs', F: 'fs', '?': 'help' };
    if (map[k]) { e.preventDefault(); act(map[k]); }
  }
  function act(a) {
    if (!S) return;
    const b = S.board, sl = S.slides[S.i];
    if (a === 'close') return close();
    if (a === 'help') return ov.querySelector('.pr-help').classList.toggle('hidden');
    if (a === 'black') { S.black = !S.black; ov.querySelector('.pr-black').classList.toggle('hidden', !S.black); return; }
    if (a === 'fs') { try { if (document.fullscreenElement) document.exitFullscreen(); else ov.requestFullscreen().catch(() => toast('Este navegador no permite pantalla completa aquí: usa F11.')); } catch { toast('Usa F11 para pantalla completa.'); } return; }
    if (a === 'turf') { S.turf = !S.turf; H.lsSet('prTurf', S.turf); ov.classList.toggle('turf', S.turf); return render(true); }
    if (a === 'grid') { S.grid = !S.grid; if (b) { b.grid = S.grid; b.draw(); } return; }
    if (a === 'zoom') { if (b) { b.zoomMode = { auto: 'area', area: 'full', full: 'auto' }[b.zoomMode] || 'auto'; b.draw(); fit(); } return; }
    if (a === 'zin') { if (b) b.zoomBy(1); return; }
    if (a === 'zout') { if (b) b.zoomBy(-1); return; }
    if (a === 'zreset') { if (b) b.zoomReset(); return; }
    if (a === 'play') { if (b) b.playing ? b.stop() : b.play(); return; }
    if (a === 'reveal') { if (sl.t === 'question') { S.reveal = !S.reveal; render(true); } return; }
    if (a === 'next') {
      if (b && b.frames.length > 1 && b.i < b.frames.length - 1) { b.stop(); b.go(b.i + 1, true); return; }
      if (sl.t === 'question' && !S.reveal) { S.reveal = true; return render(true); }
      if (S.i < S.slides.length - 1) { S.i++; S.reveal = false; render(); } return;
    }
    if (a === 'prev') {
      if (b && b.i > 0) { b.stop(); b.go(b.i - 1, true); return; }
      if (S.i > 0) { S.i--; S.reveal = false; render(false, true); } return;
    }
    if (a === 'first') { S.i = 0; S.reveal = false; return render(); }
    if (a === 'last') { S.i = S.slides.length - 1; S.reveal = false; return render(); }
  }
  function render(keepStep, atEnd) {
    const sl = S.slides[S.i], st = ov.querySelector('.pr-stage');
    const step = keepStep && S.board ? S.board.i : 0;
    if (S.board) S.board.stop(); S.board = null;
    ov.querySelector('.pr-t').textContent = S.title;
    ov.querySelector('.pr-n').textContent = (S.i + 1) + ' / ' + S.slides.length;
    ov.querySelector('.pr-prog i').style.width = ((S.i + 1) / S.slides.length * 100) + '%';
    ov.querySelector('[data-a="play"]').style.visibility = (sl.t === 'board' && (sl.frames || []).length > 1) ? 'visible' : 'hidden';
    let html = '';
    if (sl.t === 'title') html = `<div class="pr-title"><p class="pr-k">${h(sl.kicker || '')}</p><h1>${h(sl.title)}</h1>${sl.sub ? `<p class="pr-sub">${h(sl.sub)}</p>` : ''}</div>`;
    if (sl.t === 'board' || sl.t === 'question' || sl.t === 'zone') html = `<div class="pr-bw"><h2 class="pr-h">${h(sl.t === 'question' ? 'Lee la situación' : sl.title)}</h2><div class="pr-board"></div><p class="pr-cap"></p></div>`;
    if (sl.t === 'list') html = `<div class="pr-cols${sl.side ? ' two' : ''}"><div><h2 class="pr-h">${h(sl.title)}</h2>${list(sl.items, sl.cls)}</div>${sl.side ? `<div><h2 class="pr-h">${h(sl.side.title)}</h2>${list(sl.side.items, sl.side.cls || '')}</div>` : ''}</div>`;
    if (sl.t === 'quote') html = `<div class="pr-title"><p class="pr-k">${h(sl.title)}</p><blockquote>${h(sl.text)}</blockquote>${sl.by ? `<p class="pr-sub">${h(sl.by)}</p>` : ''}</div>`;
    if (sl.t === 'roles') html = `<div class="pr-cols"><div><h2 class="pr-h">${h(sl.title)}</h2><table class="pr-table"><tbody>${sl.roles.map(r => `<tr><th>${h(r.r)}</th><td><span class="pr-tag">${h(ROL[r.rol] || r.rol || '')}</span>${h(r.tarea)}</td></tr>`).join('')}</tbody></table></div></div>`;
    st.innerHTML = html;
    if (sl.t === 'board' || sl.t === 'question' || sl.t === 'zone') {
      const el = st.querySelector('.pr-board'), cap = st.querySelector('.pr-cap');
      const frames = sl.t === 'question' ? [sl.q.frame] : sl.t === 'zone' ? [sl.frame] : sl.frames;
      const b = new HZBoard(el, { controls: false, horizontal: true, campo: sl.campo || null, zoom: sl.zoom, grid: S.grid || sl.t === 'zone', turf: S.turf });
      if (!S.turf) el.classList.remove('turf');
      b.onStep = () => { cap.textContent = sl.t === 'question' ? '' : ((b.cur && b.cur.texto) || sl.caption || sl.sub || ''); };
      b.load(frames || [], atEnd ? (frames || []).length - 1 : step);
      if (sl.t === 'zone') { b.zoneSel = sl.zid; b.draw(); }
      cap.textContent = (b.cur && b.cur.texto) || sl.caption || sl.sub || '';
      if (sl.t === 'question') {
        const q = sl.q;
        b.setMarks((q.opciones || []).map((o, k) => ({ marca: o.marca || [0, 0], estado: S.reveal ? (k === +q.correcta ? 'ok' : '') : '' })), () => { });
        cap.innerHTML = `<b>${h(q.enunciado)}</b>` + (q.opciones || []).map((o, k) => `<span class="pr-opt${S.reveal && k === +q.correcta ? ' ok' : ''}">${k + 1}. ${h(o.texto || o)}</span>`).join('') + (S.reveal ? `<span class="pr-exp">${h(q.explicacion || '')}</span>` : '<span class="pr-hint">Pulsa R o → para ver la respuesta</span>');
      }
      if (sl.t === 'zone') cap.innerHTML = `<span class="pr-zl">${h(sl.caption || '')}</span>` + (sl.debe ? `<span class="pr-do">${sl.debe.map(t => '✓ ' + h(t)).join('<br>')}</span>` : '') + (sl.noDebe ? `<span class="pr-dont">${sl.noDebe.map(t => '✗ ' + h(t)).join('<br>')}</span>` : '');
      if (sl.t === 'question' || sl.t === 'zone') b.onStep = null; else b.onStep();
      S.board = b; requestAnimationFrame(fit);
    }
  }
  function fit() {
    if (!S || !S.board || !ov) return;
    const el = S.board.el, stage = el.querySelector('.b-stage');
    const ar = (stage.style.aspectRatio || '111 / 74').split('/').map(Number);
    const r = ar[0] / ar[1];
    const cap = ov.querySelector('.pr-cap'), hd = ov.querySelector('.pr-h');
    const availH = ov.querySelector('.pr-stage').clientHeight - (hd ? hd.offsetHeight + 12 : 0) - (cap ? Math.min(cap.scrollHeight, window.innerHeight * .28) + 16 : 0);
    const availW = ov.querySelector('.pr-stage').clientWidth;
    el.style.width = Math.max(240, Math.min(availW, availH * r)) + 'px';
  }

  /* ---------- vista: lista de proyección ---------- */
  H.V.proyeccion = (m) => {
    const draw = () => {
      const q = Q.get().map((it, i) => ({ it, i, r: resolve(it) })).filter(x => x.r);
      m.innerHTML = `<section class="band"><h1>Proyectar</h1><p class="lead">Arma la charla de tu reunión técnica o del vestuario: añade lecciones, formaciones, movimientos, jugadas de ABP o tus pizarras con el botón "Añadir a la lista" y proyéctalas seguidas.</p></section>
        <div class="row" style="margin:22px 0"><button class="cta" id="all" ${q.length ? '' : 'disabled'}>Proyectar la lista (${q.reduce((a, x) => a + x.r.slides.length, 0)} diapositivas)</button><button class="btn ghost" id="clr" ${q.length ? '' : 'disabled'}>Vaciar la lista</button></div>
        ${q.length ? `<div class="tbl"><table><tbody>${q.map((x, n) => `<tr><td style="width:44px" class="muted">${n + 1}</td><td><strong>${h(x.r.name)}</strong><br><span class="muted">${h({ leccion: 'Lección', formacion: 'Formación', movimiento: 'Movimiento', abp: 'Balón parado', pizarra: 'Pizarra' }[x.it.k] || '')} · ${x.r.slides.length} diapositivas</span></td><td style="text-align:right;white-space:nowrap"><button class="btn small ghost" data-up="${x.i}" aria-label="Subir">↑</button> <button class="btn small ghost" data-dn="${x.i}" aria-label="Bajar">↓</button> <button class="btn small ghost" data-pl="${x.i}">Proyectar</button> <button class="btn small ghost" data-rm="${x.i}" aria-label="Quitar">✕</button></td></tr>`).join('')}</tbody></table></div>`
          : '<div class="empty">La lista está vacía. En cualquier lección, formación, movimiento, jugada de ABP o pizarra, pulsa "Añadir a la lista".</div>'}
        <h2>Consejos para proyectar</h2>
        <ul class="clean"><li>Conecta el computador al proyector, abre la presentación y pulsa <b>F</b> para pantalla completa.</li><li>Un control de presentaciones (clicker) avanza los pasos de cada jugada y las diapositivas.</li><li>En salones muy iluminados, pulsa <b>T</b> para cambiar la pizarra a césped verde: se ve mejor con proyectores débiles.</li><li><b>B</b> pone la pantalla en negro para que el grupo te mire a ti.</li><li>En las preguntas, deja que los jugadores respondan antes de pulsar <b>R</b>.</li></ul>`;
      const all = m.querySelector('#all'); if (all) all.onclick = () => open(q.flatMap(x => [{ t: 'title', kicker: 'Siguiente', title: x.r.name }].concat(x.r.slides)), 'Lista de proyección');
      const clr = m.querySelector('#clr'); if (clr) clr.onclick = () => { Q.set([]); draw(); };
      const sw = (i, d) => { const a = Q.get(); const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; Q.set(a); draw(); };
      m.querySelectorAll('[data-up]').forEach(b => b.onclick = () => sw(+b.dataset.up, -1));
      m.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => sw(+b.dataset.dn, 1));
      m.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const a = Q.get(); a.splice(+b.dataset.rm, 1); Q.set(a); draw(); });
      m.querySelectorAll('[data-pl]').forEach(b => b.onclick = () => { const r = resolve(Q.get()[+b.dataset.pl]); if (r) open(r.slides, r.name); });
    };
    draw();
  };

  /* ---------- botones reutilizables ---------- */
  function buttons(kind, id, data, dark) {
    const wrap = document.createElement('div'); wrap.className = 'row pr-btns';
    wrap.innerHTML = `<button class="${dark ? 'cta' : 'btn'} small" data-p="1">▶ Proyectar</button><button class="${dark ? 'ghost-d' : 'btn ghost'} small" data-q="1">+ Añadir a la lista</button>`;
    wrap.querySelector('[data-p]').onclick = () => { const r = resolve({ k: kind, id, data: typeof data === 'function' ? data() : data }); if (r) open(r.slides, r.name); };
    wrap.querySelector('[data-q]').onclick = () => { const d = typeof data === 'function' ? data() : data; addToQueue(d ? { k: kind, id: 'p' + Date.now(), data: clone(d) } : { k: kind, id }); };
    return wrap;
  }
  window.HZPresent = { open, close, B, buttons, addToQueue, resolve };
}
