/* HZ Training Board – Mi perfil y Mi ruta de aprendizaje (data/ruta.json). El avance se guarda con el progreso del entrenador (S.P.ruta) */
{
  const { D, S, V, h, $, $$, url, lsGet, lsSet, lid2hash, MOM, MOM_ORDER, saveP, NIVELES, catName } = window.HZ;
  const TIPO = { l: ['Lección', 18], f: ['Ficha o pizarra', 7], e: ['Estudio', 6], v: ['Video', 0] };
  const enApp = () => !(window.claude && window.claude.use);
  async function carga() { if (D.ruta) return D.ruta; try { const r = await fetch('data/ruta.json'); D.ruta = r.ok ? await r.json() : null; } catch { D.ruta = null; } return D.ruta; }
  const R = () => { const r = S.P.ruta = S.P.ruta || {}; r.m = r.m || {}; if (!/^\d{4}-\d\d-\d\d$/.test(r.ini || '')) r.ini = '2027-01-04'; return r; };
  const lec = k => k.startsWith('l-') ? D.lecciones.find(l => lid2hash(l.id) === k) : null;
  const nivel = l => ((S.P.lecciones || {})[l.id] || {}).nivel || 0;
  const sabida = p => { const l = lec(p.k); return !!l && nivel(l) >= 4; };
  // un paso está hecho si se marcó a mano o si la lección ya llegó a nivel 4 en el sitio
  const hecho = p => !!R().m[p.k] || sabida(p);
  const cuenta = e => e.principal.filter(hecho).length;
  const tit = p => { const l = lec(p.k); return l ? l.titulo : p.titulo; };
  const href = k => /^https:/.test(k) ? url(k) : '#' + k;
  const mins = e => e.principal.reduce((a, p) => a + TIPO[p.tipo][1], 0);
  const semana = i => { const [a, b, c] = R().ini.split('-').map(Number), t = n => new Date(a, b - 1, c + n, 12).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }); return [t(i * 7), t(i * 7 + 4)]; };
  const siguiente = E => { for (const [i, e] of E.entries()) { const p = e.principal.find(x => !hecho(x)); if (p) return { i, e, p }; } return null; };
  const totales = E => [E.reduce((a, e) => a + cuenta(e), 0), E.reduce((a, e) => a + e.principal.length, 0)];
  const barra = (n, t) => `<div class="ru-bar" role="img" aria-label="${n} de ${t}"><i style="width:${t ? n / t * 100 : 0}%"></i></div>`;
  const sigue = (E, extra) => { const s = siguiente(E), [n, t] = totales(E); return `<div class="ru-hoy"><div><small>${s ? (n ? 'Lo que sigue' : 'Empieza por aquí') : 'Ruta completa'}</small><strong>${s ? h(tit(s.p)) : 'Terminaste lo principal'}</strong><small>${s ? `<span>Etapa ${s.i + 1}</span>: <span>${h(s.e.nombre)}</span>` : 'Ahora, lo que dejaste en «Si te queda tiempo».'}</small></div><div class="row">${s ? `<a class="cta" href="${h(href(s.p.k))}">Estudiar ahora</a>` : ''}${extra || ''}</div><div class="ru-pr">${barra(n, t)}<span>${n} de ${t} pasos principales</span></div></div>`; };

  // el campo se dibuja acostado en pantallas anchas y de pie en el celular
  function campo(s, E) {
    const v = s.clientWidth < 620, W = v ? 72 : 109, H = v ? 112 : 72, P = (x, y) => v ? [2 + y, 108 - x] : [2 + x, 2 + y];
    const caja = (x, y, w, z) => { const [a, b] = P(x, y), [c, d] = P(x + w, y + z); return `<rect x="${Math.min(a, c)}" y="${Math.min(b, d)}" width="${Math.abs(a - c)}" height="${Math.abs(b - d)}"/>`; };
    const k = v ? 1.35 : 1, sg = siguiente(E), pt = E.map(e => P(+e.x, +e.y)), m1 = P(52.5, 0), m2 = P(52.5, 68), ce = P(52.5, 34), lleno = e => cuenta(e) === e.principal.length;
    const lin = pt.slice(1).map((p, i) => { const a = pt[i], dx = p[0] - a[0], dy = p[1] - a[1], t = (i % 2 ? 1 : -1) * .14, ok = lleno(E[i]); return `<path d="M${a}Q${(a[0] + p[0]) / 2 - dy * t} ${(a[1] + p[1]) / 2 + dx * t} ${p}" fill="none" stroke="${ok ? '#ffd21f' : '#6fa3e6'}" stroke-width="${.75 * k}"${ok ? '' : ' stroke-dasharray="1.8 1.3"'}/>`; }).join('');
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    s.innerHTML = `<g fill="none" stroke="#5f7599" stroke-width=".35">${caja(0, 0, 105, 68)}${caja(0, 13.84, 16.5, 40.32)}${caja(0, 24.84, 5.5, 18.32)}${caja(88.5, 13.84, 16.5, 40.32)}${caja(99.5, 24.84, 5.5, 18.32)}<path d="M${m1}L${m2}"/><circle cx="${ce[0]}" cy="${ce[1]}" r="9.15"/>${caja(105, 30.34, 1.7, 7.32)}${caja(-1.7, 30.34, 1.7, 7.32)}</g>${lin}` + E.map((e, i) => {
      const [x, y] = pt[i], ok = lleno(e), c = sg && sg.i === i, r = 3.6 * k, lado = x < 40, ty = v ? y + 1.4 : +e.y < 30 ? y - r - 1.6 : y + r + 3.7;
      return `<a href="#ruta/${i + 1}" data-e="${i}" aria-label="${h('Etapa ' + (i + 1) + ': ' + e.nombre)}"><circle cx="${x}" cy="${y}" r="${r + 2.4}" fill="${c ? '#ffd21f33' : 'transparent'}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${ok ? '#ffd21f' : '#3b8cf2'}" stroke="#fff" stroke-width=".55"/><text x="${x}" y="${y + 1.55 * k}" text-anchor="middle" font-size="${4.5 * k}" fill="${ok ? '#111' : '#fff'}">${i + 1}</text><text x="${v ? (lado ? x + r + 1.6 : x - r - 1.6) : x}" y="${ty}" text-anchor="${v ? (lado ? 'start' : 'end') : 'middle'}" font-size="${3.4 * k}" fill="#fff" stroke="#0c1a33" stroke-width=".9" paint-order="stroke">${h(e.corto)}</text>${c ? `<circle cx="${x + r * .85}" cy="${y - r * .85}" r="${1.35 * k}" fill="#fff" stroke="#0c1a33" stroke-width=".4"/>` : ''}</a>`;
    }).join('');
  }

  const paso = p => { const l = lec(p.k), n = l ? nivel(l) : 0, ok = sabida(p), fuera = /^https:/.test(p.k); return `<li><label><input type="checkbox" data-k="${h(p.k)}"${hecho(p) ? ' checked' : ''}${ok ? ' disabled' : ''} aria-label="${h('Marcar: ' + tit(p))}"></label><div><a href="${h(href(p.k))}"${fuera ? ' target="_blank" rel="noopener"' : ''}>${h(tit(p))}</a><p><span>${TIPO[p.tipo][0]}</span>${TIPO[p.tipo][1] ? ` · <span>unos ${TIPO[p.tipo][1]} min</span>` : ''}${n ? ` · <b>Nivel ${n} de 5</b>` : ''}${p.nota ? ` · <span>${h(p.nota)}</span>` : ''}</p></div></li>`; };

  V.ruta = async m => {
    const n0 = +(location.hash.split('/')[1] || 0), tk = m._tk = {}; m.innerHTML = '<p class="muted">Cargando…</p>';
    const Q = await carga(); if (m._tk !== tk) return;
    if (!Q || !Q.etapas) { m.innerHTML = '<div class="empty">No se pudo cargar la ruta. Revisa la conexión y vuelve a intentarlo.</div>'; return; }
    const E = Q.etapas, sg = siguiente(E), ab = n0 >= 1 && n0 <= E.length ? n0 - 1 : sg ? sg.i : -1;
    m.innerHTML = `<section class="band ru-top"><p><a href="#perfil">← Mi perfil</a></p><h1>Mi ruta de aprendizaje</h1><p class="lead">Ocho etapas para recorrer todo el contenido. Se estudia como se juega: empieza en el portero y termina en gol. Toca una etapa del campo para abrirla.</p><svg id="ruC" role="group" aria-label="Mapa de las ocho etapas sobre un campo de fútbol"></svg><div id="ruS"></div></section>
      <h2>Una etapa por semana, unos 20 minutos al día</h2>
      <div class="ru-sem">${[['Lunes', 'Una lección y sus preguntas'], ['Martes', 'Otra lección'], ['Miércoles', 'Otra lección'], ['Jueves', 'Fichas y pizarras, y armar el ejercicio en Sesiones'], ['Viernes', 'Llevarlo a la cancha y repasar en Evaluación']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>
      <p>Si una semana trae cuatro lecciones, reparte la última entre el jueves y el viernes. En semana de dos partidos, haz solo una lección y corre la etapa: es mejor terminar bien que terminar rápido.</p>
      <div class="row"><label for="ruF" style="margin:0">Empiezo la semana del</label><input type="date" id="ruF" value="${h(R().ini)}" style="width:auto"><span class="muted" id="ruFin"></span></div><p class="muted" style="margin-top:8px">Los minutos son estimados.</p>
      <h2>Las ocho etapas</h2>${E.map((e, i) => `<details class="ru-et" id="etapa-${i + 1}"${i === ab ? ' open' : ''}><summary><span class="ru-n">${i + 1}</span><span><h3>${h(e.nombre)}</h3><small data-f="${i}"></small></span><span class="ru-c" data-c="${i}"></span></summary><div class="ru-cu"><p>${h(e.porque)}</p><div><h4>Lo principal</h4><ul>${e.principal.map(paso).join('')}</ul><h4>Si te queda tiempo</h4><ul>${e.extra.map(paso).join('')}</ul></div><div class="ru-la"><div class="ru-can"><h4>A la cancha</h4><p>${h(e.cancha.texto)}</p><p class="muted">${h(e.cancha.grupos)}</p><p><a href="${h(href(e.cancha.k))}">${e.cancha.k === 'sesiones' ? 'Abrir Sesiones' : 'Ver el ejercicio completo'}</a></p></div><div class="ru-lis"><h4>Pasas a la siguiente cuando</h4><ul>${e.dominio.map(x => `<li>${h(x)}</li>`).join('')}<li>Tienes nivel 4 en las lecciones principales.</li></ul></div></div></div></details>`).join('')}
      <div class="note"><strong>Cómo se marca.</strong> <span>Marca cada paso cuando lo termines. Las lecciones que llegan a nivel 4 en sus preguntas se marcan solas. Las preguntas que falles vuelven a los 2, 7 y 21 días en <a href="#evaluacion">Evaluación</a>.</span></div>`;
    const sv = $('#ruC', m);
    const pinta = () => {
      E.forEach((e, i) => { const n = cuenta(e), [a, b] = semana(i); $(`[data-c="${i}"]`, m).textContent = `${n} de ${e.principal.length}`; $('#etapa-' + (i + 1), m).classList.toggle('ok', n === e.principal.length); $(`[data-f="${i}"]`, m).innerHTML = `<span>Semana ${i + 1}</span> · <span>${h(a)} – ${h(b)}</span> · <span>unos ${mins(e)} min</span>`; });
      $('#ruS', m).innerHTML = sigue(E); $('#ruFin', m).textContent = `Termina el ${semana(E.length - 1)[1]}`;
      const act = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.e; campo(sv, E);
      $$('[data-e]', sv).forEach(a => { a.onclick = q => { q.preventDefault(); const d = $('#etapa-' + (+a.dataset.e + 1), m); d.open = true; d.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }; });
    };
    $$('[data-k]', m).forEach(c => { c.onchange = () => { const r = R(); if (c.checked) r.m[c.dataset.k] = 1; else delete r.m[c.dataset.k]; $$('[data-k]', m).forEach(o => { if (o !== c && o.dataset.k === c.dataset.k) o.checked = c.checked; }); saveP(); pinta(); }; });
    $('#ruF', m).onchange = q => { if (/^20\d\d-\d\d-\d\d$/.test(q.target.value)) { const [a, b, c] = q.target.value.split('-').map(Number), d = new Date(a, b - 1, c, 12), z = x => String(x).padStart(2, '0'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); R().ini = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; saveP(); } q.target.value = R().ini; pinta(); };
    pinta(); let w = sv.clientWidth; const ro = new ResizeObserver(() => { if (!sv.isConnected) { ro.disconnect(); return; } if (sv.clientWidth !== w) { w = sv.clientWidth; pinta(); } }); ro.observe(sv);
    if (n0) requestAnimationFrame(() => { const d = $('#etapa-' + n0, m); if (d) d.scrollIntoView({ block: 'start' }); });
  };

  V.perfil = async m => {
    const tk = m._tk = {}; m.innerHTML = '<p class="muted">Cargando…</p>';
    const Q = await carga(); let yo = ''; try { if (S.user) yo = ((await S.user.me()) || {}).name || ''; } catch { }
    if (m._tk !== tk) return;
    const L = D.lecciones, por = [0, 1, 2, 3, 4, 5].map(n => L.filter(l => nivel(l) === n).length), vistas = L.length - por[0], dom = por[4] + por[5], rep = (S.P.fallos || []).filter(f => f.due <= Date.now()).length, nom = yo || lsGet('nombre', '');
    m.innerHTML = `<section class="band"><h1${nom ? ' data-no-tr' : ''}>${h(nom || 'Mi perfil')}</h1><p class="lead"><span>Entrenador</span> · <span>${h(catName(S.cat))}</span></p>${yo ? '' : `<div class="row ru-nom"><label for="pfN">Tu nombre</label><input id="pfN" maxlength="60" value="${h(nom)}" placeholder="Escríbelo una vez" autocomplete="name"></div>`}</section>
      ${Q && Q.etapas ? `<h2>Mi ruta de aprendizaje</h2><section class="ru-caja">${sigue(Q.etapas, '<a class="ghost-d" href="#ruta">Ver la ruta completa</a>')}</section>` : ''}
      <h2>Mi nivel</h2><div class="ru-num"><div><strong>${vistas}</strong><span>lecciones vistas de ${L.length}</span></div><div><strong>${dom}</strong><span>dominadas (nivel 4 o 5)</span></div><div><strong>${rep}</strong><span>preguntas para repasar hoy</span>${rep ? '<a href="#evaluacion">Repasar</a>' : ''}</div></div>
      <div class="ru-niv">${NIVELES.map((x, n) => `<div class="n${n}"><span>${n ? `${n}. ` : ''}<span>${h(x)}</span></span><div class="ru-bar"><i style="width:${por[n] / L.length * 100}%"></i></div><b>${por[n]}</b></div>`).join('')}</div>
      <h2>Por momento del juego</h2><p class="muted">Lecciones dominadas en cada momento. El más vacío te dice por dónde seguir.</p>
      <div class="ru-niv">${MOM_ORDER.map(k => { const q = L.filter(l => l.momento === k), d = q.filter(l => nivel(l) >= 4).length; return q.length ? `<div><span>${h(MOM[k])}</span>${barra(d, q.length)}<b>${d}/${q.length}</b></div>` : ''; }).join('')}</div>
      <h2>Lo mío</h2><div class="grid">${[['sesiones', 'Sesiones', 'Tus semanas y entrenamientos planeados.'], ['pizarra', 'Pizarra', 'Tus pizarras guardadas.'], ['laboratorio', 'Laboratorio', 'Tus tareas y sus registros de campo.'], ['modelo', 'Nuestro modelo', 'El modelo del club y tu modelo propio.']].map(([k, a, b]) => `<a class="card" href="#${k}"><h3>${a}</h3><p>${b}</p></a>`).join('')}</div>
      <p class="muted" style="margin-top:14px">${enApp() ? 'Tu perfil y tu avance se guardan en este dispositivo. Para pasarlos a otro, exporta una copia en <a href="#equipo">Cuerpo técnico</a>.' : 'Tu perfil y tu avance se guardan en tu cuenta. En la app de celular se llevan aparte.'}</p>`;
    const i = $('#pfN', m); if (i) i.onchange = () => { lsSet('nombre', i.value.trim()); $('h1', m).textContent = i.value.trim() || 'Mi perfil'; };
  };
}
