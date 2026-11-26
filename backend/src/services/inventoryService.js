const { v4: uuidv4 } = require('uuid');
const { inMemoryDb } = require('../db/connection');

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

class InventoryService {
  /**
   * Check availability for a specific room type across dates
   */
  static async checkAvailability(roomTypeId, checkIn, checkOut) {
    this.cleanupExpiredHolds();
    const dates = getDatesBetween(checkIn, checkOut);
    if (dates.length === 0) {
      throw new Error('Invalid stay duration: check_out must be after check_in');
    }

    let minAvailableUnits = Infinity;
    const dailyStatus = [];

    for (const d of dates) {
      const key = `${roomTypeId}_${d}`;
      let inv = inMemoryDb.roomInventory.get(key);

      if (!inv) {
        // Fallback default from room type
        const roomType = inMemoryDb.roomTypes.find(r => r.id === roomTypeId);
        if (!roomType) throw new Error(`Room type ${roomTypeId} not found`);
        inv = {
          id: uuidv4(),
          roomTypeId,
          date: d,
          totalUnits: roomType.totalPhysicalUnits,
          reservedUnits: 0,
          heldUnits: 0,
          rateMultiplier: 1.0,
          isClosed: false
        };
        inMemoryDb.roomInventory.set(key, inv);
      }

      const available = inv.isClosed ? 0 : Math.max(0, inv.totalUnits - (inv.reservedUnits + inv.heldUnits));
      if (available < minAvailableUnits) {
        minAvailableUnits = available;
      }

      dailyStatus.push({
        date: d,
        totalUnits: inv.totalUnits,
        reservedUnits: inv.reservedUnits,
        heldUnits: inv.heldUnits,
        availableUnits: available,
        rateMultiplier: inv.rateMultiplier
      });
    }

    return {
      roomTypeId,
      checkIn,
      checkOut,
      totalNights: dates.length,
      isAvailable: minAvailableUnits > 0,
      availableUnits: minAvailableUnits === Infinity ? 0 : minAvailableUnits,
      dailyStatus
    };
  }

  /**
   * Atomic Inventory Hold Creation (Assessment 07 & Concurrency Safe)
   * Holds inventory with TTL to prevent race conditions during checkout
   */
  static async createHold({ userId, roomTypeId, unitsRequested = 1, checkIn, checkOut, ttlSeconds = 600, idempotencyKey }) {
    this.cleanupExpiredHolds();

    // Check idempotency
    if (idempotencyKey) {
      const existingHold = inMemoryDb.inventoryHolds.find(h => h.idempotencyKey === idempotencyKey && h.status === 'ACTIVE');
      if (existingHold) {
        return existingHold;
      }
    }

    const dates = getDatesBetween(checkIn, checkOut);
    if (dates.length === 0) {
      throw new Error('Stay must be at least 1 night');
    }

    // Mutex / Concurrency Lock Phase: verify all dates have sufficient inventory
    for (const d of dates) {
      const key = `${roomTypeId}_${d}`;
      let inv = inMemoryDb.roomInventory.get(key);
      if (!inv) {
        const roomType = inMemoryDb.roomTypes.find(r => r.id === roomTypeId);
        if (!roomType) throw new Error('Room type not found');
        inv = {
          id: uuidv4(),
          roomTypeId,
          date: d,
          totalUnits: roomType.totalPhysicalUnits,
          reservedUnits: 0,
          heldUnits: 0,
          rateMultiplier: 1.0,
          isClosed: false
        };
        inMemoryDb.roomInventory.set(key, inv);
      }

      const available = inv.totalUnits - (inv.reservedUnits + inv.heldUnits);
      if (inv.isClosed || available < unitsRequested) {
        const err = new Error(`Insufficient inventory on ${d}. Available: ${available}, Requested: ${unitsRequested}`);
        err.code = 'INVENTORY_UNAVAILABLE';
        err.status = 409;
        throw err;
      }
    }

    // Atomically increment heldUnits
    for (const d of dates) {
      const key = `${roomTypeId}_${d}`;
      const inv = inMemoryDb.roomInventory.get(key);
      inv.heldUnits += unitsRequested;
    }

    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
    const hold = {
      id: uuidv4(),
      userId,
      roomTypeId,
      unitsHeld: unitsRequested,
      checkIn,
      checkOut,
      expiresAt,
      status: 'ACTIVE',
      idempotencyKey: idempotencyKey || null,
      createdAt: new Date()
    };

    inMemoryDb.inventoryHolds.push(hold);
    return hold;
  }

  /**
   * Release hold manually or on checkout abandonment/failure
   */
  static async releaseHold(holdId) {
    const hold = inMemoryDb.inventoryHolds.find(h => h.id === holdId);
    if (!hold || hold.status !== 'ACTIVE') return false;

    const dates = getDatesBetween(hold.checkIn, hold.checkOut);
    for (const d of dates) {
      const key = `${hold.roomTypeId}_${d}`;
      const inv = inMemoryDb.roomInventory.get(key);
      if (inv) {
        inv.heldUnits = Math.max(0, inv.heldUnits - hold.unitsHeld);
      }
    }

    hold.status = 'RELEASED';
    return true;
  }

  /**
   * Background cleanup of expired holds
   */
  static cleanupExpiredHolds() {
    const now = new Date();
    for (const hold of inMemoryDb.inventoryHolds) {
      if (hold.status === 'ACTIVE' && new Date(hold.expiresAt) < now) {
        const dates = getDatesBetween(hold.checkIn, hold.checkOut);
        for (const d of dates) {
          const key = `${hold.roomTypeId}_${d}`;
          const inv = inMemoryDb.roomInventory.get(key);
          if (inv) {
            inv.heldUnits = Math.max(0, inv.heldUnits - hold.unitsHeld);
          }
        }
        hold.status = 'EXPIRED';
      }
    }
  }
}

module.exports = InventoryService;
