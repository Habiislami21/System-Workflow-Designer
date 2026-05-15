const BASE = '/api';

export const api = {
  async listDiagrams() {
    const r = await fetch(`${BASE}/diagrams`);
    return r.json();
  },
  async getDiagram(id) {
    const r = await fetch(`${BASE}/diagrams/${id}`);
    return r.json();
  },
  async createDiagram(name, data) {
    const r = await fetch(`${BASE}/diagrams`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, data })
    });
    return r.json();
  },
  async updateDiagram(id, name, data) {
    const r = await fetch(`${BASE}/diagrams/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, data })
    });
    return r.json();
  },
  async deleteDiagram(id) {
    const r = await fetch(`${BASE}/diagrams/${id}`, { method: 'DELETE' });
    return r.json();
  }
};
