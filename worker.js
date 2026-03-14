const fs = require('fs');
const path = require('path');
const db = require('./db');

const logFilePath = path.resolve(__dirname, 'delivery.log');

const deliverMessages = () => {
  const now = new Date().toISOString();

  // Find all pending messages where deliver_at is in the past or exactly now
  db.all(
    "SELECT id, recipient_email, message, deliver_at FROM messages WHERE status = 'pending' AND deliver_at <= ?",
    [now],
    (err, rows) => {
      if (err) {
        console.error('Error fetching pending messages for delivery', err);
        return;
      }

      for (const msg of rows) {
        const deliveredAt = new Date().toISOString();
        
        // Update status to delivered
        db.run(
          "UPDATE messages SET status = 'delivered', delivered_at = ? WHERE id = ?",
          [deliveredAt, msg.id],
          (updateErr) => {
            if (updateErr) {
              console.error(`Error updating message ${msg.id}`, updateErr);
              return;
            }

            // Write to log file
            const logEntry = `[${msg.deliver_at}] Delivered message ${msg.id} to ${msg.recipient_email}\n`;
            fs.appendFile(logFilePath, logEntry, (logErr) => {
               if (logErr) console.error(`Error writing to delivery log for message ${msg.id}`, logErr);
               else console.log(`Successfully delivered message ${msg.id}`);
            });
          }
        );
      }
    }
  );
};

const startWorker = () => {
  console.log('Background delivery worker started...');
  // Run every 10 seconds
  setInterval(deliverMessages, 10000);
  
  // Also run immediately on startup to catch any missed messages
  deliverMessages();
};

module.exports = startWorker;
