import { api } from '../services/api.js';
import { showToast } from './Toast.js';

export class DiagramList {
  constructor(onLoad) {
    this.onLoad = onLoad;
    this._buildModal();
  }

  _buildModal() {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop hidden';
    this.backdrop.id = 'diagram-list-modal';
    this.backdrop.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <span>Open Diagram</span>
          <button id="dlm-close" class="btn btn-ghost btn-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <div id="dlm-list" class="diagram-list">
            <p style="color:var(--text-muted);font-size:12px;text-align:center;padding:20px">Loading...</p>
          </div>
        </div>
        <div class="modal-footer">
          <button id="dlm-cancel" class="btn btn-ghost">Cancel</button>
        </div>
      </div>
    `;
    document.body.appendChild(this.backdrop);
    this.backdrop.querySelector('#dlm-close').addEventListener('click', () => this.hide());
    this.backdrop.querySelector('#dlm-cancel').addEventListener('click', () => this.hide());
    this.backdrop.addEventListener('click', e => { if (e.target === this.backdrop) this.hide(); });
  }

  async show() {
    this.backdrop.classList.remove('hidden');
    const listEl = this.backdrop.querySelector('#dlm-list');
    listEl.innerHTML = `<p style="color:var(--text-muted);font-size:12px;text-align:center;padding:20px">Loading...</p>`;
    try {
      const diagrams = await api.listDiagrams();
      if (!diagrams.length) {
        listEl.innerHTML = `<p style="color:var(--text-muted);font-size:12px;text-align:center;padding:20px">No saved diagrams yet.</p>`;
        return;
      }
      listEl.innerHTML = '';
      diagrams.forEach(d => {
        const item = document.createElement('div');
        item.className = 'diagram-item';
        item.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          <div class="diagram-item-info">
            <div class="diagram-item-name">${d.name}</div>
            <div class="diagram-item-date">${new Date(d.updated_at).toLocaleString()}</div>
          </div>
          <button class="btn btn-ghost btn-icon dlm-delete" data-id="${d.id}" title="Delete">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        `;
        item.querySelector('.dlm-delete').addEventListener('click', async e => {
          e.stopPropagation();
          if (!confirm(`Delete "${d.name}"?`)) return;
          await api.deleteDiagram(d.id);
          item.remove();
          showToast('Diagram deleted', 'info');
        });
        item.addEventListener('click', async () => {
          const full = await api.getDiagram(d.id);
          this.onLoad && this.onLoad(full);
          this.hide();
        });
        listEl.appendChild(item);
      });
    } catch {
      listEl.innerHTML = `<p style="color:var(--danger);font-size:12px;text-align:center;padding:20px">Failed to load diagrams. Is the server running?</p>`;
    }
  }

  hide() { this.backdrop.classList.add('hidden'); }
}
