import { getIcon, getGroupColor } from '../data/icons.js';
import { COMPONENT_MAP, COMPONENT_GROUPS } from '../data/componentTypes.js';

const CLOSE_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

export class PropertiesPanel {
  constructor(container, onUpdate, onDelete) {
    this.container = container;
    this.onUpdate = onUpdate;
    this.onDelete = onDelete;
    this.selected = null;
    this.render();
  }

  render() {
    this.container.innerHTML = `
      <div class="props-header">
        <span>Properties</span>
        <button id="props-close" class="btn btn-ghost btn-icon">${CLOSE_ICON}</button>
      </div>
      <div id="props-body" class="props-body">
        <div class="props-empty">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <p>Select a node or<br/>arrow to edit</p>
        </div>
      </div>
    `;
    this.bodyEl = this.container.querySelector('#props-body');
    this.container.querySelector('#props-close').addEventListener('click', () => {
      this.container.classList.add('hidden');
    });
  }

  show(item, type) {
    this.selected = { item, type };
    this.container.classList.remove('hidden');
    if (type === 'node') this._renderNode(item);
    else if (type === 'edge') this._renderEdge(item);
  }

  hide() {
    this.selected = null;
    this.render();
    this.container.classList.add('hidden');
  }

  _renderNode(node) {
    const meta = COMPONENT_MAP[node.type] || { label: node.type, group: 'compute' };
    const gColor = getGroupColor(meta.group);
    const typeOptions = COMPONENT_GROUPS.flatMap(g =>
      g.items.map(i => `<option value="${i.type}" ${i.type === node.type ? 'selected' : ''}>${g.label} — ${i.label}</option>`)
    ).join('');

    this.bodyEl.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;padding:4px 0 10px">
        <div class="node-icon" style="background:${gColor.bg};color:${gColor.color};width:40px;height:40px;border-radius:8px;display:flex;align-items:center;justify-content:center">
          ${getIcon(node.type, 22, 'currentColor')}
        </div>
        <div>
          <div style="font-size:13px;font-weight:600;color:var(--text-primary)">${node.label}</div>
          <div style="font-size:11px;color:var(--text-muted)">${meta.group}</div>
        </div>
      </div>

      <div class="prop-field">
        <label class="prop-label">Label</label>
        <input class="prop-input" id="prop-label" type="text" value="${node.label}" />
      </div>

      <div class="prop-field">
        <label class="prop-label">Component Type</label>
        <select class="prop-select" id="prop-type">${typeOptions}</select>
      </div>

      <div class="prop-field">
        <label class="prop-label">Notes</label>
        <textarea class="prop-textarea" id="prop-notes" placeholder="Add description...">${node.notes || ''}</textarea>
      </div>

      <div style="padding-top:4px">
        <button id="prop-delete" class="btn btn-danger" style="width:100%;justify-content:center">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
          Delete Node
        </button>
      </div>
    `;

    const save = () => {
      const updates = {
        label: this.bodyEl.querySelector('#prop-label').value.trim() || node.label,
        type: this.bodyEl.querySelector('#prop-type').value,
        notes: this.bodyEl.querySelector('#prop-notes').value
      };
      this.onUpdate && this.onUpdate('node', node.id, updates);
      const newMeta = COMPONENT_MAP[updates.type] || meta;
      const newColor = getGroupColor(newMeta.group);
      this.bodyEl.querySelector('.node-icon').style.background = newColor.bg;
      this.bodyEl.querySelector('.node-icon').style.color = newColor.color;
      this.bodyEl.querySelector('.node-icon').innerHTML = getIcon(updates.type, 22, 'currentColor');
    };

    this.bodyEl.querySelector('#prop-label').addEventListener('change', save);
    this.bodyEl.querySelector('#prop-type').addEventListener('change', save);
    this.bodyEl.querySelector('#prop-notes').addEventListener('change', save);
    this.bodyEl.querySelector('#prop-delete').addEventListener('click', () => {
      this.onDelete && this.onDelete('node', node.id);
      this.hide();
    });
  }

  _renderEdge(edge) {
    this.bodyEl.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;padding:4px 0 10px">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
        <span style="font-size:13px;font-weight:600;color:var(--text-primary)">Connection</span>
      </div>

      <div class="prop-field">
        <label class="prop-label">Label</label>
        <input class="prop-input" id="edge-label" type="text" value="${edge.label || ''}" placeholder="e.g. HTTPS, TCP:5432" />
      </div>

      <div class="prop-field">
        <label class="prop-label">Style</label>
        <select class="prop-select" id="edge-style">
          <option value="solid" ${edge.style === 'solid' ? 'selected' : ''}>Solid</option>
          <option value="dashed" ${edge.style === 'dashed' ? 'selected' : ''}>Dashed</option>
        </select>
      </div>

      <div class="prop-field">
        <label class="prop-label">Direction</label>
        <button id="edge-bidir" class="prop-toggle ${edge.bidirectional ? 'active' : ''}">
          <span>Bidirectional</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 16V4m0 0L3 8m4-4 4 4"/><path d="M17 8v12m0 0 4-4m-4 4-4-4"/></svg>
        </button>
      </div>

      <div style="padding-top:4px">
        <button id="edge-delete" class="btn btn-danger" style="width:100%;justify-content:center">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          Delete Arrow
        </button>
      </div>
    `;

    const save = () => {
      const updates = {
        label: this.bodyEl.querySelector('#edge-label').value,
        style: this.bodyEl.querySelector('#edge-style').value,
        bidirectional: edge.bidirectional
      };
      this.onUpdate && this.onUpdate('edge', edge.id, updates);
    };

    const bidirBtn = this.bodyEl.querySelector('#edge-bidir');
    bidirBtn.addEventListener('click', () => {
      edge.bidirectional = !edge.bidirectional;
      bidirBtn.classList.toggle('active', edge.bidirectional);
      save();
    });

    this.bodyEl.querySelector('#edge-label').addEventListener('change', save);
    this.bodyEl.querySelector('#edge-style').addEventListener('change', save);
    this.bodyEl.querySelector('#edge-delete').addEventListener('click', () => {
      this.onDelete && this.onDelete('edge', edge.id);
      this.hide();
    });
  }
}
