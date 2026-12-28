/* HZ Training Board – buscador global (lecciones, formaciones, movimientos, ABP, consejos, biblioteca,
   videos, investigación y contexto colombiano) y menú agrupado en pantallas grandes. */
{
  const HZ = () => window.HZ;
  const h = s => window.hzEsc(s);
  // normaliza carácter a carácter (misma longitud) para poder resaltar en el texto original
  const norm = s => [...String(s || '')].map(c => (c.normalize('NFD')[0] || c).toLowerCase()).join('');
  const httpsOk = u => (typeof u === 'string' && /^https:\/\//.test(u)) ? u : '';
  const flat = v => Array.isArray(v) ? v.map(flat).join(' · ') : (v && typeof v === 'object') ? Object.values(v).map(flat).join(' · ') : (v == null ? '' : String(v));
  const TIPOS = { leccion: 'Lección', formacion: 'Formación', movimiento: 'Movimiento', abp: 'ABP', consejo: 'Consejo', recurso: 'Biblioteca', video: 'Video', inv: 'Investigación', colombia: 'Colombia', enfrentar: 'Enfrentar al rival', puesto: 'Puesto' };
  const STOP = new Set(['de', 'la', 'el', 'en', 'y', 'a', 'los', 'las', 'del', 'con', 'por', 'para', 'un', 'una', 'al', 'que', 'o', 'se']);

  let IDX = null, IDXn = -1;
  function build() {
    const { D, lid2hash, MOM } = HZ();
    const E = window.HZE && HZE.V ? HZE.V : { videos: [], inv: [] };
    const n = D.lecciones.length + D.formaciones.length + (D.movimientos || []).length + (D.abp || []).length + E.videos.length + E.inv.length + ((D.enfrentar && D.enfrentar.cruces) || []).length + ((D.puestos && D.puestos.puestos) || []).length;
    if (IDX && n === IDXn) return IDX;
    const out = [];
    // alias en inglés: quien busca "half-space" o "rest defence" encuentra lo que el sitio llama "carril interior" y "vigilancia"
    const alias = t => { const n = norm(t); return (/carril(es)? interior/.test(n) ? ' half-space half-spaces' : '') + (/vigilancia/.test(n) ? ' rest defence' : ''); };
    const add = (tipo, titulo, sub, href, ext, parts) => { const text = [titulo, sub, ...parts].map(flat).filter(Boolean).join(' · '); out.push({ tipo, titulo, sub, href, ext: !!ext, text, nt: norm(titulo), nx: norm(text) + alias(text) }); };
    D.lecciones.forEach(l => add('leccion', l.titulo, (MOM && MOM[l.momento]) || '', '#' + lid2hash(l.id), false, [l.resumen, l.problema && l.problema.enunciado, l.concepto, l.claves, l.errores, l.colombia]));
    D.formaciones.forEach(f => add('formacion', f.nombre, '', '#f-' + f.id, false, [f.resumen, f.ataqueTexto, f.defensaTexto, f.transicionDefensiva, f.jaguares, f.fortalezas, f.debilidades]));
    (D.movimientos || []).forEach(m => add('movimiento', m.nombre, '', '#mv/' + m.id, false, [m.modelo === 'propio' ? 'Modelo propio' : '', m.descripcion, m.cuando, m.claves, m.errores]));
    (D.abp || []).forEach(a => add('abp', a.nombre, a.tipo === 'def' ? 'Defensiva' : 'Ofensiva', '#abp/' + a.id, false, [a.resumen, a.senal, a.claves, a.errores]));
    (D.consejos || []).forEach(c => add('consejo', c.autor || 'Consejo', c.escuela || '', httpsOk(c.url) || '#consejos', !!httpsOk(c.url), [c.idea, c.tema]));
    (D.recursos || []).forEach(r => add('recurso', r.titulo, r.autor || '', httpsOk(r.url) || '#biblioteca', !!httpsOk(r.url), [r.ideas, r.pregunta, r.tema]));
    E.videos.forEach(v => add('video', v.titulo, v.canal || '', v.yt ? 'https://www.youtube.com/watch?v=' + v.yt : (httpsOk(v.url) || '#videos'), true, [v.tema, v.por_que]));
    E.inv.forEach(f => add('inv', f.titulo, '', '#inv-' + f.id, false, [f.idea, f.claves, f.hallazgos, f.para_ti]));
    ((D.puestos && D.puestos.puestos) || []).forEach(p => add('puesto', p.id + ' · ' + p.nombre, 'Puesto', '#puesto/' + p.id, false, [p.resumen, p.perfil, p.tecnica, p.momentos, p.zonas, p.sistemas, p.rival && p.rival.texto, p.condiciones, p.errores, p.propio && ['Modelo propio', p.propio.claves], p.criterio]));
    ((D.contexto && D.contexto.secciones) || []).forEach(s => (s.puntos || []).forEach(p => add('colombia', p.titulo, s.titulo, '#colombia', false, [p.texto])));
    ((D.enfrentar && D.enfrentar.cruces) || []).forEach(c => add('enfrentar', c.titulo, 'Rival ' + c.rival, '#enf/' + c.id, false, [c.texto, 'Bielsa', (c.marcas || []).map(x => x.propio + ' con ' + x.rival).join(', ')]));
    (D.categorias || []).forEach(c => add('colombia', c.nombre, 'Categoría', '#colombia', false, [c.organizador, c.formato, c.nota]));
    IDX = out; IDXn = n; return out;
  }

  const tokens = q => [...new Set(norm(q).split(/[^a-z0-9ñ\-]+/).filter(t => t.length > 1 && !STOP.has(t)))];
  function search(q) {
    const tk = tokens(q); if (!tk.length) return [];
    const nq = norm(q).trim();
    return build().map(d => {
      if (!tk.every(t => d.nx.includes(t))) return null;
      let s = 0;
      tk.forEach(t => { if (d.nt.includes(t)) s += 6; s += Math.min(4, d.nx.split(t).length - 1); });
      if (nq.length > 3 && d.nt.includes(nq)) s += 10; else if (nq.length > 3 && d.nx.includes(nq)) s += 4;
      if (d.tipo === 'leccion' || d.tipo === 'formacion') s += 1;
      return { d, s };
    }).filter(Boolean).sort((a, b) => b.s - a.s).map(r => r.d);
  }
  // fragmento alrededor de la primera coincidencia, con resaltado
  function mark(raw, tk) {
    const n = norm(raw), hit = [];
    tk.forEach(t => { let i = n.indexOf(t); while (i >= 0) { hit.push([i, i + t.length]); i = n.indexOf(t, i + t.length); } });
    hit.sort((a, b) => a[0] - b[0]);
    let out = '', p = 0;
    for (const [a, b] of hit) { if (a < p) continue; out += h(raw.slice(p, a)) + '<mark>' + h(raw.slice(a, b)) + '</mark>'; p = b; }
    return out + h(raw.slice(p));
  }
  function snippet(d, tk) {
    const i = Math.max(0, Math.min(...tk.map(t => { const k = d.nx.indexOf(t, d.titulo.length); return k < 0 ? Infinity : k; })));
    const a = Number.isFinite(i) && i < d.text.length ? Math.max(0, i - 70) : 0;
    let raw = d.text.slice(a, a + 220);
    if (raw.startsWith(d.titulo)) raw = raw.slice(d.titulo.length).replace(/^ · /, '');
    return (a > 0 ? '…' : '') + mark(raw, tk) + (a + 220 < d.text.length ? '…' : '');
  }

  function view(m, q0) {
    const { $, $$ } = HZ();
    let tipo = 'todos';
    m.innerHTML = `<section class="band"><h1>Buscar en todo el sitio</h1><p class="lead">Lecciones, formaciones, movimientos, ABP, consejos, biblioteca, videos, investigación y fútbol colombiano en un solo lugar.</p>
      <form class="gs-big" role="search"><input id="gq" type="search" value="${h(q0 || '')}" placeholder="Ejemplo: presión tras pérdida, tercer hombre, córner, Sub-15…" aria-label="Buscar en todo el sitio" autocomplete="off"></form></section>
      <div class="chips" id="gt"></div><p class="muted" id="gn"></p><div id="gr"></div>`;
    const inp = $('#gq', m);
    const draw = () => {
      const q = inp.value, tk = tokens(q), res = search(q);
      const cnt = {}; res.forEach(r => cnt[r.tipo] = (cnt[r.tipo] || 0) + 1);
      if (tipo !== 'todos' && !cnt[tipo]) tipo = 'todos';
      $('#gt', m).innerHTML = res.length ? [['todos', `Todo (${res.length})`], ...Object.keys(TIPOS).filter(k => cnt[k]).map(k => [k, `${TIPOS[k]} (${cnt[k]})`])].map(([k, n]) => `<button class="chip${k === tipo ? ' on' : ''}" data-k="${k}">${h(n)}</button>`).join('') : '';
      $$('#gt .chip', m).forEach(c => c.onclick = () => { tipo = c.dataset.k; draw(); });
      const list = res.filter(r => tipo === 'todos' || r.tipo === tipo).slice(0, 60);
      $('#gn', m).textContent = !tk.length ? 'Escriba al menos una palabra.' : res.length ? (res.length > 60 && tipo === 'todos' ? 'Se muestran los 60 resultados más relevantes; filtre por tipo para ver más.' : '') : 'Sin resultados. Pruebe con otra palabra o con menos palabras.';
      $('#gr', m).innerHTML = list.map(d => `<a class="card gres" href="${h(d.href)}"${d.ext ? ' target="_blank" rel="noopener"' : ''}><div><span class="tag">${h(TIPOS[d.tipo])}</span>${d.sub ? `<span class="tag">${h(d.sub)}</span>` : ''}${d.ext ? '<span class="tag">abre fuera</span>' : ''}</div><h3>${mark(d.titulo, tk)}</h3><p class="muted">${snippet(d, tk)}</p></a>`).join('');
      try { history.replaceState(null, '', '#buscar/' + encodeURIComponent(q)); } catch { }
    };
    let t; inp.oninput = () => { clearTimeout(t); t = setTimeout(draw, 160); };
    $('.gs-big', m).onsubmit = e => { e.preventDefault(); draw(); };
    draw();
    if (HZ().loadEnfrentar && !HZ().D.enfrentar) HZ().loadEnfrentar().then(() => { IDX = null; draw(); });
    if (HZ().loadPuestos && !HZ().D.puestos) HZ().loadPuestos().then(() => { IDX = null; draw(); });
    if (!q0) inp.focus();
  }

  /* ---------- buscador en el encabezado y menú agrupado ---------- */
  function go(q) { q = String(q || '').trim(); location.hash = 'buscar/' + encodeURIComponent(q); }
  function header(groups, names) {
    const nav = document.getElementById('nav'); if (!nav || nav.dataset.grp) return;
    nav.dataset.grp = '1'; nav.classList.add('grp');
    nav.innerHTML = groups.map(([g, vs], i) => `<div class="ng"><button class="ngb" aria-expanded="false" aria-controls="ngm${i}">${h(g)} <span aria-hidden="true">▾</span></button><div class="ngm" id="ngm${i}">${vs.map(v => `<a href="#${v}" data-v="${v}">${h(names[v] || v)}</a>`).join('')}</div></div>`).join('') +
      `<form class="gsearch" role="search"><input type="search" placeholder="Buscar en todo el sitio  ( / )" aria-label="Buscar en todo el sitio" autocomplete="off"></form>`;
    const close = () => nav.querySelectorAll('.ng.open').forEach(n => { n.classList.remove('open'); n.querySelector('.ngb').setAttribute('aria-expanded', 'false'); });
    nav.querySelectorAll('.ng').forEach(n => {
      const b = n.querySelector('.ngb');
      b.onclick = e => { e.stopPropagation(); const was = n.classList.contains('open'); close(); if (!was) { n.classList.add('open'); b.setAttribute('aria-expanded', 'true'); } };
      n.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
    });
    document.addEventListener('click', e => { if (!nav.contains(e.target)) close(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
      const tag = (e.target && e.target.tagName) || '';
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag) && !(e.target && e.target.isContentEditable)) { const i = nav.querySelector('.gsearch input'); if (i && i.offsetParent) { e.preventDefault(); i.focus(); } }
    });
    const f = nav.querySelector('.gsearch'); f.onsubmit = e => { e.preventDefault(); const i = f.querySelector('input'); go(i.value); i.value = ''; i.blur(); };
    const dr = document.getElementById('drawer');
    if (dr && !dr.querySelector('.gsearch')) {
      const fd = document.createElement('form'); fd.className = 'gsearch gs-drawer'; fd.setAttribute('role', 'search');
      fd.innerHTML = '<input type="search" placeholder="Buscar en todo el sitio" aria-label="Buscar en todo el sitio" autocomplete="off">';
      const dh = dr.querySelector('.dh'); if (dh) dh.after(fd); else dr.prepend(fd);
      fd.onsubmit = e => { e.preventDefault(); const x = dr.querySelector('.x'); if (x) x.click(); go(fd.querySelector('input').value); fd.querySelector('input').value = ''; };
    }
  }

  window.HZS = { view, search, header, tokens };
}
