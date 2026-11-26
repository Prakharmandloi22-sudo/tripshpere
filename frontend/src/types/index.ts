export type UserRole = 'TRAVELER' | 'PROPERTY_MANAGER' | 'SUPPORT_AGENT' | 'PLATFORM_ADMIN';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string;
}

export interface RoomType {
  id: string;
  propertyId: string;
  name: string;
  description: string;
  baseOccupancy: number;
  maxOccupancy: number;
  totalPhysicalUnits: number;
  basePricePerNight: number;
  bedConfiguration: string;
  amenities: string[];
}

export interface Property {
  id: string;
  title: string;
  description: string;
  propertyType: string;
  addressLine: string;
  city: string;
  stateProvince?: string;
  country: string;
  postalCode?: string;
  latitude: number;
  longitude: number;
  starRating: number;
  reviewScore: number;
  reviewCount: number;
  amenities: string[];
  cancellationPolicy: 'FLEXIBLE' | 'MODERATE' | 'STRICT';
  isPublished: boolean;
  lowestPricePerNight?: number;
  availableRoomsCount?: number;
  rooms?: RoomType[];
}

export interface InventoryHold {
  id: string;
  roomTypeId: string;
  unitsHeld: number;
  checkIn: string;
  checkOut: string;
  expiresAt: string;
  status: 'ACTIVE' | 'CONVERTED' | 'EXPIRED' | 'RELEASED';
}

export interface Reservation {
  id: string;
  bookingReference: string;
  userId: string;
  propertyId: string;
  roomTypeId: string;
  unitsReserved: number;
  checkIn: string;
  checkOut: string;
  status: 'CONFIRMED' | 'CANCELLED';
  finalAmount: number;
  currency: string;
  propertyTitle?: string;
  propertyCity?: string;
  roomName?: string;
  createdAt: string;
}

export interface PriceQuote {
  currency: string;
  totalNights: number;
  grossRoomRate: number;
  extraOccupancyTotal: number;
  roomSubtotal: number;
  discountAmount: number;
  discountDescription?: string;
  taxAmount: number;
  cityFeeTotal: number;
  finalTotal: number;
}
