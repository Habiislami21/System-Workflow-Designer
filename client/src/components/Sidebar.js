import { COMPONENT_GROUPS } from '../data/componentTypes.js';
import { getIcon, getGroupColor } from '../data/icons.js';

// Group header icons (simple SVG)
const GROUP_ICONS = {
  compute: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>`,
  data:    `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3"/></svg>`,
  network: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  storage: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>`,
  external:`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
  security:`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
};

const CHEVRON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;

export class Sidebar {
  constructor(container, onDragStart) {
    this.container = container;
    this.onDragStart = onDragStart;
    this.searchQuery = '';
    this.render();
  }

  render() {
    this.container.innerHTML = `
      <div class="sidebar-header">Components</div>
      <div class="sidebar-search">
        <input type="text" id="comp-search" placeholder="Search components..." autocomplete="off" />
      </div>
      <div class="sidebar-content" id="sidebar-groups"></div>
    `;
    this.groupsEl = this.container.querySelector('#sidebar-groups');
    this.searchEl = this.container.querySelector('#comp-search');
    this.searchEl.addEventListener('input', e => {
      this.searchQuery = e.target.value.toLowerCase();
      this.renderGroups();
    });
    this.renderGroups();
  }

  renderGroups() {
    const q = this.searchQuery;
    this.groupsEl.innerHTML = '';

    COMPONENT_GROUPS.forEach(group => {
      const filtered = q
        ? group.items.filter(i => i.label.toLowerCase().includes(q) || group.label.toLowerCase().includes(q))
        : group.items;
      if (!filtered.length) return;

      const groupEl = document.createElement('div');
      groupEl.className = 'comp-group';
      groupEl.dataset.groupId = group.id;

      const header = document.createElement('div');
      header.className = 'comp-group-header';
      const gColor = getGroupColor(group.id);
      header.innerHTML = `
        <span style="color:${gColor.color}">${GROUP_ICONS[group.id] || ''}</span>
        <span>${group.label}</span>
        <span class="comp-group-toggle">${CHEVRON}</span>
      `;
      header.addEventListener('click', () => {
        groupEl.classList.toggle('collapsed');
      });

      const items = document.createElement('div');
      items.className = 'comp-group-items';

      filtered.forEach(item => {
        const gColor = getGroupColor(group.id);
        const el = document.createElement('div');
        el.className = 'comp-item';
        el.draggable = true;
        el.dataset.type = item.type;
        el.dataset.label = item.label;
        el.dataset.group = group.id;
        el.innerHTML = `
          <div class="comp-item-icon" style="background:${gColor.bg};color:${gColor.color}">
            ${getIcon(item.type, 16, 'currentColor')}
          </div>
          <span>${item.label}</span>
        `;
        el.addEventListener('dragstart', e => {
          e.dataTransfer.effectAllowed = 'copy';
          e.dataTransfer.setData('text/plain', JSON.stringify({
            type: item.type, label: item.label, group: group.id
          }));
          this.onDragStart && this.onDragStart(item.type, item.label, group.id);
        });
        items.appendChild(el);
      });

      groupEl.appendChild(header);
      groupEl.appendChild(items);
      this.groupsEl.appendChild(groupEl);
    });
  }
}
