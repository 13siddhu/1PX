const express = require('express');
const db = require('../db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

router.post('/', (req, res) => {
  const { recipient_email, message, deliver_at } = req.body;

  if (!recipient_email || !message || !deliver_at) {
    return res.status(400).json({ error: 'recipient_email, message, and deliver_at are required' });
  }

  if (message.length > 500) {
    return res.status(400).json({ error: 'Message max length is 500 characters' });
  }

  const deliverAtDate = new Date(deliver_at);
  if (isNaN(deliverAtDate.getTime())) {
    return res.status(400).json({ error: 'Invalid deliver_at date format' });
  }

  if (deliverAtDate <= new Date()) {
    return res.status(400).json({ error: 'deliver_at must be in the future' });
  }

  // Store deliver_at as ISO string in UTC
  db.run(
    'INSERT INTO messages (user_id, recipient_email, message, deliver_at, status) VALUES (?, ?, ?, ?, ?)',
    [req.user.userId, recipient_email, message, deliverAtDate.toISOString(), 'pending'],
    function (err) {
      if (err) return res.status(500).json({ error: 'Database error' });
      res.status(201).json({ message: 'Message scheduled successfully', messageId: this.lastID });
    }
  );
});

router.get('/', (req, res) => {
  db.all(
    'SELECT id, recipient_email, message, deliver_at, status, created_at, delivered_at FROM messages WHERE user_id = ? ORDER BY deliver_at ASC',
    [req.user.userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      res.json(rows);
    }
  );
});

module.exports = router;
