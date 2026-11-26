'use client';
import React, { useState } from 'react';
import { Search, Calendar, Users, MapPin } from 'lucide-react';

interface SearchHeroProps {
  onSearch: (params: { destination: string; checkIn: string; checkOut: string; guests: number }) => void;
  initialDestination?: string;
}

export default function SearchHero({ onSearch, initialDestination = '' }: SearchHeroProps) {
  const today = new Date();
  const defaultCheckIn = new Date(today);
  defaultCheckIn.setDate(today.getDate() + 7);
  const defaultCheckOut = new Date(defaultCheckIn);
  defaultCheckOut.setDate(defaultCheckIn.getDate() + 3);

  const [destination, setDestination] = useState(initialDestination);
  const [checkIn, setCheckIn] = useState(defaultCheckIn.toISOString().split('T')[0]);
  const [checkOut, setCheckOut] = useState(defaultCheckOut.toISOString().split('T')[0]);
  const [guests, setGuests] = useState(2);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({ destination, checkIn, checkOut, guests });
  };

  return (
    <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 text-white py-14 px-4 sm:px-6 lg:px-8 border-b border-slate-800 shadow-inner">
      <div className="max-w-5xl mx-auto text-center space-y-4">
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
          Find Your Haven. <span className="bg-gradient-to-r from-teal-400 to-cyan-300 bg-clip-text text-transparent">Reserve With Confidence.</span>
        </h1>
        <p className="text-slate-300 max-w-2xl mx-auto text-sm sm:text-base">
          Real-time date inventory, guaranteed holds without double-booking, and verified cancellation policies.
        </p>

        {/* Search Widget */}
        <form
          onSubmit={handleSubmit}
          className="mt-8 bg-white/95 backdrop-blur-md p-3 sm:p-4 rounded-2xl shadow-2xl text-slate-900 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center border border-white/20"
        >
          {/* Destination */}
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 rounded-xl">
            <MapPin className="w-5 h-5 text-teal-600 flex-shrink-0" />
            <div className="text-left w-full">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Destination</label>
              <input
                type="text"
                placeholder="Paris, Tokyo, New York..."
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none placeholder-slate-400"
              />
            </div>
          </div>

          {/* Dates */}
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 rounded-xl">
            <Calendar className="w-5 h-5 text-teal-600 flex-shrink-0" />
            <div className="text-left w-full">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Check-in / Check-out</label>
              <div className="flex items-center gap-1 text-xs font-semibold">
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="bg-transparent focus:outline-none w-24 text-slate-800"
                />
                <span className="text-slate-400">→</span>
                <input
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="bg-transparent focus:outline-none w-24 text-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Guests */}
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 rounded-xl">
            <Users className="w-5 h-5 text-teal-600 flex-shrink-0" />
            <div className="text-left w-full">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Guests</label>
              <select
                value={guests}
                onChange={(e) => setGuests(parseInt(e.target.value))}
                className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value={1}>1 Adult</option>
                <option value={2}>2 Adults</option>
                <option value={3}>3 Guests</option>
                <option value={4}>4 Guests</option>
              </select>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full h-full min-h-[48px] bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-teal-500/25 transition-all hover:scale-[1.02]"
          >
            <Search className="w-5 h-5" />
            <span>Search</span>
          </button>
        </form>
      </div>
    </div>
  );
}
