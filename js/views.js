/* HZ Training Board – vistas: pizarra, formaciones, laboratorio, modelo, consejos, biblioteca, Colombia, asistente, cuerpo técnico */
{
  const { D, S, V, h, $, $$, url, lsGet, lsSet, boardIn, quiz, consejoCard, catName, lid2hash, MOM, CATS, saveP, lp, m2, semaforo, countPlayers } = window.HZ;
  const clone = o => JSON.parse(JSON.stringify(o || {}));
  const FIDS = ['433', '4231', '442', '451', '4141', '343', '3412', '532', '41212'];
  const fName = id => (D.formaciones.find(f => f.id === id) || {}).nombre || ('1-' + String(id).split('').join('-'));
  const mirror = list => (list || []).map(p => ({ r: 'R' + String(p.r).replace(/^R/, ''), x: +(105 - p.x).toFixed(1), y: +(68 - p.y).toFixed(1) }));
  const VIEWN = { nominal: 'Nominal', ataque: 'Con balón', defensa: 'Sin balón' };
  const OPP = { nominal: 'nominal', ataque: 'defensa', defensa: 'ataque' };
  /* Bloques alto, medio y bajo: sube o baja todas las líneas (distancia de la línea defensiva a su propio arco) y el rival se acomoda en sentido contrario.
     Cifras de referencia aproximadas; la compactación de unos 30–32 m entre la defensa y el 9 sale del ADN Jaguares. */
  const BLOQUES = { orig: 'Original', alto: 'Alto', medio: 'Medio', bajo: 'Bajo' };
  const BLQ = {
    nominal: { dl: { alto: 38, medio: 28, bajo: 18 }, sp: { alto: 33, medio: 33, bajo: 30 } },
    ataque: { dl: { alto: 49, medio: 35, bajo: 21 }, sp: { alto: 33, medio: 33, bajo: 33 } },
    defensa: { dl: { alto: 44, medio: 32, bajo: 20 }, sp: { alto: 30, medio: 31, bajo: 28 } }
  };
  const BTXT = {
    alto: 'Bloque alto: la línea defensiva sube hasta cerca del medio campo y las líneas quedan juntas para presionar arriba. El rival se acomoda: su delantero queda sobre nuestros defensores y sus volantes frente a los nuestros. El riesgo es la espalda de la defensa.',
    medio: 'Bloque medio: la línea defensiva se coloca alrededor de los 30 m de nuestro arco, con unos 30–32 m entre la defensa y el 9. El rival se acomoda en su campo, con su delantero referenciado a nuestros defensores; el espacio está entre líneas.',
    bajo: 'Bloque bajo: todas las líneas bajan cerca del área. El rival sube con su delantero sobre nuestros defensores y domina el balón; el espacio está a la espalda de su línea para el contraataque.'
  };
  // d = distancia al propio arco. Las líneas propias suben o bajan con el bloque (el portero no se mueve).
  // El rival se acomoda al bloque propio: su jugador más adelantado queda referenciado a nuestra línea defensiva (nunca en fuera de juego),
  // conserva su estructura y, por tanto, sus líneas medias quedan frente a las nuestras.
  const isGk = q => /POR$|^R?1$/.test(String(q.r));
  const ext = (list, own) => { const ds = (list || []).filter(q => !isGk(q)).map(q => own ? q.x : 105 - q.x); return ds.length ? { d0: Math.min(...ds), d1: Math.max(...ds) } : null; };
  const mkAffs = (eq, rv, b, vista) => {
    const po = BLQ[vista], ide = x => x; if (!po) return { fe: ide, fr: ide };
    const eo = ext(eq, true), er = ext(rv, false), dlo = po.dl[b];
    const ko = po.sp && eo && eo.d1 > eo.d0 ? po.sp[b] / (eo.d1 - eo.d0) : 1;
    let dlr = null, kr = 1;
    if (er) {
      const front = 105 - dlo - (vista === 'defensa' ? 2 : 3), sp = er.d1 - er.d0;
      if (vista === 'defensa' && sp > 0) {
        // el rival tiene el balón: su línea defensiva sube o baja al revés que la nuestra (nuestro bloque bajo = el suyo alto) y su delantero sigue sobre nuestra línea
        const inv = { alto: 'bajo', medio: 'medio', bajo: 'alto' }[b], back = BLQ.ataque.dl[inv];
        kr = Math.max(.45, Math.min(1.25, (front - back) / sp)); dlr = front - sp * kr;
      } else {
        dlr = front - sp; if (dlr < 14 && sp > 0) { dlr = 14; kr = Math.max(.4, (front - 14) / sp); }
      }
    }
    const cap = vista === 'ataque' && dlr != null ? 105 - dlr - 1 : 100;
    const fe = eo ? (x => +Math.max(3, Math.min(cap, dlo + (x - eo.d0) * ko)).toFixed(1)) : ide;
    const fr = er ? (x => { const d = 105 - x; return +(105 - Math.max(3, Math.min(100, dlr + (d - er.d0) * kr))).toFixed(1); }) : ide;
    return { fe, fr };
  };
  const aplicaBloque = (eq, rv, b, vista) => {
    if (!b || b === 'orig') return { eq, rv };
    const { fe, fr } = mkAffs(eq, rv, b, vista);
    return { eq: eq.map(q => isGk(q) ? q : { ...q, x: fe(q.x) }), rv: rv.map(q => isGk(q) ? q : { ...q, x: fr(q.x) }) };
  };
  // pizarras con varios pasos: la misma transformación en todos los pasos (se calcula con el primero); flechas, balón y zonas siguen a la ficha más cercana
  const bloqueFrames = (frames, b, vista = 'defensa') => {
    if (!b || b === 'orig' || !frames || !frames.length) return frames;
    const f0 = frames[0], { fe, fr } = mkAffs(f0.eq || [], f0.rv || [], b, vista);
    return frames.map(f => {
      const near = (x, y) => { let best = null, bd = 1e9; (f.eq || []).forEach(q => { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = ['e', q]; } }); (f.rv || []).forEach(q => { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = ['r', q]; } }); return best; };
      const mp = (pt) => { const n = near(pt[0], pt[1]); if (!n || isGk(n[1])) return pt; return [(n[0] === 'e' ? fe : fr)(pt[0]), pt[1]]; };
      const o = { ...f };
      o.eq = (f.eq || []).map(q => isGk(q) ? q : { ...q, x: fe(q.x) });
      o.rv = (f.rv || []).map(q => isGk(q) ? q : { ...q, x: fr(q.x) });
      if (f.flechas) o.flechas = f.flechas.map(a => { const n = near(a.de[0], a.de[1]); const g = !n || isGk(n[1]) ? (x => x) : (n[0] === 'e' ? fe : fr); return { ...a, de: [g(a.de[0]), a.de[1]], a: [g(a.a[0]), a.a[1]] }; });
      if (f.balon) o.balon = mp(f.balon);
      if (f.zonas) o.zonas = f.zonas.map(z => { const x1 = fe(+z.x), x2 = fe(+z.x + +z.w); return { ...z, x: Math.min(x1, x2), w: Math.abs(x2 - x1) }; });
      if (f.material) o.material = f.material.map(t => ({ ...t, x: fe(+t.x) }));
      return o;
    });
  };
  // si una ficha rival queda encima de una nuestra, se corre a lo ancho hasta que las dos se vean
  const separa = a => {
    const rv = a.rv.map(q => ({ ...q }));
    for (let n = 0; n < 8; n++) { let hubo = false; rv.forEach((r, i) => a.eq.concat(rv.filter((_, j) => j !== i)).forEach(q => { const dx = r.x - q.x, dy = r.y - q.y; if (Math.hypot(dx, dy) < 3.5) { hubo = true; const s = dy ? Math.sign(dy) : (r.y < 34 ? 1 : -1); r.y = +Math.max(2, Math.min(66, q.y + s * Math.sqrt(Math.max(0, 12.8 - dx * dx)))).toFixed(1); } })); if (!hubo) break; }
    return { eq: a.eq, rv };
  };
  /* Compatibilidad para defender (criterio de Juan y de sus apuntes de Bielsa): atrás siempre uno más que los delanteros rivales. */
  const DELANTEROS = { '433': 3, '4231': 3, '451': 3, '4141': 3, '343': 3, '442': 2, '3412': 2, '532': 2, '41212': 2 };
  const ATRAS = { '433': 4, '4231': 4, '451': 4, '4141': 4, '442': 4, '41212': 4, '343': 3, '3412': 3, '532': 3 };
  const RESPUESTA = { '433': ['4-2-1-3', '4231', '433-4213-mi'], '4231': ['4-3-3', '433', '4213-433'], '451': ['4-2-1-3', '4231', '433-4213-mi'], '4141': ['4-2-1-3', '4231', '433-4213-mi'], '343': ['4-2-4', '442', '343-424'], '442': ['3-2-2-3 en cuadrado', '', '4222-3223-seis'], '3412': ['3-3-2-2', '532', '3412-3322-seis'], '532': ['3-4-1-2', '3412', '3322-3412-seis'], '41212': ['3-3-1-3 en rombo', '', '4312-3313-seis'] };
  const compat = (yo, riv) => {
    const a = ATRAS[yo], d = DELANTEROS[riv]; if (!a || !d) return null;
    if (a <= d) return { k: 'no', s: '✗', n: 'No recomendado', t: `${a} contra ${d} atrás: hay igualdad numérica y nadie sobra. Un duelo perdido deja al rival frente al portero.` };
    if (a === d + 1) return { k: 'si', s: '✓', n: 'Recomendado', t: `${a} contra ${d} atrás: sobra uno para la cobertura.` };
    return { k: 'pos', s: '~', n: 'Posible', t: `${a} contra ${d} atrás: es seguro, pero sobran dos y falta uno en el medio. Lo ideal es línea de 3.` };
  };
  const respuesta = riv => { const r = RESPUESTA[riv]; return r ? `El club responde con <a href="#enf/${r[2]}">${h(r[0])}</a>${r[1] ? ` (ficha <a href="#f-${r[1]}">${h(fName(r[1]))}</a>)` : ''}.` : ''; };
  const CRUCES = [['4-3-3', ['2v1 (+POR) / 3v3', '2v2 → bajar el 6 / 3v2', '2v1 / 3v3', '2v3 → bajar el 6 / 3v2+2', '2v2 / 3v3', '2v1 / 3v3']],
    ['4-4-2', ['2v3 / 2v3', '2v2 / 2v2', '2v1 / 2v3', '2v3 / 2v4', '2v2 / 2v3', '2v1 / 2v3']], ['3-4-3', ['3v3 (+POR) / 2v3', '3v2 / 2v2', '3v1 / 2v3', '3v3 / 2v2', '3v2 / 2v3', '3v1 / 2v3']],
    ['3-4-1-2', ['3v3 / 3v3', '3v2 / 3v2', '3v1 / 3v3', '3v3 / 3v2', '3v2 / 3v3', '3v1 / 3v3']], ['4-5-1 / 4-1-4-1', ['2v3 / 3v3', '2v2 / 3v2', '2v1 / 3v3', '2v3 / 3v2', '2v2 / 3v3', '2v1 / 3v3']]];
  const blank = () => ({ texto: '', eq: [], rv: [], flechas: [], zonas: [], material: [] });
  const dbReady = () => !!(S.db);
  const CLAUDE_URL = 'https://claude.ai/artifact/R14dwrQt21zk8xJbtMVZru';
  const enApp = () => !(window.claude && window.claude.use);
  const linkClaude = t => `<a href="${CLAUDE_URL}" target="_blank" rel="noopener">${t}</a>`;
  const fmtDate = t => t ? new Date(t).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }) : '';
  async function names(ids) { try { if (!S.user || !ids.length) return {}; return await S.user.profiles(ids) || {}; } catch { return {}; } }
  const subs = [];
  window.addEventListener('hashchange', () => { while (subs.length) { try { subs.pop()(); } catch { } } });
  function listen(q, cb, el) {
    if (!S.db) { if (el) el.innerHTML = enApp() ? `<div class="empty">${window.HZN && HZN.on() ? 'En la app esto se guarda en tu nube.' : 'En la app esto se guarda solo en este dispositivo.'} Para compartirlo con el cuerpo técnico usa la ${linkClaude('versión en Claude')}.</div>` : '<div class="empty">Para guardar y compartir con el cuerpo técnico abre la plataforma con tu cuenta.</div>'; return; }
    let timer = setTimeout(() => { if (el) el.insertAdjacentHTML('afterbegin', '<p class="muted">Los datos aún no responden; puede que la lista esté desactualizada.</p>'); }, 10000);
    try { subs.push(q.onSnapshot(s => { clearTimeout(timer); cb(s); }, () => { clearTimeout(timer); if (el) el.innerHTML = '<div class="empty">No se pudo leer la lista compartida.</div>'; })); } catch { clearTimeout(timer); }
  }

  /* ---------- PIZARRA ---------- */
  V.pizarra = (m) => {
    const seed = S.boardSeed; S.boardSeed = null;
    let titulo = seed ? seed.titulo : 'Nueva pizarra', docId = seed && seed.id || null, campo = seed && seed.campo || null;
    const tools = [['mover', 'Mover'], ['eq', '<span class="sw" style="background:var(--blue)"></span>Azul'], ['rv', '<span class="sw" style="background:var(--red)"></span>Rojo'], ['balon', '⚪ Balón'], ['pase', 'Pase'], ['conduccion', 'Conducción'], ['desmarque', 'Desmarque'], ['presion', 'Presión'], ['zona-a', 'Zona azul'], ['zona-b', 'Zona naranja'], ['zona-c', 'Zona amarilla'], ['borrar', 'Borrar']];
    m.innerHTML = `${seed && seed.copia ? `<div class="note" id="copia"><strong>Copia de «${h(seed.copia)}».</strong> Lo que cambies aquí no modifica el original.${seed.volver ? ` <a href="${h(seed.volver)}">← Volver</a>` : ''}</div>` : ''}<h1>Pizarra táctica</h1><p class="muted">Coloca formaciones, mueve jugadores, dibuja pases y desmarques, y crea jugadas paso a paso. Atacamos hacia la derecha (hacia arriba en el teléfono). En el celular, con «Mover» la pantalla desliza al pasar el dedo por el césped; para mover una ficha, tóquela para seleccionarla y arrástrela (toque el césped para soltarla y volver a deslizar). El botón «12» cambia las fichas entre números y puestos.</p>
      <div class="two"><div>
        <div class="row" style="margin-bottom:8px"><input id="pt" value="${h(titulo)}" aria-label="Título de la pizarra" style="flex:1 1 220px"><button class="btn" id="sv">Guardar</button></div>
        <div id="eb"></div>
        <label for="tx" style="margin-top:8px">Texto de este paso</label><textarea id="tx" placeholder="Qué pasa en este paso…" style="min-height:60px"></textarea>
        <div class="row" style="margin-top:8px"><button class="btn small" id="add">+ Añadir paso</button><button class="btn ghost small" id="del">Eliminar paso</button><button class="btn ghost small" id="clr">Vaciar</button><button class="btn ghost small" id="ia">Comentar con IA</button><button class="btn ghost small" id="cp">Copiar JSON</button></div>
        <div class="row" style="margin-top:8px"><button class="btn ghost small" id="un" disabled title="Deshacer (Ctrl+Z)">↶ Deshacer</button><button class="btn ghost small" id="png">Descargar imagen (PNG)</button></div><div id="pngv"></div>
        <p class="muted" id="msg"></p>
      </div><div>
        <h3>Herramienta</h3><div class="tools" id="tl">${tools.map(([k, n]) => `<button class="tool" data-t="${k}">${n}</button>`).join('')}</div>
        <h3>Material</h3><div class="tools" id="mt">${Object.entries(window.HZMat).map(([k, n]) => `<button class="tool" data-t="${k}">${h(n)}</button>`).join('')}</div>
        <div id="selBox" class="hidden"><label for="rn">Etiqueta del jugador seleccionado</label><input id="rn" maxlength="4"></div>
        <h3>Formaciones</h3>
        <div class="row"><div style="flex:1 1 140px"><label for="fo">Azul</label><select id="fo"><option value="">—</option>${FIDS.map(id => `<option value="${id}">${h(fName(id))}</option>`).join('')}</select></div><div style="flex:1 1 120px"><label for="fov">Vista</label><select id="fov">${Object.entries(VIEWN).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div></div>
        <div class="row"><div style="flex:1 1 140px"><label for="fr">Rojo</label><select id="fr"><option value="">—</option>${FIDS.map(id => `<option value="${id}">${h(fName(id))}</option>`).join('')}</select></div><div style="flex:1 1 120px"><label for="frv">Vista</label><select id="frv">${Object.entries(VIEWN).map(([k, n]) => `<option value="${k}" ${k === 'defensa' ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
        <h3>Campo</h3><div class="row"><select id="cm" style="flex:1 1 140px"><option value="full">Campo completo 105×68</option><option value="half">Media cancha (campo rival)</option><option value="drill">Espacio de ejercicio</option></select><input id="cw" type="number" min="5" max="105" value="${campo ? campo.w : 40}" aria-label="Largo (m)" style="width:90px"><input id="ch" type="number" min="5" max="68" value="${campo ? campo.h : 30}" aria-label="Ancho (m)" style="width:90px"></div>
        <h3>Pizarras del cuerpo técnico</h3><div id="ls"></div>
      </div></div>`;
    const B = new HZBoard($('#eb', m), { editable: true, campo });
    B.load(seed && seed.frames && seed.frames.length ? seed.frames : [blank()], seed && seed.paso || 0);
    if (window.HZPresent) $('#msg', m).before(HZPresent.buttons('pizarra', null, () => ({ titulo: $('#pt', m).value, campo, frames: B.frames })));
    $('#cm', m).value = campo ? 'drill' : (seed && seed.vista === 'mitad' ? 'half' : 'full');
    if (!campo && seed && seed.vista === 'mitad') { B.zoomMode = 'mitad'; B.draw(); }
    B.onZoom = z => { if (!campo) $('#cm', m).value = z === 'mitad' ? 'half' : 'full'; };
    B.onHist = can => { $('#un', m).disabled = !can; };
    $('#un', m).onclick = () => { if (!B.undo()) msg('No hay nada que deshacer.'); };
    const keyU = e => { if (!document.body.contains($('#un', m))) { document.removeEventListener('keydown', keyU); return; } const tag = (e.target && e.target.tagName) || ''; if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z') && !/INPUT|TEXTAREA|SELECT/.test(tag)) { e.preventDefault(); B.undo(); } };
    document.addEventListener('keydown', keyU);
    $('#png', m).onclick = async () => {
      const t = $('#pt', m).value || 'Pizarra'; let blob;
      try { blob = await B.png(t); } catch { blob = null; }
      if (!blob) { msg('No se pudo crear la imagen en este navegador.'); return; }
      const u = URL.createObjectURL(blob), name = (t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _-]+/g, '').trim().replace(/\s+/g, '-') || 'pizarra') + (B.frames.length > 1 ? '-paso-' + (B.i + 1) : '') + '.png';
      try { const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); } catch { }
      $('#pngv', m).innerHTML = `<div class="card" style="margin-top:8px"><p class="muted" style="margin-top:0">Imagen del paso ${B.i + 1}. Si no se descargó sola, mantenga presionada la imagen (o clic derecho) y elija «Guardar imagen».</p><img src="${u}" alt="Imagen de la pizarra: ${h(t)}" style="width:100%;border-radius:8px"><div class="row" style="margin-top:8px"><a class="btn small" href="${u}" download="${h(name)}">Descargar</a><button class="btn ghost small" id="pngx">Cerrar</button></div></div>`;
      $('#pngx', m).onclick = () => { $('#pngv', m).innerHTML = ''; };
    };
    const tx = $('#tx', m), msg = t => { $('#msg', m).textContent = t; };
    const sync = () => { tx.value = (B.cur && B.cur.texto) || ''; const s = B.selected(); $('#selBox', m).classList.toggle('hidden', !(s && s.item && (s.col === 'eq' || s.col === 'rv'))); if (s && s.item) $('#rn', m).value = String(s.item.r || ''); };
    B.onStep = sync; B.onChange = sync; sync();
    const setTool = t => { B.tool = t; $$('.tool', m).forEach(b => b.classList.toggle('on', b.dataset.t === t)); };
    $$('.tool', m).forEach(b => b.onclick = () => setTool(b.dataset.t)); setTool('mover');
    $('#rn', m).onchange = e => B.renameSel(e.target.value.trim().slice(0, 4));
    tx.oninput = () => { B.cur.texto = tx.value; B.frames[B.i] = clone(B.cur); B.ui(); };
    tx.onchange = () => B.commit();
    const place = () => {
      const fo = D.formaciones.find(f => f.id === $('#fo', m).value), fr = D.formaciones.find(f => f.id === $('#fr', m).value);
      if (fo) B.cur.eq = clone(fo.posiciones[$('#fov', m).value] || fo.posiciones.nominal);
      if (fr) B.cur.rv = mirror(fr.posiciones[$('#frv', m).value] || fr.posiciones.nominal);
      B.changed();
    };
    ['#fo', '#fov', '#fr', '#frv'].forEach(s => $(s, m).onchange = place);
    const setCampo = () => { const v = $('#cm', m).value, d = v === 'drill'; campo = d ? { w: Math.max(5, Math.min(105, +$('#cw', m).value || 40)), h: Math.max(5, Math.min(68, +$('#ch', m).value || 30)) } : null; B.o.campo = campo; if (!d) B.zoomMode = v === 'half' ? 'mitad' : 'auto'; B.draw(); };
    ['#cm', '#cw', '#ch'].forEach(s => $(s, m).onchange = setCampo);
    $('#add', m).onclick = () => { B.frames.splice(B.i + 1, 0, clone(B.cur)); B.frames[B.i + 1].flechas = []; B.frames[B.i + 1].texto = ''; B.go(B.i + 1, false); B.commit(); msg('Paso añadido: mueve los jugadores a su nueva posición; al reproducir se animará el movimiento.'); };
    $('#del', m).onclick = () => { if (B.frames.length < 2) { B.frames = [blank()]; B.go(0); B.commit(); return; } B.frames.splice(B.i, 1); B.go(Math.max(0, B.i - 1)); B.commit(); };
    $('#clr', m).onclick = () => { B.cur = blank(); B.changed(); };
    $('#cp', m).onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify({ titulo: $('#pt', m).value, campo, frames: B.frames })); msg('JSON copiado.'); } catch { msg('No se pudo copiar en esta vista.'); } };
    $('#ia', m).onclick = () => { S.chatSeed = `Comenta esta pizarra ("${$('#pt', m).value}"). Atacamos hacia x=105. Dime qué funciona, qué riesgos ves y dos alternativas:\n` + JSON.stringify({ campo, frames: B.frames }).slice(0, 6000); location.hash = 'asistente'; };
    $('#sv', m).onclick = async () => {
      if (!S.db || !S.uid) {
        const l = lsGet('pizarras', []); const id = docId || ('p' + Date.now().toString(36)); docId = id;
        const body = { id, titulo: $('#pt', m).value.slice(0, 120) || 'Pizarra', campo, vista: $('#cm', m).value === 'half' ? 'mitad' : '', frames: B.frames, t: Date.now() };
        const i = l.findIndex(x => x.id === id); if (i >= 0) l.splice(i, 1); l.unshift(body); lsSet('pizarras', l.slice(0, 40)); localList(); msg('Guardada en este dispositivo.'); return;
      }
      const body = { titulo: $('#pt', m).value.slice(0, 120) || 'Pizarra', campo, vista: $('#cm', m).value === 'half' ? 'mitad' : '', frames: B.frames, autor: S.uid, t: Date.now() };
      try { if (docId) await S.db.doc('pizarras/' + docId).set(body); else { const ref = await S.db.collection('pizarras').add(body); docId = ref.id; } msg('Guardada y compartida con el cuerpo técnico.'); }
      catch (e) { msg(e && e.code === 'quota_exceeded' ? 'No hay espacio: borra pizarras antiguas.' : 'No se pudo guardar (puede que tu acceso sea solo de lectura).'); }
    };
    const ls = $('#ls', m);
    if (S.db) listen(S.db.collection('pizarras').orderBy('t', 'desc').limit(60), async snap => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const nm = await names([...new Set(docs.map(d => d.autor).filter(Boolean))]);
      ls.innerHTML = docs.length ? docs.map(d => `<div class="card" style="margin-bottom:8px"><strong>${h(d.titulo)}</strong><p class="muted">${h((nm[d.autor] || {}).name || 'Alguien del cuerpo técnico')} · ${h(fmtDate(d.t))} · ${(d.frames || []).length} pasos</p><div class="row"><button class="btn small" data-o="${h(d.id)}">Abrir</button>${d.autor === S.uid ? `<button class="btn ghost small" data-x="${h(d.id)}">Borrar</button>` : ''}</div></div>`).join('') : '<div class="empty">Aún no hay pizarras guardadas.</div>';
      $$('[data-o]', ls).forEach(b => b.onclick = () => { const d = docs.find(x => x.id === b.dataset.o); S.boardSeed = { id: d.id, titulo: d.titulo, campo: d.campo, vista: d.vista, frames: d.frames }; V.pizarra(m); });
      $$('[data-x]', ls).forEach(b => b.onclick = async () => { try { await S.db.doc('pizarras/' + b.dataset.x).delete(); } catch { } });
    }, ls); else localList();
    function localList() {
      const docs = lsGet('pizarras', []);
      ls.innerHTML = docs.length ? docs.map(d => `<div class="card" style="margin-bottom:8px"><strong>${h(d.titulo)}</strong><p class="muted">En este dispositivo · ${h(fmtDate(d.t))} · ${(d.frames || []).length} pasos</p><div class="row"><button class="btn small" data-o="${h(d.id)}">Abrir</button><button class="btn ghost small" data-x="${h(d.id)}">Borrar</button></div></div>`).join('') : '<div class="empty">Aún no hay pizarras guardadas en este dispositivo.</div>';
      $$('[data-o]', ls).forEach(b => b.onclick = () => { const d = docs.find(x => x.id === b.dataset.o); S.boardSeed = { id: d.id, titulo: d.titulo, campo: d.campo, vista: d.vista, frames: d.frames }; V.pizarra(m); });
      $$('[data-x]', ls).forEach(b => b.onclick = () => { lsSet('pizarras', lsGet('pizarras', []).filter(x => x.id !== b.dataset.x)); if (docId === b.dataset.x) docId = null; localList(); });
    }
  };

  /* ---------- FORMACIONES ---------- */
  V.formaciones = (m) => {
    m.innerHTML = `<section class="band"><h1>Formaciones</h1><p class="lead">${D.formaciones.length} sistemas, cada uno en tres vistas (nominal, con balón y sin balón), con sus cruces, su transición defensiva y una jugada animada.</p></section>
      <div class="grid" id="fg">${D.formaciones.map(f => `<a class="tile of" href="#f-${h(f.id)}"><div class="thumb" data-fid="${h(f.id)}"></div><div class="tb">${f.jaguares ? '<span class="tag mod">Modelo Jaguares</span>' : ''}${f.propio ? '<span class="tag mod">Modelo propio</span>' : ''}<h3>${h(f.nombre)}</h3><p class="muted">${h(f.resumen)}</p></div></a>`).join('') || '<div class="empty">Cargando formaciones…</div>'}</div>
      <h2>Con qué sistema defender a cada rival</h2><p class="muted">Regla del club: atrás, uno más que los delanteros del rival. ✓ sobra uno · ~ sobran dos (seguro, pero falta gente en el medio) · ✗ igualdad numérica, no recomendado. En la línea de 3 se cuentan los tres centrales; si los dos carrileros bajan, se vuelve línea de 5 y sirve como plan de emergencia.</p>
      <div class="tbl"><table id="mcomp"><thead><tr><th>Nosotros ↓ rival →</th>${FIDS.map(x => `<th>${h(fName(x).replace(/^1-/, '').replace(/^4-1-2-1-2.*/, 'Rombo'))}</th>`).join('')}</tr></thead><tbody>${FIDS.map(a => `<tr><th style="white-space:nowrap"><a href="#f-${a}">${h(fName(a).replace(/ \(.*/, ''))}</a></th>${FIDS.map(b => { const c = compat(a, b); return `<td style="text-align:center" title="${h(c.n + ': ' + c.t)}"><span class="tag ${{ si: 'risk-bajo', pos: 'risk-medio', no: 'risk-alto' }[c.k]}">${c.s} ${ATRAS[a]}v${DELANTEROS[b]}</span></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
      <h2>Quién gana cada zona</h2><p class="muted">Recuento teórico de superioridades: salida propia / centro del campo, desde el sistema de la fila contra el de la columna. Cambia según la presión sea zonal o al hombre.</p>
      <div class="tbl"><table><thead><tr><th>Sistema ↓ vs →</th>${['4-3-3', '4-4-2', '4-5-1', '3-4-3', '3-4-1-2', '4-1-4-1'].map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${CRUCES.map(([a, r]) => `<tr><th>${a}</th>${r.map(c => `<td style="white-space:nowrap">${h(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    $$('[data-fid]', m).forEach(el => { const f = D.formaciones.find(x => x.id === el.dataset.fid); window.HZ.thumb(el, { eq: f.posiciones.nominal }); });
  };
  V.formacion = (m, id) => {
    const f = D.formaciones.find(x => x.id === id); if (!f) { V.formaciones(m); return; }
    let vs = lsGet('vs:' + id, ''), bq = lsGet('bq', 'medio'); if (!BLOQUES[bq] || bq === 'orig') bq = 'medio';
    m.innerHTML = `<section class="band"><p style="margin:0 0 10px"><a href="#formaciones" style="color:#9cc8ff">Formaciones</a></p><h1>${h(f.nombre)}</h1><p class="lead">${h(f.resumen)}</p></section>
      <div class="two"><div><div class="chips" id="vw">${Object.entries(VIEWN).map(([k, n], i) => `<button class="chip ${i ? '' : 'on'}" data-i="${i}">${n}</button>`).join('')}</div><div id="fb"></div>
        <label style="margin-top:8px">Bloque</label><div class="chips" id="bq" style="margin:4px 0 0">${Object.entries(BLOQUES).filter(([k]) => k !== 'orig').map(([k, n]) => `<button class="chip ${k === bq ? 'on' : ''}" data-b="${k}">${n}</button>`).join('')}</div><p class="muted" id="bqt" style="margin:6px 0 0"></p>
        <label for="vs" style="margin-top:8px">Ver contra</label><select id="vs"><option value="">Sin rival</option>${[['si', 'Recomendado para defender'], ['pos', 'Posible'], ['no', 'No recomendado']].map(([k, n]) => { const o = FIDS.filter(x => (compat(id, x) || {}).k === k); return o.length ? `<optgroup label="${n}">${o.map(x => `<option value="${x}" ${x === vs ? 'selected' : ''}>${h(fName(x))}</option>`).join('')}</optgroup>` : ''; }).join('')}</select>
        ${vs && compat(id, vs) ? `<div class="note" id="cpt"><strong>${compat(id, vs).s} ${compat(id, vs).n} para defender.</strong> ${h(compat(id, vs).t)} ${compat(id, vs).k === 'si' ? '' : respuesta(vs)}</div>` : ''}
      </div><div>
        <h3>Con balón</h3><p>${h(f.ataqueTexto)}</p><h3>Sin balón</h3><p>${h(f.defensaTexto)}</p>
        ${f.transicionDefensiva ? `<h3>Tras pérdida</h3><p>${h(f.transicionDefensiva)}</p>` : ''}
        ${f.jaguares ? `<div class="note"><strong>En el modelo Jaguares:</strong> ${h(f.jaguares)}</div>` : ''}
        ${f.propio ? `<div class="note"><strong>En el modelo propio:</strong> ${h(f.propio)}</div>` : ''}
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))"><div><h3>Fortalezas</h3><ul class="clean">${(f.fortalezas || []).map(t => `<li>${h(t)}</li>`).join('')}</ul></div><div><h3>Debilidades</h3><ul class="clean">${(f.debilidades || []).map(t => `<li>${h(t)}</li>`).join('')}</ul></div></div>
      </div></div>
      <h2>Cruces</h2><p class="muted">La etiqueta dice si conviene defender ese sistema con este: atrás debe sobrar uno frente a sus delanteros. Los recuentos por zona son teóricos y cambian si el rival presiona zonal o al hombre.</p><div class="tbl"><table class="stack"><thead><tr><th>Contra</th><th>Cómo atacarla y defenderla</th></tr></thead><tbody>${Object.entries(f.cruces || {}).map(([k, t]) => `<tr class="${k === vs ? 'hl' : ''}"><td data-l="Contra"><strong>${h(fName(k))}</strong>${compat(id, k) ? `<br><span class="tag ${{ si: 'risk-bajo', pos: 'risk-medio', no: 'risk-alto' }[compat(id, k).k]}">${compat(id, k).n}</span>` : ''}</td><td data-l="Claves">${h(t)}</td></tr>`).join('')}</tbody></table></div>
      <div id="xenf"></div>
      <div id="xcru"></div>
      <div id="xvid"></div>
      ${f.jugada ? `<h2>Jugada tipo: ${h(f.jugada.titulo)}</h2><div id="jb"></div>` : ''}
      <div class="two"><div><h2>Referentes</h2><ul class="clean">${(f.referentes || []).map(r => `<li><strong>${h(r.nombre)}</strong>: ${h(r.detalle)}</li>`).join('')}</ul></div>
      <div><h2>En Colombia</h2><ul class="clean">${(f.colombia || []).map(r => `<li><strong>${h(r.nombre)}</strong>: ${h(r.detalle)}${r.verificado === false ? ' <span class="tag warn">a confirmar</span>' : ''}</li>`).join('') || '<li class="muted">Sin referentes confirmados.</li>'}</ul></div></div>
      ${f.categorias ? `<div class="note"><strong>Por categoría:</strong> ${h(f.categorias)}</div>` : ''}
      <h2>Evalúate</h2><div id="qz"></div>
      ${f.recursos && f.recursos.length ? `<h2>Para profundizar</h2><ul class="clean">${f.recursos.map(r => `<li>${url(r.url) ? `<a href="${h(url(r.url))}" target="_blank" rel="noopener">${h(r.titulo)}</a>` : h(r.titulo)}</li>`).join('')}</ul>` : ''}`;
    const frames = () => ['nominal', 'ataque', 'defensa'].map(k => { const r = D.formaciones.find(x => x.id === vs); const a = (r ? separa : x => x)(aplicaBloque(f.posiciones[k] || f.posiciones.nominal, r ? mirror(r.posiciones[OPP[k]] || r.posiciones.nominal) : [], bq, k)); return { texto: `${f.nombre} · ${VIEWN[k]}${' · bloque ' + bq}${r ? ' contra ' + r.nombre + ' (' + VIEWN[OPP[k]].toLowerCase() + ')' : ''}`, eq: a.eq, rv: a.rv }; });
    const bqInfo = () => { $('#bqt', m).textContent = BTXT[bq] + ' Cifras aproximadas, por confirmar con el cuerpo técnico.'; };
    bqInfo();
    if (window.HZPresent) $('.band', m).appendChild(HZPresent.buttons('formacion', f.id, null, true));
    const B = boardIn($('#fb', m), frames(), { auto: false, titulo: f.nombre });
    B.onStep = i => $$('#vw .chip', m).forEach(c => c.classList.toggle('on', +c.dataset.i === i));
    $$('#vw .chip', m).forEach(c => c.onclick = () => B.go(+c.dataset.i, true));
    $$('#bq .chip', m).forEach(c => c.onclick = () => { bq = c.dataset.b; lsSet('bq', bq); $$('#bq .chip', m).forEach(x => x.classList.toggle('on', x === c)); B.load(frames(), B.i); bqInfo(); });
    $('#vs', m).onchange = e => { vs = e.target.value; lsSet('vs:' + id, vs); const i = B.i; B.load(frames(), i); $$('tbody tr', m).forEach(tr => { }); V.formacion(m, id); };
    if (f.jugada) boardIn($('#jb', m), f.jugada.frames || [], { titulo: f.jugada.titulo });
    if (window.HZX) HZX.cruces($('#xcru', m), f, fName);
    if (window.HZ.enfFormacion) window.HZ.enfFormacion($('#xenf', m), f.id, vs, fName);
    if (window.HZE) HZE.videos($('#xvid', m), { k: 'formacion', id: f.id });
    quiz($('#qz', m), f.evaluacion || [], { lid: 'F' + f.id });
  };

  /* ---------- LABORATORIO ---------- */
  V.laboratorio = (m) => {
    const seed = S.labSeed; S.labSeed = null;
    const ej = seed && seed.ej || {};
    const t0 = { nombre: ej.nombre || '', objetivo: ej.objetivo || (seed ? seed.objetivo : ''), leccion: seed ? seed.leccion : '', subprincipio: '', largo: (ej.espacio || [])[0] || 40, ancho: (ej.espacio || [])[1] || 30, jugadores: ej.jugadores || '6v6+2', series: 4, dur: 4, pausa: 1, reglas: (ej.reglas || []).join('\n'), puntuacion: ej.puntuacion || '', progresion: (ej.progresiones || []).join('\n'), regresion: (ej.regresiones || []).join('\n'), material: (ej.material || []).join(', '), cat: S.cat };
    const F = [['nombre', 'Nombre de la tarea', 'text'], ['objetivo', 'Objetivo táctico (qué comportamiento quieres provocar)', 'text'], ['subprincipio', 'Subprincipio de nuestro modelo', 'text']];
    m.innerHTML = `<section class="band"><h1>Laboratorio de tareas</h1><p class="lead">Diseña la tarea, mira su espacio y su carga orientativa, compruébala con el validador y guárdala para tu sesión.</p></section>
      <div class="two"><div>
        <div id="db"></div>
        <div class="row" style="margin-top:10px"><div class="card" style="flex:1 1 150px"><div class="metric" id="mm">–</div><p class="muted">m² por jugador</p></div><div class="card" style="flex:1 1 150px"><div class="metric" id="tt">–</div><p class="muted">minutos de trabajo</p></div></div>
        <p id="sm" style="margin-top:8px"></p>
        <h3>Validador</h3><ul class="clean" id="val"></ul>
      </div><div>
        ${F.map(([k, l, t]) => `<label for="t-${k}">${l}</label><input id="t-${k}" type="${t}" value="${h(t0[k])}" style="margin-bottom:10px">`).join('')}
        <label for="t-leccion">Lección relacionada</label><select id="t-leccion" style="margin-bottom:10px"><option value="">—</option>${D.lecciones.map(l => `<option value="${h(l.id)}" ${l.id === t0.leccion ? 'selected' : ''}>${h(l.titulo)}</option>`).join('')}</select>
        <div class="row"><div style="flex:1 1 90px"><label for="t-largo">Largo (m)</label><input id="t-largo" type="number" min="5" max="105" value="${h(t0.largo)}"></div><div style="flex:1 1 90px"><label for="t-ancho">Ancho (m)</label><input id="t-ancho" type="number" min="5" max="68" value="${h(t0.ancho)}"></div><div style="flex:1 1 110px"><label for="t-jugadores">Jugadores</label><input id="t-jugadores" value="${h(t0.jugadores)}" placeholder="6v6+2"></div></div>
        <div class="row" style="margin-top:8px"><div style="flex:1 1 80px"><label for="t-series">Series</label><input id="t-series" type="number" min="1" value="${t0.series}"></div><div style="flex:1 1 80px"><label for="t-dur">Min/serie</label><input id="t-dur" type="number" min="0.5" step="0.5" value="${t0.dur}"></div><div style="flex:1 1 80px"><label for="t-pausa">Pausa (min)</label><input id="t-pausa" type="number" min="0" step="0.5" value="${t0.pausa}"></div></div>
        ${[['reglas', 'Reglas (una por línea)'], ['puntuacion', 'Puntuación (qué premia)'], ['progresion', 'Cómo progresar'], ['regresion', 'Cómo regresar']].map(([k, l]) => `<label for="t-${k}" style="margin-top:8px">${l}</label><textarea id="t-${k}">${h(t0[k])}</textarea>`).join('')}
        <label for="t-material" style="margin-top:8px">Material</label><input id="t-material" value="${h(t0.material)}">
        <div class="row" style="margin-top:12px"><button class="btn" id="sv">Guardar tarea</button><button class="btn ghost" id="ia">Pedir variante a la IA</button></div><p class="muted" id="msg"></p>
      </div></div>
      <h2>Microciclo</h2><p>Para armar la semana y cada sesión con estas tareas, usa <a href="#sesiones">Sesiones</a>.</p><div class="row"><label for="dias" style="margin:0">Sesiones por semana</label><select id="dias" style="width:auto">${[2, 3, 4, 5].map(n => `<option ${n === lsGet('dias', 3) ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div id="mc" class="grid" style="margin-top:10px"></div>
      <h2>Tareas del cuerpo técnico</h2><div id="ls"></div>`;
    const get = k => $('#t-' + k, m).value;
    const B = new HZBoard($('#db', m), { controls: false, campo: { w: 40, h: 30 } });
    const upd = () => {
      const L = Math.max(5, +get('largo') || 40), W = Math.max(5, +get('ancho') || 30), js = get('jugadores');
      const nums = (js.match(/\d+/g) || []).map(Number), a = nums[0] || 0, b = nums[1] || 0, c = nums[2] || 0;
      const lay = (n, side) => { const out = []; const cols = Math.ceil(Math.sqrt(n * W / (L / 2))) || 1, rows = Math.ceil(n / cols) || 1; for (let k = 0; k < n; k++) { const i = k % cols, j = Math.floor(k / cols); const x = side ? L / 2 + (L / 2) * (j + .5) / rows : (L / 2) * (j + .5) / rows; out.push({ r: (side ? 'R' : '') + (k + 1), x: +(side ? x : x).toFixed(1), y: +(W * (i + .5) / cols).toFixed(1) }); } return out; };
      const f = { eq: lay(Math.min(a, 11), 0), rv: lay(Math.min(b, 11), 1), material: Array.from({ length: Math.min(c, 4) }, (_, k) => ({ t: 'peto', x: L / 2, y: W * (k + 1) / (Math.min(c, 4) + 1) })).concat([{ t: 'cono', x: 0, y: 0 }, { t: 'cono', x: L, y: 0 }, { t: 'cono', x: 0, y: W }, { t: 'cono', x: L, y: W }]) };
      B.o.campo = { w: L, h: W }; B.setFrame(f);
      const area = m2({ espacio: [L, W], jugadores: js });
      $('#mm', m).textContent = area != null ? area : '–';
      const tt = (+get('series') || 0) * (+get('dur') || 0); $('#tt', m).textContent = tt ? tt : '–';
      $('#sm', m).innerHTML = semaforo(area);
      const lec = D.lecciones.find(l => l.id === get('leccion'));
      const checks = [
        [!!get('objetivo').trim(), 'Tiene un objetivo táctico claro'],
        [!!get('subprincipio').trim(), 'Está enlazada a un subprincipio del modelo'],
        [area != null, 'El espacio y el número de jugadores dan una densidad medible'],
        [!!get('puntuacion').trim(), 'La puntuación premia el comportamiento buscado'],
        [!!get('progresion').trim() && !!get('regresion').trim(), 'Tiene progresión y regresión'],
        [!(S.cat === 's15' && /cabe|aére|centro|banda larg/i.test(get('reglas') + get('objetivo'))), 'Sub-15: sin cabeceo repetido (pico de crecimiento)'],
        [tt <= 30, 'Volumen de la tarea razonable (≤ 30 min de trabajo)']
      ];
      $('#val', m).innerHTML = checks.map(([ok, t]) => `<li>${ok ? '✅' : '⚠️'} ${h(t)}</li>`).join('') + (lec ? `<li class="muted">Enlazada a la lección: ${h(lec.titulo)}</li>` : '');
    };
    $$('input,textarea,select', m).forEach(e => { if (e.id && e.id.startsWith('t-')) e.addEventListener('input', upd); });
    upd();
    const body = () => { const o = {}; ['nombre', 'objetivo', 'subprincipio', 'leccion', 'largo', 'ancho', 'jugadores', 'series', 'dur', 'pausa', 'reglas', 'puntuacion', 'progresion', 'regresion', 'material'].forEach(k => o[k] = String(get(k)).slice(0, 2000)); o.cat = S.cat; o.m2 = m2({ espacio: [+o.largo, +o.ancho], jugadores: o.jugadores }); return o; };
    const msg = t => $('#msg', m).textContent = t;
    $('#sv', m).onclick = async () => {
      const b = body(); if (!b.nombre.trim()) { msg('Ponle un nombre a la tarea.'); return; }
      if (b.leccion) { const p = lp(b.leccion); p.tarea = true; if ((p.nivel || 0) >= 4) p.nivel = 5; saveP(); }
      if (!S.db || !S.uid) { const loc = lsGet('tareas', []); loc.unshift(Object.assign(b, { t: Date.now() })); lsSet('tareas', loc.slice(0, 50)); msg('Guardada en este dispositivo. Con tu cuenta se comparte con el cuerpo técnico.'); return; }
      try { await S.db.collection('tareas').add(Object.assign(b, { autor: S.uid, t: Date.now() })); msg('Tarea guardada y compartida.'); } catch { msg('No se pudo guardar.'); }
    };
    $('#ia', m).onclick = () => { S.chatSeed = 'Propón dos variantes (una más fácil y una más difícil) para esta tarea y dime qué subprincipio entrena cada una:\n' + JSON.stringify(body()); location.hash = 'asistente'; };
    const MC = {
      2: [['Día 1 · Tensión y duración', 'Espacios medios y reducidos, duelos, fuerza específica. Subprincipios de organización ofensiva y defensiva.'], ['Día 2 · Velocidad y estrategia', 'Activación, velocidad de reacción, balón parado y plan del partido.']],
      3: [['Día 1 · Tensión', 'Espacios reducidos, muchas contracciones y duelos (fuerza específica). Subprincipios de grupo y sector.'], ['Día 2 · Duración', 'Espacios amplios y más jugadores, principios de equipo, resistencia específica.'], ['Día 3 · Velocidad', 'Tareas cortas con pausas completas, reacción y finalización, balón parado, activación para el partido.']],
      4: [['Día 1 · Recuperación', 'Para quienes jugaron: regenerativo; resto: compensatorio.'], ['Día 2 · Tensión', 'Espacios reducidos y duelos.'], ['Día 3 · Duración', 'Espacios amplios, principios de equipo.'], ['Día 4 · Velocidad', 'Reacción, finalización y balón parado.']],
      5: [['Día 1 · Recuperación', 'Regenerativo / compensatorio.'], ['Día 2 · Subprincipios', 'Trabajo sectorial de baja carga.'], ['Día 3 · Tensión', 'Espacios reducidos y duelos.'], ['Día 4 · Duración', 'Espacios amplios, principios de equipo.'], ['Día 5 · Velocidad', 'Activación, balón parado y plan de partido.']]
    };
    const drawMC = () => { const n = +$('#dias', m).value; lsSet('dias', n); $('#mc', m).innerHTML = MC[n].map(([t, d]) => `<div class="card"><h3>${h(t)}</h3><p>${h(d)}</p></div>`).join('') + '<p class="muted" style="grid-column:1/-1">Orientativo, basado en el morfociclo de la periodización táctica (tensión, duración, velocidad). Ajústalo a tu calendario y al calor.</p>'; };
    $('#dias', m).onchange = drawMC; drawMC();
    const ls = $('#ls', m);
    const show = async docs => {
      const nm = await names([...new Set(docs.map(d => d.autor).filter(Boolean))]);
      ls.innerHTML = docs.length ? `<div class="grid">${docs.map(d => `<div class="card"><h3>${h(d.nombre)}</h3><p class="muted">${h(catName(d.cat))} · ${h(d.largo)}×${h(d.ancho)} m · ${h(d.jugadores)} · ${h(d.m2 || '–')} m²/jug.${d.autor ? ' · ' + h((nm[d.autor] || {}).name || '') : ''}</p><p>${h(d.objetivo)}</p>${d.registro ? `<p class="muted">Registro de campo: ${h(d.registro)}</p>` : ''}${S.db && d.id ? `<label for="rg-${h(d.id)}">Registro de campo (qué pasó, % de éxito)</label><input id="rg-${h(d.id)}" data-r="${h(d.id)}" value="${h(d.registro || '')}">` : ''}</div>`).join('')}</div>` : '<div class="empty">Aún no hay tareas guardadas.</div>';
      $$('[data-r]', ls).forEach(inp => inp.onchange = async () => { try { await S.db.doc('tareas/' + inp.dataset.r).update({ registro: inp.value.slice(0, 500) }); } catch { } });
    };
    if (S.db) listen(S.db.collection('tareas').orderBy('t', 'desc').limit(60), snap => show(snap.docs.map(d => ({ id: d.id, ...d.data() }))), ls);
    else show(lsGet('tareas', []));
  };

  /* ---------- NUESTRO MODELO ---------- */
  const EJEMPLO = { sistema: '1-4-3-3', idea: 'Equipo protagonista que sale jugando desde atrás, ataca por dentro para terminar por fuera y recupera rápido tras pérdida.', of: 'Salir jugando: portero + 2 centrales + pivote forman la base; laterales dan amplitud.\nAtacar por dentro: interiores entre líneas en los carriles interiores.\nFinalizar con 5 en el área: pase atrás raso antes que centro bombeado.', tad: 'Rest defence 2+1 detrás del balón.\nContrapresión 5 segundos (herramienta pedagógica), si no, repliegue.', def: 'Bloque medio 1-4-5-1 con saltos del interior.\nOrientar la presión hacia fuera; cerrar el pase interior.', tda: 'Primer pase vertical si el rival está desordenado; si no, pase de seguridad y atacar organizado.', bp: 'Córner: 2 jugadas ensayadas con bloqueos y zona del área chica.\nDefensa mixta: 3 zonales + marcas.', innegociables: 'Nadie camina tras pérdida.\nPerfilarse antes de recibir.\nHablar: ¡solo!, ¡hombre!, ¡sube!' };
  V.modelo = (m) => {
    const K = [['sistema', 'Sistema base'], ['idea', 'Idea de juego (una frase)'], ['of', MOM.of], ['tad', MOM.tad], ['def', MOM.def], ['tda', MOM.tda], ['bp', MOM.bp], ['innegociables', 'Innegociables y voces del campo']];
    const ls = D.lecciones.filter(l => l.momento === 'mod');
    m.innerHTML = `<section class="band"><h1>Nuestro modelo de juego</h1><p class="lead">La columna vertebral: principios por momento, subprincipios y comportamientos. Todas las tareas del laboratorio se enlazan a un subprincipio de aquí.</p></section>
      <div class="grid">${ls.map(l => `<a class="card" href="#${lid2hash(l.id)}"><span class="tag mod">Módulo 0</span><h3>${h(l.titulo)}</h3><p class="muted">${h(l.resumen)}</p></a>`).join('')}</div>
      <h2>El modelo del club</h2><p class="muted" id="st">Escribe un principio por línea; el subprincipio después de dos puntos.</p>
      <div class="two"><div id="fm">${K.map(([k, l]) => `<label for="mo-${k}" style="margin-top:10px">${h(l)}</label>${k === 'sistema' || k === 'idea' ? `<input id="mo-${k}">` : `<textarea id="mo-${k}"></textarea>`}`).join('')}
        <div class="row" style="margin-top:12px"><button class="btn" id="sv">Guardar modelo</button><button class="btn ghost" id="adn">Cargar ADN Jaguares</button><button class="btn ghost" id="cal">Cargar modelo propio</button><button class="btn ghost" id="ex">Cargar ejemplo juvenil</button></div><p class="muted" id="msg"></p></div>
      <div><div class="card" id="pv"></div></div></div>
      <div id="dosclubes"></div>`;
    if (window.HZ.dosClubes) window.HZ.dosClubes($('#dosclubes', m));
    const fill = d => K.forEach(([k]) => { const e = $('#mo-' + k, m); if (e && d && d[k] != null) e.value = d[k]; });
    const prev = () => { const d = {}; K.forEach(([k]) => d[k] = $('#mo-' + k, m).value); $('#pv', m).innerHTML = `<div class="disp" style="font-size:30px">${h(d.sistema || 'Sistema')}</div><p>${h(d.idea)}</p>${K.slice(2).map(([k, l]) => d[k].trim() ? `<h3>${h(l)}</h3><ul class="clean">${d[k].split('\n').filter(Boolean).map(x => { const [a, b] = x.split(':'); return `<li><strong>${h(a)}</strong>${b ? ': ' + h(b) : ''}</li>`; }).join('')}</ul>` : '').join('')}`; };
    $('#fm', m).addEventListener('input', prev);
    $('#cal', m).onclick = () => { fill(window.HZ.MODELO_PROPIO); prev(); $('#msg', m).textContent = 'Modelo propio de Juan cargado. Guárdalo si quieres compartirlo con el cuerpo técnico.'; };
    $('#adn', m).onclick = () => { fill(window.HZ.ADN_JAGUARES); prev(); $('#msg', m).textContent = 'Modelo de base del ADN Futbolístico de Jaguares cargado. Guárdalo para compartirlo con el cuerpo técnico.'; };
    $('#ex', m).onclick = () => { fill(EJEMPLO); prev(); $('#msg', m).textContent = 'Ejemplo cargado: es una base de partida, ajústalo a tu equipo.'; };
    fill(lsGet('modelo', {})); prev();
    $('#sv', m).onclick = async () => {
      const d = {}; K.forEach(([k]) => d[k] = $('#mo-' + k, m).value.slice(0, 3000)); lsSet('modelo', d);
      if (!S.db) { $('#msg', m).textContent = 'Guardado en este dispositivo.'; return; }
      try { await S.db.doc('club/modelo').set(Object.assign(d, { t: Date.now(), autor: S.uid || '' })); $('#msg', m).textContent = 'Modelo guardado para todo el cuerpo técnico.'; } catch { $('#msg', m).textContent = 'No se pudo guardar (acceso de solo lectura).'; }
    };
    if (S.db) { let first = true; listen(S.db.doc('club/modelo'), s => { if (s.exists && first) { first = false; fill(s.data()); prev(); } }, null); }
  };

  /* ---------- CONSEJOS ---------- */
  V.consejos = (m) => {
    const temas = [...new Set(D.consejos.map(c => c.tema).filter(Boolean))];
    let t = 'todos', mine = false, q = '';
    m.innerHTML = `<section class="band"><h1>Banco de consejos</h1><p class="lead">${D.consejos.length} ideas de entrenadores y escuelas, en pocas palabras y con su fuente.</p></section>
      <div class="chips" id="tc"><button class="chip" data-t="todos">Todos</button>${temas.map(x => `<button class="chip" data-t="${h(x)}">${h(({ salida: 'Salida', sesion: 'Sesión', 'balon-parado': 'Balón parado', transicion: 'Transiciones', ataque: 'Ataque', presion: 'Presión', defensa: 'Defensa', psicologia: 'Psicología', gestion: 'Gestión', formacion: 'Formación', fisico: 'Físico' })[x] || x)}</button>`).join('')}<button class="chip" id="mc">Solo ${h(catName(S.cat))}</button></div>
      <input id="qs" type="search" placeholder="Buscar por entrenador o idea" aria-label="Buscar consejos"><div class="grid" id="ls" style="margin-top:14px"></div>`;
    const draw = () => {
      $$('#tc .chip[data-t]', m).forEach(c => c.classList.toggle('on', c.dataset.t === t)); $('#mc', m).classList.toggle('on', mine);
      const qq = q.toLowerCase();
      const ls = D.consejos.filter(c => (t === 'todos' || c.tema === t) && (!mine || (c.categorias || []).includes(S.cat)) && (!qq || (c.autor + ' ' + c.idea + ' ' + (c.escuela || '')).toLowerCase().includes(qq)));
      $('#ls', m).innerHTML = ls.map(consejoCard).join('') || '<div class="empty">Sin resultados.</div>';
    };
    $$('#tc .chip[data-t]', m).forEach(c => c.onclick = () => { t = c.dataset.t; draw(); });
    $('#mc', m).onclick = () => { mine = !mine; draw(); }; $('#qs', m).oninput = e => { q = e.target.value; draw(); }; draw();
  };

  /* ---------- BIBLIOTECA ---------- */
  V.biblioteca = (m) => {
    let tp = 'todos', lg = 'todos', q = '';
    const tipos = [...new Set(D.recursos.map(r => r.tipo).filter(Boolean))];
    m.innerHTML = `<section class="band"><h1>Biblioteca</h1><p class="lead">Masterclasses, análisis y documentos oficiales. Cada recurso trae una pregunta para verlo con intención.</p></section>
      <div class="chips" id="tp"><button class="chip" data-t="todos">Todo</button>${tipos.map(x => `<button class="chip" data-t="${h(x)}">${h(x)}</button>`).join('')}</div>
      <div class="chips" id="lg">${[['todos', 'Todos los idiomas'], ['es', 'Español'], ['en', 'Inglés']].map(([k, n]) => `<button class="chip" data-l="${k}">${n}</button>`).join('')}</div>
      <input id="qs" type="search" placeholder="Buscar: Bielsa, salida, presión…" aria-label="Buscar recursos"><div class="grid" id="ls" style="margin-top:14px"></div>`;
    const draw = () => {
      $$('#tp .chip', m).forEach(c => c.classList.toggle('on', c.dataset.t === tp)); $$('#lg .chip', m).forEach(c => c.classList.toggle('on', c.dataset.l === lg));
      const qq = q.toLowerCase();
      const ls = D.recursos.filter(r => (tp === 'todos' || r.tipo === tp) && (lg === 'todos' || r.idioma === lg) && (!qq || (r.titulo + ' ' + r.autor + ' ' + r.ideas + ' ' + (r.tema || '')).toLowerCase().includes(qq)));
      $('#ls', m).innerHTML = ls.map(r => `<div class="card" data-ru="${h(r.url || '')}"><div><span class="tag">${h(r.tipo || 'recurso')}</span><span class="tag">${h((r.idioma || '').toUpperCase())}</span>${r.duracion ? `<span class="tag">${h(r.duracion)}</span>` : ''}${r.verificado === false ? '<span class="tag warn">a confirmar</span>' : ''}</div><h3>${url(r.url) ? `<a href="${h(url(r.url))}" target="_blank" rel="noopener">${h(r.titulo)}</a>` : h(r.titulo)}</h3><p class="muted">${h(r.autor)}</p><p>${h(r.ideas)}</p>${r.pregunta ? `<div class="note"><strong>Míralo pensando en:</strong> ${h(r.pregunta)}</div>` : ''}<div class="xrec" data-u="${h(r.url || '')}"></div></div>`).join('') || '<div class="empty">Sin resultados.</div>';
      if (window.HZX) $$('.xrec', m).forEach(el => { const r = D.recursos.find(x => x.url === el.dataset.u); if (r) HZX.recurso(el, r, D, lid2hash); });
    };
    $$('#tp .chip', m).forEach(c => c.onclick = () => { tp = c.dataset.t; draw(); }); $$('#lg .chip', m).forEach(c => c.onclick = () => { lg = c.dataset.l; draw(); });
    $('#qs', m).oninput = e => { q = e.target.value; draw(); }; draw();
  };

  /* ---------- COLOMBIA ---------- */
  V.colombia = (m) => {
    const secs = D.contexto.secciones || [];
    m.innerHTML = `<section class="band"><h1>Fútbol colombiano</h1><p class="lead">Estructura, categorías, la Selección y la realidad de Montería y el Caribe, aplicada al trabajo diario.</p></section>
      <div class="scroll row" style="flex-wrap:nowrap;gap:8px;margin-bottom:10px">${['edades', ...secs.map(s => s.id), 'rival'].map((id, i) => `<a class="chip" style="flex:none;text-decoration:none;color:inherit" href="#colombia" data-go="${h(id)}">${i === 0 ? 'Calculadora de edades' : id === 'rival' ? 'Radiografía del rival' : h((secs.find(s => s.id === id) || {}).titulo || id)}</a>`).join('')}</div>
      <section id="s-edades"><h2>Calculadora de categorías</h2><div class="row"><label for="yr" style="margin:0">Temporada</label><input id="yr" type="number" min="2020" max="2040" value="${h(S.year)}" style="width:110px"></div>
      <div class="tbl" style="margin-top:10px"><table class="stack"><thead><tr><th>Categoría</th><th>Nacidos desde</th><th>Formato</th></tr></thead><tbody id="ag"></tbody></table></div>
      <p class="muted">Regla general: en Sub-N juegan los nacidos a partir del 1 de enero de (temporada − N). Algunas categorías B (Sub-17B, Sub-20B) exigen un número de jugadores de años concretos: revisa el reglamento de cada torneo.</p></section>
      ${secs.map(s => `<section id="s-${h(s.id)}"><h2>${h(s.titulo)}</h2>${s.intro ? `<p>${h(s.intro)}</p>` : ''}<div class="grid">${(s.puntos || []).map(p => `<div class="card"><h3>${h(p.titulo)}</h3><p>${h(p.texto)}</p>${p.verificado === false ? '<span class="tag warn">a confirmar</span>' : ''}${p.fuente && url(p.fuente.url) ? `<p class="muted"><a href="${h(url(p.fuente.url))}" target="_blank" rel="noopener">${h(p.fuente.titulo || 'Fuente')}</a></p>` : ''}</div>`).join('')}</div></section>`).join('')}
      <section id="s-rival"><h2>Radiografía del rival</h2><p class="muted">Una página por rival, para preparar el plan de partido.</p>
      <div class="two"><div>${[['nombre', 'Rival'], ['sistema', 'Sistema'], ['bloque', 'Altura del bloque (alto/medio/bajo)'], ['presion', '¿Presiona el saque de meta? ¿Cómo?'], ['directo', '¿Juega directo? ¿A quién?'], ['bp', 'Balón parado (a favor y en contra)'], ['figuras', 'Jugadores clave'], ['cancha', 'Estado y medidas de la cancha'], ['plan', 'Nuestro plan: si… entonces…']].map(([k, l]) => `<label for="rv-${k}" style="margin-top:8px">${l}</label>${k === 'plan' ? `<textarea id="rv-${k}"></textarea>` : `<input id="rv-${k}">`}`).join('')}<button class="btn" id="svr" style="margin-top:12px">Guardar radiografía</button><p class="muted" id="msg"></p></div>
      <div id="rl"></div></div></section>`;
    const ag = () => { const y = +$('#yr', m).value || S.year; S.year = y; lsSet('year', y); $('#ag', m).innerHTML = D.categorias.map(c => `<tr class="${c.id === S.cat ? 'hl' : ''}"><td data-l="Categoría"><strong>${h(c.nombre)}</strong></td><td data-l="Nacidos desde">${c.n ? '1/1/' + (y - c.n) : '—'}</td><td data-l="Formato">${h(c.formato || '')}${c.aConfirmar ? ' <span class="tag warn">a confirmar</span>' : ''}</td></tr>`).join(''); };
    $('#yr', m).oninput = ag; ag();
    $$('[data-go]', m).forEach(a => a.onclick = e => { e.preventDefault(); const s = $('#s-' + a.dataset.go, m); if (s) s.scrollIntoView({ behavior: 'smooth' }); });
    const keys = ['nombre', 'sistema', 'bloque', 'presion', 'directo', 'bp', 'figuras', 'cancha', 'plan'];
    $('#svr', m).onclick = async () => {
      const d = {}; keys.forEach(k => d[k] = $('#rv-' + k, m).value.slice(0, 1500)); if (!d.nombre.trim()) { $('#msg', m).textContent = 'Escribe el nombre del rival.'; return; }
      if (!S.db) { const l = lsGet('rivales', []); l.unshift(d); lsSet('rivales', l.slice(0, 40)); $('#msg', m).textContent = 'Guardada en este dispositivo.'; showR(l); return; }
      try { await S.db.collection('rivales').add(Object.assign(d, { t: Date.now(), autor: S.uid || '' })); $('#msg', m).textContent = 'Guardada para el cuerpo técnico.'; keys.forEach(k => $('#rv-' + k, m).value = ''); } catch { $('#msg', m).textContent = 'No se pudo guardar.'; }
    };
    const rl = $('#rl', m);
    const showR = l => { rl.innerHTML = l.length ? l.map(d => `<div class="card" style="margin-bottom:8px"><h3>${h(d.nombre)} <span class="tag">${h(d.sistema)}</span></h3>${['bloque', 'presion', 'directo', 'bp', 'figuras', 'cancha', 'plan'].map(k => d[k] ? `<p><strong>${{ bloque: 'Bloque', presion: 'Presión', directo: 'Directo', bp: 'Balón parado', figuras: 'Clave', cancha: 'Cancha', plan: 'Plan' }[k]}:</strong> ${h(d[k])}</p>` : '').join('')}</div>`).join('') : '<div class="empty">Sin radiografías todavía.</div>'; };
    if (S.db) listen(S.db.collection('rivales').orderBy('t', 'desc').limit(40), s => showR(s.docs.map(d => d.data())), rl); else showR(lsGet('rivales', []));
  };

  /* ---------- ASISTENTE IA ---------- */
  const hist = [];
  V.asistente = (m) => {
    const seed = S.chatSeed; S.chatSeed = null;
    m.innerHTML = `<section class="band"><h1>Asistente táctico</h1><p class="lead">Pregunta por conceptos, pide variantes de una tarea o que comente tu pizarra. La IA propone; el entrenador decide.</p></section>
      ${enApp() ? `<div class="note">El asistente usa la IA de Claude, así que solo responde en la ${linkClaude('versión en Claude')} de HZ Training Board. Tu pregunta se puede copiar y pegar allá.</div>` : ''}
      <div class="chips">${['¿Cómo salgo jugando contra una presión 1-4-4-2 con mi 1-4-3-3?', 'Dame una tarea de contrapresión para Sub-15 en 40×30', '¿Qué cambio si jugamos a las 2 p. m. en Montería con 34 °C?', '¿Cómo defiendo un 1-3-4-1-2 con línea de 4?'].map(t => `<button class="chip" data-s="${h(t)}">${h(t)}</button>`).join('')}</div>
      <div class="chat card" id="ch" aria-live="polite"></div>
      <form id="fm" class="row" style="margin-top:10px"><textarea id="in" style="flex:1 1 260px;min-height:70px" placeholder="Escribe tu pregunta…" aria-label="Mensaje">${h(seed || '')}</textarea><button class="btn" id="go">Enviar</button><button type="button" class="btn ghost" id="nw">Nueva conversación</button></form>
      <p class="muted" id="st"></p>`;
    const ch = $('#ch', m), inp = $('#in', m), st = t => $('#st', m).textContent = t;
    const paint = () => { ch.innerHTML = hist.length ? '' : '<p class="muted">Aún no hay mensajes.</p>'; hist.forEach(x => { const d = document.createElement('div'); d.className = 'msg ' + (x.role === 'user' ? 'u' : 'a'); d.textContent = x.content; ch.appendChild(d); }); };
    paint();
    $$('.chip[data-s]', m).forEach(c => c.onclick = () => { inp.value = c.dataset.s; inp.focus(); });
    $('#nw', m).onclick = () => { hist.length = 0; paint(); };
    let busy = false, ctl = null;
    const tools = [
      { name: 'buscar_contenido', description: 'Busca en las lecciones, formaciones y consejos de la plataforma. Devuelve coincidencias con id y resumen.', inputSchema: { type: 'object', properties: { q: { type: 'string' } }, required: ['q'] }, execute: ({ q }) => { const s = String(q || '').toLowerCase().split(/\s+/).filter(w => w.length > 2); const sc = t => s.reduce((a, w) => a + (t.toLowerCase().includes(w) ? 1 : 0), 0); const L = D.lecciones.map(l => [sc(l.titulo + ' ' + l.resumen + ' ' + (l.claves || []).join(' ')), { tipo: 'leccion', id: l.id, titulo: l.titulo, resumen: l.resumen }]); const F = D.formaciones.map(f => [sc(f.nombre + ' ' + f.resumen), { tipo: 'formacion', id: f.id, titulo: f.nombre, resumen: f.resumen }]); const C = D.consejos.map(c => [sc(c.autor + ' ' + c.idea + ' ' + c.tema), { tipo: 'consejo', autor: c.autor, idea: c.idea, url: c.url }]); return L.concat(F, C).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 8).map(x => x[1]); } },
      { name: 'leer_leccion', description: 'Lee el contenido de una lección por su id (concepto, claves, errores, ejercicio, categorías, fuentes).', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }, execute: ({ id }) => { const l = D.lecciones.find(x => x.id === id); if (!l) throw new Error('No existe esa lección'); return { id: l.id, titulo: l.titulo, concepto: l.concepto, claves: l.claves, errores: l.errores, ejercicio: Object.assign({}, l.ejercicio, { frame: undefined }), categorias: l.categorias, colombia: l.colombia, fuentes: l.fuentes, verificado: l.verificado }; } },
      { name: 'leer_formacion', description: 'Lee una formación (433, 4231, 442, 451, 4141, 343, 3412, 532, 41212 = 4-4-2 rombo): textos, fortalezas, debilidades, cruces y encaje en el modelo Jaguares.', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }, execute: ({ id }) => { const f = D.formaciones.find(x => x.id === id); if (!f) throw new Error('No existe'); return { nombre: f.nombre, resumen: f.resumen, ataque: f.ataqueTexto, defensa: f.defensaTexto, transicion: f.transicionDefensiva, fortalezas: f.fortalezas, debilidades: f.debilidades, cruces: f.cruces, jaguares: f.jaguares, referentes: f.referentes }; } },
      { name: 'leer_zona', description: 'Deberes del modelo Jaguares en una zona y fase. zona: Z1, Z2A, Z2B o Z3 + carril EI, II, C, ID, ED (p. ej. "Z2B-ED"); fase: of (con balón), def (sin balón), tad (al perder), tda (al recuperar).', inputSchema: { type: 'object', properties: { zona: { type: 'string' }, fase: { type: 'string' } }, required: ['zona', 'fase'] }, execute: async ({ zona, fase }) => { if (!D.zonas) { try { D.zonas = await (await fetch('data/zonas.json')).json(); } catch { throw new Error('No se pudo cargar el mapa de zonas'); } } const [fr, ca] = String(zona).split('-'); const t = { EI: 'ext', ED: 'ext', II: 'int', ID: 'int', C: 'cen' }[ca]; const b = ((D.zonas.contenido || {})[fr + '-' + t] || {})[fase]; if (!b) throw new Error('Zona o fase no válida'); const F = (D.zonas.franjas || []).find(x => x.id === fr) || {}; return { franja: F.nombre, adn: fase === 'of' || fase === 'tda' ? F.ofensivo : F.defensivo, bloque: b }; } },
      { name: 'buscar_abp_movimientos', description: 'Busca jugadas de balón parado (ABP) y movimientos tácticos animados de la plataforma.', inputSchema: { type: 'object', properties: { q: { type: 'string' } }, required: ['q'] }, execute: async ({ q }) => { const get = async f => { try { return await (await fetch('data/' + f + '.json')).json(); } catch { return []; } }; if (!D.abp) D.abp = await get('abp'); if (!D.movimientos) D.movimientos = await get('movimientos'); const w = String(q || '').toLowerCase().split(/\s+/).filter(x => x.length > 2); const sc = t => w.reduce((a, x) => a + (String(t).toLowerCase().includes(x) ? 1 : 0), 0); return D.abp.map(a => [sc(a.nombre + ' ' + a.resumen + ' ' + a.clase), { tipo: 'abp', nombre: a.nombre, resumen: a.resumen, roles: a.roles, claves: a.claves }]).concat(D.movimientos.map(m => [sc(m.nombre + ' ' + m.descripcion), { tipo: 'movimiento', nombre: m.nombre, descripcion: m.descripcion, claves: m.claves, errores: m.errores }])).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 6).map(x => x[1]); } },
      { name: 'leer_categoria', description: 'Prioridades, formato y carga orientativa de una categoría (bf, s13, s15, s17, s20, s23, pro).', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }, execute: ({ id }) => D.categorias.find(c => c.id === id) || { error: 'no existe' } }
    ];
    const sys = () => `Eres el asistente táctico de "HZ Training Board", para Juan Pablo Herazo (entrenador colombiano; entrena a diario la categoría 2011 de Jaguares de Córdoba, cuyo modelo de juego sigue este sitio; también es presidente y coordinador deportivo de la escuela Los Calidosos, en Montería, donde construyó su modelo propio: 1-3-4-3 según perfiles, alternancia de juego directo y tenencia, volumen de ataque y presión asfixiante; la sección Nuestro modelo lo compara con el ADN Jaguares) y su cuerpo técnico. Regla del club para defender: atrás siempre uno más que los delanteros rivales (línea de 4 contra tres delanteros, línea de 3 contra dos); nunca recomiendes línea de 3 contra tres delanteros, como 1-3-4-3 contra 1-3-4-3, salvo con los carrileros bajados en línea de 5. Categoría activa: ${catName(S.cat)}.
${window.HZI && HZI.en ? 'Responde siempre en inglés, aunque estas reglas estén en español. ' : ''}En los córners en contra la regla del club es tener superioridad numérica o al menos igualdad: se cuentan los atacantes que suben y no hay un número fijo de marcadores.
Reglas: responde en ${window.HZI && HZI.en ? 'inglés' : 'español de Colombia (ustedes, nunca vosotros; arco, no portería)'}, claro y práctico, de entrenador a entrenador, en texto plano sin markdown pesado (máx. ~250 palabras salvo que pidan más). Antes de afirmar algo táctico, usa las herramientas para buscar en el contenido de la plataforma y nombra la lección o fuente que usas. Si un dato está marcado como no verificado o "a confirmar", dilo. Propón siempre al menos dos alternativas y termina recordando que la decisión es del entrenador. Convención del campo: 105×68 m, atacamos hacia x=105, y=0 es nuestra banda izquierda; el modelo Jaguares divide la cancha en Zona 1 (inicio), 2A y 2B (elaboración) y 3 (finalización) por 5 carriles; no inventes coordenadas fuera de esa convención. Ten en cuenta el contexto: calor y humedad del Caribe, canchas sintéticas o irregulares, recursos limitados, jugadores en pico de crecimiento (Sub-15: cuidado con cabeceo y carga). No inventes estadísticas ni citas.`;
    $('#fm', m).onsubmit = async e => {
      e.preventDefault();
      if (busy) { if (ctl) ctl.abort(); return; }
      const text = inp.value.trim(); if (!text) return;
      const sample = window.claude && window.claude.use ? await window.claude.use('sample').catch(() => null) : null;
      if (!sample) { if (enApp()) { try { await navigator.clipboard.writeText(text); st('Pregunta copiada. Ábrela en la versión en Claude y pégala en el asistente.'); } catch { st('El asistente solo responde en la versión en Claude.'); } window.open(CLAUDE_URL + '#asistente', '_blank', 'noopener'); return; } st('El asistente necesita abrir la plataforma dentro de Claude con tu cuenta.'); return; }
      hist.push({ role: 'user', content: text.slice(0, 8000) }); inp.value = ''; paint();
      const out = { role: 'assistant', content: '' }; hist.push(out);
      const d = document.createElement('div'); d.className = 'msg a'; d.textContent = 'Pensando…'; ch.appendChild(d);
      busy = true; ctl = new AbortController(); $('#go', m).textContent = 'Detener'; st('');
      try {
        const msgs = [{ role: 'user', content: sys() + '\n\n---\n' + hist[0].content }].concat(hist.slice(1, -1));
        const r = await sample(msgs, { tools, signal: ctl.signal, modelTier: 'default', cache: false, onText: ({ text }) => { if (text) { out.content = text; d.textContent = text; } } });
        out.content = r.text || out.content; d.textContent = out.content || '(sin respuesta)';
      } catch (err) {
        hist.pop(); d.remove();
        st(err && err.code === 'not_granted' ? 'El asistente no está disponible en esta vista.' : err && err.code === 'rate_limited' ? 'Demasiadas consultas seguidas; espera un momento.' : (err && err.name === 'AbortError') ? 'Detenido.' : 'No se pudo responder ahora.');
      }
      busy = false; ctl = null; $('#go', m).textContent = 'Enviar';
    };
  };

  /* ---------- CUERPO TÉCNICO ---------- */
  V.equipo = (m) => {
    m.innerHTML = `<section class="band"><h1>Cuerpo técnico</h1><p class="lead">El avance de cada entrenador en la ruta, para repartir lecciones y preparar reuniones de staff.</p></section><div id="tb"></div>
      <div class="note"${enApp() ? ' hidden' : ''}>Para que cada miembro guarde su progreso, compártele la plataforma con permiso para usarla (colaborador o editor).</div>`;
    const tb = $('#tb', m);
    if (!S.db) {
      if (!enApp()) { tb.innerHTML = '<div class="empty">Abre la plataforma con tu cuenta para ver al cuerpo técnico.</div>'; return; }
      const L = S.P.lecciones || {}, ids = Object.keys(L);
      tb.innerHTML = `<div class="card"><h2>Mi progreso en este dispositivo</h2>
        <p>${ids.length} lecciones vistas · ${ids.filter(k => (L[k].nivel || 0) >= 4).length} dominadas · ${(S.P.fallos || []).length} preguntas en repaso.</p>
        <p class="muted">${window.HZN && HZN.on() ? 'Tu progreso se guarda solo en tu nube. Puedes exportar una copia si la quieres aparte.' : 'En la app tu progreso, tus pizarras, tareas, rivales y ABP se guardan en este celular o computador. Conecta tu nube en <a href="#perfil">Mi perfil</a> para que se guarden solos en tu Google Drive, o exporta una copia.'}</p>
        <div class="row"><button class="btn" id="exp">Exportar mi progreso</button><label class="btn ghost" for="imp" style="cursor:pointer">Importar copia</label><input type="file" id="imp" accept="application/json,.json" hidden></div><p class="muted" id="pm"></p></div>
        <div class="note">El tablero compartido del cuerpo técnico funciona en la ${linkClaude('versión en Claude')}.</div>`;
      const KEYS = HZN.KEYS;
      $('#exp', tb).onclick = () => { const o = { app: 'hz-training-board', v: 1, t: Date.now(), datos: {} }; KEYS.forEach(k => { const v = lsGet(k, null); if (v != null) o.datos[k] = v; }); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = 'hz-progreso-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); $('#pm', tb).textContent = 'Copia descargada.'; };
      $('#imp', tb).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); if (!o || o.app !== 'hz-training-board' || typeof o.datos !== 'object') throw 0; if (!confirm('La copia se suma a lo que ya tienes en este dispositivo. ¿Continuar?')) return; const a = HZN.local(); HZN.ponerLocal(HZN.unirTodo({}, a, o.datos), a); await HZN.sync(); location.reload(); } catch { $('#pm', tb).textContent = 'Ese archivo no es una copia de HZ Training Board.'; } };
      return;
    }
    listen(S.db.collection('progreso'), async snap => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const nm = await names(docs.map(d => d.id));
      tb.innerHTML = docs.length ? `<div class="tbl"><table class="stack"><thead><tr><th>Entrenador</th><th>Lecciones vistas</th><th>Dominadas (nivel 4+)</th><th>Nivel medio</th><th>Repaso pendiente</th><th>Actualizado</th></tr></thead><tbody>${docs.map(d => { const r = d.resumen || {}; return `<tr${d.id === S.uid ? ' class="hl"' : ''}><td data-l="Entrenador"><strong>${h((nm[d.id] || {}).name || 'Entrenador')}</strong></td><td data-l="Vistas">${h(r.vistas || 0)}</td><td data-l="Dominadas">${h(r.dominadas || 0)}</td><td data-l="Nivel medio">${h(r.nivelMedio || 0)}</td><td data-l="Repaso">${h(r.fallosPendientes || 0)}</td><td data-l="Actualizado">${h(fmtDate(d.t))}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">Nadie ha registrado progreso todavía.</div>';
    }, tb);
  };
  window.HZ.bloques = { BLOQUES, BTXT, aplicaBloque, bloqueFrames };
}
