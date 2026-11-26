'use client';
import React from 'react';
import { Star, MapPin, ShieldCheck, BedDouble, Check } from 'lucide-react';
import { Property } from '../types';

interface PropertyCardProps {
  property: Property;
  onSelect: (property: Property) => void;
}

export default function PropertyCard({ property, onSelect }: PropertyCardProps) {
  // Destination photo selection based on city
  const cityLower = property.city.toLowerCase();
  const imageUrl = cityLower.includes('paris')
    ? 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80'
    : cityLower.includes('tokyo')
    ? 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=800&q=80'
    : 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=800&q=80';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group">
      {/* Property Image Header */}
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        <img
          src={imageUrl}
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-slate-900/80 backdrop-blur-md text-white px-2.5 py-1 rounded-full text-xs font-bold shadow-md">
          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
          <span>{property.starRating} Stars</span>
        </div>

        <div className="absolute top-3 right-3 bg-teal-600 text-white px-2.5 py-1 rounded-full text-xs font-bold shadow-md">
          {property.reviewScore} / 10 Excellent
        </div>

        <div className="absolute bottom-2 left-3 bg-white/90 backdrop-blur-sm text-slate-800 text-[11px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1 shadow-sm">
          <ShieldCheck className="w-3 h-3 text-teal-600" />
          <span>Policy: {property.cancellationPolicy}</span>
        </div>
      </div>

      {/* Property Details */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            <span>{property.addressLine}, {property.city}, {property.country}</span>
          </div>

          <h3 className="text-base sm:text-lg font-bold text-slate-900 line-clamp-1 group-hover:text-teal-600 transition-colors">
            {property.title}
          </h3>

          <p className="text-xs text-slate-600 line-clamp-2 mt-1">
            {property.description}
          </p>

          {/* Amenities Pills */}
          <div className="flex flex-wrap gap-1 mt-3">
            {property.amenities.slice(0, 4).map((a) => (
              <span
                key={a}
                className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md"
              >
                {a}
              </span>
            ))}
            {property.amenities.length > 4 && (
              <span className="text-[10px] font-semibold text-slate-400 px-1 py-0.5">
                +{property.amenities.length - 4} more
              </span>
            )}
          </div>
        </div>

        {/* Footer Pricing & CTA */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">Starting from</span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-extrabold text-slate-900">${property.lowestPricePerNight || 190}</span>
              <span className="text-xs text-slate-500 font-medium">/ night</span>
            </div>
          </div>

          <button
            onClick={() => onSelect(property)}
            className="px-4 py-2 bg-slate-900 hover:bg-teal-600 text-white font-bold text-xs rounded-xl shadow-md transition-colors"
          >
            View Rooms
          </button>
        </div>
      </div>
    </div>
  );
}
