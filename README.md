# SysFlow — System Workflow Designer

SysFlow is a professional, browser-based system architecture diagram tool. Inspired by Excalidraw, it is specifically designed for infrastructure and system design, allowing users to easily visualize complex system workflows with a premium dark-mode aesthetic.

![SysFlow Preview](C:\Users\user\.gemini\antigravity\brain\88b565b2-8083-4ae3-82c3-8a136cd1d40d\sysflow_homepage_1778805517611.png)

## 🚀 Features

- **Component Library**: Specialized system components grouped by category (Compute, Data, Network, Storage, External, and Security).
- **Interactive Canvas**: Infinite panning and zooming with a toggleable dot grid.
- **Drag-and-Drop**: Seamlessly drag components from the sidebar directly onto the canvas.
- **Smart Connections**: 
    - Draw animated, curved (Bezier) arrows between nodes.
    - Customizable arrow labels, styles (solid/dashed), and directions (one-way/bidirectional).
    - "Flowing dashes" animation to represent data flow.
- **Properties Panel**: Dedicated sidebar to edit node labels, types, and arrow properties.
- **Persistence**: Save and load diagrams to a local SQLite database.
- **Undo/Redo**: Full history support for all canvas actions.
- **Export**: Export your diagrams as high-quality PNG images or as raw JSON data.

## 🛠️ Tech Stack

### Frontend
- **Vanilla JavaScript**: High-performance canvas and UI logic.
- **TailwindCSS**: Modern, flexible styling with a custom dark-mode theme.
- **Vite**: Ultra-fast build tool and dev server.

### Backend
- **Node.js & Express**: Robust REST API for diagram management.
- **SQLite (sql.js)**: Server-side data persistence using WebAssembly (no native build tools required).

## 📦 Installation & Setup

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd Project_Workflow
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development servers**:
   This will run both the Express backend (port 3001) and the Vite frontend (port 5173).
   ```bash
   npm run dev
   ```

## 🎮 Usage

- **Add Component**: Drag an item from the left sidebar onto the canvas.
- **Move Node**: Click and drag any node on the canvas.
- **Connect Nodes**: Hover over a node to see connection ports (blue dots). Click and drag from a port to another node.
- **Edit Item**: Click a node or an arrow to open its properties in the right sidebar.
- **Inline Rename**: Double-click a node label or an arrow path to edit the text directly.
- **Pan/Zoom**: Use the scroll wheel to zoom. Click and drag the background to pan.
- **Shortcuts**:
    - `Delete` / `Backspace`: Remove selected item.
    - `Ctrl + Z`: Undo.
    - `Ctrl + Y`: Redo.
    - `Ctrl + S`: Save current diagram.
    - `Ctrl + D`: Duplicate selected node.

## 📂 Project Structure

```text
Project_Workflow/
├── client/                 # Frontend (Vite)
│   ├── src/
│   │   ├── canvas/         # Core rendering logic
│   │   ├── components/     # UI Components (Sidebar, Panels, etc.)
│   │   ├── data/           # Component & Icon definitions
│   │   ├── services/       # API integration
│   │   └── utils/          # Geometry & History helpers
│   └── index.html
├── server/                 # Backend (Node.js)
│   ├── routes/             # API Endpoints
│   ├── db.js               # SQLite connection
│   └── index.js            # Express entry point
├── package.json
└── README.md
```

## 📝 License

This project is open-source and available under the [MIT License](LICENSE).
