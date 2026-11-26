const express = require('express');
const router = express.Router();
const { inMemoryDb } = require('../db/connection');
const InventoryService = require('../services/inventoryService');
const ExternalInventorySyncService = require('../services/externalInventorySyncService');
const NotificationService = require('../services/notificationService');
const { authenticate, requireRoles } = require('../middleware/auth');

// Support Agent & Admin Audit Logs (Assessment 04 & 15)
router.get('/audit-logs', authenticate, requireRoles('SUPPORT_AGENT', 'PLATFORM_ADMIN'), (req, res) => {
  res.json({
    success: true,
    count: inMemoryDb.auditLogs.length,
    data: inMemoryDb.auditLogs
  });
});

// Inspect all active holds
router.get('/holds', authenticate, requireRoles('SUPPORT_AGENT', 'PLATFORM_ADMIN', 'PROPERTY_MANAGER'), (req, res) => {
  InventoryService.cleanupExpiredHolds();
  res.json({
    success: true,
    count: inMemoryDb.inventoryHolds.length,
    data: inMemoryDb.inventoryHolds
  });
});

// Force release hold (for support operations)
router.post('/holds/:id/force-release', authenticate, requireRoles('SUPPORT_AGENT', 'PLATFORM_ADMIN'), async (req, res) => {
  const released = await InventoryService.releaseHold(req.params.id);
  res.json({
    success: true,
    released
  });
});

// Trigger external supplier sync (Assessment 08)
router.post('/supplier-sync', authenticate, requireRoles('PLATFORM_ADMIN', 'PROPERTY_MANAGER'), async (req, res) => {
  const { propertyId, provider } = req.body;
  const result = await ExternalInventorySyncService.syncPropertyInventory(propertyId, provider);
  res.json({
    success: true,
    data: result
  });
});

// System Notifications history
router.get('/notifications', authenticate, requireRoles('SUPPORT_AGENT', 'PLATFORM_ADMIN'), (req, res) => {
  res.json({
    success: true,
    data: NotificationService.getRecentNotifications()
  });
});

module.exports = router;
