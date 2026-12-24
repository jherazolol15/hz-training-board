/* HZ Training Board – Cómo enfrentar al rival (apuntes de Juan sobre Bielsa, La Academia RFEF) */
{
  const { D, S, V, h, $, $$, lsGet, lsSet, boardIn } = window.HZ;
  const VER = { lateral: 'Con el lateral derecho', seis: 'Con el volante de recuperación', mi: '8 por izquierda', md: '8 por derecha', b: 'Variante: 8 abierto' };
  async function load() {
    if (D.enfrentar) return D.enfrentar;
    try { const r = await fetch('data/enfrentar.json'); D.enfrentar = r.ok ? await r.json() : null; } catch { D.enfrentar = null; }
    return D.enfrentar;
  }
  window.HZ.loadEnfrentar = load;
  // equivalencia entre las fichas de formación del sitio y los esquemas de los apuntes (solo las que coinciden)
  const EQUIV = { '433': '4-3-3', '4231': '4-2-1-3', '343': '3-4-3', '3412': '3-4-1-2', '532': '3-3-2-2', '41212': '4-3-1-2', '442': '4-2-2-2', '451': '4-2-1-3' };
  // el 1-4-1-4-1 queda como sistema adicional del modelo Jaguares, fuera de los cruces (Juan, 24/12/2026)
  const ADICIONAL = { '4141': 'El 1-4-1-4-1 es un sistema adicional del modelo Jaguares: no forma parte de los cruces de los apuntes de Bielsa.' };
  // sistemas que los apuntes no dibujan y el club asimila a otro (confirmado por Juan, 14/12/2026; el 1-4-5-1 corregido a 4-2-3-1 el 24/12/2026)
  const ASIM = { '442': 'es básicamente un 4-2-2-2', '451': 'es básicamente un 4-2-3-1 (el 4-2-1-3 de los apuntes)' };
  const base = s => String(s).replace(/ \(.*\)$/, '');
  window.HZ.enfFormacion = async (el, fid, vs, fName) => {
    if (el && ADICIONAL[fid]) { el.innerHTML = `<h2>Cruces del club (Bielsa)</h2><p class="muted">${h(ADICIONAL[fid])}</p>`; return; }
    const yo = EQUIV[fid]; if (!el || !yo) return;
    const E = await load(); if (!E || !el.isConnected) return;
    const comoRival = E.cruces.filter(c => base(c.rival) === yo);
    const comoPropio = E.cruces.filter(c => base(c.propio) === yo);
    const ri = EQUIV[vs];
    const par = ri ? comoPropio.find(c => base(c.rival) === ri) : null;
    const lnk = c => `<a href="#enf/${h(c.id)}">${h(c.titulo)}</a>`;
    const uniq = a => a.filter((c, i) => a.findIndex(x => x.rival === c.rival && x.propio === c.propio) === i);
    el.innerHTML = `<h2>Cruces del club (Bielsa)</h2><p class="muted">En los apuntes del club este sistema ${ASIM[fid] ? h(ASIM[fid]) : 'es el ' + h(yo)}. Uno más atrás que sus delanteros, al hombre en el medio y uno menos arriba.</p>
      ${par ? `<h3>${h(par.titulo)}</h3><div class="two"><div id="xeb"></div><div><p>${h(par.texto)}</p><ul class="clean">${par.marcas.map(x => `<li>Nuestro <strong>${h(x.propio)}</strong> marca a su <strong>${h(x.rival)}</strong></li>`).join('')}</ul></div></div>`
        : vs ? `<p class="muted">Contra ${h(fName(vs))} no hay un cruce dibujado en los apuntes con este sistema.</p>` : ''}
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))">
        <div><h3>Lo usamos contra</h3>${comoPropio.length ? `<ul class="clean">${uniq(comoPropio).map(c => `<li>Rival en ${h(c.rival)}: ${lnk(c)}</li>`).join('')}</ul>` : '<p class="muted">Los apuntes no lo recomiendan como respuesta a ningún sistema.</p>'}</div>
        <div><h3>Si el rival lo juega</h3>${comoRival.length ? `<ul class="clean">${uniq(comoRival).map(c => `<li>Nosotros en ${h(c.propio)}: ${lnk(c)}</li>`).join('')}</ul>` : '<p class="muted">Sin respuesta en los apuntes.</p>'}</div>
      </div>`;
    const BQ = window.HZ.bloques, bq0 = BQ ? lsGet('bq', 'orig') : 'orig';
    if (par) { const b = boardIn($('#xeb', el), BQ ? BQ.bloqueFrames(par.frames, bq0, 'defensa') : par.frames); setTimeout(() => { try { b.play(); } catch { } }, 400); }
  };
  V.enfrentar = async (m) => {
    m.innerHTML = '<p class="muted">Cargando…</p>';
    const E = await load();
    if (!E) { m.innerHTML = '<div class="empty">No se pudo cargar esta sección.</div>'; return; }
    const rivales = E.tabla.map(t => t[0]);
    let go = S.goto && S.goto.k === 'enf' ? E.cruces.find(c => c.id === S.goto.id) : null; if (S.goto && S.goto.k === 'enf') S.goto = null;
    let riv = go ? go.rival : lsGet('enfR', rivales[1]); if (!rivales.includes(riv)) riv = rivales[1];
    let cid = go ? go.id : null;
    m.innerHTML = `<section class="band"><h1>Cómo enfrentar al rival</h1><p class="lead">Elegimos el sistema según dónde están los rivales: uno más atrás, al hombre en el medio y uno menos arriba.</p><p class="muted" style="margin:0">${h(E.fuente)}</p></section>
      <div class="two"><div>
        <h2>Sistema del rival</h2><div class="chips" id="er">${rivales.map(r => `<button class="chip${r === riv ? ' on' : ''}" data-r="${h(r)}">${h(r)}</button>`).join('')}</div>
        <div id="ec"></div>
      </div><div>
        <h2>Principios</h2><ul class="clean">${E.principios.map(p => `<li>${h(p)}</li>`).join('')}</ul>
        <h2>Quién es el tercer central</h2><p class="muted">Contra dos delanteros pasamos de línea de 4 a línea de 3.</p>
        <ul class="clean">${E.tercerCentral.map(t => `<li>${t.ok ? '✓' : '✗'} <strong>${h(t.si)}:</strong> ${h(t.entonces)}.</li>`).join('')}</ul>
        <div class="note">${h(E.porQue)}</div>
        <h2>Nuestro sistema según el del rival</h2>
        <div class="tbl"><table><thead><tr><th>Rival</th><th>Nosotros</th></tr></thead><tbody>${E.tabla.map(([a, b]) => `<tr><td>${h(a)}</td><td><strong>${h(b)}</strong></td></tr>`).join('')}</tbody></table></div>
        <h2>De línea de 4 a línea de 3</h2><ul class="clean">${E.deriva.map(([a, b]) => `<li>${h(a)} deriva en ${h(b)}</li>`).join('')}</ul>
        <p class="muted">Numeración: ${h(E.numeracion)}</p>
      </div></div>`;
    let B = null;
    const bqUI = () => { const BQ = window.HZ.bloques; if (!BQ) return ''; const cur = lsGet('bq', 'orig'); return `<label>Bloque (nuestras líneas y el rival se acomodan)</label><div class="chips" id="ebq" style="margin:4px 0 8px">${Object.entries(BQ.BLOQUES).map(([k, n]) => `<button class="chip${k === cur ? ' on' : ''}" data-b="${k}">${n}</button>`).join('')}</div>${cur !== 'orig' ? `<p class="muted">${h(BQ.BTXT[cur])} Cifras aproximadas.</p>` : ''}`; };
    const show = () => {
      const cs = E.cruces.filter(c => c.rival === riv);
      const c = cs.find(x => x.id === cid) || cs[0]; cid = c.id;
      const ec = $('#ec', m);
      ec.innerHTML = `<h2>${h(c.titulo)}</h2>${cs.length > 1 ? `<div class="chips" id="ev">${cs.map(x => `<button class="chip${x.id === c.id ? ' on' : ''}" data-c="${h(x.id)}">${h(VER[x.version] || x.titulo)}</button>`).join('')}</div>` : ''}
        ${bqUI()}<div id="eb"></div><p>${h(c.texto)}</p>
        <h3>Marcas en el medio y en las bandas</h3><ul class="clean">${c.marcas.map(x => `<li>Nuestro <strong>${h(x.propio)}</strong> marca a su <strong>${h(x.rival)}</strong></li>`).join('')}</ul>
        <p class="muted">Nuestro equipo ataca hacia la derecha; los rivales llevan la R.</p>`;
      $$('#ev .chip', ec).forEach(b => b.onclick = () => { cid = b.dataset.c; show(); });
      if (B && B.stop) try { B.stop(); } catch { }
      $$('#ebq .chip', ec).forEach(b => b.onclick = () => { lsSet('bq', b.dataset.b); show(); });
      B = boardIn($('#eb', ec), window.HZ.bloques ? window.HZ.bloques.bloqueFrames(c.frames, lsGet('bq', 'orig'), 'defensa') : c.frames);
      setTimeout(() => { try { B.play(); } catch { } }, 400);
      try { history.replaceState(null, '', '#enf/' + c.id); } catch { }
    };
    $$('#er .chip', m).forEach(b => b.onclick = () => { riv = b.dataset.r; cid = null; lsSet('enfR', riv); $$('#er .chip', m).forEach(x => x.classList.toggle('on', x === b)); show(); });
    show();
  };
}
