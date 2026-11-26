'use client';
import React, { useState } from 'react';
import { Ticket, Calendar, MapPin, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { Reservation } from '../types';
import { cancelBooking } from '../lib/api';

interface MyTripsViewProps {
  reservations: Reservation[];
  onReservationUpdated: () => void;
}

export default function MyTripsView({ reservations, onReservationUpdated }: MyTripsViewProps) {
  const [cancellingRef, setCancellingRef] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('Change of schedule');
  const [loading, setLoading] = useState(false);
  const [cancelResult, setCancelResult] = useState<any | null>(null);

  const handleCancel = async (bookingRef: string) => {
    setLoading(true);
    try {
      const dummyToken = 'dummy_token';
      const res = await cancelBooking(dummyToken, bookingRef, cancelReason);
      if (res.success && res.data) {
        setCancelResult(res.data);
        onReservationUpdated();
      }
    } catch (err) {
      alert('Failed to cancel reservation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <Ticket className="w-6 h-6 text-teal-600" />
          <span>My Reservations & Itineraries</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Review your upcoming stays, inspect booking references, or manage cancellations per property policies.
        </p>
      </div>

      {reservations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Ticket className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-800 text-sm">No reservations yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Explore our curated luxury and boutique hotels, lock a room hold, and complete your first reservation!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reservations.map((res) => {
            const isCancelled = res.status === 'CANCELLED';
            return (
              <div
                key={res.id || res.bookingReference}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
                    {res.bookingReference}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isCancelled
                        ? 'bg-red-100 text-red-700'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {res.status}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-base text-slate-900">{res.propertyTitle || 'Paris Grand Hotel'}</h4>
                  <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{res.propertyCity || 'Paris, France'} • {res.roomName || 'Deluxe King'}</span>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block font-medium">Check-In</span>
                    <span className="font-bold text-slate-800">{res.checkIn}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Check-Out</span>
                    <span className="font-bold text-slate-800">{res.checkOut}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Total Paid</span>
                    <span className="font-extrabold text-slate-900">${res.finalAmount} USD</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Units</span>
                    <span className="font-bold text-slate-800">{res.unitsReserved} Room</span>
                  </div>
                </div>

                {!isCancelled && (
                  <div className="pt-2 border-t border-slate-100 flex justify-end">
                    <button
                      onClick={() => setCancellingRef(res.bookingReference)}
                      className="text-xs text-red-600 hover:text-red-700 font-bold px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      Cancel Reservation
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Cancellation Modal */}
      {cancellingRef && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            {cancelResult ? (
              <div className="text-center space-y-3">
                <CheckCircle className="w-12 h-12 text-teal-600 mx-auto" />
                <h3 className="font-bold text-lg text-slate-900">Cancellation Processed</h3>
                <p className="text-xs text-slate-600">{cancelResult.message}</p>
                <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-1 text-left">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cancellation Fee:</span>
                    <span className="font-bold">${cancelResult.cancellationFee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Refund Issued:</span>
                    <span className="font-bold text-teal-600">${cancelResult.refundAmount}</span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setCancelResult(null);
                    setCancellingRef(null);
                  }}
                  className="w-full py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 text-amber-600">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <h3 className="font-bold text-base text-slate-900">Cancel Reservation #{cancellingRef}?</h3>
                </div>
                <p className="text-xs text-slate-600">
                  Refund will be calculated dynamically according to property policy tier (FLEXIBLE, MODERATE, or STRICT) and hours before check-in.
                </p>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Reason for Cancellation</label>
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-xs font-medium focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => setCancellingRef(null)}
                    className="px-3 py-1.5 text-xs font-bold text-slate-600"
                  >
                    Keep Booking
                  </button>
                  <button
                    disabled={loading}
                    onClick={() => handleCancel(cancellingRef)}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-md transition-all disabled:opacity-50"
                  >
                    {loading ? 'Evaluating Policy...' : 'Confirm Cancellation'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
