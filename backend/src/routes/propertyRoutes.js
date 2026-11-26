const express = require('express');
const router = express.Router();
const { inMemoryDb } = require('../db/connection');
const InventoryService = require('../services/inventoryService');
const GeoService = require('../services/geoService');
const { authenticate, requireRoles } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

// Search & list properties with filters
router.get('/', async (req, res, next) => {
  try {
    const { destination, checkIn, checkOut, guests = 2, minPrice, maxPrice, minRating } = req.query;

    let properties = inMemoryDb.properties.filter(p => p.isPublished);

    if (destination) {
      const q = destination.toLowerCase().trim();
      properties = properties.filter(p =>
        p.city.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q)
      );
    }

    if (minRating) {
      properties = properties.filter(p => p.starRating >= parseFloat(minRating));
    }

    // Attach lowest available room price & rooms
    const enriched = await Promise.all(properties.map(async (p) => {
      const rooms = inMemoryDb.roomTypes.filter(r => r.propertyId === p.id);
      let lowestRate = rooms.length > 0 ? Math.min(...rooms.map(r => r.basePricePerNight)) : 150;

      // Check date availability if dates provided
      let availableRoomsCount = 0;
      if (checkIn && checkOut) {
        for (const r of rooms) {
          const avail = await InventoryService.checkAvailability(r.id, checkIn, checkOut);
          if (avail.isAvailable) availableRoomsCount++;
        }
      } else {
        availableRoomsCount = rooms.length;
      }

      return {
        ...p,
        roomsCount: rooms.length,
        lowestPricePerNight: lowestRate,
        availableRoomsCount
      };
    }));

    res.json({
      success: true,
      count: enriched.length,
      data: enriched
    });
  } catch (err) {
    next(err);
  }
});

// Get property details by ID
router.get('/:id', async (req, res, next) => {
  try {
    const property = inMemoryDb.properties.find(p => p.id === req.params.id);
    if (!property) {
      return res.status(404).json({
        success: false,
        error: { code: 'PROPERTY_NOT_FOUND', message: 'Property not found' }
      });
    }

    const rooms = inMemoryDb.roomTypes.filter(r => r.propertyId === property.id);
    res.json({
      success: true,
      data: {
        ...property,
        rooms
      }
    });
  } catch (err) {
    next(err);
  }
});

// Check room type availability for specific dates
router.get('/:propertyId/rooms/:roomId/availability', async (req, res, next) => {
  try {
    const { checkIn, checkOut } = req.query;
    if (!checkIn || !checkOut) {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_DATES', message: 'Both checkIn and checkOut query params are required' }
      });
    }

    const availability = await InventoryService.checkAvailability(req.params.roomId, checkIn, checkOut);
    res.json({
      success: true,
      data: availability
    });
  } catch (err) {
    next(err);
  }
});

// Manager Create/Update Property (Assessment 04 - RBAC & Ownership)
router.post('/', authenticate, requireRoles('PROPERTY_MANAGER', 'PLATFORM_ADMIN'), async (req, res, next) => {
  try {
    const { title, description, city, country, addressLine, starRating = 4.0, amenities = [], cancellationPolicy = 'MODERATE' } = req.body;

    const geo = await GeoService.geocode(`${city}, ${country}`);

    const newProperty = {
      id: uuidv4(),
      managerId: req.user.id,
      title,
      description,
      propertyType: 'HOTEL',
      addressLine: addressLine || '100 Main St',
      city,
      country,
      latitude: geo.latitude,
      longitude: geo.longitude,
      starRating,
      reviewScore: 9.0,
      reviewCount: 0,
      amenities,
      cancellationPolicy,
      isPublished: true,
      createdAt: new Date()
    };

    inMemoryDb.properties.push(newProperty);
    res.status(201).json({
      success: true,
      data: newProperty
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
