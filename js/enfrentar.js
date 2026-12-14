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
    const show = () => {
      const cs = E.cruces.filter(c => c.rival === riv);
      const c = cs.find(x => x.id === cid) || cs[0]; cid = c.id;
      const ec = $('#ec', m);
      ec.innerHTML = `<h2>${h(c.titulo)}</h2>${cs.length > 1 ? `<div class="chips" id="ev">${cs.map(x => `<button class="chip${x.id === c.id ? ' on' : ''}" data-c="${h(x.id)}">${h(VER[x.version] || x.titulo)}</button>`).join('')}</div>` : ''}
        <div id="eb"></div><p>${h(c.texto)}</p>
        <h3>Marcas en el medio y en las bandas</h3><ul class="clean">${c.marcas.map(x => `<li>Nuestro <strong>${h(x.propio)}</strong> marca a su <strong>${h(x.rival)}</strong></li>`).join('')}</ul>
        <p class="muted">Nuestro equipo ataca hacia la derecha; los rivales llevan la R.</p>`;
      $$('#ev .chip', ec).forEach(b => b.onclick = () => { cid = b.dataset.c; show(); });
      if (B && B.stop) try { B.stop(); } catch { }
      B = boardIn($('#eb', ec), c.frames);
      setTimeout(() => { try { B.play(); } catch { } }, 400);
      try { history.replaceState(null, '', '#enf/' + c.id); } catch { }
    };
    $$('#er .chip', m).forEach(b => b.onclick = () => { riv = b.dataset.r; cid = null; lsSet('enfR', riv); $$('#er .chip', m).forEach(x => x.classList.toggle('on', x === b)); show(); });
    show();
  };
}
