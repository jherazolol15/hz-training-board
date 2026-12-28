/* HZ Training Board – Puestos: técnica y táctica de cada puesto, por número (1 a 11) */
{
  const { D, S, V, h, $, $$, boardIn } = window.HZ;
  async function load() {
    if (D.puestos) return D.puestos;
    try { const r = await fetch('data/puestos.json'); D.puestos = r.ok ? await r.json() : null; } catch { D.puestos = null; }
    return D.puestos;
  }
  window.HZ.loadPuestos = load;
  const ul = a => `<ul class="clean">${(a || []).map(x => `<li>${h(x)}</li>`).join('')}</ul>`;
  const nom = (P, n) => (P.nombres && P.nombres[n]) || '';

  function indice(m, P) {
    const hay = new Set(P.puestos.map(p => String(p.id)));
    m.innerHTML = `<section class="band"><h1>Puestos</h1><p class="lead">${h(P.intro)}</p></section>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,210px),1fr))">${Array.from({ length: 11 }, (_, i) => String(i + 1)).map(n => {
      const ok = hay.has(n);
      return `<${ok ? `a href="#puesto/${n}"` : 'div'} class="card" style="text-decoration:none;color:inherit${ok ? '' : ';opacity:.55'}"><h3 style="margin:0">${n} · ${h(nom(P, n))}</h3><p class="muted" style="margin:6px 0 0">${ok ? (P.puestos.find(p => String(p.id) === n).estado === 'revisada' ? '✓ Revisada por Juan' : 'En borrador') : 'Próximamente'}</p></${ok ? 'a' : 'div'}>`;
    }).join('')}</div>
      <p class="muted">${P.puestos.some(p => p.estado !== 'revisada') ? 'Las fichas en borrador todavía tienen puntos por confirmar: revísalas con el cuerpo técnico antes de usarlas en clase.' : 'Las 11 fichas están revisadas por Juan. Cada una empieza con su criterio para el puesto.'}</p>`;
  }

  async function ficha(m, P, id) {
    const p = P.puestos.find(x => String(x.id) === String(id));
    if (!p) { indice(m, P); return; }
    const E = await (window.HZ.loadEnfrentar ? window.HZ.loadEnfrentar() : null);
    const sec = (id, t, body) => `<section id="p-${id}"><h2>${h(t)}</h2>${body}</section>`;
    const ej = p.ejercicio;
    m.innerHTML = `<section class="band"><p class="muted" style="margin:0"><a href="#puestos">← Puestos</a></p><h1>${h(p.id)} · ${h(p.nombre)}</h1><p class="lead">${h(p.resumen)}</p></section>
      ${p.aviso ? `<div class="note">${h(p.aviso)}</div>` : ''}
      <nav class="subtabs" aria-label="Partes de la ficha">${[...(p.criterio ? [['cr', 'Criterio de Juan']] : []), ['pf', 'Perfil'], ...(p.propio ? [['mp', 'Modelo propio']] : []), ['te', 'Técnica'], ['mo', 'Momentos'], ['zo', 'Zonas'], ['si', 'Sistemas y rival'], ['co', 'Condiciones'], ['er', 'Errores'], ['pz', 'Pizarras'], ['ej', 'Ejercicio'], ['ev', 'Evalúate'], ...((p.porConfirmar || []).length ? [['pc', 'Por confirmar']] : [])].map(([k, t]) => `<a href="#puesto/${h(p.id)}" data-s="p-${k}">${t}</a>`).join('')}</nav>
      ${p.criterio ? sec('cr', 'Criterio de Juan', `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))">${p.criterio.map(x => `<div class="card"><h3>${h(x.t)}</h3><p>${h(x.v)}</p></div>`).join('')}</div>`) : ''}
      ${sec('pf', 'Perfil del puesto', `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))">${p.perfil.map(x => `<div class="card"><h3>${h(x.t)}</h3><p>${h(x.v)}</p></div>`).join('')}</div>`)}
      ${p.propio ? sec('mp', 'En el modelo propio', `<div class="card"><span class="tag mod">Modelo propio</span>${ul(p.propio.claves)}<p style="margin-bottom:0"><strong>Pizarras:</strong> ${p.propio.mv.map(i => (D.movimientos || []).find(x => x.id === i)).filter(Boolean).map(x => `<a href="#mv/${h(x.id)}">${h(x.nombre)}</a>`).join(' · ')}</p></div>`) : ''}
      ${sec('te', 'Técnica específica', `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))">${p.tecnica.map(g => `<div class="card"><h3>${h(g.gesto)}</h3>${ul(g.claves)}<p class="muted"><strong>Error típico:</strong> ${h(g.error)}</p></div>`).join('')}</div>`)}
      ${sec('mo', 'Táctica por momento del juego', `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))">${p.momentos.map(x => `<div class="card"><h3>${h(x.titulo)}</h3><p style="margin:0"><strong>Hace</strong></p>${ul(x.hace)}<p style="margin:0"><strong>No hace</strong></p>${ul(x.noHace)}</div>`).join('')}</div>`)}
      ${sec('zo', 'Por zona', `<p class="muted">Los límites en metros son aproximados, a partir del ADN Jaguares. Los deberes de toda la franja exterior están en <a href="#zonas">Zonas</a>.</p><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))">${p.zonas.map(z => `<div class="card"><h3>${h(z.id)} <span class="muted">· ${h(z.rango)}</span></h3><p>${h(z.texto)}</p></div>`).join('')}</div>`)}
      ${sec('si', 'Por sistema y según el rival', `<div class="tbl"><table><thead><tr><th>Sistema propio</th><th>Qué hace el ${h(p.id)}</th></tr></thead><tbody>${p.sistemas.map(s => `<tr><td><strong>${h(s.s)}</strong></td><td>${h(s.t)}</td></tr>`).join('')}</tbody></table></div>
        <p>${h(p.rival.texto)}</p>${E ? `<ul class="clean">${p.rival.enlaces.filter(l => E.cruces.some(c => c.id === l.enf)).map(l => `<li><a href="#enf/${h(l.enf)}">${h(l.t)}</a></li>`).join('')}</ul>` : ''}`)}
      ${sec('co', 'Según las condiciones', `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))">${p.condiciones.map(c => `<div class="card"><h3>${h(c.c)}</h3><p>${h(c.t)}</p></div>`).join('')}</div>`)}
      ${sec('er', 'Errores comunes y cómo corregirlos', `<div class="tbl"><table><thead><tr><th>Error</th><th>Corrección</th></tr></thead><tbody>${p.errores.map(x => `<tr><td>${h(x.e)}</td><td>${h(x.c)}</td></tr>`).join('')}</tbody></table></div>`)}
      ${sec('pz', 'Pizarras', `<p class="muted">Estas pizarras ya existen en el sitio; aquí se muestran con el foco en el ${h(p.id)}.</p><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">${p.pizarras.map((z, i) => `<div><h3>${h(z.t)}</h3><div id="pz${i}"></div></div>`).join('')}</div>`)}
      ${sec('ej', 'Ejercicio: ' + (ej && ej.nombre || ''), ej ? `<div class="card"><p><strong>Objetivo:</strong> ${h(ej.objetivo)}</p><p class="muted">${h(ej.jugadores)} · campo de ${ej.espacio[0]} × ${ej.espacio[1]} m · ${h(ej.duracion)}</p><h3>Reglas</h3>${ul(ej.reglas)}<p><strong>Puntuación:</strong> ${h(ej.puntuacion)}</p><h3>Progresiones</h3>${ul(ej.progresiones)}<h3>Regresiones</h3>${ul(ej.regresiones)}<p class="muted">Material: ${h((ej.material || []).join(', '))}.</p>${ej.nota ? `<p class="muted"><em>${h(ej.nota)}</em></p>` : ''}</div>` : '')}
      ${sec('ev', 'Evalúate', '<div id="pq"></div>')}
      ${(p.porConfirmar || []).length ? sec('pc', 'Por confirmar con el cuerpo técnico', `<div class="note">${ul(p.porConfirmar)}</div>`) : ''}`;
    // pizarras reutilizadas
    p.pizarras.forEach((z, i) => {
      const fr = z.enf ? (E && (E.cruces.find(c => c.id === z.enf) || {}).frames) : ((D.movimientos || []).find(x => x.id === z.mv) || {}).frames;
      const el = $('#pz' + i, m);
      if (fr && fr.length && el) boardIn(el, fr, { titulo: z.t }); else if (el) el.innerHTML = '<p class="muted">Pizarra no disponible.</p>';
    });
    window.HZ.quiz($('#pq', m), p.preguntas.map(q => ({ ...q })), {});
    // pestañas: desplazan a la sección
    $$('.subtabs a', m).forEach(a => a.onclick = e => { e.preventDefault(); const t = document.getElementById(a.dataset.s); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }

  V.puestos = async (m) => {
    m.innerHTML = '<p class="muted">Cargando…</p>';
    const P = await load();
    if (!P) { m.innerHTML = '<div class="empty">No se pudo cargar esta sección.</div>'; return; }
    const go = S.goto && S.goto.k === 'puesto' ? S.goto.id : null; if (go) S.goto = null;
    if (go) await ficha(m, P, go); else indice(m, P);
  };
}
