const express = require('express');
const router = express.Router();
const ReservationService = require('../services/reservationService');
const { authenticate } = require('../middleware/auth');

// Get Itinerary by Booking Reference
router.get('/:bookingReference', authenticate, async (req, res, next) => {
  try {
    const itinerary = await ReservationService.getItinerary(
      req.params.bookingReference,
      req.user.id,
      req.user.role
    );
    res.json({
      success: true,
      data: itinerary
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
