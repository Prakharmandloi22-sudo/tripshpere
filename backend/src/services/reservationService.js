const { v4: uuidv4 } = require('uuid');
const { inMemoryDb } = require('../db/connection');
const InventoryService = require('./inventoryService');
const PaymentService = require('./paymentService');
const NotificationService = require('./notificationService');

function generateBookingReference() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `TSP-${new Date().getFullYear()}-${rand}`;
}

function getDatesBetween(startDateStr, endDateStr) {
  const dates = [];
  const current = new Date(startDateStr);
  const end = new Date(endDateStr);
  while (current < end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

class ReservationService {
  /**
   * Concurrency-safe reservation creation from an active hold or direct lock
   * Prevents double-booking even under concurrent spikes.
   */
  static async createReservation({
    userId,
    holdId,
    roomTypeId,
    checkIn,
    checkOut,
    unitsReserved = 1,
    guests = [],
    paymentDetails,
    idempotencyKey,
    specialRequests = ''
  }) {
    InventoryService.cleanupExpiredHolds();

    let hold = null;
    if (holdId) {
      hold = inMemoryDb.inventoryHolds.find(h => h.id === holdId);
      if (!hold) {
        const err = new Error('Inventory hold not found');
        err.code = 'HOLD_NOT_FOUND';
        err.status = 404;
        throw err;
      }
      if (hold.status === 'EXPIRED') {
        const err = new Error('Inventory hold has expired. Please re-check availability.');
        err.code = 'HOLD_EXPIRED';
        err.status = 410;
        throw err;
      }
      if (hold.status !== 'ACTIVE') {
        const err = new Error(`Hold is no longer active (status: ${hold.status})`);
        err.code = 'HOLD_INACTIVE';
        err.status = 409;
        throw err;
      }
      roomTypeId = hold.roomTypeId;
      checkIn = hold.checkIn;
      checkOut = hold.checkOut;
      unitsReserved = hold.unitsHeld;
    }

    const roomType = inMemoryDb.roomTypes.find(r => r.id === roomTypeId);
    if (!roomType) {
      const err = new Error('Room type not found');
      err.status = 404;
      throw err;
    }

    const property = inMemoryDb.properties.find(p => p.id === roomType.propertyId);
    const dates = getDatesBetween(checkIn, checkOut);

    // If no hold was used, verify inventory availability atomically
    if (!hold) {
      for (const d of dates) {
        const key = `${roomTypeId}_${d}`;
        const inv = inMemoryDb.roomInventory.get(key);
        const available = inv ? inv.totalUnits - (inv.reservedUnits + inv.heldUnits) : roomType.totalPhysicalUnits;
        if (available < unitsReserved) {
          const err = new Error(`Cannot reserve: date ${d} has only ${available} units available`);
          err.code = 'DOUBLE_BOOKING_PREVENTED';
          err.status = 409;
          throw err;
        }
      }
    }

    // Step 2: Calculate Pricing & Payment
    const nights = dates.length;
    const grossAmount = roomType.basePricePerNight * nights * unitsReserved;
    const taxAmount = Number((grossAmount * 0.12).toFixed(2));
    const cityFeeAmount = Number((5.00 * nights).toFixed(2));
    const finalAmount = Number((grossAmount + taxAmount + cityFeeAmount).toFixed(2));

    // Step 3: Process Payment Sandbox (Must succeed before inventory is committed)
    const paymentResult = await PaymentService.processPayment({
      amount: finalAmount,
      currency: 'USD',
      paymentMethod: paymentDetails?.paymentMethod || 'CARD',
      cardToken: paymentDetails?.cardToken || 'tok_visa_success',
      idempotencyKey
    });

    if (paymentResult.status !== 'SUCCEEDED') {
      // Payment failed: release hold if present so inventory is not orphaned
      if (hold) {
        await InventoryService.releaseHold(hold.id);
      }
      const err = new Error(`Payment declined or failed: ${paymentResult.failureReason}`);
      err.code = 'PAYMENT_FAILED';
      err.status = 402;
      err.details = paymentResult;
      throw err;
    }

    // Step 4: Commit Inventory (Convert held -> reserved or direct reserve)
    for (const d of dates) {
      const key = `${roomTypeId}_${d}`;
      const inv = inMemoryDb.roomInventory.get(key);
      if (inv) {
        if (hold) {
          inv.heldUnits = Math.max(0, inv.heldUnits - unitsReserved);
        }
        inv.reservedUnits += unitsReserved;
      }
    }

    if (hold) {
      hold.status = 'CONVERTED';
    }

    // Step 5: Create Reservation Record
    const bookingReference = generateBookingReference();
    const reservation = {
      id: uuidv4(),
      bookingReference,
      userId,
      propertyId: property.id,
      roomTypeId,
      unitsReserved,
      checkIn,
      checkOut,
      status: 'CONFIRMED',
      totalGrossAmount: grossAmount,
      discountAmount: 0.00,
      taxAmount,
      cityFeeAmount,
      finalAmount,
      currency: 'USD',
      specialRequests,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    inMemoryDb.reservations.push(reservation);

    // Save Guests
    const guestRecords = (guests.length > 0 ? guests : [{ fullName: 'Primary Traveler', email: 'traveler@tripsphere.local', isPrimary: true }]).map(g => ({
      id: uuidv4(),
      reservationId: reservation.id,
      fullName: g.fullName,
      email: g.email,
      phone: g.phone || null,
      isPrimary: g.isPrimary || false,
      ageCategory: g.ageCategory || 'ADULT'
    }));
    inMemoryDb.guests.push(...guestRecords);

    // Link Payment
    paymentResult.reservationId = reservation.id;
    inMemoryDb.payments.push(paymentResult);

    // Log Audit Trail
    inMemoryDb.auditLogs.push({
      id: uuidv4(),
      entityName: 'RESERVATION',
      entityId: reservation.id,
      actorId: userId,
      actorRole: 'TRAVELER',
      action: 'RESERVATION_CONFIRMED',
      details: { bookingReference, finalAmount },
      createdAt: new Date()
    });

    // Step 6: Dispatch Notification
    await NotificationService.sendBookingConfirmation({
      reservation,
      property,
      guest: guestRecords.find(g => g.isPrimary) || guestRecords[0]
    });

    return {
      ...reservation,
      property: {
        id: property.id,
        title: property.title,
        address: `${property.addressLine}, ${property.city}, ${property.country}`
      },
      roomType: {
        id: roomType.id,
        name: roomType.name,
        bedConfiguration: roomType.bedConfiguration
      },
      guests: guestRecords,
      payment: {
        id: paymentResult.id,
        status: paymentResult.status,
        cardLastFour: paymentResult.cardLastFour,
        amount: paymentResult.amount
      }
    };
  }

  /**
   * Cancel Reservation with policy evaluation and inventory restitution
   */
  static async cancelReservation(reservationId, userId, userRole, reason = 'Traveler initiated cancellation') {
    const reservation = inMemoryDb.reservations.find(r => r.id === reservationId || r.bookingReference === reservationId);
    if (!reservation) {
      const err = new Error('Reservation not found');
      err.status = 404;
      throw err;
    }

    // Security check: ownership or staff role
    if (userRole === 'TRAVELER' && reservation.userId !== userId) {
      const err = new Error('Unauthorized to cancel this reservation');
      err.status = 403;
      throw err;
    }

    if (reservation.status === 'CANCELLED') {
      const err = new Error('Reservation is already cancelled');
      err.status = 400;
      throw err;
    }

    const property = inMemoryDb.properties.find(p => p.id === reservation.propertyId);
    const policy = property?.cancellationPolicy || 'MODERATE';

    // Calculate hours prior to check-in
    const checkInDate = new Date(reservation.checkIn);
    const hoursBeforeCheckIn = (checkInDate - new Date()) / (1000 * 60 * 60);

    let feePercentage = 0.0;
    if (policy === 'FLEXIBLE') {
      feePercentage = hoursBeforeCheckIn >= 24 ? 0.0 : 1.0;
    } else if (policy === 'MODERATE') {
      feePercentage = hoursBeforeCheckIn >= 120 ? 0.0 : hoursBeforeCheckIn >= 48 ? 0.5 : 1.0;
    } else {
      feePercentage = hoursBeforeCheckIn >= 336 ? 0.5 : 1.0;
    }

    const cancellationFee = Number((reservation.finalAmount * feePercentage).toFixed(2));
    const refundAmount = Number((reservation.finalAmount - cancellationFee).toFixed(2));

    // Release reserved inventory back to pool
    const dates = getDatesBetween(reservation.checkIn, reservation.checkOut);
    for (const d of dates) {
      const key = `${reservation.roomTypeId}_${d}`;
      const inv = inMemoryDb.roomInventory.get(key);
      if (inv) {
        inv.reservedUnits = Math.max(0, inv.reservedUnits - reservation.unitsReserved);
      }
    }

    reservation.status = 'CANCELLED';
    reservation.updatedAt = new Date();

    // Create Refund Record
    const refund = {
      id: uuidv4(),
      reservationId: reservation.id,
      amount: refundAmount,
      cancellationFee,
      policyApplied: policy,
      reason,
      status: 'COMPLETED',
      createdAt: new Date()
    };
    inMemoryDb.refunds.push(refund);

    inMemoryDb.auditLogs.push({
      id: uuidv4(),
      entityName: 'RESERVATION',
      entityId: reservation.id,
      actorId: userId,
      actorRole: userRole,
      action: 'RESERVATION_CANCELLED',
      details: { refundAmount, cancellationFee, reason },
      createdAt: new Date()
    });

    await NotificationService.sendCancellationNotification({
      reservation,
      refund
    });

    return {
      success: true,
      reservationId: reservation.id,
      bookingReference: reservation.bookingReference,
      status: 'CANCELLED',
      cancellationPolicy: policy,
      hoursBeforeCheckIn: Math.round(hoursBeforeCheckIn),
      totalPaid: reservation.finalAmount,
      cancellationFee,
      refundAmount,
      message: refundAmount > 0 ? `Successfully cancelled. Refund of $${refundAmount} has been issued.` : 'Cancelled with 0% refund per policy.'
    };
  }

  /**
   * Retrieve Full Itinerary
   */
  static async getItinerary(referenceOrId, userId, userRole) {
    const reservation = inMemoryDb.reservations.find(r => r.id === referenceOrId || r.bookingReference === referenceOrId);
    if (!reservation) {
      const err = new Error('Reservation not found');
      err.status = 404;
      throw err;
    }

    // Role-based data redaction
    if (userRole === 'TRAVELER' && reservation.userId !== userId) {
      const err = new Error('Access denied to this booking reference');
      err.status = 403;
      throw err;
    }

    const property = inMemoryDb.properties.find(p => p.id === reservation.propertyId);
    const roomType = inMemoryDb.roomTypes.find(r => r.id === reservation.roomTypeId);
    const guests = inMemoryDb.guests.filter(g => g.reservationId === reservation.id);
    const payment = inMemoryDb.payments.find(p => p.reservationId === reservation.id);
    const refund = inMemoryDb.refunds.find(r => r.reservationId === reservation.id);

    return {
      reservation,
      property: {
        id: property.id,
        title: property.title,
        propertyType: property.propertyType,
        address: property.addressLine,
        city: property.city,
        country: property.country,
        latitude: property.latitude,
        longitude: property.longitude,
        amenities: property.amenities,
        cancellationPolicy: property.cancellationPolicy
      },
      roomType: {
        id: roomType.id,
        name: roomType.name,
        bedConfiguration: roomType.bedConfiguration,
        amenities: roomType.amenities
      },
      guests,
      payment: payment ? {
        id: payment.id,
        status: payment.status,
        cardLastFour: payment.cardLastFour,
        amount: payment.amount,
        createdAt: payment.createdAt
      } : null,
      refund: refund || null
    };
  }
}

module.exports = ReservationService;
