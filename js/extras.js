/* HZ Training Board – contenido gráfico por lotes (data/x/*.json): error vs corrección, cruces animados,
   pizarras de masterclasses, roles animados y preguntas de situación adicionales */
{
  const MOMR = { ataque: 'Con balón', defensa: 'Sin balón', tad: 'Al perder', tda: 'Al recuperar' };
  const X = { errores: {}, cruces: {}, recursos: {}, roles: {}, loaded: false };
  async function load(D) {
    let idx = null;
    try { const r = await fetch('data/x/index.json'); if (r.ok) idx = await r.json(); } catch { }
    const files = (idx && Array.isArray(idx.files)) ? idx.files : [];
    const res = await Promise.allSettled(files.map(f => fetch('data/x/' + String(f).replace(/[^A-Za-z0-9_.-]/g, '')).then(r => r.ok ? r.json() : null)));
    res.forEach(r => {
      const v = r.status === 'fulfilled' ? r.value : null; if (!v || !Array.isArray(v.items)) return;
      if (v.tipo === 'videos' || v.tipo === 'investigacion') { try { window.HZE && HZE.ingest(v); } catch { } return; }
      v.items.forEach(it => {
        if (v.tipo === 'errores' && it.lid) (X.errores[it.lid] = X.errores[it.lid] || []).push(it);
        if (v.tipo === 'cruces' && it.f && it.vs) ((X.cruces[it.f] = X.cruces[it.f] || {})[it.vs] = X.cruces[it.f][it.vs] || {})[it.modo || 'atacar'] = it;
        if (v.tipo === 'recursos' && it.url) X.recursos[it.url] = Object.assign(X.recursos[it.url] || {}, it);
        if (v.tipo === 'roles' && it.puesto) (X.roles[it.puesto] = X.roles[it.puesto] || {})[it.momento || 'ataque'] = it;
        if (v.tipo === 'preguntas' && it.lid && it.pregunta) { const L = D.lecciones.find(l => l.id === it.lid); if (L) { L.evaluacion = L.evaluacion || []; if (!L.evaluacion.some(q => q.enunciado === it.pregunta.enunciado)) L.evaluacion.push(Object.assign({ _x: true }, it.pregunta)); } }
      });
    });
    X.loaded = true;
  }
  const h = s => window.hzEsc(s);
  const url = u => (typeof u === 'string' && /^https:\/\//.test(u)) ? u : '';
  function mini(el, frames, opts) { const b = new HZBoard(el, Object.assign({ controls: (frames || []).length > 1, abrir: true }, opts || {})); b.load(frames || []); return b; }

  /* lección: error contra corrección */
  function errores(el, L) {
    const items = X.errores[L.id] || []; if (!el || !items.length) return;
    el.innerHTML = `<h2>Error y corrección en la pizarra</h2>` + items.map((it, i) => `<div class="xe"><p class="xe-t"><strong>${h(it.titulo || it.error)}</strong></p><div class="xe-g"><div><p class="xe-l bad">Error</p><div class="xe-b" data-i="${i}" data-w="e"></div><p class="muted">${h(it.error)}</p></div><div><p class="xe-l good">Corrección</p><div class="xe-b" data-i="${i}" data-w="c"></div><p class="muted">${h(it.correccion)}</p></div></div></div>`).join('');
    el.querySelectorAll('.xe-b').forEach(b => { const it = items[+b.dataset.i]; const fr = b.dataset.w === 'e' ? (it.framesError || [it.frameError]) : (it.framesCorreccion || [it.frameCorreccion]); mini(b, fr.filter(Boolean)); });
  }
  /* formación: cruces animados */
  function cruces(el, f, nameOf) {
    const c = X.cruces[f.id]; if (!el || !c || !Object.keys(c).length) return;
    const vsList = Object.keys(c);
    let vs = vsList[0], modo = c[vs].atacar ? 'atacar' : 'defender';
    el.innerHTML = `<h2>Cruces animados</h2><div class="chips" id="xvs">${vsList.map(v => `<button class="chip" data-v="${h(v)}">Contra ${h(nameOf(v))}</button>`).join('')}</div><div class="chips" id="xmo"><button class="chip" data-m="atacar">Cómo atacarlo</button><button class="chip" data-m="defender">Cómo defenderlo</button></div><div class="two"><div class="xcb"></div><div class="xct"></div></div>`;
    const draw = () => {
      el.querySelectorAll('#xvs .chip').forEach(b => b.classList.toggle('on', b.dataset.v === vs));
      el.querySelectorAll('#xmo .chip').forEach(b => { b.classList.toggle('on', b.dataset.m === modo); b.disabled = !c[vs][b.dataset.m]; });
      const it = c[vs][modo] || c[vs].atacar || c[vs].defender;
      mini(el.querySelector('.xcb'), it.frames);
      el.querySelector('.xct').innerHTML = `<h3>${h(it.titulo || '')}</h3>${(it.claves || []).length ? `<ul class="clean do">${it.claves.map(t => `<li>${h(t)}</li>`).join('')}</ul>` : ''}`;
    };
    el.querySelectorAll('#xvs .chip').forEach(b => b.onclick = () => { vs = b.dataset.v; if (!c[vs][modo]) modo = c[vs].atacar ? 'atacar' : 'defender'; draw(); });
    el.querySelectorAll('#xmo .chip').forEach(b => b.onclick = () => { modo = b.dataset.m; draw(); });
    draw();
  }
  /* biblioteca: enlaces a la pizarra y pizarra propia de la masterclass */
  function recurso(el, r, D, lid2hash) {
    const x = X.recursos[r.url]; if (!el || !x) return;
    const link = rel => {
      if (rel.k === 'leccion') { const L = D.lecciones.find(l => l.id === rel.id); return L && `<a href="#${lid2hash(L.id)}">${h(L.titulo)}</a>`; }
      if (rel.k === 'formacion') { const f = D.formaciones.find(v => v.id === rel.id); return f && `<a href="#f-${h(f.id)}">${h(f.nombre)}</a>`; }
      if (rel.k === 'movimiento') { const m = (D.movimientos || []).find(v => v.id === rel.id); return m && `<a href="#zonas">${h(m.nombre)}</a>`; }
      if (rel.k === 'abp') { const a = (D.abp || []).find(v => v.id === rel.id); return a && `<a href="#abp">${h(a.nombre)}</a>`; }
      return null;
    };
    const links = (x.relacionados || []).map(link).filter(Boolean);
    el.innerHTML = (x.pizarra && x.pizarra.frames ? `<div class="xr-b"></div><div class="row" style="margin-top:8px"><button class="btn small" data-xp="1">▶ Proyectar la idea</button></div>` : '') + (links.length ? `<p class="muted" style="margin-top:8px">Verlo en la pizarra: ${links.join(' · ')}</p>` : '');
    if (x.pizarra && x.pizarra.frames) { mini(el.querySelector('.xr-b'), x.pizarra.frames, { horizontal: true }); el.querySelector('[data-xp]').onclick = () => window.HZPresent && HZPresent.open([{ t: 'title', kicker: r.autor || '', title: x.pizarra.titulo || r.titulo }, { t: 'board', title: x.pizarra.titulo || r.titulo, frames: x.pizarra.frames }].concat(x.pizarra.claves ? [{ t: 'list', title: 'Ideas clave', items: x.pizarra.claves, cls: 'do' }] : []), r.titulo); }
  }
  /* roles animados */
  function rol(el, puesto) {
    const r = X.roles[puesto]; if (!el || !r) return;
    const ms = Object.keys(MOMR).filter(k => r[k]); if (!ms.length) return;
    let cur = ms[0];
    el.innerHTML = `<div class="chips" style="margin:6px 0">${ms.map(k => `<button class="chip" data-k="${k}" style="min-height:34px;padding:4px 11px;font-size:14px">${MOMR[k]}</button>`).join('')}</div><div class="xrb"></div>`;
    const draw = () => { el.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === cur)); mini(el.querySelector('.xrb'), r[cur].frames, { horizontal: true }); };
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { cur = b.dataset.k; draw(); });
    draw();
  }
  /* diapositivas para el proyector */
  function slidesErrores(L) { return (X.errores[L.id] || []).flatMap(it => [{ t: 'board', title: 'Error: ' + (it.titulo || ''), frames: it.framesError || [it.frameError], caption: it.error }, { t: 'board', title: 'Corrección', frames: it.framesCorreccion || [it.frameCorreccion], caption: it.correccion }]); }
  function slidesCruces(f, nameOf) { const c = X.cruces[f.id] || {}; return Object.keys(c).flatMap(vs => ['atacar', 'defender'].filter(m => c[vs][m]).map(m => ({ t: 'board', title: (m === 'atacar' ? 'Cómo atacar al ' : 'Cómo defender al ') + nameOf(vs), frames: c[vs][m].frames }))); }
  window.HZX = { load, errores, cruces, recurso, rol, slidesErrores, slidesCruces, X };
}
