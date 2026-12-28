/* HZ Training Board – v2: Mapa de zonas (modelo Jaguares), movimientos y ABP */
{
  const { D, S, V, h, $, $$, url, lsGet, lsSet, boardIn } = window.HZ;
  const clone = o => JSON.parse(JSON.stringify(o || {}));
  const FASES = { of: 'Con balón', def: 'Sin balón', tad: 'Al perder', tda: 'Al recuperar' };
  const SIST = [['433', '1-4-3-3'], ['4231', '1-4-2-3-1'], ['532', '1-5-3-2'], ['3412', '1-3-4-1-2']];
  const TIPO = { EI: 'ext', ED: 'ext', II: 'int', ID: 'int', C: 'cen' };
  const CARN = { EI: 'Exterior izquierdo', II: 'Interior izquierdo', C: 'Central', ID: 'Interior derecho', ED: 'Exterior derecho' };
  const FASE_VIEW = { of: 'ataque', def: 'defensa', tad: 'ataque', tda: 'defensa' };
  const ROL = { rematador: 'Rematador', bloqueador: 'Bloqueador', arrastre: 'Arrastre', lanzador: 'Lanzador', rechace: 'Rechace', vigilancia: 'Vigilancia', zonal: 'Zonal', marca: 'Marca', barrera: 'Barrera', portero: 'Portero' };
  const CLASES = { corner: 'Córner', 'tl-lateral': 'Tiro libre lateral', 'tl-frontal': 'Tiro libre frontal', banda: 'Saque de banda', meta: 'Saque de meta', inicio: 'Saque inicial', penal: 'Penal' };
  const list = (a, cls = 'clean') => a && a.length ? `<ul class="${cls}">${a.map(t => `<li>${h(t)}</li>`).join('')}</ul>` : '';
  const mov = id => (D.movimientos || []).find(m => m.id === id);

  async function loadV2() {
    if (D._v2) return; D._v2 = true;
    const get = f => fetch('data/' + f + '.json').then(r => r.ok ? r.json() : null).catch(() => null);
    const [z, m, a] = await Promise.all([get('zonas'), get('movimientos'), get('abp')]);
    D.zonas = z && z.contenido ? z : { franjas: [], carriles: [], contenido: {} };
    D.movimientos = Array.isArray(m) ? m : [];
    D.abp = Array.isArray(a) ? a : [];
  }

  /* ---------- visor de movimiento ---------- */
  function showMov(el, m) {
    if (!m) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="card"><div><span class="tag ${h(m.fase)}">${h(FASES[m.fase] || m.fase)}</span> ${m.modelo === 'propio' ? '<span class="tag mod">Modelo propio</span>' : ''}</div><h3>${h(m.nombre)}</h3><p>${h(m.descripcion)}</p>
      <div class="two"><div class="mvb"></div><div>${m.cuando && m.cuando.length ? `<p class="muted" style="margin:0">Cuándo usarlo</p>${list(m.cuando)}` : ''}${m.claves && m.claves.length ? `<p class="muted" style="margin:0">Claves</p>${list(m.claves)}` : ''}${m.errores && m.errores.length ? `<p class="muted" style="margin:0">Errores</p>${list(m.errores, 'clean dont')}` : ''}${m.categoria ? `<p class="muted">${h(m.categoria)}</p>` : ''}</div></div></div>`;
    const b = boardIn($('.mvb', el), m.frames || [], { titulo: m.nombre });
    if (window.HZPresent) $('.card', el).appendChild(HZPresent.buttons('movimiento', m.id));
    if (window.HZE) { const xv = document.createElement('div'); $('.card', el).appendChild(xv); HZE.videos(xv, { k: 'movimiento', id: m.id }, 'Videos de este movimiento'); }
    setTimeout(() => b.play(), 400);
  }

  /* ---------- MAPA DE ZONAS ---------- */
  V.zonas = async (m) => {
    m.innerHTML = '<p class="muted">Cargando zonas…</p>';
    await loadV2();
    let fase = lsGet('zF', 'of'), sis = lsGet('zS', '433'), zid = lsGet('zZ', 'Z2B-ED'), mf = 'todas';
    const goM = S.goto && S.goto.k === 'mv' ? mov(S.goto.id) : null; if (S.goto && S.goto.k === 'mv') S.goto = null;
    const Z = D.zonas;
    m.innerHTML = `<section class="band"><h1>Mapa de zonas</h1><p class="lead">La cancha del modelo Jaguares: 5 carriles × 4 zonas por fases. Toca una zona para ver qué debe y qué no debe hacer el equipo y cada puesto, en cada fase.</p></section>
      <div class="chips" id="zf">${Object.entries(FASES).map(([k, n]) => `<button class="chip" data-f="${k}">${n}</button>`).join('')}</div>
      <div class="chips" id="zs">${SIST.map(([k, n]) => `<button class="chip" data-s="${k}">${n}</button>`).join('')}</div>
      <div class="two"><div><div id="zb"></div><p class="muted">Zona 1: inicio · Zonas 2A y 2B: elaboración · Zona 3: finalización. Carriles: exterior, interior y central.</p></div><div id="zp"></div></div>
      <h2 id="mvh">Movimiento</h2><div id="mv"><p class="muted">Elige un movimiento recomendado de la zona o del catálogo.</p></div>
      <h2>Catálogo de movimientos</h2><div class="chips" id="mf"><button class="chip" data-m="todas">Todos</button>${Object.entries(FASES).map(([k, n]) => `<button class="chip" data-m="${k}">${n}</button>`).join('')}</div><div class="grid" id="mc"></div>`;
    const B = new HZBoard($('#zb', m), { controls: true, auto: false, grid: true });
    B.el.classList.add('zonal');
    B.onZone = id => { zid = id; lsSet('zZ', zid); B.zoneSel = id; B.draw(); panel(); };
    const pos = () => { const f = D.formaciones.find(x => x.id === sis); return f ? clone(f.posiciones[FASE_VIEW[fase]] || f.posiciones.nominal) : []; };
    const drawB = () => { B.zoneSel = zid; B.load([{ texto: '', eq: pos() }]); };
    const panel = () => {
      const [fr, ca] = zid.split('-'); const tipo = TIPO[ca];
      const F = (Z.franjas || []).find(x => x.id === fr) || {}; const blk = ((Z.contenido || {})[fr + '-' + tipo] || {})[fase] || {};
      const fz = fase === 'of' || fase === 'tda' ? F.ofensivo : F.defensivo;
      const roles = (blk.roles || {})[sis] || [];
      $('#zp', m).innerHTML = `<div class="card"><p class="muted" style="margin:0">${h(F.nombre || fr)} · ${h(CARN[ca] || ca)}</p><h2 style="margin-top:4px">${h(FASES[fase])}</h2>
        ${blk.riesgo ? `<span class="tag risk-${h(blk.riesgo)}">Riesgo ${h(blk.riesgo)}</span>` : ''}
        ${blk.objetivo ? `<p><strong>${h(blk.objetivo)}</strong></p>` : ''}
        ${blk.consigna ? `<div class="note"><strong>Consigna:</strong> ${h(blk.consigna)}</div>` : ''}
        ${fz && fz.adn && fz.adn.length ? `<p class="muted" style="margin:10px 0 2px">ADN Jaguares en esta zona${fz.objetivo ? ' · ' + h(fz.objetivo) : ''}</p>${list(fz.adn)}` : ''}
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px"><div><h3>Debe</h3>${list(blk.debe, 'do')}</div><div><h3>No debe</h3>${list(blk.noDebe, 'dont')}</div></div>
        ${roles.length ? `<h3>Por puesto (${h(SIST.find(s => s[0] === sis)[1])})</h3><table><tbody>${roles.map(r => `<tr><th style="white-space:nowrap">${h(r.puesto)}</th><td>${h(r.deber)}</td></tr>`).join('')}</tbody></table>` : ''}
        ${(blk.movimientos || []).length ? `<h3>Movimientos recomendados</h3><div class="chips">${blk.movimientos.map(id => mov(id) ? `<button class="chip" data-mv="${h(id)}">${h(mov(id).nombre)}</button>` : '').join('')}</div>` : ''}
        ${!blk.objetivo ? '<p class="muted">Contenido de esta zona en preparación.</p>' : ''}</div>`;
      if (window.HZPresent && blk.objetivo) { const pb = document.createElement('button'); pb.className = 'btn small'; pb.textContent = '▶ Proyectar esta zona'; pb.style.marginTop = '12px'; pb.onclick = () => HZPresent.open([{ t: 'zone', title: (F.nombre || fr) + ' · ' + (CARN[ca] || ca) + ' · ' + FASES[fase], frame: { eq: pos() }, zid, caption: blk.objetivo, debe: blk.debe, noDebe: blk.noDebe }].concat((blk.movimientos || []).map(mov).filter(Boolean).flatMap(x => HZPresent.B.movimiento(x))), 'Mapa de zonas'); $('#zp .card', m).appendChild(pb); }
      $$('#zp [data-mv]', m).forEach(b => b.onclick = () => { showMov($('#mv', m), mov(b.dataset.mv)); $('#mvh', m).scrollIntoView({ behavior: 'smooth' }); });
    };
    const sync = () => {
      $$('#zf .chip', m).forEach(c => c.classList.toggle('on', c.dataset.f === fase));
      $$('#zs .chip', m).forEach(c => c.classList.toggle('on', c.dataset.s === sis));
      drawB(); panel();
    };
    $$('#zf .chip', m).forEach(c => c.onclick = () => { fase = c.dataset.f; lsSet('zF', fase); sync(); });
    $$('#zs .chip', m).forEach(c => c.onclick = () => { sis = c.dataset.s; lsSet('zS', sis); sync(); });
    const cat = () => {
      $$('#mf .chip', m).forEach(c => c.classList.toggle('on', c.dataset.m === mf));
      $('#mc', m).innerHTML = D.movimientos.filter(x => mf === 'todas' || x.fase === mf).map(x => `<button class="card" style="text-align:left;cursor:pointer" data-mv="${h(x.id)}"><span class="tag ${h(x.fase)}">${h(FASES[x.fase] || '')}</span> ${x.modelo === 'propio' ? '<span class="tag mod">Modelo propio</span>' : ''}<h3>${h(x.nombre)}</h3><p class="muted">${h(x.descripcion)}</p></button>`).join('') || '<div class="empty">Catálogo en preparación.</div>';
      $$('#mc [data-mv]', m).forEach(b => b.onclick = () => { showMov($('#mv', m), mov(b.dataset.mv)); $('#mvh', m).scrollIntoView({ behavior: 'smooth' }); });
    };
    $$('#mf .chip', m).forEach(c => c.onclick = () => { mf = c.dataset.m; cat(); });
    sync(); cat();
    if (goM) { showMov($('#mv', m), goM); setTimeout(() => $('#mvh', m).scrollIntoView({ behavior: 'smooth' }), 60); }
  };

  /* ---------- ABP ---------- */
  V.abp = async (m) => {
    m.innerHTML = '<p class="muted">Cargando ABP…</p>';
    await loadV2();
    let tab = lsGet('abpT', 'of'), cl = 'todas', sel = null;
    const goA = S.goto && S.goto.k === 'abp' ? D.abp.find(x => x.id === S.goto.id) : null; if (S.goto && S.goto.k === 'abp') S.goto = null;
    if (goA) { tab = goA.tipo === 'def' ? 'def' : 'of'; lsSet('abpT', tab); }
    m.innerHTML = `<section class="band"><h1>Acciones a balón parado</h1><p class="lead">Jugadas animadas con roles y señales, la defensa de ABP por puesto y tus propias jugadas para el equipo.</p></section>
      <div class="chips" id="tb">${[['of', 'Ofensivas'], ['def', 'Defensivas'], ['mias', 'Jugadas del cuerpo técnico']].map(([k, n]) => `<button class="chip" data-t="${k}">${n}</button>`).join('')}</div>
      <div id="body"></div>`;
    const body = $('#body', m);
    const drawTabs = () => $$('#tb .chip', m).forEach(c => c.classList.toggle('on', c.dataset.t === tab));
    const detail = (el, a) => {
      el.innerHTML = `<div class="card"><div><span class="tag bp">${h(CLASES[a.clase] || a.clase)}</span><span class="tag">${a.tipo === 'def' ? 'Defensiva' : 'Ofensiva'}</span>${a.senal ? `<span class="tag">Señal: ${h(a.senal)}</span>` : ''}</div>
        <h2 style="margin-top:6px">${h(a.nombre)}</h2><p>${h(a.resumen || '')}</p>
        <div class="two"><div class="ab"></div><div>
          ${(a.roles || []).length ? `<h3>Roles</h3><table><tbody>${a.roles.map(r => `<tr><th style="white-space:nowrap">${h(r.r)}</th><td><span class="tag">${h(ROL[r.rol] || r.rol || '')}</span> ${h(r.tarea)}</td></tr>`).join('')}</tbody></table>` : ''}
        </div></div>
        <div class="grid" style="margin-top:10px">${a.claves && a.claves.length ? `<div><h3>Claves</h3>${list(a.claves, 'do')}</div>` : ''}${a.errores && a.errores.length ? `<div><h3>Errores</h3>${list(a.errores, 'dont')}</div>` : ''}${a.variantes && a.variantes.length ? `<div><h3>Variantes</h3>${list(a.variantes)}</div>` : ''}</div>
        ${a.avisoCabeceo ? `<div class="note"><strong>Aviso de cabeceo:</strong> ${h(a.avisoCabeceo)}</div>` : ''}${a.categorias ? `<p class="muted">${h(a.categorias)}</p>` : ''}
        ${a.fuente && url(a.fuente.url) ? `<p class="muted"><a href="${h(url(a.fuente.url))}" target="_blank" rel="noopener">${h(a.fuente.titulo || 'Fuente')}</a></p>` : ''}
        <div class="row"><button class="btn small" id="cp">Usar como base para una jugada propia</button></div></div>`;
      const b = boardIn($('.ab', el), a.frames || [], { zoom: 'area', titulo: a.nombre }); setTimeout(() => b.play(), 400);
      if (window.HZPresent) $('#cp', el).parentNode.appendChild(HZPresent.buttons('abp', a.id));
      if (window.HZE) { const xv = document.createElement('div'); $('.card', el).appendChild(xv); HZE.videos(xv, { k: 'abp', id: a.id }, 'Videos de esta jugada'); }
      $('#cp', el).onclick = () => { tab = 'mias'; lsSet('abpT', tab); drawTabs(); builder(clone(a)); };
    };
    const library = () => {
      const items = D.abp.filter(a => a.tipo === tab);
      const clases = [...new Set(items.map(a => a.clase))];
      body.innerHTML = `<div class="chips" id="cl"><button class="chip" data-c="todas">Todas</button>${clases.map(c => `<button class="chip" data-c="${h(c)}">${h(CLASES[c] || c)}</button>`).join('')}</div><div class="grid" id="ls"></div><div id="dt" style="margin-top:16px"></div>`;
      const draw = () => {
        $$('#cl .chip', body).forEach(c => c.classList.toggle('on', c.dataset.c === cl));
        $('#ls', body).innerHTML = items.filter(a => cl === 'todas' || a.clase === cl).map(a => `<button class="card" style="text-align:left;cursor:pointer" data-a="${h(a.id)}"><span class="tag bp">${h(CLASES[a.clase] || a.clase)}</span><h3>${h(a.nombre)}</h3><p class="muted">${h(a.resumen || '')}</p></button>`).join('') || '<div class="empty">Biblioteca en preparación.</div>';
        $$('#ls [data-a]', body).forEach(b => b.onclick = () => { sel = D.abp.find(x => x.id === b.dataset.a); detail($('#dt', body), sel); $('#dt', body).scrollIntoView({ behavior: 'smooth' }); });
      };
      $$('#cl .chip', body).forEach(c => c.onclick = () => { cl = c.dataset.c; draw(); });
      draw();
    };
    const builder = (seed) => {
      const blank = { texto: '', eq: [], rv: [], flechas: [], zonas: [], material: [] };
      body.innerHTML = `<div class="two"><div>
          <div class="row" style="margin-bottom:8px"><input id="an" placeholder="Nombre de la jugada" value="${h(seed ? seed.nombre + ' (variante)' : '')}" style="flex:1 1 200px"><select id="ac" style="flex:0 1 190px">${Object.entries(CLASES).map(([k, n]) => `<option value="${k}" ${seed && seed.clase === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          <div id="ae"></div>
          <div class="tools" style="margin-top:8px">${[['mover', 'Mover'], ['eq', 'Azul'], ['rv', 'Rojo'], ['balon', 'Balón'], ['pase', 'Pase'], ['desmarque', 'Desmarque'], ['zona-c', 'Zona'], ['borrar', 'Borrar']].map(([k, n]) => `<button class="tool" data-t="${k}">${n}</button>`).join('')}</div>
          <label for="atx" style="margin-top:8px">Texto del paso</label><input id="atx">
          <div class="row" style="margin-top:8px"><button class="btn small" id="aadd">+ Paso</button><button class="btn ghost small" id="adel">Eliminar paso</button></div>
        </div><div>
          <label for="as">Señal (gesto, número o palabra)</label><input id="as" value="${h(seed && seed.senal || '')}">
          <label for="ar" style="margin-top:8px">Roles (uno por línea: "9: remata primer palo")</label><textarea id="ar" style="min-height:160px">${h(seed ? (seed.roles || []).map(r => `${r.r}: ${(ROL[r.rol] || r.rol || '')} – ${r.tarea}`).join('\n') : '')}</textarea>
          <label for="ak" style="margin-top:8px">Claves y notas</label><textarea id="ak">${h(seed ? (seed.claves || []).join('\n') : '')}</textarea>
          <div class="row" style="margin-top:10px"><button class="btn" id="asv">Guardar para el equipo</button></div><p class="muted" id="amsg"></p>
          <h3>Jugadas guardadas</h3><div id="al"></div>
        </div></div>`;
      const B = new HZBoard($('#ae', body), { editable: true, zoom: 'area' });
      B.load(seed && seed.frames && seed.frames.length ? seed.frames : [Object.assign(clone(blank), { eq: [{ r: 'L', x: 104, y: 67 }], balon: [104.3, 67.3] })]);
      const tx = $('#atx', body); const sync = () => { tx.value = (B.cur && B.cur.texto) || ''; }; B.onStep = sync; sync();
      tx.oninput = () => { B.cur.texto = tx.value; B.frames[B.i] = clone(B.cur); B.ui(); };
      const setT = t => { B.tool = t; $$('.tool', body).forEach(b => b.classList.toggle('on', b.dataset.t === t)); };
      $$('.tool', body).forEach(b => b.onclick = () => setT(b.dataset.t)); setT('mover');
      $('#aadd', body).onclick = () => { B.frames.splice(B.i + 1, 0, clone(B.cur)); B.frames[B.i + 1].flechas = []; B.frames[B.i + 1].texto = ''; B.go(B.i + 1); };
      $('#adel', body).onclick = () => { if (B.frames.length > 1) { B.frames.splice(B.i, 1); B.go(Math.max(0, B.i - 1)); } };
      const msg = t => $('#amsg', body).textContent = t;
      $('#asv', body).onclick = async () => {
        const d = { nombre: $('#an', body).value.slice(0, 120), clase: $('#ac', body).value, senal: $('#as', body).value.slice(0, 120), roles: $('#ar', body).value.slice(0, 3000), claves: $('#ak', body).value.slice(0, 3000), frames: B.frames, t: Date.now(), autor: S.uid || '' };
        if (!d.nombre.trim()) { msg('Ponle nombre a la jugada.'); return; }
        if (!S.db) { const l = lsGet('abpMias', []); l.unshift(d); lsSet('abpMias', l.slice(0, 40)); msg('Guardada en este dispositivo.'); mine(l); return; }
        try { await S.db.collection('abp').add(d); msg('Guardada y compartida con el cuerpo técnico.'); } catch { msg('No se pudo guardar.'); }
      };
      const al = $('#al', body);
      const mine = l => {
        al.innerHTML = l.length ? l.map((d, i) => `<div class="card" style="margin-bottom:8px"><strong>${h(d.nombre)}</strong> <span class="tag">${h(CLASES[d.clase] || d.clase)}</span>${d.senal ? ` <span class="tag">Señal: ${h(d.senal)}</span>` : ''}<p class="muted" style="white-space:pre-wrap">${h(d.roles || '')}</p><button class="btn small" data-o="${i}">Abrir</button></div>`).join('') : '<div class="empty">Aún no hay jugadas propias.</div>';
        $$('[data-o]', al).forEach(b => b.onclick = () => { const d = l[+b.dataset.o]; builder({ nombre: d.nombre.replace(/ \(variante\)$/, ''), clase: d.clase, senal: d.senal, roles: [], claves: String(d.claves || '').split('\n').filter(Boolean), frames: d.frames }); $('#ar', body).value = d.roles || ''; $('#an', body).value = d.nombre; });
      };
      if (S.db) { try { const unsub = S.db.collection('abp').orderBy('t', 'desc').limit(40).onSnapshot(s => mine(s.docs.map(x => x.data())), () => { al.innerHTML = '<div class="empty">No se pudo leer la lista.</div>'; }); window.addEventListener('hashchange', unsub, { once: true }); } catch { } }
      else mine(lsGet('abpMias', []));
    };
    const render = () => { drawTabs(); if (tab === 'mias') builder(null); else library(); };
    $$('#tb .chip', m).forEach(c => c.onclick = () => { tab = c.dataset.t; lsSet('abpT', tab); cl = 'todas'; render(); });
    render();
    if (goA && $('#dt', body)) { sel = goA; detail($('#dt', body), goA); setTimeout(() => $('#dt', body).scrollIntoView({ behavior: 'smooth' }), 60); }
  };

  /* ---------- Modelo propio de Juan (construido en Los Calidosos; 24/12/2026) ---------- */
  window.HZ.MODELO_PROPIO = {
    sistema: '1-3-4-3 con el 6 entre los centrales y el 2 de carrilero (1-3-4-1-2 con un 10 creativo) · sin esos perfiles, línea de 4: 1-4-3-3 o 1-4-2-3-1',
    idea: 'Equipo sólido y concentrado que alterna el juego directo y vertiginoso con la tenencia, ataca con mucho volumen y presiona de forma asfixiante.',
    of: 'Alternancia: juego directo, vertical y vertiginoso, o tenencia, pase progresivo y juego más horizontal\nZona 1 – Evitar la lateralización: no pasar entre centrales a la misma altura si hay marca cerca\nTercer hombre: toco y paso por la espalda, pase al vacío, triangular al rival para llevar el balón a zonas sin rival\nVolumen de ataque alto: los extremos entran al área y el 9 lee el juego buscando el momento preciso\nCarrileros de ida y vuelta: pisan el área o los carriles exteriores para surtir el área de balón aéreo\nVolante creativo (10): rompe esquemas, guiones y partidos trabados\nVolante de recuperación (6): arma, construye y surte el ataque\nRaumdeuter: el jugador que interpreta y ataca los espacios\nCreatividad con responsabilidad táctica: atreverse a romper el esquema tras leer el juego; si no se arriesga no se llega al arco rival',
    tad: 'Presión asfixiante: hacer daño constantemente\nPreparación física para la máxima exigencia',
    def: 'Solidez defensiva y concentración máxima\nBloques medios y altos: defensas rápidos y decididos a neutralizar el ataque rival\nDefenderse soltando la pelota: si el equipo no da garantías con el balón, entregarlo y defender celosamente cada espacio',
    tda: 'Ataque directo del portero: si recupera en las manos, balón directo a los extremos para hacer daño en transición rápida',
    bp: '',
    innegociables: 'Pase preciso: con la fuerza justa y con intención de progresar\nLa voz: cada pase con un impulso que motive, contagie al equipo y presione psicológicamente al rival\nVoces del campo: ¡te caen!, ¡ojo la espalda!, ¡dale la vuelta!, ¡reinicia!, ¡vas solo!, ¡propón duelo!, ¡busca arco!\nCalidad técnica e inteligencia de juego'
  };
  // comparación del modelo Jaguares con el modelo propio: lo que coincide son principios que Juan trae trabajando desde hace años
  const DOS = {
    ambos: [['Presionar siempre', 'predisposición a presionar y presión tras pérdida', 'presión asfixiante, hacer daño constantemente'],
      ['Atacar lejos de nuestro arco', 'jugar el mayor tiempo en campo rival', 'atacar con bloques medios y altos'],
      ['Llegar al área con gente', 'ocupar el área: aparecer, llegar, no estar', 'volumen de ataque alto, extremos dentro del área'],
      ['Bandas que suben', 'amplios atacando, desdoble', 'laterales o carrileros de ida y vuelta'],
      ['Llevar el balón donde no hay rival', 'fácil, rápido, al libre; buscar el opuesto', 'tercer hombre, triangular hacia zonas sin rival'],
      ['Atacar rápido al recuperar', 'contraataque como recurso', 'ataque directo del portero a los extremos'],
      ['Entrega', 'entrega total y permanente', 'preparación para la máxima exigencia']],
    jaguares: ['Tener la pelota es obligación: posesión en posición. En Jaguares hay más calidad y más cantidad, también en los centrales.', 'Defensa zonal plegada y compacta, con tareas por zona (Z1 a Z3).', 'No pelotero, no especulador, no violento, no dependiente.'],
    propio: ['Defenderse sin la pelota cuando los centrales no son tan técnicos (así se trabajó en Los Calidosos): entregarla y defender cada espacio.', 'Alternar juego directo y tenencia.', 'La voz como herramienta en cada pase.', 'Creatividad con responsabilidad táctica.', 'El 10 creativo y el Raumdeuter.', 'El 6 que arma y construye.', 'El sistema según los perfiles: 1-3-4-3, 1-3-4-1-2 con un 10, o línea de 4.']
  };
  // comandos de voz que usan los jugadores de Juan (28/12/2026)
  const VOCES = [
    ['Alerta', '«¡Te caen!»', 'Le va a llegar una marca.'],
    ['Alerta', '«¡Ojo la espalda!»', 'Hay un rival o un espacio detrás que no está viendo.'],
    ['Alerta', '«¡Vas solo!»', 'No tiene marca: hay tiempo para controlar y avanzar.'],
    ['Dirección de juego', '«¡Dale la vuelta!»', 'Darle salida al juego hacia el lado opuesto de la cancha.'],
    ['Dirección de juego', '«¡Reinicia!»', 'No hay paso: volver atrás y empezar de nuevo la jugada.'],
    ['Dirección de juego', '«¡Apóyate!»', 'Usar al compañero cercano que da seguridad.'],
    ['Dirección de juego', '«¡Toca de una!» · «¡Toca de primera!»', 'Pasar sin controlar.'],
    ['Dirección de juego', '«¡Toca y muévete!»', 'Pasar y ofrecerse de nuevo enseguida.'],
    ['Dirección de juego', '«¡Aguanta la pelota!»', 'Protegerla mientras llegan los compañeros.'],
    ['Motivación para atacar', '«¡Propón duelo!»', 'Encarar en el 1 contra 1.'],
    ['Motivación para atacar', '«¡Busca arco!» · «¡Pega!»', 'Perfilarse y rematar.']];
  window.HZ.dosClubes = el => {
    if (!el) return;
    el.innerHTML = `<h2>Modelo Jaguares y modelo propio</h2><p class="muted">El modelo propio es el trabajo de Juan, construido en Los Calidosos. Lo que coincide se trabaja en los dos: son principios que Juan trae trabajando desde hace años. Cada modelo tiene además lo suyo.</p>
      <div class="tbl"><table class="stack"><thead><tr><th>En los dos modelos</th><th>Cómo lo dice el modelo Jaguares</th><th>Cómo lo dice el modelo propio</th></tr></thead><tbody>${DOS.ambos.map(([a, j, c]) => `<tr><td data-l="En los dos modelos"><strong>${h(a)}</strong></td><td data-l="Modelo Jaguares">${h(j)}</td><td data-l="Modelo propio">${h(c)}</td></tr>`).join('')}</tbody></table></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))">
        <div><h3>Solo en el modelo Jaguares</h3><ul class="clean">${DOS.jaguares.map(t => `<li>${h(t)}</li>`).join('')}</ul></div>
        <div><h3>Solo en el modelo propio</h3><ul class="clean">${DOS.propio.map(t => `<li>${h(t)}</li>`).join('')}</ul></div>
      </div>
      <h2>La voz: innegociable del modelo propio</h2><p>Cada pase va acompañado de un impulso con la voz que motiva, contagia al equipo y presiona psicológicamente al rival. Los jugadores usan voces de alerta, de dirección de juego, de motivación y de corrección. Para corregir usan casi las mismas indicaciones. Estas son algunas:</p>
      <div class="tbl"><table class="stack"><thead><tr><th>Tipo</th><th>Voz</th><th>Qué significa</th></tr></thead><tbody>${VOCES.map(([a, b, c]) => `<tr><td data-l="Tipo"><strong>${h(a)}</strong></td><td data-l="Voz">${h(b)}</td><td data-l="Qué significa">${h(c)}</td></tr>`).join('')}</tbody></table></div>
      <ul class="clean"><li>Voces cortas, de una o dos palabras, y las mismas para todos.</li><li>En las tareas: el pase sin voz no vale, o el punto vale doble si hubo voz antes del pase.</li><li>La presión al rival se hace con energía y volumen, nunca con insultos ni gritándole para distraerlo: eso se sanciona con amarilla.</li></ul>
      <h2>Pizarras del modelo propio</h2><div class="grid" id="mpz"></div>`;
    Promise.resolve(loadV2()).then(() => { const g = $('#mpz', el); if (g) g.innerHTML = (D.movimientos || []).filter(x => x.modelo === 'propio').map(x => `<a class="card" href="#mv/${h(x.id)}"><span class="tag ${h(x.fase)}">${h(FASES[x.fase] || '')}</span><h3>${h(x.nombre)}</h3><p class="muted">${h(x.descripcion)}</p></a>`).join(''); });
  };

  /* ---------- Modelo: base ADN Jaguares ---------- */
  window.HZ.ADN_JAGUARES = {
    sistema: '1-4-3-3 / 1-4-2-3-1 (línea de 4) · 1-5-3-2 / 1-3-4-1-2 (línea de 3)',
    idea: 'Equipo protagonista: amplio atacando, posesión en posición, fuerte reacción tras pérdida y defensa cerrada en corto espacio, jugando el mayor tiempo en campo rival.',
    of: 'Zona 1 – Inicio: fácil, rápido, al libre; pase firme, perfil y ubicación\nZona 2A – Elaboración: buscar el opuesto, ritmo de juego, alejar el balón de la presión\nZona 2B – Elaboración: acelerar; conducir para atraer y fijar; espaldas o pasillo central; amplitud; desdoble\nZona 3 – Finalización: libertad para decidir, 1v1, ocupar el área, rupturas, centros y remates: aparecer, llegar, no estar\nAtaque combinativo: dinámico, a todo el ancho y profundo; variante: ataque compuesto; recurso: contraataque',
    tad: 'Presión tras pérdida: robar y no salir de la zona\nLa defensa empieza antes de perder el balón: acompañar\nTener / no tener / tener: cambio de chip inmediato',
    def: 'Zona 3 – Presión colectiva: no pasar de largo, orientar la presión; la defensa inicia con los delanteros\nZona 2B – Presión colectiva: mecanismos colectivos, zona de faltas, identificar receptores y cambios de marca\nZona 2A – Concentración: todos pasan la línea del balón; invito a pasillos laterales y duplico marcas; coberturas y permutas\nZona 1 – Evitar finalización: defender el arco; evitar de cerca, que se ponga de espaldas; anticipar e interceptar; achique al pase atrás\nDefensa zonal plegada y compacta hacia el balón; variante: acoso y temporización; recurso: marca individual',
    tda: 'Recuperación: pase de seguridad o contraataque\nDescolgados listos para ganar el despeje, ofrecer descarga o aguantar el balón\nRecuperar rápido el balón para volver a atacar',
    bp: 'Esquemas ensayados con roles claros (zona de llegadas, duelos, esquemas)\nDefensa de ABP con responsabilidades por puesto',
    innegociables: 'Entrega total y permanente\nNo pelotero, no especulador, no violento, no dependiente\nPredisposición a presionar; juego colectivo; imponer condiciones\nExplicar siempre qué, por qué y para qué de cada tarea'
  };
}
