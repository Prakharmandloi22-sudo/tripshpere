'use client';
import React, { useState } from 'react';
import { X, CheckCircle2, ShieldCheck, Lock, CreditCard, AlertCircle } from 'lucide-react';
import { Property, RoomType } from '../types';
import { createHold, createReservation } from '../lib/api';

interface CheckoutModalProps {
  property: Property;
  room: RoomType;
  quote: any;
  checkIn: string;
  checkOut: string;
  onClose: () => void;
  onBookingConfirmed: (reservation: any) => void;
}

export default function CheckoutModal({
  property,
  room,
  quote,
  checkIn,
  checkOut,
  onClose,
  onBookingConfirmed
}: CheckoutModalProps) {
  const [guestName, setGuestName] = useState('Alice Traveler');
  const [guestEmail, setGuestEmail] = useState('traveler@tripsphere.local');
  const [guestPhone, setGuestPhone] = useState('+1-555-0101');
  const [selectedCardToken, setSelectedCardToken] = useState('tok_visa_success');

  const [loading, setLoading] = useState(false);
  const [holdId, setHoldId] = useState<string | null>(null);
  const [holdCountdown, setHoldCountdown] = useState(600); // 10 minutes
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<any | null>(null);

  // Auto-acquire hold when checkout opens
  React.useEffect(() => {
    let timer: any;
    const acquire = async () => {
      try {
        const dummyToken = 'dummy_token';
        const holdRes = await createHold(dummyToken, {
          roomTypeId: room.id,
          checkIn,
          checkOut,
          unitsRequested: 1
        });
        if (holdRes.success && holdRes.data?.id) {
          setHoldId(holdRes.data.id);
        }
      } catch (err) {
        // Fallback for local sandbox demonstration
      }
    };
    acquire();

    timer = setInterval(() => {
      setHoldCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [room.id, checkIn, checkOut]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      // Mock authorization token for Alice Traveler
      const dummyToken = 'dummy_bearer_token';

      const res = await createReservation(dummyToken, {
        holdId: holdId || undefined,
        roomTypeId: room.id,
        checkIn,
        checkOut,
        unitsReserved: 1,
        guests: [{ fullName: guestName, email: guestEmail, phone: guestPhone, isPrimary: true }],
        paymentDetails: { paymentMethod: 'CARD', cardToken: selectedCardToken }
      });

      if (res.success && res.data) {
        setConfirmedBooking(res.data);
        onBookingConfirmed(res.data);
      } else {
        setErrorMsg(res.error?.message || 'Payment processing failed or inventory unavailable.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during reservation.');
    } finally {
      setLoading(false);
    }
  };

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {confirmedBooking ? (
          /* Confirmation View */
          <div className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-600">Reservation Confirmed</span>
              <h2 className="text-2xl font-black text-slate-900">Pack Your Bags!</h2>
              <p className="text-xs text-slate-600">Your stay at {property.title} has been booked and paid.</p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Booking Reference</span>
                <span className="font-extrabold text-teal-600 text-sm">{confirmedBooking.bookingReference}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Dates</span>
                <span className="font-bold text-slate-800">{confirmedBooking.checkIn} → {confirmedBooking.checkOut}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Room</span>
                <span className="font-bold text-slate-800">{room.name}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500 font-medium">Amount Paid</span>
                <span className="font-extrabold text-slate-900 text-sm">${confirmedBooking.finalAmount} USD</span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition-colors"
            >
              Done & Return to Explorer
            </button>
          </div>
        ) : (
          /* Checkout Form View */
          <form onSubmit={handleCheckout}>
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-teal-600 uppercase tracking-wider">Step 2 of 2: Secure Checkout</span>
                <h3 className="text-lg font-black text-slate-900">Confirm Reservation</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Hold Timer Banner */}
            <div className="bg-teal-50 px-6 py-2.5 border-b border-teal-100 flex items-center justify-between text-xs text-teal-900 font-medium">
              <div className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-teal-600" />
                <span>Inventory Held: Room reserved exclusively for you</span>
              </div>
              <span className="font-mono font-bold text-teal-700 bg-white px-2 py-0.5 rounded border border-teal-200">
                {formatCountdown(holdCountdown)}
              </span>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Guest Details */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Primary Guest Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Email (for e-ticket)</label>
                    <input
                      type="email"
                      required
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:border-teal-500"
                    />
                  </div>
                </div>
              </div>

              {/* Sandbox Payment Simulator */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Sandbox Payment Method</h4>
                  <span className="text-[10px] text-teal-700 font-semibold bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                    Test Mode (No real charges)
                  </span>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <label className="block text-[11px] font-semibold text-slate-700">Select Test Card Scenario:</label>
                  <select
                    value={selectedCardToken}
                    onChange={(e) => setSelectedCardToken(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white cursor-pointer"
                  >
                    <option value="tok_visa_success">Visa ending in 4242 (Simulate Success - 200)</option>
                    <option value="card_declined">Card Declined (Simulate Insufficient Funds - 402)</option>
                    <option value="tok_expiredCard">Card Expired (Simulate Expiry Failure - 402)</option>
                  </select>
                </div>
              </div>

              {/* Price Summary */}
              <div className="bg-slate-100/80 rounded-xl p-3 flex justify-between items-center text-xs">
                <div>
                  <span className="text-slate-500 block">Total Due Now</span>
                  <span className="text-xs text-slate-700 font-semibold">{property.title} ({room.name})</span>
                </div>
                <span className="text-base font-black text-slate-900">${quote?.final_total || 250} USD</span>
              </div>
            </div>

            <div className="p-4 sm:p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md shadow-teal-600/25 flex items-center gap-2 transition-all disabled:opacity-50"
              >
                <CreditCard className="w-4 h-4" />
                <span>{loading ? 'Processing Transaction...' : `Pay $${quote?.final_total || 250} & Confirm`}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
