-- SQLite schema for SysFlow
CREATE TABLE IF NOT EXISTS diagrams (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL DEFAULT 'Untitled Diagram',
    data_json   TEXT NOT NULL DEFAULT '{"nodes":[],"edges":[]}',
    created_at  TEXT DEFAULT (datetime('now')),
    updated_at  TEXT DEFAULT (datetime('now'))
);
