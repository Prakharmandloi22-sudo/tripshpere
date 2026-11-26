'use client';
import React, { useState } from 'react';
import { ShieldCheck, Database, Unlock, AlertCircle } from 'lucide-react';

export default function AdminSupportPortal() {
  const [holds, setHolds] = useState<any[]>([
    {
      id: 'hold_demo_9821',
      roomTypeId: 'room-paris-deluxe',
      unitsHeld: 1,
      checkIn: '2026-11-20',
      checkOut: '2026-11-23',
      status: 'ACTIVE',
      expiresIn: '4m 12s'
    }
  ]);

  const [auditLogs, setAuditLogs] = useState<any[]>([
    { id: 'log_01', entityName: 'RESERVATION', action: 'RESERVATION_CONFIRMED', actorRole: 'TRAVELER', timestamp: '2026-11-26 12:40:10 UTC' },
    { id: 'log_02', entityName: 'INVENTORY_HOLD', action: 'HOLD_ACQUIRED', actorRole: 'TRAVELER', timestamp: '2026-11-26 12:35:01 UTC' },
    { id: 'log_03', entityName: 'PAYMENT', action: 'PAYMENT_CAPTURED', actorRole: 'SYSTEM_SANDBOX', timestamp: '2026-11-26 12:40:08 UTC' }
  ]);

  const handleForceRelease = (holdId: string) => {
    setHolds(holds.filter(h => h.id !== holdId));
    setAuditLogs([
      { id: `log_${Date.now()}`, entityName: 'INVENTORY_HOLD', action: 'FORCE_RELEASED', actorRole: 'SUPPORT_AGENT', timestamp: new Date().toISOString() },
      ...auditLogs
    ]);
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-indigo-600" />
          <span>Support Agent & Platform Audit Console</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Live inspection of temporary inventory holds, incident remediation, and immutable transactional audit logs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Holds Inspector */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Database className="w-4 h-4 text-indigo-600" />
              <span>Active Inventory Holds</span>
            </h3>
            <span className="text-xs bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full">
              {holds.length} Held
            </span>
          </div>

          {holds.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">No stuck holds currently active.</p>
          ) : (
            <div className="space-y-2">
              {holds.map((h) => (
                <div key={h.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-800">{h.id}</span>
                    <span className="text-slate-500 block text-[11px]">{h.checkIn} to {h.checkOut} ({h.unitsHeld} unit)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-indigo-600 text-[11px]">{h.expiresIn}</span>
                    <button
                      onClick={() => handleForceRelease(h.id)}
                      className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-[10px] flex items-center gap-1"
                    >
                      <Unlock className="w-3 h-3" />
                      <span>Release Hold</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Audit Log Stream */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900">Audit Trail (Immutable Ledger)</h3>
            <span className="text-xs text-slate-400">Security & Compliance</span>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs flex justify-between items-center">
                <div>
                  <span className="font-bold text-slate-800">{log.action}</span>
                  <span className="text-[10px] text-slate-400 block">{log.entityName} • By {log.actorRole}</span>
                </div>
                <span className="text-[10px] font-mono text-slate-500">{log.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
