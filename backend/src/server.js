require('dotenv').config();
const app = require('./app');
const InventoryService = require('./services/inventoryService');

const PORT = process.env.PORT || 5000;

// Periodic cleanup of expired holds (every 30 seconds)
const cleanupInterval = setInterval(() => {
  InventoryService.cleanupExpiredHolds();
}, 30000);

const server = app.listen(PORT, () => {
  console.log(`TripSphere Core Booking API listening on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  clearInterval(cleanupInterval);
  server.close(() => {
    console.log('HTTP server closed');
  });
});

module.exports = server;
