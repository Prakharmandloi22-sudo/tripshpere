'use client';
import React, { useState, useEffect } from 'react';
import { X, Star, MapPin, Check, ShieldCheck, Lock, Users, Sparkles } from 'lucide-react';
import { Property, RoomType } from '../types';
import { checkRoomAvailability, calculatePriceWithPythonEngine } from '../lib/api';

interface PropertyDetailModalProps {
  property: Property;
  checkIn: string;
  checkOut: string;
  onClose: () => void;
  onStartBooking: (room: RoomType, quote: any) => void;
}

export default function PropertyDetailModal({
  property,
  checkIn,
  checkOut,
  onClose,
  onStartBooking
}: PropertyDetailModalProps) {
  const [selectedRoom, setSelectedRoom] = useState<RoomType | null>(property.rooms?.[0] || null);
  const [priceQuote, setPriceQuote] = useState<any>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);

  useEffect(() => {
    if (selectedRoom) {
      setLoadingQuote(true);
      calculatePriceWithPythonEngine({
        base_rate_per_night: selectedRoom.basePricePerNight,
        currency: 'USD',
        check_in: checkIn,
        check_out: checkOut,
        occupancy: { adults: 2, children: 0 }
      })
        .then((quote) => setPriceQuote(quote))
        .catch(() => {})
        .finally(() => setLoadingQuote(false));
    }
  }, [selectedRoom, checkIn, checkOut]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                {property.propertyType}
              </span>
              <div className="flex items-center gap-1 text-amber-500 text-xs font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-500" />
                <span>{property.starRating} Stars</span>
              </div>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">{property.title}</h2>
            <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>{property.addressLine}, {property.city}, {property.country}</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-6">
          {/* Description & Policy */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-slate-700 max-w-xl">{property.description}</p>
            <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium space-y-1 flex-shrink-0">
              <div className="flex items-center gap-1.5 text-teal-700 font-bold">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                <span>{property.cancellationPolicy} Policy</span>
              </div>
              <p className="text-[11px] text-slate-500">
                {property.cancellationPolicy === 'FLEXIBLE'
                  ? 'Free cancellation up to 24h prior to check-in.'
                  : property.cancellationPolicy === 'MODERATE'
                  ? 'Full refund > 5 days, 50% refund within 48h-120h.'
                  : '50% refund > 14 days, non-refundable within 14 days.'}
              </p>
            </div>
          </div>

          {/* Room Selection */}
          <div>
            <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-600" />
              <span>Select Your Room Option</span>
            </h3>

            <div className="space-y-3">
              {(property.rooms || []).map((room) => {
                const isSelected = selectedRoom?.id === room.id;
                return (
                  <div
                    key={room.id}
                    onClick={() => setSelectedRoom(room)}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isSelected
                        ? 'border-teal-500 bg-teal-50/30 shadow-md'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm sm:text-base text-slate-900">{room.name}</h4>
                        <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                          {room.bedConfiguration}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{room.description}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>Max Occupancy: {room.maxOccupancy} Guests</span>
                        <span>•</span>
                        <span>Available Units: {room.totalPhysicalUnits}</span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                      <div className="text-right">
                        <span className="text-lg sm:text-xl font-black text-slate-900">${room.basePricePerNight}</span>
                        <span className="text-xs text-slate-500"> / night</span>
                      </div>
                      <button
                        type="button"
                        className={`mt-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                          isSelected
                            ? 'bg-teal-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pricing Calculation Breakdown (Python Engine Quote) */}
          {selectedRoom && priceQuote && (
            <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-400" />
                  <span className="font-bold text-sm text-teal-300">Live Dynamic Rate Calculation (Python Engine)</span>
                </div>
                <span className="text-xs text-slate-400">{checkIn} to {checkOut} ({priceQuote.total_nights} nights)</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Room Subtotal:</span>
                  <span className="font-bold text-sm">${priceQuote.room_subtotal}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Taxes (12%):</span>
                  <span className="font-bold text-sm">${priceQuote.tax_amount}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">City Tourist Fee:</span>
                  <span className="font-bold text-sm">${priceQuote.city_fee_total}</span>
                </div>
                <div className="text-right">
                  <span className="text-teal-400 block font-semibold">Total Amount:</span>
                  <span className="font-extrabold text-lg text-white">${priceQuote.final_total} {priceQuote.currency}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-6 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3 rounded-b-3xl">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors"
          >
            Close
          </button>
          <button
            disabled={!selectedRoom || loadingQuote}
            onClick={() => selectedRoom && onStartBooking(selectedRoom, priceQuote)}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white text-xs font-bold shadow-lg shadow-teal-500/20 flex items-center gap-2 transition-all hover:scale-[1.02] disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock Inventory & Proceed to Checkout</span>
          </button>
        </div>
      </div>
    </div>
  );
}
