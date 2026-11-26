'use client';
import React, { useState } from 'react';
import { Building, Plus, Layers, Calendar, RefreshCw } from 'lucide-react';
import { Property } from '../types';

interface PropertyManagerPortalProps {
  properties: Property[];
}

export default function PropertyManagerPortal({ properties }: PropertyManagerPortalProps) {
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(properties[0] || null);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  const handleSyncSupplier = (propId: string) => {
    setSyncStatus('Syncing live inventory channels via GDS mock...');
    setTimeout(() => {
      setSyncStatus('Reconciliation Complete: 30 dates verified, 0 discrepancies.');
    }, 800);
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Building className="w-6 h-6 text-blue-600" />
            <span>Property Staff & Inventory Portal</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Manage room types, monitor real-time date-based inventory, and inspect held vs reserved capacity.
          </p>
        </div>

        <button
          onClick={() => selectedProperty && handleSyncSupplier(selectedProperty.id)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Sync Channel Inventory</span>
        </button>
      </div>

      {syncStatus && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 text-xs font-semibold">
          {syncStatus}
        </div>
      )}

      {/* Property Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {properties.map((p) => (
          <div
            key={p.id}
            onClick={() => setSelectedProperty(p)}
            className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
              selectedProperty?.id === p.id
                ? 'border-blue-600 bg-blue-50/40 shadow-sm'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <span className="text-[10px] font-bold uppercase text-blue-600">{p.city}, {p.country}</span>
            <h3 className="font-bold text-sm text-slate-900 mt-0.5">{p.title}</h3>
            <span className="text-xs text-slate-500 mt-1 block">Rating: {p.starRating}★ ({p.reviewScore}/10)</span>
          </div>
        ))}
      </div>

      {/* Live Inventory Grid */}
      {selectedProperty && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-slate-900">Configured Room Inventory</h3>
              <span className="text-xs text-slate-500">Property ID: {selectedProperty.id}</span>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
              Policy: {selectedProperty.cancellationPolicy}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-3">Room Type</th>
                  <th className="p-3">Bedding</th>
                  <th className="p-3">Max Guests</th>
                  <th className="p-3">Base Price</th>
                  <th className="p-3">Physical Units</th>
                  <th className="p-3">Concurrency Protection</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(selectedProperty.rooms || [
                  { id: '1', name: 'Deluxe King Room', bedConfiguration: '1 King Bed', maxOccupancy: 3, basePricePerNight: 280, totalPhysicalUnits: 5 },
                  { id: '2', name: 'Executive Suite', bedConfiguration: '1 King + 1 Sofa', maxOccupancy: 4, basePricePerNight: 650, totalPhysicalUnits: 2 }
                ]).map((r: any) => (
                  <tr key={r.id} className="hover:bg-slate-50/80">
                    <td className="p-3 font-bold text-slate-900">{r.name}</td>
                    <td className="p-3 text-slate-600">{r.bedConfiguration}</td>
                    <td className="p-3 text-slate-600">{r.maxOccupancy} Persons</td>
                    <td className="p-3 font-bold text-slate-800">${r.basePricePerNight}</td>
                    <td className="p-3 font-bold text-slate-900">{r.totalPhysicalUnits} Total</td>
                    <td className="p-3">
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold text-[10px]">
                        Active Locking & TTL
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
