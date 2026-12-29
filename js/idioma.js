/* HZ Training Board – idioma. El español es el original. El inglés se arma con dos diccionarios:
   i18n/en/ui.json (menús, botones y textos de la interfaz) e i18n/en/datos.json (contenido de data/).
   La clave es el texto en español (en la interfaz los números se escriben #). Lo que no tiene traducción sale en español,
   y si el original cambia, su traducción deja de aplicarse sola. Avance: python3 tools/i18n.py */
{
  const LISTO = false; // cambiar a true para activar el inglés para todos
  const leer = () => { try { return localStorage.getItem('hz:idioma'); } catch { return null; } };
  const poner = l => { try { localStorage.setItem('hz:idioma', l); } catch { } location.reload(); };
  const en = leer() === 'en';
  const I = window.HZI = { en, listo: LISTO };
  const fetch0 = window.fetch.bind(window), trae = f => fetch0('i18n/en/' + f).then(r => r.ok ? r.json() : {}).catch(() => ({}));

  if (en) {
    document.documentElement.lang = 'en';
    const ui = trae('ui.json'), datos = trae('datos.json');
    // contenido: se traduce al cargar cada archivo de data/
    const TEC = new Set(['id', 'k', 'r', 't', 'c', 'url', 'yt', 'tipo', 'clase', 'rol', 'estado', 'momento', 'modelo', 'carga', 'solidez', 'area', 'color']);
    const pasa = (v, d, k) => typeof v === 'string' ? (TEC.has(k) && !(k === 't' && /^[A-ZÁÉÍÓÚÑ¿]/.test(v)) ? v : (Object.hasOwn(d, v) ? d[v] : v)) : Array.isArray(v) ? v.map(x => pasa(x, d, k)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, pasa(b, d, a)])) : v;
    window.fetch = async (u, o) => { const r = await fetch0(u, o); if (typeof u !== 'string' || !/^data\/.*\.json$/.test(u) || !r.ok) return r; const [j, d] = await Promise.all([r.json(), datos]); return new Response(JSON.stringify(pasa(j, d, '')), { headers: { 'Content-Type': 'application/json' } }); };
    // fechas
    const f0 = Date.prototype.toLocaleDateString; Date.prototype.toLocaleDateString = function (l, o) { return f0.call(this, l === 'es-CO' ? 'en-GB' : l, o); };
    // interfaz: se traduce el texto que se va mostrando
    Promise.all([ui, datos]).then(([d, c]) => {
      const NUM = /\d+(?:[.,]\d+)?/g, RG = (d._reglas || []).map(([a, b]) => [new RegExp(a), b]); delete d._reglas;
      const una = k => { if (Object.hasOwn(d, k)) return d[k]; if (Object.hasOwn(c, k)) return c[k]; const n = k.match(NUM); if (!n) return null; const q = k.replace(NUM, '#'); if (!Object.hasOwn(d, q)) return null; let i = 0; return d[q].replace(/#/g, () => n[i++] ?? ''); };
      // texto completo; si no está, reglas de comienzo («Ver aquí: …»); si no, trozos separados por « · »
      const busca = (k, sub) => {
        const t = una(k); if (t != null) return t;
        for (const [a, b] of RG) { const m = a.exec(k); if (!m) continue; const h = k.slice(0, m.index) + m[0].replace(a, b), r = k.slice(m.index + m[0].length); return h + (r ? busca(r, 1) ?? r : ''); }
        if (/^· /.test(k)) { const r = busca(k.slice(2), 1); return r == null ? null : '· ' + r; }
        if (/^← /.test(k)) { const r = una(k.slice(2)); return r == null ? null : '← ' + r; } if (/ →$/.test(k)) { const r = una(k.slice(0, -2)); return r == null ? null : r + ' →'; }
        if (k.includes(' · ')) { let ok = 0; const r = k.split(' · ').map(x => { const y = busca(x, 1); if (y != null) ok = 1; return y ?? x; }); return ok ? r.join(' · ') : null; }
        return null;
      };
      const tr = s => { const t = s.trim(); if (!t || !/[a-záéíóúñ]/i.test(t)) return null; const v = busca(t.replace(/\s+/g, ' ')); return v == null ? null : s.replace(t, () => v); };
      const ATR = ['placeholder', 'aria-label', 'title', 'alt'];
      const nodo = n => {
        if (n.nodeType === 3) { const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || p.closest('[data-no-tr]')) return; const v = tr(n.data); if (v != null && v !== n.data) { if (p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', p.textContent); n.data = v; } return; }
        if (n.nodeType !== 1) return;
        ATR.forEach(a => { const s = n.getAttribute(a); if (s) { const v = tr(s); if (v != null && v !== s) n.setAttribute(a, v); } });
        n.childNodes.forEach(nodo);
      };
      const todo = () => nodo(document.body);
      new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') nodo(m.target); else if (m.type === 'attributes') { const s = m.target.getAttribute(m.attributeName), v = s && tr(s); if (v != null && v !== s) m.target.setAttribute(m.attributeName, v); } else m.addedNodes.forEach(nodo); })).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR });
      if (document.body) todo(); document.addEventListener('DOMContentLoaded', todo);
    });
  }

  // botón: con el inglés en preparación avisa y deja ver el avance; al activarlo cambia de idioma directamente
  I.boton = () => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lang'; b.dataset.noTr = ''; b.textContent = en ? 'ES' : 'EN';
    b.setAttribute('aria-label', en ? 'Ver en español' : 'View in English'); b.lang = en ? 'es' : 'en';
    b.onclick = () => {
      if (en) return poner('es'); if (LISTO) return poner('en');
      const ya = document.getElementById('avisoIdioma'); if (ya) { ya.remove(); return; }
      const a = document.createElement('div'); a.id = 'avisoIdioma'; a.setAttribute('role', 'dialog'); a.setAttribute('aria-label', 'Versión en inglés');
      a.innerHTML = '<p><strong>La versión en inglés está en preparación.</strong> Puedes ver el avance: lo que falta por traducir sale en español.</p><div class="row"><button class="btn small" type="button">Ver el avance</button><button class="btn ghost small" type="button">Cerrar</button></div>';
      const [v, c] = a.querySelectorAll('button'); v.onclick = () => poner('en'); c.onclick = () => a.remove(); document.body.appendChild(a); v.focus();
    };
    return b;
  };
  document.addEventListener('DOMContentLoaded', () => { const w = document.querySelector('.who'); if (w) w.insertBefore(I.boton(), w.querySelector('#who')); });
}
