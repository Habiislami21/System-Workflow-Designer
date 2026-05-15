const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// API Routes
const diagramsRouter = require('./routes/diagrams');
app.use('/api/diagrams', diagramsRouter);

// Serve static client build in production
app.use(express.static(path.join(__dirname, '../client/dist')));
app.get('*', (req, res) => {
  const indexPath = path.join(__dirname, '../client/dist/index.html');
  if (require('fs').existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.json({ status: 'SysFlow API running', dev: 'Run npm run dev:client for frontend' });
  }
});

app.listen(PORT, () => {
  console.log(`✓ SysFlow server running at http://localhost:${PORT}`);
});
