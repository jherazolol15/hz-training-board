/* HZ Training Board – motor de pizarra táctica (SVG)
   Convención: campo 105×68 m; x 0→105 (atacamos hacia x=105); y 0 = banda izquierda.
   En pantallas verticales la pizarra rota: se ataca hacia arriba. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const clone = o => JSON.parse(JSON.stringify(o || {}));
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const MAT = {
    cono: (x, y) => `<path d="M${x - .9} ${y + .8} L${x} ${y - 1.1} L${x + .9} ${y + .8} Z" class="m-cono"/>`,
    pica: (x, y) => `<rect x="${x - .25}" y="${y - 1.6}" width=".5" height="3.2" rx=".2" class="m-pica"/>`,
    valla: (x, y) => `<path d="M${x - 1.2} ${y + .6} V${y - .6} H${x + 1.2} V${y + .6}" class="m-valla"/>`,
    aro: (x, y) => `<circle cx="${x}" cy="${y}" r="1" class="m-aro"/>`,
    escalera: (x, y) => `<g class="m-esc"><rect x="${x - 3}" y="${y - .7}" width="6" height="1.4"/>${[-2, -1, 0, 1, 2].map(i => `<line x1="${x + i}" x2="${x + i}" y1="${y - .7}" y2="${y + .7}"/>`).join('')}</g>`,
    mini: (x, y) => `<rect x="${x - .6}" y="${y - 1.5}" width="1.2" height="3" class="m-mini"/>`,
    porteria: (x, y) => `<rect x="${x - .8}" y="${y - 3.66}" width="1.6" height="7.32" class="m-mini"/>`,
    balon: (x, y) => `<circle cx="${x}" cy="${y}" r=".65" class="m-balon"/>`,
    peto: (x, y) => `<path d="M${x - .9} ${y - .8} l.5 -.4 h.8 l.5 .4 v1.6 h-1.8 Z" class="m-peto"/>`
  };
  const MAT_NOMBRES = { cono: 'Cono', pica: 'Pica', valla: 'Valla', aro: 'Aro', escalera: 'Escalera', mini: 'Miniportería', porteria: 'Portería', balon: 'Balón', peto: 'Peto' };

  /* numeración 1–11 de las fichas (convención: 1 POR, 2 LD, 3 LI, 4 DCD, 5 DCI, 6 volante de recuperación, 7 ED, 8 volante mixto, 9 delantero centro, 10 volante ofensivo, 11 EI).
     Las etiquetas que ya son números se respetan; si un número está ocupado se usa el primero libre. Etiquetas de ejercicio (C1, A1…) no cambian. */
  const PREF = { POR: [1], LD: [2], CAD: [2], LI: [3], CAI: [3], DCD: [4], DCI: [5], DC: [5, 4], ED: [7], MD: [7], EI: [11], MI: [11], '9b': [10, 11, 7], '8b': [10, 7, 11] };
  const ORDER = ['POR', 'LD', 'LI', 'CAD', 'CAI', 'DCD', 'DCI', 'DC', 'ED', 'EI', 'MD', 'MI', '9b', '8b'];
  const FALL = [2, 3, 4, 5, 7, 8, 10, 11, 1, 6, 9];
  function numMap(labels) {
    const used = new Set(), m = {};
    // línea de 3 del club: sale de la línea de 4 con el lateral derecho cerrado (5 izquierda, 4 en el medio, 2 a la derecha); carrileros 3 y 7 (8 si ya hay extremo derecho)
    const tres = labels.includes('DC') && labels.includes('DCI') && labels.includes('DCD');
    const PR = tres ? Object.assign({}, PREF, { DCI: [5], DC: [4], DCD: [2], CAI: [3], CAD: labels.includes('ED') || labels.includes('MD') ? [8, 7] : [7, 8] }) : PREF;
    // en 1-4-4-2 y 1-4-2-3-1 el sitio llama 5 al segundo pivote: el central izquierdo se queda con el 5 y ese volante pasa a ser el 8 (volante mixto)
    const defer5 = ['DCI', 'DC'].some(x => labels.includes(x)) && labels.includes('5') && !labels.includes('8');
    labels.forEach(l => { if (/^\d+$/.test(l) && +l >= 1 && +l <= 11 && !(defer5 && l === '5')) { m[l] = +l; used.add(+l); } });
    const todo = ORDER.filter(l => labels.includes(l));
    todo.forEach(l => { const n = (PR[l] || []).find(x => !used.has(x)); if (n) { m[l] = n; used.add(n); } });
    if (defer5) { const n = used.has(8) ? FALL.find(x => !used.has(x)) : 8; if (n) { m['5'] = n; used.add(n); } }
    todo.forEach(l => { if (m[l]) return; const n = FALL.find(x => !used.has(x)); if (n) { m[l] = n; used.add(n); } });
    return m;
  }
  const lblMode = () => { try { return localStorage.getItem('hz:lbl') || 'num'; } catch { return 'num'; } };

  class Board {
    constructor(el, opts = {}) {
      this.el = el;
      this.o = Object.assign({ editable: false, campo: null, controls: true, auto: true }, opts);
      this.frames = [];
      this.i = 0;
      this.marks = null;
      this.tool = 'mover';
      this.sel = null;
      el.classList.add('board');
      el.innerHTML = `<div class="b-stage"><svg class="b-svg" role="img" aria-label="Pizarra táctica"></svg>${this.o.controls ? '<button class="b-big hidden" aria-label="Reproducir la jugada">▶</button>' : ''}</div>` +
        (this.o.controls ? `<div class="b-cap"><p class="b-txt" aria-live="polite"></p><div class="b-nav"><button class="b-circ b-prev" aria-label="Paso anterior">‹</button><button class="b-circ b-next" aria-label="Paso siguiente">›</button></div></div><div class="b-bar"><button class="b-btn b-play" aria-label="Reproducir">▶</button><div class="b-dots"></div>${!this.o.editable && this.o.abrir !== false ? '<button class="b-btn b-abrir" title="Abre una copia para modificarla a tu gusto">✎ Abrir en la pizarra</button>' : ''}<button class="b-btn b-grid" aria-label="Mostrar zonas y carriles" title="Zonas y carriles">▦</button><button class="b-btn b-lbl" aria-label="Cambiar etiquetas: números o puestos" title="Fichas con números (1–11) o con el puesto">12</button><button class="b-btn b-zout" aria-label="Alejar" title="Alejar">−</button><button class="b-btn b-zin" aria-label="Acercar" title="Acercar la pizarra (arrastra para moverte)">+</button><button class="b-btn b-zoom" aria-label="Cambiar vista" title="Vista: automática, media cancha, área o campo completo">⤢</button></div>` : '');
      if (!this.o.controls && this.o.abrir === true) el.insertAdjacentHTML('beforeend', '<div class="b-bar"><button class="b-btn b-abrir" title="Abre una copia para modificarla a tu gusto">✎ Abrir en la pizarra</button></div>');
      { const ab = el.querySelector('.b-abrir'); if (ab) ab.onclick = () => { this.stop(); if (window.HZ && window.HZ.abrirPizarra) window.HZ.abrirPizarra(this); }; }
      if (!this.o.controls) el.classList.add('solo');
      if (this.o.turf || (function () { try { return localStorage.getItem('hz:turf') === '1'; } catch { return false; } })()) el.classList.add('turf');
      this.svg = el.querySelector('svg');
      this.txt = el.querySelector('.b-txt');
      this.zoomMode = this.o.zoom || 'auto';
      this.zf = 1; this.zc = null;
      this.grid = this.o.grid != null ? this.o.grid : (function () { try { return localStorage.getItem('hz:grid') === '1'; } catch { return false; } })();
      if (this.o.controls) {
        el.querySelector('.b-prev').onclick = () => { this.stop(); this.go(this.i - 1, true); };
        el.querySelector('.b-next').onclick = () => { this.stop(); this.go(this.i + 1, true); };
        el.querySelector('.b-play').onclick = () => this.playing ? this.stop() : this.play();
        el.querySelector('.b-big').onclick = () => this.play();
        el.querySelector('.b-zoom').onclick = () => { this.zoomMode = { auto: 'mitad', mitad: 'area', area: 'full', full: 'auto' }[this.zoomMode] || 'auto'; this.draw(); if (this.onZoom) this.onZoom(this.zoomMode); };
        el.querySelector('.b-zin').onclick = () => this.zoomBy(1);
        el.querySelector('.b-zout').onclick = () => this.zoomBy(-1);
        el.querySelector('.b-lbl').onclick = () => { try { localStorage.setItem('hz:lbl', lblMode() === 'num' ? 'pos' : 'num'); } catch { } this.render(); this.ui(); };
        el.querySelector('.b-grid').onclick = () => { this.grid = !this.grid; try { localStorage.setItem('hz:grid', this.grid ? '1' : '0'); } catch { } this.draw(); };
      }
      this.ro = new ResizeObserver(() => { if (!el.isConnected) { this.ro.disconnect(); return; } const v = this.isV(); if (v !== this._v) this.draw(); });
      this.ro.observe(el);
      this.bindPan();
      if (this.o.editable) this.bindEdit();
    }
    // herramienta activa: con flechas y zonas el dedo dibuja (no desliza la página)
    get tool() { return this._tool || 'mover'; }
    set tool(t) { this._tool = t; this._ta(); }
    // en el celular: con una ficha seleccionada (o dibujando) el dedo mueve/dibuja; sin selección, desliza la página
    _ta() { if (!this.svg || !this.o.editable) return; const t = this.tool; this.svg.style.touchAction = (['pase', 'conduccion', 'desmarque', 'presion'].includes(t) || String(t).startsWith('zona') || (t === 'mover' && this.sel)) ? 'none' : 'manipulation'; }
    // zoom continuo: acerca la pizarra (sigue al balón) y se arrastra para moverse
    zoomBy(d) {
      const L = [1, 1.6, 2.5, 4], i = L.findIndex(v => Math.abs(v - this.zf) < .01);
      const n = Math.max(0, Math.min(L.length - 1, (i < 0 ? 0 : i) + d));
      this.zf = L[n]; if (this.zf === 1) this.zc = null;
      this.applyView(); this.render();
    }
    zoomReset() { this.zf = 1; this.zc = null; this.applyView(); this.render(); }
    syncZ() {
      const zi = this.el.querySelector('.b-zin'), zo = this.el.querySelector('.b-zout');
      if (zi) zi.disabled = this.zf >= 4; if (zo) zo.disabled = this.zf <= 1;
      this.el.classList.toggle('zoomed', this.zf > 1);
      if (this.svg && !this.o.editable) this.svg.style.touchAction = this.zf > 1 ? 'none' : '';
    }
    applyView() {
      const vb = this._vb; if (!vb || !this.svg) return;
      if (!(this.zf > 1)) { this.svg.setAttribute('viewBox', vb.join(' ')); this.syncZ(); return; }
      const w = vb[2] / this.zf, h = vb[3] / this.zf; let c = this.zc;
      if (!c) {
        const f = this.cur || {}; let p = null;
        if (f.balon) p = this.P(num(f.balon[0]), num(f.balon[1]));
        else { const q = (f.eq || []).concat(f.rv || []); if (q.length) { let sx = 0, sy = 0; q.forEach(a => { const r = this.P(num(a.x), num(a.y)); sx += r[0]; sy += r[1]; }); p = [sx / q.length, sy / q.length]; } }
        c = p || [vb[0] + vb[2] / 2, vb[1] + vb[3] / 2];
      }
      const cx = Math.max(vb[0] + w / 2, Math.min(vb[0] + vb[2] - w / 2, c[0])), cy = Math.max(vb[1] + h / 2, Math.min(vb[1] + vb[3] - h / 2, c[1]));
      this.svg.setAttribute('viewBox', [cx - w / 2, cy - h / 2, w, h].join(' ')); this.syncZ();
    }
    bindPan() {
      const svg = this.svg; let pan = null;
      svg.addEventListener('pointerdown', e => {
        if (!(this.zf > 1) || e.button > 0) return;
        const t = e.target.closest && e.target.closest('[data-k],[data-mark],.gz');
        if (t || (this.o.editable && this.tool !== 'mover')) return;
        const vbv = svg.viewBox.baseVal; pan = { x: e.clientX, y: e.clientY, cx: vbv.x + vbv.width / 2, cy: vbv.y + vbv.height / 2, moved: false, id: e.pointerId };
      });
      svg.addEventListener('pointermove', e => {
        if (!pan || e.pointerId !== pan.id) return;
        const dx = e.clientX - pan.x, dy = e.clientY - pan.y;
        if (!pan.moved && Math.hypot(dx, dy) < 5) return;
        if (!pan.moved) { pan.moved = true; try { svg.setPointerCapture(e.pointerId); } catch { } }
        const r = svg.getBoundingClientRect(), vbv = svg.viewBox.baseVal;
        this.zc = [pan.cx - dx * vbv.width / r.width, pan.cy - dy * vbv.height / r.height]; this.applyView();
      });
      const end = e => { if (pan && e.pointerId === pan.id) pan = null; };
      svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
      svg.addEventListener('dblclick', () => { if (this.zf > 1) this.zoomReset(); });
    }
    isV() { if (this.zoomMode === 'area' && !this.o.campo) return true; if (this.o.horizontal) return false; const w = this.el.clientWidth; return w > 0 && w < 560; }
    dims() { const c = this.o.campo; return c ? { L: num(c.w) || 40, W: num(c.h) || 30, drill: true } : { L: 105, W: 68, drill: false }; }
    // field → screen (svg units)
    P(x, y) { const { L } = this.dims(); return this._v ? [y, L - x] : [x, y]; }
    // screen → field
    F(sx, sy) { const { L } = this.dims(); return this._v ? [L - sy, sx] : [sx, sy]; }

    load(frames, start = 0) { this.frames = (frames || []).map(clone); this.i = Math.max(0, Math.min(start, this.frames.length - 1)); this.cur = clone(this.frames[this.i]); this.hist = []; this._last = JSON.stringify(this.frames); this.draw(); return this; }
    setFrame(f) { this.frames = [clone(f)]; this.i = 0; this.cur = clone(f); this.draw(); }
    frame() { return this.cur; }

    range() {
      const { L, W, drill } = this.dims();
      if (!drill && this.zoomMode === 'mitad') return [50, 105];
      if (!drill && this.zoomMode === 'area') { const f0 = this.cur || this.frames[0] || {}; const bx = f0.balon ? +f0.balon[0] : 80; return bx > 52.5 ? [64, 105] : [0, 41]; }
      if (drill || this.zoomMode === 'full' || !this.o.auto) return [0, L];
      const xs = [];
      for (const f of this.frames.length ? this.frames : [this.cur || {}]) {
        (f.eq || []).concat(f.rv || []).forEach(p => xs.push(num(p.x)));
        if (f.balon) xs.push(num(f.balon[0]));
        (f.flechas || []).forEach(a => { xs.push(num(a.de && a.de[0]), num(a.a && a.a[0])); });
        (f.zonas || []).forEach(z => { xs.push(num(z.x), num(z.x) + num(z.w)); });
      }
      (this.marks || []).forEach(m => xs.push(num(m.marca && m.marca[0])));
      if (!xs.length) return [0, L];
      const mn = Math.min(...xs), mx = Math.max(...xs);
      if (mn >= 46) return [44, 105];
      if (mx <= 59) return [0, 61];
      return [0, L];
    }

    draw() {
      const { L, W, drill } = this.dims();
      this._v = this.isV();
      const [x0, x1] = this.range(); this._span = x1 - x0;
      const m = 3;
      let vb;
      if (this._v) vb = [-m, (L - x1) - m, W + 2 * m, (x1 - x0) + 2 * m];
      else vb = [x0 - m, -m, (x1 - x0) + 2 * m, W + 2 * m];
      // con una proporción fija (miniaturas) el recorte se ensancha hasta llenar el recuadro, sin salirse de la cancha
      const ar = this.o.aspect ? String(this.o.aspect).split('/').map(Number) : null;
      if (ar && ar[0] > 0 && ar[1] > 0 && !this._v) {
        const want = Math.min(L + 2 * m, vb[3] * ar[0] / ar[1]);
        if (vb[2] < want) { let a0 = vb[0] - (want - vb[2]) / 2; a0 = Math.max(-m, Math.min(L + m - want, a0)); vb = [a0, vb[1], want, vb[3]]; }
      }
      this._vb = vb; this.applyView();
      this.el.querySelector('.b-stage').style.aspectRatio = this.o.aspect || `${vb[2]} / ${vb[3]}`;
      this.svg.innerHTML = this.pitch(L, W, drill) + '<g class="b-layer"></g>';
      this.layer = this.svg.querySelector('.b-layer');
      if (this.onZone) this.svg.querySelectorAll('.gz').forEach(r => r.onclick = () => this.onZone(r.dataset.z));
      this.render();
      this.ui();
    }

    pitch(L, W, drill) {
      const P = (x, y) => this.P(x, y);
      const rect = (x, y, w, h, cls = 'ln') => {
        const a = P(x, y), b = P(x + w, y + h);
        return `<rect class="${cls}" x="${Math.min(a[0], b[0])}" y="${Math.min(a[1], b[1])}" width="${Math.abs(b[0] - a[0])}" height="${Math.abs(b[1] - a[1])}"/>`;
      };
      const line = (x1, y1, x2, y2) => { const a = P(x1, y1), b = P(x2, y2); return `<line class="ln" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`; };
      let s = rect(-3, -3, L + 6, W + 6, 'grass-out');
      // franjas de césped
      const n = drill ? 4 : 10;
      for (let k = 0; k < n; k++) s += rect(k * L / n, 0, L / n, W, k % 2 ? 'grass-b' : 'grass-a');
      s += rect(0, 0, L, W);
      if (drill) {
        const c = P(L / 2, W / 2);
        const c2 = this._v ? this.P(-1.6, W / 2) : this.P(L / 2, W + 1.6); s += `<text class="dim" x="${c2[0]}" y="${c2[1]}">${esc(L)} × ${esc(W)} m</text>`; void c;
        return s;
      }
      s += line(52.5, 0, 52.5, 68);
      const c = P(52.5, 34);
      s += `<circle class="ln" cx="${c[0]}" cy="${c[1]}" r="9.15"/><circle class="dot" cx="${c[0]}" cy="${c[1]}" r=".4"/>`;
      s += rect(0, 13.84, 16.5, 40.32) + rect(0, 24.84, 5.5, 18.32) + rect(88.5, 13.84, 16.5, 40.32) + rect(99.5, 24.84, 5.5, 18.32);
      s += rect(-1.6, 30.34, 1.6, 7.32, 'goal') + rect(105, 30.34, 1.6, 7.32, 'goal');
      const p1 = P(11, 34), p2 = P(94, 34);
      s += `<circle class="dot" cx="${p1[0]}" cy="${p1[1]}" r=".35"/><circle class="dot" cx="${p2[0]}" cy="${p2[1]}" r=".35"/>`;
      // medialunas
      const arc = (cx, dir) => {
        const a = P(cx + dir * 5.5 * 0 + (dir > 0 ? 16.5 : -16.5) * 0, 0);
        return '';
      };
      const ang = Math.acos(5.5 / 9.15);
      const pts = (cx, sgn) => { const ps = []; for (let t = -ang; t <= ang + 1e-6; t += ang / 10) ps.push(P(cx + sgn * 9.15 * Math.cos(t), 34 + 9.15 * Math.sin(t)).join(',')); return `<polyline class="ln" points="${ps.join(' ')}"/>`; };
      s += pts(11, 1) + pts(94, -1);
      void arc;
      if (this.grid || this.onZone) s += this.gridSvg();
      return s;
    }

    gridSvg() {
      const FR = Board.FRANJAS, CA = Board.CARRILES;
      let g = '<g class="grid">';
      const ln = (x1, y1, x2, y2, c) => { const a = this.P(x1, y1), b = this.P(x2, y2); return `<line class="${c}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`; };
      CA.slice(1).forEach(c => g += ln(0, c.y[0], 105, c.y[0], 'gl-c'));
      FR.slice(1).forEach(f => { g += ln(f.x[0], 0, f.x[0], 68, 'gl-f'); [0, 68].forEach(y => { const c = this.P(f.x[0], y); g += `<circle class="gl-k" cx="${c[0]}" cy="${c[1]}" r=".55"/>`; }); });
      FR.forEach(f => { const p = this._v ? this.P(f.x[1] - 2, 0.8) : this.P((f.x[0] + f.x[1]) / 2, -1.3); g += `<text class="gl-t" x="${p[0]}" y="${p[1]}" style="text-anchor:${this._v ? 'start' : 'middle'}">${f.id.replace('Z', 'Zona ')}</text>`; });
      if (this.onZone) FR.forEach(f => CA.forEach(c => {
        const a = this.P(f.x[0], c.y[0]), b = this.P(f.x[1], c.y[1]);
        const id = f.id + '-' + c.id, on = this.zoneSel === id ? ' on' : '';
        g += `<rect class="gz${on}" data-z="${id}" x="${Math.min(a[0], b[0])}" y="${Math.min(a[1], b[1])}" width="${Math.abs(b[0] - a[0])}" height="${Math.abs(b[1] - a[1])}"/>`;
      }));
      return g + '</g>';
    }
    arrowPath(a) {
      const [x1, y1] = this.P(num(a.de && a.de[0]), num(a.de && a.de[1]));
      const [x2, y2] = this.P(num(a.a && a.a[0]), num(a.a && a.a[1]));
      if (a.t === 'conduccion') {
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
        const seg = Math.max(2, Math.round(len / 2.2));
        let d = `M${x1} ${y1}`;
        for (let k = 1; k <= seg; k++) {
          const t = k / seg, px = x1 + dx * t, py = y1 + dy * t, amp = (k === seg ? 0 : (k % 2 ? 0.9 : -0.9));
          const cx = x1 + dx * (t - .5 / seg) + nx * amp, cy = y1 + dy * (t - .5 / seg) + ny * amp;
          d += ` Q${cx.toFixed(2)} ${cy.toFixed(2)} ${px.toFixed(2)} ${py.toFixed(2)}`;
        }
        void ux;
        return d;
      }
      return `M${x1} ${y1} L${x2} ${y2}`;
    }

    render() {
      this._ta();
      const f = this.cur || {};
      let s = '';
      (f.zonas || []).forEach((z, k) => {
        const a = this.P(num(z.x), num(z.y)), b = this.P(num(z.x) + num(z.w), num(z.y) + num(z.h));
        const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]);
        s += `<g class="zona z-${esc(z.c || 'c')}" data-k="zonas:${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx=".6"/>${z.txt ? `<text x="${x + w / 2}" y="${y + Math.min(h / 2, 2.6)}">${esc(z.txt)}</text>` : ''}</g>`;
      });
      (f.material || []).forEach((mt, k) => {
        const [x, y] = this.P(num(mt.x), num(mt.y));
        const fn = MAT[mt.t] || MAT.cono;
        s += `<g class="mat" data-k="material:${k}" transform="translate(${x} ${y}) scale(${Math.max(.5, Math.min(1, this.dims().L / 75))})">${fn(0, 0)}</g>`;
      });
      (f.flechas || []).forEach((a, k) => {
        s += `<path class="fl fl-${esc(a.t || 'pase')}" d="${this.arrowPath(a)}" marker-end="url(#mk-${esc(a.t || 'pase')})" data-k="flechas:${k}"/>`;
      });
      const { L: LL } = this.dims(); const k0 = Math.max(.5, Math.min(1, LL / 75)) * (this._span && this._span < 60 ? Math.max(.82, this._span / 75) : 1) * (this._v && this.el.clientWidth < 560 ? 1.3 : 1) / Math.pow(this.zf > 1 ? this.zf : 1, .8);
      const pl = (p, team, k) => {
        const [x, y] = this.P(num(p.x), num(p.y));
        const lab0 = String(p.r || '').replace(/^R(?=[A-Z0-9])/, ''), nm = this.nums()[team], isNum = lblMode() === 'num' && nm[lab0] != null, lab = isNum ? String(nm[lab0]) : lab0;
        const sel = this.sel === `${team}:${k}` ? ' sel' : '';
        return `<g class="pl pl-${team}${sel}" data-k="${team}:${k}" data-r="${esc(p.r)}" transform="translate(${x} ${y}) scale(${k0})"><title>${esc((team === 'rv' ? 'Rival ' : '') + lab0)}</title><circle r="1.75"/><text y="${isNum ? '.78' : '.62'}"${isNum ? ' class="n"' : ''}>${esc(lab.slice(0, 3))}</text></g>`;
      };
      (f.rv || []).forEach((p, k) => s += pl(p, 'rv', k));
      (f.eq || []).forEach((p, k) => s += pl(p, 'eq', k));
      if (f.balon) { const [x, y] = this.P(num(f.balon[0]), num(f.balon[1])); s += `<g class="ball" data-k="balon:0" transform="translate(${x} ${y}) scale(${k0})"><circle r=".85"/></g>`; }
      if (this.marks) this.marks.forEach((mk, k) => {
        const [x, y] = this.P(num(mk.marca && mk.marca[0]), num(mk.marca && mk.marca[1]));
        s += `<g class="mark${mk.estado ? ' ' + mk.estado : ''}" data-mark="${k}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="Opción ${k + 1}"><circle r="2.6"/><text y=".9">${k + 1}</text></g>`;
      });
      const defs = `<defs>${['pase', 'conduccion', 'desmarque', 'presion'].map(t => `<marker id="mk-${t}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="mk mk-${t}"/></marker>`).join('')}</defs>`;
      this.layer.innerHTML = defs + s;
      if (this.zf > 1 && !this.zc) this.applyView();
      if (this.marks && this.onMark) this.layer.querySelectorAll('.mark').forEach(g => {
        const k = +g.dataset.mark;
        g.onclick = () => this.onMark(k);
        g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.onMark(k); } };
      });
    }

    ui() {
      if (!this.o.controls) return;
      const n = this.frames.length, el = this.el;
      ['.b-play', '.b-dots'].forEach(q => { const e = el.querySelector(q); if (e) e.style.display = n > 1 ? '' : 'none'; });
      el.querySelector('.b-nav').style.display = n > 1 ? '' : 'none';
      el.querySelector('.b-prev').disabled = this.i <= 0; el.querySelector('.b-next').disabled = this.i >= n - 1;
      el.querySelector('.b-big').classList.toggle('hidden', !(n > 1 && !this.playing && this.i === 0));
      el.querySelector('.b-dots').innerHTML = this.frames.map((_, k) => `<button class="b-dot${k === this.i ? ' on' : ''}" data-i="${k}" aria-label="Paso ${k + 1}">${k + 1}</button>`).join('');
      el.querySelectorAll('.b-dot').forEach(b => b.onclick = () => { this.stop(); this.go(+b.dataset.i, true); });
      el.querySelector('.b-play').textContent = this.playing ? '❚❚' : '▶';
      el.querySelector('.b-grid').classList.toggle('on', !!this.grid);
      el.querySelector('.b-lbl').classList.toggle('on', lblMode() === 'num');
      const t = (this.cur && this.cur.texto) || '';
      if (this.txt) { this.txt.textContent = this.lbl(t); el.querySelector('.b-cap').style.display = (t || n > 1) ? '' : 'none'; }
      if (this.onStep) this.onStep(this.i);
    }

    go(i, animate) {
      if (!this.frames.length) return;
      i = Math.max(0, Math.min(i, this.frames.length - 1));
      const from = this.cur, to = clone(this.frames[i]);
      this.i = i;
      if (!animate || reduced() || !from) { this.cur = to; this.render(); this.ui(); return Promise.resolve(); }
      return this.tween(from, to);
    }

    tween(from, to) {
      const idx = (arr) => { const m = {}; (arr || []).forEach(p => m[p.r] = p); return m; };
      const fe = idx(from.eq), fr = idx(from.rv);
      const D = 950, t0 = performance.now();
      const mid = clone(to); mid.flechas = []; mid.texto = to.texto;
      return new Promise(res => {
        const step = (now) => {
          let t = Math.min(1, (now - t0) / D); const e = t < .5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
          const lerp = (a, b) => a + (b - a) * e;
          const mv = (list, src) => list.map(p => { const q = src[p.r]; return q ? Object.assign({}, p, { x: lerp(num(q.x), num(p.x)), y: lerp(num(q.y), num(p.y)) }) : p; });
          mid.eq = mv(to.eq || [], fe); mid.rv = mv(to.rv || [], fr);
          if (to.balon && from.balon) mid.balon = [lerp(num(from.balon[0]), num(to.balon[0])), lerp(num(from.balon[1]), num(to.balon[1]))];
          this.cur = mid; this.render();
          if (t < 1) this._raf = requestAnimationFrame(step);
          else { this.cur = to; this.render(); this.ui(); res(); }
        };
        cancelAnimationFrame(this._raf);
        this._raf = requestAnimationFrame(step);
      });
    }

    async play() {
      if (this.frames.length < 2) return;
      this.playing = true; this.ui();
      if (this.i >= this.frames.length - 1) { this.go(0, false); await this.wait(900); }
      while (this.playing && this.i < this.frames.length - 1) {
        await this.wait(1500);
        if (!this.playing) break;
        await this.go(this.i + 1, true);
      }
      this.playing = false; this.ui();
    }
    stop() { this.playing = false; clearTimeout(this._w); if (this.o.controls) this.ui(); }
    wait(ms) { return new Promise(r => { this._w = setTimeout(r, ms); }); }

    setMarks(marks, cb) { this.marks = marks; this.onMark = cb; this.draw(); }

    /* ---------- edición ---------- */
    pt(e) {
      const p = this.svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
      const q = p.matrixTransform(this.svg.getScreenCTM().inverse());
      const [x, y] = this.F(q.x, q.y);
      const { L, W } = this.dims();
      return [Math.max(-2, Math.min(L + 2, +x.toFixed(1))), Math.max(-2, Math.min(W + 2, +y.toFixed(1)))];
    }
    bindEdit() {
      const svg = this.svg;
      // el dedo desliza la página sobre el césped; solo se bloquea el desplazamiento al arrastrar una ficha o dibujar flechas y zonas
      this.el.classList.add('edit'); this.tool = this.tool;
      const dragTool = t => ['pase', 'conduccion', 'desmarque', 'presion'].includes(t) || String(t).startsWith('zona');
      svg.addEventListener('touchstart', e => { const onPiece = e.target && e.target.closest && e.target.closest('[data-k]'); if (dragTool(this.tool) || (this.tool === 'mover' && onPiece && !onPiece.dataset.k.startsWith('flechas'))) e.preventDefault(); }, { passive: false });
      let drag = null, tap = null;
      const doTap = (tp) => {
        const f = this.cur; const { t, g, x, y } = tp;
        if (t === 'borrar') { if (g) { const { col, k } = get(g.dataset.k); if (col === 'balon') delete f.balon; else f[col].splice(k, 1); this.changed(); } return; }
        if (t === 'mover') { this.sel = null; this.render(); return; }
        if (t === 'eq' || t === 'rv') {
          const list = f[t] = f[t] || [];
          const used = new Set(list.map(p => p.r));
          let n = list.length + 1, r = t === 'eq' ? String(n) : 'R' + n;
          while (used.has(r)) { n++; r = t === 'eq' ? String(n) : 'R' + n; }
          list.push({ r, x, y }); this.changed(); return;
        }
        if (t === 'balon') { f.balon = [x, y]; this.changed(); return; }
        if (MAT[t]) { f.material = f.material || []; f.material.push({ t, x, y }); this.changed(); }
      };
      const get = (key) => { const [col, k] = key.split(':'); return { col, k: +k }; };
      svg.addEventListener('pointerdown', e => {
        if (!this.cur) this.cur = { eq: [], rv: [], flechas: [], zonas: [], material: [] };
        const f = this.cur; const [x, y] = this.pt(e);
        const g = e.target.closest('[data-k]');
        const t = this.tool;
        if (t === 'borrar' || (t === 'mover' && !g) || t === 'eq' || t === 'rv' || t === 'balon' || MAT[t]) { tap = { t, g, x, y, cx: e.clientX, cy: e.clientY }; return; }
        if (t === 'mover') {
          const { col, k } = get(g.dataset.k);
          if (col === 'flechas') return;
          this.sel = `${col}:${k}`;
          const it0 = col === 'balon' ? f.balon : (f[col] || [])[k]; drag = { col, k, x0: x, y0: y, orig: JSON.stringify(it0) };
          svg.setPointerCapture(e.pointerId); this.render(); return;
        }
        if (['pase', 'conduccion', 'desmarque', 'presion'].includes(t)) {
          f.flechas = f.flechas || []; f.flechas.push({ t, de: [x, y], a: [x, y] });
          drag = { col: 'flechas', k: f.flechas.length - 1, arrow: true }; svg.setPointerCapture(e.pointerId); return;
        }
        if (t.startsWith('zona')) {
          f.zonas = f.zonas || []; f.zonas.push({ x, y, w: 0.1, h: 0.1, c: t.slice(5) || 'a' });
          drag = { col: 'zonas', k: f.zonas.length - 1, zone: true, x0: x, y0: y }; svg.setPointerCapture(e.pointerId); return;
        }
      });
      svg.addEventListener('pointermove', e => {
        if (!drag) return;
        const f = this.cur; const [x, y] = this.pt(e);
        if (drag.arrow) { f.flechas[drag.k].a = [x, y]; }
        else if (drag.zone) { const z = f.zonas[drag.k]; z.x = Math.min(x, drag.x0); z.y = Math.min(y, drag.y0); z.w = Math.abs(x - drag.x0); z.h = Math.abs(y - drag.y0); }
        else if (drag.col === 'balon') f.balon = [x, y];
        else if (drag.col === 'zonas') { const z = f.zonas[drag.k]; z.x += x - drag.x0; z.y += y - drag.y0; drag.x0 = x; drag.y0 = y; }
        else { const it = f[drag.col][drag.k]; it.x = x; it.y = y; }
        this.render();
      });
      const end = (e) => {
        if (tap) { const tp = tap; tap = null; if (e && e.type === 'pointerup' && Math.hypot(e.clientX - tp.cx, e.clientY - tp.cy) < 12) doTap(tp); }
        if (!drag) return;
        const f = this.cur;
        if (drag.arrow) { const a = f.flechas[drag.k]; if (Math.hypot(a.a[0] - a.de[0], a.a[1] - a.de[1]) < 1.5) f.flechas.splice(drag.k, 1); }
        if (drag.zone) { const z = f.zonas[drag.k]; if (z.w < 1.5 || z.h < 1.5) f.zonas.splice(drag.k, 1); }
        drag = null; this.changed();
      };
      svg.addEventListener('pointerup', end);
      // si el navegador se queda con el gesto (desplazamiento), la ficha vuelve a su sitio y queda seleccionada para el siguiente arrastre
      svg.addEventListener('pointercancel', () => { tap = null; if (drag && drag.orig && !drag.arrow && !drag.zone) { const o = JSON.parse(drag.orig); if (drag.col === 'balon') this.cur.balon = o; else if (this.cur[drag.col]) this.cur[drag.col][drag.k] = o; } else if (drag) { end(); return; } drag = null; this.render(); });
    }
    // mapa de números por equipo, común a todos los pasos (para que la animación conserve el número)
    nums() {
      const key = JSON.stringify(this.frames.map(f => [(f.eq || []).map(p => p.r), (f.rv || []).map(p => p.r)])) + '|' + JSON.stringify([(this.cur && this.cur.eq || []).map(p => p.r), (this.cur && this.cur.rv || []).map(p => p.r)]);
      if (this._nk === key) return this._nm;
      const seen = { eq: [], rv: [] };
      [...this.frames, this.cur || {}].forEach(f => ['eq', 'rv'].forEach(t => (f[t] || []).forEach(p => { const l = String(p.r || '').replace(/^R(?=[A-Z0-9])/, ''); if (!seen[t].includes(l)) seen[t].push(l); })));
      this._nk = key; this._nm = { eq: numMap(seen.eq), rv: numMap(seen.rv) }; return this._nm;
    }
    // en modo números, cambia en el texto del paso las etiquetas de puesto por su número (rivales: R + número)
    lbl(t) {
      if (!t || lblMode() !== 'num') return t;
      const nm = this.nums(), rep = [];
      Object.entries(nm.rv).forEach(([l, n]) => { if (String(n) !== l) rep.push(['R' + l, 'R' + n]); });
      Object.entries(nm.eq).forEach(([l, n]) => { if (String(n) !== l && !/^\d+$/.test(l)) rep.push([l, String(n)]); });
      // el pivote «5» renumerado: solo se cambia cuando el texto habla del jugador (el 5, al 5, 5 y 6…), no de cifras (5 s, 5 m…)
      if (nm.eq['5'] && nm.eq['5'] !== 5) t = String(t).replace(/(\b(?:el|al|del|su|nuestro|y|the|our|and|The|El)\s)5(?![\d,.]?\d)(?!\s*(?:s\b|m\b|seg|metros|min|contra|jugador|metres|against|players|v\d|paso|vece|%|°|x))/g, '$1' + nm.eq['5']).replace(/\b5 y (el )?6\b/g, nm.eq['5'] + ' y $16').replace(/\b5 and (the )?6\b/g, nm.eq['5'] + ' and $16');
      if (!rep.length) return t;
      rep.sort((a, b) => b[0].length - a[0].length);
      const re = new RegExp('(^|[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9])(' + rep.map(r => r[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![A-Za-zÁÉÍÓÚÑáéíóúñ0-9])', 'g');
      const map = Object.fromEntries(rep);
      return String(t).replace(re, (m0, pre, w) => pre + map[w]);
    }
    changed() { if (this.frames.length) this.frames[this.i] = clone(this.cur); this.commit(); this.render(); if (this.onChange) this.onChange(this.cur); }
    // historial para deshacer: guarda el estado anterior cada vez que cambian los pasos
    commit() { const s = JSON.stringify(this.frames); if (this._last != null && s !== this._last) { (this.hist = this.hist || []).push(this._last); if (this.hist.length > 60) this.hist.shift(); } this._last = s; if (this.onHist) this.onHist(this.canUndo()); }
    canUndo() { return !!(this.hist && this.hist.length); }
    undo() {
      if (!this.canUndo()) return false;
      const s = this.hist.pop(); this._last = s; this.frames = JSON.parse(s);
      if (!this.frames.length) this.frames = [{ texto: '', eq: [], rv: [], flechas: [], zonas: [], material: [] }];
      this.i = Math.min(this.i, this.frames.length - 1); this.cur = clone(this.frames[this.i]); this.sel = null; this.draw();
      if (this.onChange) this.onChange(this.cur); if (this.onHist) this.onHist(this.canUndo()); return true;
    }
    // imagen PNG del paso actual (siempre en horizontal), con título y texto del paso
    async png(titulo) {
      const hz = this.o.horizontal, sel = this.sel; this.o.horizontal = true; this.sel = null; this.draw();
      try {
        const svg = this.svg, vb = svg.viewBox.baseVal, W = 1600, Hf = Math.round(W * vb.height / vb.width);
        const cl = svg.cloneNode(true), src = [svg, ...svg.querySelectorAll('*')], dst = [cl, ...cl.querySelectorAll('*')];
        const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline', 'paint-order', 'display', 'visibility'];
        src.forEach((el, k) => { const cs = getComputedStyle(el); dst[k].setAttribute('style', props.map(p => `${p}:${cs.getPropertyValue(p)}`).join(';')); });
        cl.setAttribute('xmlns', NS); cl.setAttribute('width', W); cl.setAttribute('height', Hf);
        const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(cl));
        await img.decode();
        const cap = String((this.cur && this.cur.texto) || '').trim(), head = 84, pad = 36;
        const cv = document.createElement('canvas'), cx = cv.getContext('2d');
        cx.font = '30px Archivo, Arial, sans-serif';
        const lines = []; let ln = '';
        cap.split(/\s+/).filter(Boolean).forEach(w => { const t = ln ? ln + ' ' + w : w; if (cx.measureText(t).width > W - 2 * pad && ln) { lines.push(ln); ln = w; } else ln = t; });
        if (ln) lines.push(ln);
        const foot = lines.length ? lines.length * 42 + 40 : 0;
        cv.width = W; cv.height = head + Hf + foot;
        cx.fillStyle = '#0c1a33'; cx.fillRect(0, 0, W, cv.height);
        cx.fillStyle = '#eef2f7'; cx.font = 'bold 40px Archivo, Arial, sans-serif'; cx.textBaseline = 'middle';
        cx.fillText(String(titulo || 'Pizarra').slice(0, 80), pad, head / 2);
        cx.font = '24px Archivo, Arial, sans-serif'; cx.fillStyle = '#93a5c4'; cx.textAlign = 'right';
        cx.fillText('HZ Training Board' + (this.frames.length > 1 ? ` · paso ${this.i + 1} de ${this.frames.length}` : ''), W - pad, head / 2); cx.textAlign = 'left';
        cx.drawImage(img, 0, head, W, Hf);
        cx.fillStyle = '#eef2f7'; cx.font = '30px Archivo, Arial, sans-serif'; cx.textBaseline = 'top';
        lines.forEach((t, k) => cx.fillText(t, pad, head + Hf + 22 + k * 42));
        return await new Promise(r => cv.toBlob(r, 'image/png'));
      } finally { this.o.horizontal = hz; this.sel = sel; this.draw(); }
    }
    renameSel(r) { if (!this.sel) return; const [col, k] = this.sel.split(':'); if (col === 'eq' || col === 'rv') { this.cur[col][+k].r = r; this.changed(); } }
    selected() { if (!this.sel) return null; const [col, k] = this.sel.split(':'); return { col, k: +k, item: (this.cur[col] || [])[+k] }; }
  }

  Board.FRANJAS = [{ id: 'Z1', x: [0, 33] }, { id: 'Z2A', x: [33, 52.5] }, { id: 'Z2B', x: [52.5, 72] }, { id: 'Z3', x: [72, 105] }];
  Board.CARRILES = [{ id: 'EI', y: [0, 13.84] }, { id: 'II', y: [13.84, 24.84] }, { id: 'C', y: [24.84, 43.16] }, { id: 'ID', y: [43.16, 54.16] }, { id: 'ED', y: [54.16, 68] }];
  window.HZBoard = Board;
  window.HZMat = MAT_NOMBRES;
  window.hzEsc = esc;
})();
