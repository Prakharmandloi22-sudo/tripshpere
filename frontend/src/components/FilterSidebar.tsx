'use client';
import React from 'react';
import { Filter, Star, Sparkles, Check } from 'lucide-react';

interface FilterSidebarProps {
  selectedRating: number;
  onRatingChange: (rating: number) => void;
  selectedAmenities: string[];
  onToggleAmenity: (amenity: string) => void;
  maxPriceFilter: number;
  onMaxPriceChange: (val: number) => void;
}

const COMMON_AMENITIES = ['WiFi', 'Pool', 'Spa', 'Breakfast', 'Gym', 'Balcony', 'Air Conditioning'];

export default function FilterSidebar({
  selectedRating,
  onRatingChange,
  selectedAmenities,
  onToggleAmenity,
  maxPriceFilter,
  onMaxPriceChange
}: FilterSidebarProps) {
  return (
    <aside className="w-full lg:w-64 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 className="font-bold text-slate-900 flex items-center gap-2 text-base">
          <Filter className="w-4 h-4 text-teal-600" />
          <span>Filters</span>
        </h3>
        <button
          onClick={() => {
            onRatingChange(0);
            onMaxPriceChange(800);
          }}
          className="text-xs text-teal-600 hover:text-teal-700 font-semibold"
        >
          Reset All
        </button>
      </div>

      {/* Max Price Range */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm font-semibold text-slate-700">
          <span>Max Price / Night</span>
          <span className="text-teal-600">${maxPriceFilter}</span>
        </div>
        <input
          type="range"
          min={50}
          max={1000}
          step={25}
          value={maxPriceFilter}
          onChange={(e) => onMaxPriceChange(parseInt(e.target.value))}
          className="w-full accent-teal-600 cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-slate-400">
          <span>$50</span>
          <span>$500</span>
          <span>$1000+</span>
        </div>
      </div>

      {/* Star Rating */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-slate-700">Star Rating</label>
        <div className="grid grid-cols-4 gap-1.5">
          {[0, 3, 4, 5].map((stars) => (
            <button
              key={stars}
              onClick={() => onRatingChange(stars)}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 border transition-all ${
                selectedRating === stars
                  ? 'bg-teal-50 border-teal-500 text-teal-700 shadow-sm'
                  : 'border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              {stars === 0 ? 'All' : `${stars}★`}
            </button>
          ))}
        </div>
      </div>

      {/* Amenities */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-slate-700">Popular Amenities</label>
        <div className="space-y-1.5">
          {COMMON_AMENITIES.map((amenity) => {
            const isChecked = selectedAmenities.includes(amenity);
            return (
              <label
                key={amenity}
                className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none hover:text-slate-900"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleAmenity(amenity)}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span>{amenity}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Trust & Guarantee badge */}
      <div className="bg-teal-50/70 border border-teal-100 rounded-xl p-3 text-xs text-teal-900 space-y-1">
        <div className="flex items-center gap-1.5 font-bold text-teal-800">
          <Sparkles className="w-3.5 h-3.5 text-teal-600" />
          <span>TripSphere Guarantee</span>
        </div>
        <p className="text-[11px] text-teal-700">
          Holds lock live inventory for 10 minutes. Zero risk of overbooking or double charge.
        </p>
      </div>
    </aside>
  );
}
