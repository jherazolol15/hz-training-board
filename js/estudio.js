/* HZ Training Board – videos recomendados e investigación adaptada.
   Datos en data/x/*.json con tipo "videos" o "investigacion" (ver claude/plan-videos-investigacion.md). */
{
  const H = () => window.HZ;
  const h = s => window.hzEsc(s);
  const V = { videos: [], inv: [] };
  const AREAS = { tactica: 'Táctica', formacion: 'Formación juvenil', fisico: 'Carga y rendimiento físico', psicologia: 'Psicología', lesiones: 'Prevención de lesiones', tecnica: 'Técnica y decisión', analisis: 'Análisis y datos' };
  const SOL = { alta: 'Evidencia sólida', media: 'Evidencia moderada', baja: 'Evidencia preliminar' };
  const LANG = { es: 'Español', en: 'Inglés', pt: 'Portugués' };
  const ytOk = s => typeof s === 'string' && /^[A-Za-z0-9_-]{11}$/.test(s);
  const httpsOk = u => (typeof u === 'string' && /^https:\/\//.test(u)) ? u : '';
  const key = r => r.k + ':' + r.id;
  const relHas = (it, ref) => (it.rel || []).some(r => r.k === ref.k && String(r.id) === String(ref.id));

  function ingest(file) {
    if (!file || !Array.isArray(file.items)) return;
    if (file.tipo === 'videos') file.items.forEach(v => { if (v && v.id && (ytOk(v.yt) || httpsOk(v.url)) && !V.videos.some(x => x.id === v.id)) V.videos.push(v); });
    if (file.tipo === 'investigacion') file.items.forEach(f => { if (f && f.id && f.titulo && !V.inv.some(x => x.id === f.id)) V.inv.push(f); });
  }

  /* votos útil / no útil (en este dispositivo) */
  const votes = () => H().lsGet('vVotos', {});
  const vote = (id, v) => { const o = votes(); if (o[id] === v) delete o[id]; else o[id] = v; H().lsSet('vVotos', o); };
  const order = list => { const o = votes(); return list.slice().sort((a, b) => (o[b.id] === 1) - (o[a.id] === 1) || (o[a.id] === -1) - (o[b.id] === -1)); };

  function videoCard(v) {
    const o = votes()[v.id];
    const open = v.yt ? `https://www.youtube.com/watch?v=${v.yt}${v.inicio ? '&t=' + (+v.inicio | 0) + 's' : ''}` : httpsOk(v.url);
    return `<article class="vid card${o === -1 ? ' vid-no' : ''}" data-vid="${h(v.id)}">
      <div class="vid-m">${v.yt ? `<button class="vid-play" data-yt="${h(v.yt)}" data-t="${+v.inicio | 0}" aria-label="Ver aquí: ${h(v.titulo)}"><img src="https://i.ytimg.com/vi/${h(v.yt)}/mqdefault.jpg" alt="" loading="lazy" width="320" height="180"><span class="vid-pi" aria-hidden="true">▶</span></button>` : `<a class="vid-play" href="${h(open)}" target="_blank" rel="noopener"><span class="vid-pi" aria-hidden="true">▶</span></a>`}</div>
      <div class="vid-b"><h3>${h(v.titulo)}</h3>
        <p class="muted vid-meta">${h(v.canal || '')}${v.idioma ? ` · ${h(LANG[v.idioma] || v.idioma)}` : ''}${v.duracion ? ` · ${h(v.duracion)}` : ''}${v.inicio ? ` · desde el min ${Math.floor(v.inicio / 60)}` : ''}</p>
        ${v.por_que ? `<p class="vid-why">${h(v.por_que)}</p>` : ''}
        <div class="row vid-act"><a class="btn ghost small" href="${h(open)}" target="_blank" rel="noopener">Abrir en YouTube</a>
          <button class="btn ghost small vv${o === 1 ? ' on' : ''}" data-v="1" aria-pressed="${o === 1}">Útil</button><button class="btn ghost small vv${o === -1 ? ' on' : ''}" data-v="-1" aria-pressed="${o === -1}">No útil</button></div></div></article>`;
  }
  function wireVideos(el, rerender) {
    el.querySelectorAll('.vid-play img').forEach(i => { i.onerror = () => { i.style.visibility = 'hidden'; }; if (i.complete && !i.naturalWidth) i.style.visibility = 'hidden'; });
    el.querySelectorAll('button.vid-play').forEach(b => b.onclick = () => {
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0${+b.dataset.t ? '&start=' + b.dataset.t : ''}`;
      f.title = 'Video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.loading = 'lazy';
      b.replaceWith(f);
    });
    el.querySelectorAll('.vv').forEach(b => b.onclick = () => { vote(b.closest('[data-vid]').dataset.vid, +b.dataset.v); rerender(); });
  }

  /* panel de videos para una lección, formación, movimiento o ABP */
  function videos(el, ref, titulo) {
    if (!el) return;
    const list = order(V.videos.filter(v => relHas(v, ref)));
    if (!list.length) { el.innerHTML = ''; return; }
    const draw = () => { const l = order(list); el.innerHTML = `<h2>${h(titulo || 'Videos para profundizar')}</h2><div class="vids">${l.map(videoCard).join('')}</div>`; wireVideos(el, draw); };
    draw();
  }

  /* fichas de investigación relacionadas */
  function invRel(el, ref) {
    if (!el) return;
    const list = V.inv.filter(f => relHas(f, ref));
    if (!list.length) { el.innerHTML = ''; return; }
    el.innerHTML = `<h2>Lo que dice la investigación</h2><div class="grid">${list.map(invCard).join('')}</div>`;
  }
  function invCard(f) {
    const o = f.original || {};
    return `<a class="card inv-c" href="#inv-${h(f.id)}"><div><span class="tag">${h(AREAS[f.area] || f.area || '')}</span>${f.solidez ? `<span class="tag sol-${h(f.solidez)}">${h(SOL[f.solidez] || f.solidez)}</span>` : ''}</div>
      <h3>${h(f.titulo)}</h3><p class="muted">${h([o.autores, o.anio, o.revista].filter(Boolean).join(' · '))}</p>${f.idea ? `<p>${h(f.idea)}</p>` : ''}</a>`;
  }

  /* sección Investigación */
  function viewInv(m) {
    const { $, $$, lsGet, lsSet } = H();
    let area = lsGet('invA', 'todas'), q = '';
    const areas = Object.keys(AREAS).filter(a => V.inv.some(f => f.area === a));
    m.innerHTML = `<section class="band"><h1>Investigación</h1><p class="lead">Estudios recientes sobre fútbol, explicados para el entrenador: qué se preguntaron, qué encontraron, qué tan sólido es y cómo llevarlo al campo.</p></section>
      ${V.inv.length ? `<div class="chips" id="ia" style="margin-top:22px"><button class="chip" data-a="todas">Todas las áreas</button>${areas.map(a => `<button class="chip" data-a="${a}">${h(AREAS[a])}</button>`).join('')}</div>
      <input type="search" id="iq" placeholder="Buscar un tema: presión, edad relativa, GPS…" aria-label="Buscar en investigación" style="max-width:520px">
      <div class="grid" id="il" style="margin-top:14px"></div>` : `<div class="empty" style="margin-top:22px">Las primeras fichas de investigación se están preparando. Aparecerán aquí a medida que estén listas.</div>`}
      <p class="muted" style="margin-top:18px">Resúmenes propios hechos con base en cada estudio; el enlace lleva al original. Sirven para orientar, no reemplazan la lectura completa.</p>`;
    if (!V.inv.length) return;
    const draw = () => {
      $$('#ia .chip', m).forEach(c => c.classList.toggle('on', c.dataset.a === area));
      const t = q.toLowerCase();
      const l = V.inv.filter(f => (area === 'todas' || f.area === area) && (!t || JSON.stringify([f.titulo, f.idea, f.pregunta, f.claves, (f.original || {}).titulo]).toLowerCase().includes(t)))
        .sort((a, b) => ((b.original || {}).anio || 0) - ((a.original || {}).anio || 0));
      $('#il', m).innerHTML = l.length ? l.map(invCard).join('') : '<div class="empty">Nada con ese filtro.</div>';
    };
    $$('#ia .chip', m).forEach(c => c.onclick = () => { area = c.dataset.a; lsSet('invA', area); draw(); });
    $('#iq', m).oninput = e => { q = e.target.value; draw(); };
    draw();
  }

  function relLinks(rel) {
    const { D, lid2hash } = H();
    return (rel || []).map(r => {
      if (r.k === 'leccion') { const L = D.lecciones.find(l => l.id === r.id); return L && `<a href="#${lid2hash(L.id)}">${h(L.titulo)}</a>`; }
      if (r.k === 'formacion') { const f = D.formaciones.find(v => v.id === r.id); return f && `<a href="#f-${h(f.id)}">${h(f.nombre)}</a>`; }
      if (r.k === 'movimiento') { const x = (D.movimientos || []).find(v => v.id === r.id); return x && `<a href="#zonas">${h(x.nombre)}</a>`; }
      if (r.k === 'abp') { const x = (D.abp || []).find(v => v.id === r.id); return x && `<a href="#abp">${h(x.nombre)}</a>`; }
      return null;
    }).filter(Boolean);
  }
  const ul = (l, cls) => (l && l.length) ? `<ul class="clean ${cls || ''}">${l.map(x => `<li>${h(x)}</li>`).join('')}</ul>` : '';

  function viewFicha(m, id) {
    const { $, boardIn } = H();
    const f = V.inv.find(x => x.id === id);
    if (!f) { m.innerHTML = `<div class="empty">No encontramos esa ficha. <a href="#investigacion">Volver a Investigación</a></div>`; return; }
    const o = f.original || {}, c = f.al_campo || {};
    const links = relLinks(f.rel), vids = V.videos.filter(v => (v.rel || []).some(r => (f.rel || []).some(q => key(q) === key(r)))).slice(0, 3);
    m.innerHTML = `<section class="band"><p class="kicker"><a href="#investigacion">Investigación</a> · ${h(AREAS[f.area] || f.area || '')}</p><h1>${h(f.titulo)}</h1>${f.idea ? `<p class="lead">${h(f.idea)}</p>` : ''}</section>
      <div class="two" style="margin-top:22px"><div>
        <h2>El estudio</h2>
        <table><tbody>
          ${f.pregunta ? `<tr><th>Pregunta</th><td>${h(f.pregunta)}</td></tr>` : ''}
          ${f.muestra ? `<tr><th>Con quién</th><td>${h(f.muestra)}</td></tr>` : ''}
          ${f.metodo ? `<tr><th>Cómo</th><td>${h(f.metodo)}</td></tr>` : ''}
          ${f.tipo_estudio ? `<tr><th>Tipo</th><td>${h(f.tipo_estudio)}</td></tr>` : ''}
        </tbody></table>
        <h2>Qué encontraron</h2>${ul(f.hallazgos, 'do')}
        <h2>Qué tan sólido es</h2><p><span class="tag sol-${h(f.solidez || '')}">${h(SOL[f.solidez] || 'Sin clasificar')}</span> ${h(f.solidez_motivo || '')}</p>${ul(f.limites, 'dont')}
      </div><div>
        <h2>Qué significa para ti</h2>${ul(f.para_ti)}
        ${c.titulo || c.descripcion ? `<h2>Llévalo al campo</h2><div class="card"><h3>${h(c.titulo || '')}</h3>${c.descripcion ? `<p>${h(c.descripcion)}</p>` : ''}${c.dosis ? `<p class="muted">${h(c.dosis)}</p>` : ''}${c.frames && c.frames.length ? '<div id="ifb"></div>' : ''}</div>` : ''}
        ${links.length ? `<h2>Relacionado en la academia</h2><p>${links.join(' · ')}</p>` : ''}
      </div></div>
      ${vids.length ? '<div id="ifv"></div>' : ''}
      <div class="card" style="margin-top:18px"><p class="muted" style="margin:0">Estudio original</p><p style="margin:4px 0"><strong>${h(o.titulo || '')}</strong></p><p class="muted" style="margin:0">${h([o.autores, o.anio, o.revista].filter(Boolean).join(' · '))}${o.acceso ? ` · ${o.acceso === 'abierto' ? 'Acceso abierto' : o.acceso === 'pago' ? 'Acceso de pago' : 'Solo resumen'}` : ''}</p>
        ${httpsOk(o.url) ? `<p style="margin:8px 0 0"><a class="btn small" href="${h(o.url)}" target="_blank" rel="noopener">Leer el original</a></p>` : ''}
        <p class="muted" style="margin:8px 0 0">Ficha elaborada para HZ Training Board con palabras propias${f.revisado ? ` · revisada el ${h(f.revisado)}` : ''}.</p></div>`;
    if (c.frames && c.frames.length) boardIn($('#ifb', m), c.frames);
    if (vids.length) { const el = $('#ifv', m); const draw = () => { el.innerHTML = `<h2>Videos relacionados</h2><div class="vids">${order(vids).map(videoCard).join('')}</div>`; wireVideos(el, draw); }; draw(); }
  }

  /* catálogo de videos */
  function viewVideos(m) {
    const { $, $$ } = H();
    let tema = 'todos', lang = 'todos';
    const temas = [...new Set(V.videos.map(v => v.tema).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
    m.innerHTML = `<section class="band"><h1>Videos</h1><p class="lead">Masterclasses y análisis seleccionados para cada contenido de la academia. Marca los que te sirven: los útiles suben y los que no, bajan.</p></section>
      ${V.videos.length ? `<div class="chips" id="vl" style="margin-top:22px">${['todos', 'es', 'en'].map(k => `<button class="chip" data-l="${k}">${k === 'todos' ? 'Todos los idiomas' : LANG[k]}</button>`).join('')}</div>
      <div class="chips" id="vt"><button class="chip" data-t="todos">Todos los temas</button>${temas.map(t => `<button class="chip" data-t="${h(t)}">${h(t)}</button>`).join('')}</div><div class="vids" id="vg"></div>`
        : `<div class="empty" style="margin-top:22px">La selección de videos se está preparando. Aparecerá aquí y en cada lección.</div>`}`;
    if (!V.videos.length) return;
    const draw = () => {
      $$('#vl .chip', m).forEach(c => c.classList.toggle('on', c.dataset.l === lang));
      $$('#vt .chip', m).forEach(c => c.classList.toggle('on', c.dataset.t === tema));
      const l = order(V.videos.filter(v => (tema === 'todos' || v.tema === tema) && (lang === 'todos' || v.idioma === lang)));
      const g = $('#vg', m); g.innerHTML = l.length ? l.map(videoCard).join('') : '<div class="empty">Nada con ese filtro.</div>'; wireVideos(g, draw);
    };
    $$('#vl .chip', m).forEach(c => c.onclick = () => { lang = c.dataset.l; draw(); });
    $$('#vt .chip', m).forEach(c => c.onclick = () => { tema = c.dataset.t; draw(); });
    draw();
  }

  window.HZE = { ingest, videos, invRel, viewInv, viewFicha, viewVideos, V, AREAS };
}
