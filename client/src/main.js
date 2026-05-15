import './style.css';
import { Sidebar } from './components/Sidebar.js';
import { PropertiesPanel } from './components/PropertiesPanel.js';
import { DiagramList } from './components/DiagramList.js';
import { CanvasEngine } from './canvas/CanvasEngine.js';
import { showToast } from './components/Toast.js';
import { api } from './services/api.js';

// ── App State ──────────────────────────────────────────────────────
let currentDiagramId = null;
let currentDiagramName = 'Untitled Diagram';
let canvas = null;

// ── Build HTML Shell ───────────────────────────────────────────────
document.querySelector('#app').innerHTML = `
  <div id="toolbar">
    <div class="toolbar-brand">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
      SysFlow
    </div>
    <div class="toolbar-divider"></div>
    <button id="btn-new" class="btn btn-ghost">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
      New
    </button>
    <button id="btn-open" class="btn btn-ghost">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
      Open
    </button>
    <button id="btn-save" class="btn btn-primary">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
      Save
    </button>
    <div class="toolbar-divider"></div>
    <button id="btn-undo" class="btn btn-ghost btn-icon" title="Undo (Ctrl+Z)">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>
    </button>
    <button id="btn-redo" class="btn btn-ghost btn-icon" title="Redo (Ctrl+Y)">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/></svg>
    </button>
    <div class="toolbar-divider"></div>
    <button id="btn-grid" class="btn btn-ghost btn-icon btn-active" title="Toggle Grid">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>
    </button>
    <div class="toolbar-divider"></div>
    <span id="diagram-name-display" style="font-size:13px;color:var(--text-secondary);cursor:pointer;padding:4px 6px;border-radius:5px" title="Click to rename"></span>
    <div class="toolbar-right">
      <button id="btn-export-png" class="btn btn-ghost">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Export PNG
      </button>
      <button id="btn-export-json" class="btn btn-ghost">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        JSON
      </button>
    </div>
  </div>
  <div id="main">
    <div id="sidebar"></div>
    <div id="canvas-wrap"></div>
    <div id="props-panel" class="hidden"></div>
  </div>
`;

// ── Init Components ────────────────────────────────────────────────
const diagramList = new DiagramList(d => {
  canvas.loadData(d.data_json);
  currentDiagramId = d.id;
  currentDiagramName = d.name;
  updateNameDisplay();
  showToast(`Opened: ${d.name}`, 'success');
});

const propsPanel = new PropertiesPanel(
  document.querySelector('#props-panel'),
  (type, id, updates) => { canvas && canvas.updateItem(type, id, updates); },
  (type, id) => { canvas && canvas.deleteItem(type, id); }
);

canvas = new CanvasEngine(
  document.querySelector('#canvas-wrap'),
  (item, type) => {
    if (item) { propsPanel.show(item, type); document.querySelector('#props-panel').classList.remove('hidden'); }
    else { propsPanel.hide(); }
  },
  () => {} // onChange — autosave could go here
);

new Sidebar(document.querySelector('#sidebar'), null);

// ── Toolbar Actions ────────────────────────────────────────────────
function updateNameDisplay() {
  document.querySelector('#diagram-name-display').textContent = currentDiagramName;
}
updateNameDisplay();

document.querySelector('#diagram-name-display').addEventListener('click', () => {
  const name = prompt('Rename diagram:', currentDiagramName);
  if (name && name.trim()) { currentDiagramName = name.trim(); updateNameDisplay(); }
});

document.querySelector('#btn-new').addEventListener('click', () => {
  if (!confirm('Start a new diagram? Unsaved changes will be lost.')) return;
  canvas.loadData({ nodes: [], edges: [] });
  currentDiagramId = null;
  currentDiagramName = 'Untitled Diagram';
  updateNameDisplay();
  propsPanel.hide();
  showToast('New diagram created', 'info');
});

document.querySelector('#btn-open').addEventListener('click', () => diagramList.show());

document.querySelector('#btn-save').addEventListener('click', async () => {
  const data = canvas.getData();
  try {
    if (currentDiagramId) {
      await api.updateDiagram(currentDiagramId, currentDiagramName, data);
    } else {
      const res = await api.createDiagram(currentDiagramName, data);
      currentDiagramId = res.id;
    }
    showToast('Diagram saved', 'success');
  } catch {
    showToast('Save failed — is the server running?', 'error');
  }
});

document.querySelector('#btn-undo').addEventListener('click', () => canvas.undo());
document.querySelector('#btn-redo').addEventListener('click', () => canvas.redo());

let gridOn = true;
document.querySelector('#btn-grid').addEventListener('click', e => {
  gridOn = !gridOn;
  canvas.toggleGrid();
  e.currentTarget.classList.toggle('btn-active', gridOn);
});

document.querySelector('#btn-export-png').addEventListener('click', () => {
  const url = canvas.exportPNG();
  const a = document.createElement('a');
  a.href = url; a.download = `${currentDiagramName}.png`; a.click();
  showToast('PNG exported', 'success');
});

document.querySelector('#btn-export-json').addEventListener('click', () => {
  const data = JSON.stringify({ name: currentDiagramName, ...canvas.getData() }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `${currentDiagramName}.json`; a.click();
  showToast('JSON exported', 'success');
});

// Ctrl+S
window.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    document.querySelector('#btn-save').click();
  }
});
