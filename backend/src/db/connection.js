const { Pool } = require('pg');
const { v4: uuidv4 } = require('uuid');

// Check if PostgreSQL is available and configured
const usePostgres = process.env.USE_POSTGRES === 'true' && Boolean(process.env.DATABASE_URL);

let pool = null;
if (usePostgres) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
}

// In-Memory Transactional Datastore for standalone dev and zero-dependency test suites
class InMemoryDatabase {
  constructor() {
    this.reset();
  }

  reset() {
    this.users = [];
    this.properties = [];
    this.roomTypes = [];
    this.roomInventory = new Map(); // key: `${roomTypeId}_${dateString}`
    this.inventoryHolds = [];
    this.reservations = [];
    this.guests = [];
    this.payments = [];
    this.refunds = [];
    this.auditLogs = [];
    this.seedInitialData();
  }

  seedInitialData() {
    const bcrypt = require('bcryptjs');
    const passwordHash = bcrypt.hashSync('Password123!', 8);

    const travelerId = '11111111-1111-1111-1111-111111111111';
    const managerId = '22222222-2222-2222-2222-222222222222';
    const supportId = '33333333-3333-3333-3333-333333333333';
    const adminId = '44444444-4444-4444-4444-444444444444';

    this.users.push(
      { id: travelerId, email: 'traveler@tripsphere.local', passwordHash, fullName: 'Alice Traveler', role: 'TRAVELER', phone: '+1-555-0101', isActive: true, createdAt: new Date() },
      { id: managerId, email: 'manager@grandhotel.com', passwordHash, fullName: 'Bob Manager', role: 'PROPERTY_MANAGER', phone: '+1-555-0102', isActive: true, createdAt: new Date() },
      { id: supportId, email: 'support@tripsphere.local', passwordHash, fullName: 'Charlie Support', role: 'SUPPORT_AGENT', phone: '+1-555-0103', isActive: true, createdAt: new Date() },
      { id: adminId, email: 'admin@tripsphere.local', passwordHash, fullName: 'Diana Admin', role: 'PLATFORM_ADMIN', phone: '+1-555-0104', isActive: true, createdAt: new Date() }
    );

    const propParisId = 'prop-paris-001';
    const propTokyoId = 'prop-tokyo-002';
    const propNewYorkId = 'prop-ny-003';

    this.properties.push(
      {
        id: propParisId,
        managerId,
        title: 'Le Grand Paris Hotel & Spa',
        description: 'Exquisite 5-star hotel in the heart of Paris overlooking the Eiffel Tower and Seine river.',
        propertyType: 'HOTEL',
        addressLine: '15 Avenue Montaigne',
        city: 'Paris',
        stateProvince: 'Île-de-France',
        country: 'France',
        postalCode: '75008',
        latitude: 48.8661,
        longitude: 2.3082,
        starRating: 5.0,
        reviewScore: 9.3,
        reviewCount: 428,
        amenities: ['WiFi', 'Pool', 'Spa', 'Breakfast', 'Fine Dining', 'Gym', 'Valet Parking', 'Air Conditioning'],
        cancellationPolicy: 'MODERATE',
        isPublished: true,
        createdAt: new Date()
      },
      {
        id: propTokyoId,
        managerId,
        title: 'Shinjuku Skyline Suites',
        description: 'Ultra-modern urban haven steps away from Shinjuku Gyoen National Garden with panoramic Mount Fuji views.',
        propertyType: 'HOTEL',
        addressLine: '3-14-1 Shinjuku',
        city: 'Tokyo',
        country: 'Japan',
        postalCode: '160-0022',
        latitude: 35.6938,
        longitude: 139.7034,
        starRating: 4.8,
        reviewScore: 9.5,
        reviewCount: 312,
        amenities: ['WiFi', 'Breakfast', 'Gym', 'Onsen', 'Bar', 'Workspace', 'Air Conditioning'],
        cancellationPolicy: 'FLEXIBLE',
        isPublished: true,
        createdAt: new Date()
      },
      {
        id: propNewYorkId,
        managerId,
        title: 'Central Park Manhattan Haven',
        description: 'Sophisticated boutique hotel in Midtown Manhattan with direct views of Central Park.',
        propertyType: 'BOUTIQUE',
        addressLine: '120 Central Park South',
        city: 'New York',
        stateProvince: 'NY',
        country: 'United States',
        postalCode: '10019',
        latitude: 40.7663,
        longitude: -73.9787,
        starRating: 4.7,
        reviewScore: 8.9,
        reviewCount: 560,
        amenities: ['WiFi', 'Rooftop Bar', 'Gym', 'Pet Friendly', 'Room Service'],
        cancellationPolicy: 'STRICT',
        isPublished: true,
        createdAt: new Date()
      }
    );

    const roomDeluxeParis = 'room-paris-deluxe';
    const roomSuiteParis = 'room-paris-suite';
    const roomTokyoStandard = 'room-tokyo-std';

    this.roomTypes.push(
      {
        id: roomDeluxeParis,
        propertyId: propParisId,
        name: 'Deluxe Eiffel View King',
        description: 'Spacious 42 sqm room with plush king bed, private marble bath, and balcony facing Eiffel Tower.',
        baseOccupancy: 2,
        maxOccupancy: 3,
        totalPhysicalUnits: 5,
        basePricePerNight: 280.00,
        bedConfiguration: '1 King Bed',
        amenities: ['Balcony', 'City View', 'Mini Bar', 'Bathtub']
      },
      {
        id: roomSuiteParis,
        propertyId: propParisId,
        name: 'Presidential Royal Suite',
        description: 'Luxury 90 sqm suite with separate salon, jacuzzi, and dedicated butler service.',
        baseOccupancy: 2,
        maxOccupancy: 4,
        totalPhysicalUnits: 2,
        basePricePerNight: 650.00,
        bedConfiguration: '1 King Bed + 1 Queen Sofa Bed',
        amenities: ['Jacuzzi', 'Butler Service', 'Living Room', 'Espresso Machine']
      },
      {
        id: roomTokyoStandard,
        propertyId: propTokyoId,
        name: 'Modern Executive Queen',
        description: 'Smart room with automated ambient lighting, high-speed fiber WiFi, and Tokyo skyline vista.',
        baseOccupancy: 2,
        maxOccupancy: 2,
        totalPhysicalUnits: 10,
        basePricePerNight: 190.00,
        bedConfiguration: '1 Queen Bed',
        amenities: ['Smart TV', 'City View', 'Work Desk', 'Tea Maker']
      }
    );

    // Initialize 60 days of date-based inventory
    const today = new Date();
    for (const room of this.roomTypes) {
      for (let i = 0; i < 60; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() + i);
        const dateStr = d.toISOString().split('T')[0];
        const key = `${room.id}_${dateStr}`;
        this.roomInventory.set(key, {
          id: uuidv4(),
          roomTypeId: room.id,
          date: dateStr,
          totalUnits: room.totalPhysicalUnits,
          reservedUnits: 0,
          heldUnits: 0,
          rateMultiplier: 1.00,
          isClosed: false
        });
      }
    }
  }
}

const inMemoryDb = new InMemoryDatabase();

module.exports = {
  pool,
  usePostgres,
  inMemoryDb,
  query: async (text, params) => {
    if (usePostgres) {
      return pool.query(text, params);
    }
    // Return empty result placeholder for raw postgres queries if postgres isn't running
    return { rows: [] };
  }
};
