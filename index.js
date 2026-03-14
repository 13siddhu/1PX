require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const startWorker = require('./worker');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/auth', authRoutes);
app.use('/messages', messageRoutes);

const path = require('path');

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));


// Start background worker
startWorker();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
