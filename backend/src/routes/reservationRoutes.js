const express = require('express');
const router = express.Router();
const InventoryService = require('../services/inventoryService');
const ReservationService = require('../services/reservationService');
const { inMemoryDb } = require('../db/connection');
const { authenticate } = require('../middleware/auth');

// Create an Inventory Hold (Assessment 07: Concurrency Hold with TTL)
router.post('/holds', authenticate, async (req, res, next) => {
  try {
    const { roomTypeId, checkIn, checkOut, unitsRequested = 1, ttlSeconds = 600, idempotencyKey } = req.body;

    if (!roomTypeId || !checkIn || !checkOut) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'roomTypeId, checkIn, and checkOut are required' }
      });
    }

    const hold = await InventoryService.createHold({
      userId: req.user.id,
      roomTypeId,
      unitsRequested,
      checkIn,
      checkOut,
      ttlSeconds,
      idempotencyKey
    });

    res.status(201).json({
      success: true,
      data: hold
    });
  } catch (err) {
    next(err);
  }
});

// Release an inventory hold
router.delete('/holds/:holdId', authenticate, async (req, res, next) => {
  try {
    const released = await InventoryService.releaseHold(req.params.holdId);
    res.json({
      success: true,
      released
    });
  } catch (err) {
    next(err);
  }
});

// Create Reservation / Booking (Assessment 02, 04, 07)
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { holdId, roomTypeId, checkIn, checkOut, unitsReserved = 1, guests, paymentDetails, idempotencyKey, specialRequests } = req.body;

    const reservation = await ReservationService.createReservation({
      userId: req.user.id,
      holdId,
      roomTypeId,
      checkIn,
      checkOut,
      unitsReserved,
      guests,
      paymentDetails,
      idempotencyKey,
      specialRequests
    });

    res.status(201).json({
      success: true,
      data: reservation
    });
  } catch (err) {
    next(err);
  }
});

// Get Traveler's Bookings
router.get('/my-bookings', authenticate, async (req, res, next) => {
  try {
    const reservations = inMemoryDb.reservations.filter(r => r.userId === req.user.id);
    const enriched = reservations.map(r => {
      const prop = inMemoryDb.properties.find(p => p.id === r.propertyId);
      const room = inMemoryDb.roomTypes.find(rt => rt.id === r.roomTypeId);
      return {
        ...r,
        propertyTitle: prop?.title || 'Unknown Hotel',
        propertyCity: prop?.city || '',
        roomName: room?.name || 'Standard Room'
      };
    });

    res.json({
      success: true,
      count: enriched.length,
      data: enriched
    });
  } catch (err) {
    next(err);
  }
});

// Get Reservation Details / Itinerary by ID or Booking Reference (Assessment 04 - Security checks)
router.get('/:reference', authenticate, async (req, res, next) => {
  try {
    const itinerary = await ReservationService.getItinerary(req.params.reference, req.user.id, req.user.role);
    res.json({
      success: true,
      data: itinerary
    });
  } catch (err) {
    next(err);
  }
});

// Cancel Reservation (Assessment 02 & Assessment 07)
router.post('/:reference/cancel', authenticate, async (req, res, next) => {
  try {
    const { reason } = req.body;
    const result = await ReservationService.cancelReservation(
      req.params.reference,
      req.user.id,
      req.user.role,
      reason
    );
    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
