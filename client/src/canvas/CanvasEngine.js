import {
  getBezierPath, getBezierMidpoint, getBestPortPair,
  getApproachAngle, distanceToBezier, pointInRect,
  rectsOverlap, uid
} from '../utils/geometry.js';
import { getIcon, getGroupColor } from '../data/icons.js';
import { COMPONENT_MAP } from '../data/componentTypes.js';
import { History } from '../utils/history.js';

const NODE_W = 120, NODE_H = 72;

export class CanvasEngine {
  constructor(wrap, onSelect, onChange) {
    this.wrap = wrap;
    this.onSelect = onSelect;
    this.onChange = onChange;
    this.nodes = [];
    this.edges = [];
    this.selectedId = null;
    this.selectedType = null;
    this.pan = { x: 0, y: 0 };
    this.zoom = 1;
    this.showGrid = true;
    this.history = new History();
    this._connectMode = null;
    this._dragging = null;
    this._panning = false;
    this._selBox = null;
    this._build();
    this._bindEvents();
    this._render();
    this.history.push(this._state());
  }

  _build() {
    this.wrap.innerHTML = `
      <canvas id="canvas-bg"></canvas>
      <svg id="edge-svg"></svg>
      <div id="nodes-layer"></div>
      <div id="canvas-hint">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
        <p><strong>Drag</strong> a component from the sidebar<br/>to get started</p>
      </div>
      <div id="selection-box"></div>
      <div id="zoom-controls">
        <button id="btn-zoom-in" class="btn btn-ghost btn-icon" title="Zoom In">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
        </button>
        <button id="btn-zoom-out" class="btn btn-ghost btn-icon" title="Zoom Out">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
        </button>
        <button id="btn-zoom-reset" class="btn btn-ghost btn-icon" title="Reset Zoom">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
        </button>
      </div>
      <div id="zoom-indicator">100%</div>
    `;
    this.bgCanvas = this.wrap.querySelector('#canvas-bg');
    this.bgCtx = this.bgCanvas.getContext('2d');
    this.edgeSvg = this.wrap.querySelector('#edge-svg');
    this.nodesLayer = this.wrap.querySelector('#nodes-layer');
    this.hint = this.wrap.querySelector('#canvas-hint');
    this.selBox = this.wrap.querySelector('#selection-box');
    this.zoomInd = this.wrap.querySelector('#zoom-indicator');
    this._resizeCanvas();
    new ResizeObserver(() => { this._resizeCanvas(); this._render(); }).observe(this.wrap);
    this.wrap.querySelector('#btn-zoom-in').onclick = () => this.setZoom(this.zoom * 1.2);
    this.wrap.querySelector('#btn-zoom-out').onclick = () => this.setZoom(this.zoom / 1.2);
    this.wrap.querySelector('#btn-zoom-reset').onclick = () => { this.zoom = 1; this.pan = { x: 0, y: 0 }; this._render(); };
  }

  _resizeCanvas() {
    const { width, height } = this.wrap.getBoundingClientRect();
    this.bgCanvas.width = width;
    this.bgCanvas.height = height;
    this.bgCanvas.style.width = width + 'px';
    this.bgCanvas.style.height = height + 'px';
  }

  _state() {
    return { nodes: JSON.parse(JSON.stringify(this.nodes)), edges: JSON.parse(JSON.stringify(this.edges)) };
  }

  _push() {
    this.history.push(this._state());
    this.onChange && this.onChange(this._state());
  }

  undo() {
    const s = this.history.undo();
    if (s) { this.nodes = s.nodes; this.edges = s.edges; this._render(); this.onChange && this.onChange(this._state()); }
  }
  redo() {
    const s = this.history.redo();
    if (s) { this.nodes = s.nodes; this.edges = s.edges; this._render(); this.onChange && this.onChange(this._state()); }
  }

  _clientToWorld(cx, cy) {
    const r = this.wrap.getBoundingClientRect();
    return {
      x: (cx - r.left - this.pan.x) / this.zoom,
      y: (cy - r.top - this.pan.y) / this.zoom
    };
  }

  setZoom(z) {
    this.zoom = Math.max(0.2, Math.min(3, z));
    this._render();
  }

  toggleGrid() {
    this.showGrid = !this.showGrid;
    this._render();
  }

  _bindEvents() {
    const w = this.wrap;
    w.addEventListener('wheel', e => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const r = w.getBoundingClientRect();
      const ox = e.clientX - r.left, oy = e.clientY - r.top;
      const newZ = Math.max(0.2, Math.min(3, this.zoom * factor));
      this.pan.x = ox - (ox - this.pan.x) * (newZ / this.zoom);
      this.pan.y = oy - (oy - this.pan.y) * (newZ / this.zoom);
      this.zoom = newZ;
      this._render();
    }, { passive: false });

    // Drop from sidebar
    w.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
    w.addEventListener('drop', e => {
      e.preventDefault();
      try {
        const d = JSON.parse(e.dataTransfer.getData('text/plain'));
        const pos = this._clientToWorld(e.clientX, e.clientY);
        this.addNode(d.type, d.label, pos.x - NODE_W / 2, pos.y - NODE_H / 2);
      } catch {}
    });

    // Pan / select box
    w.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      const target = e.target;
      // Only pan if clicking canvas BG / edges-svg / nodes-layer empty space
      if (target === this.bgCanvas || target === this.edgeSvg || target === this.nodesLayer || target === w) {
        if (e.shiftKey) {
          // selection box
          const r = w.getBoundingClientRect();
          this._selStart = { x: e.clientX - r.left, y: e.clientY - r.top };
          this._selBoxActive = true;
        } else {
          this._panning = true;
          this._panStart = { x: e.clientX - this.pan.x, y: e.clientY - this.pan.y };
          this.deselect();
        }
      }
    });

    window.addEventListener('mousemove', e => {
      if (this._panning) {
        this.pan.x = e.clientX - this._panStart.x;
        this.pan.y = e.clientY - this._panStart.y;
        this._render();
      }
      if (this._selBoxActive) {
        const r = this.wrap.getBoundingClientRect();
        const cx = e.clientX - r.left, cy = e.clientY - r.top;
        const x = Math.min(cx, this._selStart.x), y = Math.min(cy, this._selStart.y);
        const sw = Math.abs(cx - this._selStart.x), sh = Math.abs(cy - this._selStart.y);
        this.selBox.style.cssText = `display:block;left:${x}px;top:${y}px;width:${sw}px;height:${sh}px`;
        this._pendingSelBox = { x, y, w: sw, h: sh };
      }
      if (this._connectMode) {
        const r = this.wrap.getBoundingClientRect();
        this._connectMode.mx = e.clientX - r.left;
        this._connectMode.my = e.clientY - r.top;
        this._renderEdges();
      }
      if (this._dragging) {
        const { node, ox, oy } = this._dragging;
        const pos = this._clientToWorld(e.clientX, e.clientY);
        node.x = pos.x - ox;
        node.y = pos.y - oy;
        this._renderNodes();
        this._renderEdges();
      }
    });

    window.addEventListener('mouseup', e => {
      this._panning = false;
      if (this._dragging) { this._push(); this._dragging = null; }
      if (this._selBoxActive) {
        this._selBoxActive = false;
        this.selBox.style.display = 'none';
        // multi-select within box
        if (this._pendingSelBox) {
          const { x, y, w, h } = this._pendingSelBox;
          const wx1 = (x - this.pan.x) / this.zoom, wy1 = (y - this.pan.y) / this.zoom;
          const wx2 = wx1 + w / this.zoom, wy2 = wy1 + h / this.zoom;
          this.nodes.forEach(n => {
            if (rectsOverlap(wx1, wy1, wx2 - wx1, wy2 - wy1, n.x, n.y, NODE_W, NODE_H)) {
              // highlight - simplified: just select last
              this._selectItem(n.id, 'node');
            }
          });
          this._pendingSelBox = null;
        }
      }
      if (this._connectMode && e.button === 0) {
        // Cancelled connect
        this._connectMode = null;
        this._renderEdges();
      }
    });

    // Context menu
    w.addEventListener('contextmenu', e => {
      e.preventDefault();
    });

    // Keyboard
    window.addEventListener('keydown', e => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;
        if (this.selectedId) this.deleteSelected();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') { e.preventDefault(); this.redo(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') { e.preventDefault(); this.duplicateSelected(); }
      if (e.key === 'Escape') { this._connectMode = null; this._renderEdges(); }
    });
  }

  // ── Nodes ──────────────────────────────────────────────────────────
  addNode(type, label, x, y) {
    const node = { id: 'n-' + uid(), type, label, x, y, notes: '' };
    this.nodes.push(node);
    this._renderNodes();
    this._renderEdges();
    this._push();
    this._updateHint();
    return node;
  }

  _renderNodes() {
    this.nodesLayer.innerHTML = '';
    this.nodes.forEach(node => {
      const meta = COMPONENT_MAP[node.type] || { group: 'compute' };
      const gColor = getGroupColor(meta.group);
      const el = document.createElement('div');
      el.className = 'canvas-node' + (this.selectedId === node.id ? ' selected' : '');
      el.dataset.id = node.id;
      el.style.cssText = `left:${(node.x * this.zoom + this.pan.x)}px;top:${(node.y * this.zoom + this.pan.y)}px;width:${NODE_W * this.zoom}px;transform-origin:top left;`;

      el.innerHTML = `
        <div class="node-icon" style="background:${gColor.bg};color:${gColor.color};width:${32*this.zoom}px;height:${32*this.zoom}px;border-radius:${6*this.zoom}px">
          ${getIcon(node.type, 18 * this.zoom, 'currentColor')}
        </div>
        <div class="node-label" style="font-size:${10*this.zoom}px">${node.label}</div>
        <div class="node-ports">
          ${['top','bottom','left','right'].map(pos =>
            `<div class="node-port" data-pos="${pos}" data-nodeid="${node.id}" style="width:${10*this.zoom}px;height:${10*this.zoom}px"></div>`
          ).join('')}
        </div>
      `;

      // Node drag (move)
      el.addEventListener('mousedown', e => {
        if (e.target.classList.contains('node-port')) return;
        e.stopPropagation();
        this._selectItem(node.id, 'node');
        const worldPos = this._clientToWorld(e.clientX, e.clientY);
        this._dragging = { node, ox: worldPos.x - node.x, oy: worldPos.y - node.y };
      });

      // Node click select
      el.addEventListener('click', e => {
        if (e.target.classList.contains('node-port')) return;
        e.stopPropagation();
        this._selectItem(node.id, 'node');
      });

      // Double-click: rename inline
      el.addEventListener('dblclick', e => {
        if (e.target.classList.contains('node-port')) return;
        e.stopPropagation();
        this._inlineRename(node, el);
      });

      // Port: start connection
      el.querySelectorAll('.node-port').forEach(port => {
        port.addEventListener('mousedown', e => {
          e.stopPropagation();
          const pos = port.dataset.pos;
          this._connectMode = { fromId: node.id, fromPos: pos, mx: 0, my: 0 };
        });
        port.addEventListener('mouseup', e => {
          e.stopPropagation();
          if (this._connectMode && this._connectMode.fromId !== node.id) {
            this._addEdge(this._connectMode.fromId, node.id);
            this._connectMode = null;
          }
        });
      });

      this.nodesLayer.appendChild(el);
    });
  }

  _inlineRename(node, el) {
    const labelEl = el.querySelector('.node-label');
    const rect = labelEl.getBoundingClientRect();
    const wrapRect = this.wrap.getBoundingClientRect();
    const input = document.createElement('input');
    input.className = 'inline-editor';
    input.value = node.label;
    input.style.cssText = `left:${rect.left - wrapRect.left - 4}px;top:${rect.top - wrapRect.top - 2}px;width:${Math.max(80, NODE_W * this.zoom)}px;font-size:${10 * this.zoom}px`;
    this.wrap.appendChild(input);
    input.focus(); input.select();
    const finish = () => {
      const v = input.value.trim();
      if (v) { node.label = v; this._push(); }
      input.remove();
      this._renderNodes();
    };
    input.addEventListener('blur', finish);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') finish(); if (e.key === 'Escape') input.remove(); });
  }

  _addEdge(fromId, toId, label = '', style = 'solid', bidirectional = false) {
    if (fromId === toId) return;
    const exists = this.edges.find(e => e.from === fromId && e.to === toId);
    if (exists) return;
    const edge = { id: 'e-' + uid(), from: fromId, to: toId, label, style, bidirectional };
    this.edges.push(edge);
    this._renderEdges();
    this._push();
  }

  // ── Edges ──────────────────────────────────────────────────────────
  _renderEdges() {
    this.edgeSvg.innerHTML = '';
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');

    // Arrowhead marker
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    marker.setAttribute('id', 'arrow'); marker.setAttribute('markerWidth', '8'); marker.setAttribute('markerHeight', '8');
    marker.setAttribute('refX', '6'); marker.setAttribute('refY', '3'); marker.setAttribute('orient', 'auto');
    const arrowPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    arrowPath.setAttribute('d', 'M0,0 L0,6 L8,3 z'); arrowPath.setAttribute('fill', '#3b82f6');
    marker.appendChild(arrowPath); defs.appendChild(marker);

    const markerBi = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    markerBi.setAttribute('id', 'arrow-bi'); markerBi.setAttribute('markerWidth', '8'); markerBi.setAttribute('markerHeight', '8');
    markerBi.setAttribute('refX', '2'); markerBi.setAttribute('refY', '3'); markerBi.setAttribute('orient', 'auto-start-reverse');
    const arrowPathBi = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    arrowPathBi.setAttribute('d', 'M0,0 L0,6 L8,3 z'); arrowPathBi.setAttribute('fill', '#3b82f6');
    markerBi.appendChild(arrowPathBi); defs.appendChild(markerBi);

    this.edgeSvg.appendChild(defs);

    this.edges.forEach(edge => {
      const fromNode = this.nodes.find(n => n.id === edge.from);
      const toNode = this.nodes.find(n => n.id === edge.to);
      if (!fromNode || !toNode) return;

      const { from: fp, to: tp } = getBestPortPair(fromNode, toNode, NODE_W, NODE_H);
      const fx = fp.x * this.zoom + this.pan.x, fy = fp.y * this.zoom + this.pan.y;
      const tx = tp.x * this.zoom + this.pan.x, ty = tp.y * this.zoom + this.pan.y;
      const { path } = getBezierPath(fx, fy, tx, ty);
      const mid = getBezierMidpoint(fx, fy, tx, ty);
      const isSelected = this.selectedId === edge.id;

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');

      // Hit area
      const hit = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      hit.setAttribute('d', path); hit.setAttribute('class', 'edge-path-hit');
      hit.addEventListener('click', e => { e.stopPropagation(); this._selectItem(edge.id, 'edge'); });
      g.appendChild(hit);

      // Main path
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', path);
      p.setAttribute('class', `edge-path${edge.style === 'dashed' ? ' dashed' : ''}${isSelected ? ' selected' : ''}`);
      p.setAttribute('marker-end', 'url(#arrow)');
      if (edge.bidirectional) p.setAttribute('marker-start', 'url(#arrow-bi)');
      g.appendChild(p);

      // Animated flow
      const anim = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      anim.setAttribute('d', path); anim.setAttribute('class', 'edge-animated');
      g.appendChild(anim);

      // Label
      if (edge.label) {
        const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        const tw = edge.label.length * 6.5 + 10;
        bg.setAttribute('x', mid.x - tw/2); bg.setAttribute('y', mid.y - 9);
        bg.setAttribute('width', tw); bg.setAttribute('height', 16); bg.setAttribute('rx', '4');
        bg.setAttribute('fill', 'var(--surface)'); bg.setAttribute('stroke', 'var(--border)'); bg.setAttribute('stroke-width', '1');
        g.appendChild(bg);
        const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        txt.setAttribute('x', mid.x); txt.setAttribute('y', mid.y + 1);
        txt.setAttribute('class', 'edge-label-text');
        txt.textContent = edge.label;
        g.appendChild(txt);
      }

      // Double-click to edit label
      g.addEventListener('dblclick', e => {
        e.stopPropagation();
        const r = this.wrap.getBoundingClientRect();
        const input = document.createElement('input');
        input.className = 'inline-editor';
        input.value = edge.label || '';
        input.placeholder = 'Add label...';
        input.style.cssText = `left:${mid.x - 50}px;top:${mid.y - 12}px;width:110px`;
        this.wrap.appendChild(input);
        input.focus(); input.select();
        const finish = () => { edge.label = input.value; input.remove(); this._renderEdges(); this._push(); };
        input.addEventListener('blur', finish);
        input.addEventListener('keydown', e2 => { if (e2.key === 'Enter') finish(); if (e2.key === 'Escape') input.remove(); });
      });

      this.edgeSvg.appendChild(g);
    });

    // Live connect preview
    if (this._connectMode) {
      const from = this.nodes.find(n => n.id === this._connectMode.fromId);
      if (from) {
        const { from: fp } = getBestPortPair(from, { x: (this._connectMode.mx - this.pan.x) / this.zoom - NODE_W/2, y: (this._connectMode.my - this.pan.y) / this.zoom - NODE_H/2 }, NODE_W, NODE_H);
        const fx = fp.x * this.zoom + this.pan.x, fy = fp.y * this.zoom + this.pan.y;
        const { path } = getBezierPath(fx, fy, this._connectMode.mx, this._connectMode.my);
        const prev = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        prev.setAttribute('d', path); prev.setAttribute('stroke', '#60a5fa'); prev.setAttribute('stroke-width', '1.8');
        prev.setAttribute('fill', 'none'); prev.setAttribute('stroke-dasharray', '6 4'); prev.setAttribute('opacity', '0.7');
        this.edgeSvg.appendChild(prev);
      }
    }
  }

  // ── Grid ───────────────────────────────────────────────────────────
  _renderGrid() {
    const ctx = this.bgCtx, w = this.bgCanvas.width, h = this.bgCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f1117';
    ctx.fillRect(0, 0, w, h);
    if (!this.showGrid) return;
    const spacing = 28 * this.zoom;
    const ox = ((this.pan.x % spacing) + spacing) % spacing;
    const oy = ((this.pan.y % spacing) + spacing) % spacing;
    ctx.fillStyle = '#1e2130';
    for (let x = ox; x < w; x += spacing)
      for (let y = oy; y < h; y += spacing)
        ctx.fillRect(x - 1, y - 1, 2, 2);
  }

  _render() {
    this._renderGrid();
    this._renderNodes();
    this._renderEdges();
    this.zoomInd.textContent = Math.round(this.zoom * 100) + '%';
    this._updateHint();
  }

  _updateHint() {
    this.hint.classList.toggle('hidden', this.nodes.length > 0);
  }

  _selectItem(id, type) {
    this.selectedId = id; this.selectedType = type;
    this._renderNodes(); this._renderEdges();
    const item = type === 'node' ? this.nodes.find(n => n.id === id) : this.edges.find(e => e.id === id);
    this.onSelect && this.onSelect(item, type);
  }

  deselect() {
    this.selectedId = null; this.selectedType = null;
    this._renderNodes(); this._renderEdges();
    this.onSelect && this.onSelect(null, null);
  }

  deleteSelected() {
    if (!this.selectedId) return;
    if (this.selectedType === 'node') {
      this.nodes = this.nodes.filter(n => n.id !== this.selectedId);
      this.edges = this.edges.filter(e => e.from !== this.selectedId && e.to !== this.selectedId);
    } else {
      this.edges = this.edges.filter(e => e.id !== this.selectedId);
    }
    this.deselect(); this._push();
  }

  duplicateSelected() {
    if (!this.selectedId || this.selectedType !== 'node') return;
    const node = this.nodes.find(n => n.id === this.selectedId);
    if (!node) return;
    this.addNode(node.type, node.label, node.x + 20, node.y + 20);
  }

  updateItem(type, id, updates) {
    if (type === 'node') {
      const node = this.nodes.find(n => n.id === id);
      if (node) { Object.assign(node, updates); this._renderNodes(); this._push(); }
    } else {
      const edge = this.edges.find(e => e.id === id);
      if (edge) { Object.assign(edge, updates); this._renderEdges(); this._push(); }
    }
  }

  deleteItem(type, id) {
    if (type === 'node') {
      this.nodes = this.nodes.filter(n => n.id !== id);
      this.edges = this.edges.filter(e => e.from !== id && e.to !== id);
    } else {
      this.edges = this.edges.filter(e => e.id !== id);
    }
    this.deselect(); this._push();
  }

  loadData(data) {
    this.nodes = data.nodes || []; this.edges = data.edges || [];
    this.history.clear(); this.history.push(this._state());
    this._render();
  }

  getData() { return this._state(); }

  exportPNG() {
    const cvs = document.createElement('canvas');
    const { width, height } = this.wrap.getBoundingClientRect();
    cvs.width = width; cvs.height = height;
    const ctx = cvs.getContext('2d');
    ctx.fillStyle = '#0f1117'; ctx.fillRect(0, 0, width, height);
    return cvs.toDataURL('image/png');
  }
}
