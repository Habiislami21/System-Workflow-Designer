const express = require('express');
const router = express.Router();
const { getDb, saveDb } = require('../db');

// GET /api/diagrams - list all
router.get('/', async (req, res) => {
  try {
    const db = await getDb();
    const result = db.exec('SELECT id, name, updated_at FROM diagrams ORDER BY updated_at DESC');
    const rows = result.length > 0
      ? result[0].values.map(row => ({
          id: row[0],
          name: row[1],
          updated_at: row[2]
        }))
      : [];
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/diagrams/:id - get one
router.get('/:id', async (req, res) => {
  try {
    const db = await getDb();
    const result = db.exec(`SELECT id, name, data_json, created_at, updated_at FROM diagrams WHERE id = ${parseInt(req.params.id)}`);
    if (!result.length || !result[0].values.length) {
      return res.status(404).json({ error: 'Diagram not found' });
    }
    const row = result[0].values[0];
    res.json({
      id: row[0],
      name: row[1],
      data_json: JSON.parse(row[2]),
      created_at: row[3],
      updated_at: row[4]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/diagrams - create
router.post('/', async (req, res) => {
  try {
    const db = await getDb();
    const name = req.body.name || 'Untitled Diagram';
    const data = JSON.stringify(req.body.data || { nodes: [], edges: [] });
    db.run(
      `INSERT INTO diagrams (name, data_json) VALUES (?, ?)`,
      [name, data]
    );
    const idResult = db.exec('SELECT last_insert_rowid()');
    const id = idResult[0].values[0][0];
    saveDb();
    res.status(201).json({ id, name, message: 'Diagram created' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/diagrams/:id - update
router.put('/:id', async (req, res) => {
  try {
    const db = await getDb();
    const id = parseInt(req.params.id);
    const name = req.body.name || 'Untitled Diagram';
    const data = JSON.stringify(req.body.data || { nodes: [], edges: [] });
    db.run(
      `UPDATE diagrams SET name = ?, data_json = ?, updated_at = datetime('now') WHERE id = ?`,
      [name, data, id]
    );
    saveDb();
    res.json({ id, name, message: 'Diagram updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/diagrams/:id
router.delete('/:id', async (req, res) => {
  try {
    const db = await getDb();
    db.run(`DELETE FROM diagrams WHERE id = ?`, [parseInt(req.params.id)]);
    saveDb();
    res.json({ message: 'Diagram deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
