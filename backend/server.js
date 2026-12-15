require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve the Phase 1 site from ../frontend
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// API routes are added in J5. Stub check so we know the API is reachable.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: mongoose.connection.name });
});

async function start() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB:', mongoose.connection.name);
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

start();