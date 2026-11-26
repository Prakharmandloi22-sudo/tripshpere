'use client';
import React from 'react';
import { Compass, User, Building, ShieldCheck, LogOut, Ticket } from 'lucide-react';
import { UserRole } from '../types';

interface NavbarProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  activeTab: 'search' | 'my-trips' | 'manager' | 'admin';
  onTabChange: (tab: 'search' | 'my-trips' | 'manager' | 'admin') => void;
}

export default function Navbar({ currentRole, onRoleChange, activeTab, onTabChange }: NavbarProps) {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div
          onClick={() => onTabChange('search')}
          className="flex items-center gap-2 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-teal-500/20 group-hover:scale-105 transition-transform">
            <Compass className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-teal-400 to-blue-400 bg-clip-text text-transparent">
              TripSphere
            </span>
            <span className="hidden sm:inline-block ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-teal-400 border border-teal-500/20">
              Enterprise v1.0
            </span>
          </div>
        </div>

        {/* Center Nav tabs */}
        <nav className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={() => onTabChange('search')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'search'
                ? 'bg-teal-500 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            Explore Hotels
          </button>

          <button
            onClick={() => onTabChange('my-trips')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
              activeTab === 'my-trips'
                ? 'bg-teal-500 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Ticket className="w-4 h-4" />
            <span>My Trips</span>
          </button>

          {(currentRole === 'PROPERTY_MANAGER' || currentRole === 'PLATFORM_ADMIN') && (
            <button
              onClick={() => onTabChange('manager')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
                activeTab === 'manager'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Building className="w-4 h-4" />
              <span>Property Portal</span>
            </button>
          )}

          {(currentRole === 'SUPPORT_AGENT' || currentRole === 'PLATFORM_ADMIN') && (
            <button
              onClick={() => onTabChange('admin')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
                activeTab === 'admin'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin / Audit</span>
            </button>
          )}
        </nav>

        {/* Role Selector (for multi-role testing in LMS evaluation) */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xs">
            <User className="w-3.5 h-3.5 text-teal-400" />
            <span className="text-slate-400 hidden md:inline">Role:</span>
            <select
              value={currentRole}
              onChange={(e) => onRoleChange(e.target.value as UserRole)}
              className="bg-transparent text-white font-medium focus:outline-none cursor-pointer text-xs"
            >
              <option value="TRAVELER" className="bg-slate-900 text-white">Traveler</option>
              <option value="PROPERTY_MANAGER" className="bg-slate-900 text-white">Property Manager</option>
              <option value="SUPPORT_AGENT" className="bg-slate-900 text-white">Support Agent</option>
              <option value="PLATFORM_ADMIN" className="bg-slate-900 text-white">Platform Admin</option>
            </select>
          </div>
        </div>
      </div>
    </header>
  );
}
