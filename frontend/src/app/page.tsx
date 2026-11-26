'use client';
import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import SearchHero from '../components/SearchHero';
import FilterSidebar from '../components/FilterSidebar';
import PropertyCard from '../components/PropertyCard';
import PropertyDetailModal from '../components/PropertyDetailModal';
import CheckoutModal from '../components/CheckoutModal';
import MyTripsView from '../components/MyTripsView';
import PropertyManagerPortal from '../components/PropertyManagerPortal';
import AdminSupportPortal from '../components/AdminSupportPortal';
import { Property, RoomType, UserRole, Reservation } from '../types';
import { fetchProperties } from '../lib/api';

// Initial Mock Fallback Properties for instant client rendering
const INITIAL_PROPERTIES: Property[] = [
  {
    id: 'prop-paris-001',
    title: 'Le Grand Paris Hotel & Spa',
    description: 'Exquisite 5-star hotel in the heart of Paris overlooking the Eiffel Tower and Seine river.',
    propertyType: 'HOTEL',
    addressLine: '15 Avenue Montaigne',
    city: 'Paris',
    country: 'France',
    latitude: 48.8661,
    longitude: 2.3082,
    starRating: 5.0,
    reviewScore: 9.3,
    reviewCount: 428,
    amenities: ['WiFi', 'Pool', 'Spa', 'Breakfast', 'Fine Dining', 'Gym', 'Valet Parking', 'Air Conditioning'],
    cancellationPolicy: 'MODERATE',
    isPublished: true,
    lowestPricePerNight: 280,
    rooms: [
      {
        id: 'room-paris-deluxe',
        propertyId: 'prop-paris-001',
        name: 'Deluxe Eiffel View King',
        description: 'Spacious 42 sqm room with plush king bed, private marble bath, and balcony facing Eiffel Tower.',
        baseOccupancy: 2,
        maxOccupancy: 3,
        totalPhysicalUnits: 5,
        basePricePerNight: 280,
        bedConfiguration: '1 King Bed',
        amenities: ['Balcony', 'City View', 'Mini Bar']
      },
      {
        id: 'room-paris-suite',
        propertyId: 'prop-paris-001',
        name: 'Presidential Royal Suite',
        description: 'Luxury 90 sqm suite with separate salon, jacuzzi, and dedicated butler service.',
        baseOccupancy: 2,
        maxOccupancy: 4,
        totalPhysicalUnits: 2,
        basePricePerNight: 650,
        bedConfiguration: '1 King Bed + 1 Queen Sofa Bed',
        amenities: ['Jacuzzi', 'Butler Service', 'Living Room']
      }
    ]
  },
  {
    id: 'prop-tokyo-002',
    title: 'Shinjuku Skyline Suites',
    description: 'Ultra-modern urban haven steps away from Shinjuku Gyoen National Garden with panoramic Mount Fuji views.',
    propertyType: 'HOTEL',
    addressLine: '3-14-1 Shinjuku',
    city: 'Tokyo',
    country: 'Japan',
    latitude: 35.6938,
    longitude: 139.7034,
    starRating: 4.8,
    reviewScore: 9.5,
    reviewCount: 312,
    amenities: ['WiFi', 'Breakfast', 'Gym', 'Onsen', 'Bar', 'Workspace', 'Air Conditioning'],
    cancellationPolicy: 'FLEXIBLE',
    isPublished: true,
    lowestPricePerNight: 190,
    rooms: [
      {
        id: 'room-tokyo-std',
        propertyId: 'prop-tokyo-002',
        name: 'Modern Executive Queen',
        description: 'Smart room with automated ambient lighting, high-speed fiber WiFi, and Tokyo skyline vista.',
        baseOccupancy: 2,
        maxOccupancy: 2,
        totalPhysicalUnits: 10,
        basePricePerNight: 190,
        bedConfiguration: '1 Queen Bed',
        amenities: ['Smart TV', 'City View', 'Work Desk']
      }
    ]
  },
  {
    id: 'prop-ny-003',
    title: 'Central Park Manhattan Haven',
    description: 'Sophisticated boutique hotel in Midtown Manhattan with direct views of Central Park.',
    propertyType: 'BOUTIQUE',
    addressLine: '120 Central Park South',
    city: 'New York',
    country: 'United States',
    latitude: 40.7663,
    longitude: -73.9787,
    starRating: 4.7,
    reviewScore: 8.9,
    reviewCount: 560,
    amenities: ['WiFi', 'Pool', 'Gym', 'Spa', 'Breakfast'],
    cancellationPolicy: 'STRICT',
    isPublished: true,
    lowestPricePerNight: 340,
    rooms: [
      {
        id: 'room-ny-std',
        propertyId: 'prop-ny-003',
        name: 'Park View Superior',
        description: 'Panoramic skyline room with classic brownstone Manhattan finishes.',
        baseOccupancy: 2,
        maxOccupancy: 2,
        totalPhysicalUnits: 6,
        basePricePerNight: 340,
        bedConfiguration: '1 King Bed',
        amenities: ['Central Park View', 'Rain Shower']
      }
    ]
  }
];

export default function HomePage() {
  const [currentRole, setCurrentRole] = useState<UserRole>('TRAVELER');
  const [activeTab, setActiveTab] = useState<'search' | 'my-trips' | 'manager' | 'admin'>('search');

  const [properties, setProperties] = useState<Property[]>(INITIAL_PROPERTIES);
  const [searchParams, setSearchParams] = useState({
    destination: '',
    checkIn: '2026-10-15',
    checkOut: '2026-10-18',
    guests: 2
  });

  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState<number>(800);

  // Modals state
  const [inspectingProperty, setInspectingProperty] = useState<Property | null>(null);
  const [bookingRoom, setBookingRoom] = useState<{ room: RoomType; quote: any } | null>(null);

  // Traveler bookings store
  const [myReservations, setMyReservations] = useState<Reservation[]>([
    {
      id: 'res-seed-01',
      bookingReference: 'TSP-2026-PAR782',
      userId: '11111111-1111-1111-1111-111111111111',
      propertyId: 'prop-paris-001',
      roomTypeId: 'room-paris-deluxe',
      unitsReserved: 1,
      checkIn: '2026-10-15',
      checkOut: '2026-10-18',
      status: 'CONFIRMED',
      finalAmount: 955.00,
      currency: 'USD',
      propertyTitle: 'Le Grand Paris Hotel & Spa',
      propertyCity: 'Paris, France',
      roomName: 'Deluxe Eiffel View King',
      createdAt: new Date().toISOString()
    }
  ]);

  // Load from backend if available
  useEffect(() => {
    fetchProperties(searchParams)
      .then((res) => {
        if (res.success && res.data && res.data.length > 0) {
          setProperties(res.data);
        }
      })
      .catch(() => {
        // Keeps initial properties fallback
      });
  }, [searchParams]);

  const handleToggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const handleBookingConfirmed = (reservation: any) => {
    setMyReservations([
      {
        ...reservation,
        propertyTitle: inspectingProperty?.title || 'Hotel Stay',
        propertyCity: inspectingProperty?.city || '',
        roomName: bookingRoom?.room.name || 'Room'
      },
      ...myReservations
    ]);
  };

  // Filtered properties
  const filteredProperties = properties.filter((p) => {
    if (selectedRating > 0 && p.starRating < selectedRating) return false;
    if (p.lowestPricePerNight && p.lowestPricePerNight > maxPrice) return false;
    if (selectedAmenities.length > 0) {
      const pAmenities = p.amenities || [];
      const hasAll = selectedAmenities.every((a) => pAmenities.includes(a));
      if (!hasAll) return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <main className="flex-1">
        {activeTab === 'search' && (
          <div className="space-y-8">
            <SearchHero
              onSearch={(params) => setSearchParams(params)}
              initialDestination={searchParams.destination}
            />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
              <div className="flex flex-col lg:flex-row gap-6 items-start">
                {/* Filter Sidebar */}
                <FilterSidebar
                  selectedRating={selectedRating}
                  onRatingChange={setSelectedRating}
                  selectedAmenities={selectedAmenities}
                  onToggleAmenity={handleToggleAmenity}
                  maxPriceFilter={maxPrice}
                  onMaxPriceChange={setMaxPrice}
                />

                {/* Results Grid */}
                <div className="flex-1 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-black text-slate-900">
                        {searchParams.destination ? `Properties in "${searchParams.destination}"` : 'Featured Global Destinations'}
                      </h2>
                      <span className="text-xs text-slate-500 font-medium">
                        Showing {filteredProperties.length} verified available accommodations
                      </span>
                    </div>
                  </div>

                  {filteredProperties.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
                      <p className="font-bold text-slate-800 text-sm">No properties match your exact filters</p>
                      <p className="text-xs text-slate-500">Try broadening your price or star rating criteria.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {filteredProperties.map((property) => (
                        <PropertyCard
                          key={property.id}
                          property={property}
                          onSelect={(p) => setInspectingProperty(p)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'my-trips' && (
          <MyTripsView
            reservations={myReservations}
            onReservationUpdated={() => {}}
          />
        )}

        {activeTab === 'manager' && (
          <PropertyManagerPortal properties={properties} />
        )}

        {activeTab === 'admin' && (
          <AdminSupportPortal />
        )}
      </main>

      {/* Property Details Modal */}
      {inspectingProperty && (
        <PropertyDetailModal
          property={inspectingProperty}
          checkIn={searchParams.checkIn}
          checkOut={searchParams.checkOut}
          onClose={() => setInspectingProperty(null)}
          onStartBooking={(room, quote) => {
            setBookingRoom({ room, quote });
          }}
        />
      )}

      {/* Checkout Modal */}
      {inspectingProperty && bookingRoom && (
        <CheckoutModal
          property={inspectingProperty}
          room={bookingRoom.room}
          quote={bookingRoom.quote}
          checkIn={searchParams.checkIn}
          checkOut={searchParams.checkOut}
          onClose={() => {
            setBookingRoom(null);
            setInspectingProperty(null);
          }}
          onBookingConfirmed={handleBookingConfirmed}
        />
      )}
    </div>
  );
}
