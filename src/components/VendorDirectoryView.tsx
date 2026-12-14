'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { Building2, Search, ExternalLink, MapPin, Mail, Phone, Plus, Star, Boxes, FileText, ArrowRight, ShieldCheck } from 'lucide-react';

interface EnrichedVendor {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  status: string;
  primaryContact: string;
  rating: number;
  assignedLinesCount: number;
  assignedPoCount: number;
  assignedPoNumbers: string[];
  openConcernsCount: number;
  completedLinesCount: number;
  totalOrderedQuantity: number;
  totalDeliveredQuantity: number;
}

export function VendorDirectoryView() {
  const { navigateToVendor, refreshTrigger, showNotification, currentUser } = useApp();
  const [vendors, setVendors] = useState<EnrichedVendor[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  // New vendor form state
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newContact, setNewContact] = useState('');

  useEffect(() => {
    fetch('/api/vendors')
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setVendors(res.data);
      })
      .catch((err) => console.error(err));
  }, [refreshTrigger]);

  const filteredVendors = useMemo(() => {
    if (!searchQuery.trim()) return vendors;
    const q = searchQuery.toLowerCase().trim();
    return vendors.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.code.toLowerCase().includes(q) ||
        v.location.toLowerCase().includes(q) ||
        v.primaryContact.toLowerCase().includes(q)
    );
  }, [vendors, searchQuery]);

  const totalContractedUnits = vendors.reduce((acc, v) => acc + v.totalOrderedQuantity, 0);
  const totalDeliveredUnits = vendors.reduce((acc, v) => acc + v.totalDeliveredQuantity, 0);
  const totalAssignedLines = vendors.reduce((acc, v) => acc + v.assignedLinesCount, 0);

  const handleRegisterVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode || !newName || !newEmail) {
      showNotification('Code, Name, and Email are required.', 'error');
      return;
    }

    try {
      const res = await fetch('/api/vendors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newCode,
          name: newName,
          email: newEmail,
          phone: newPhone || '+41 43 000 00 00',
          location: newLocation || 'Zurich, Switzerland',
          primaryContact: newContact || 'Vendor Liaison',
          status: 'ACTIVE',
          rating: 4.8,
          actorId: currentUser.id,
        }),
      });
      const json = await res.json();
      if (json.success) {
        showNotification(`Vendor "${newName}" successfully registered.`, 'success');
        setIsRegisterModalOpen(false);
        setNewCode('');
        setNewName('');
        setNewEmail('');
        setNewPhone('');
        setNewLocation('');
        setNewContact('');
        // Refresh vendors
        const vRes = await fetch('/api/vendors').then((r) => r.json());
        if (vRes.success) setVendors(vRes.data);
      } else {
        showNotification(json.error || 'Registration failed.', 'error');
      }
    } catch {
      showNotification('Error registering vendor.', 'error');
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-lg border border-[#E2E5E9] shadow-subtle">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#16834A]"></span>
            <span className="text-[11px] font-bold text-[#626B76] uppercase tracking-wider font-mono">
              Supplier Relationship Management
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#17191D] mt-1 flex items-center space-x-2">
            <span>Authorized Industrial Vendor Roster</span>
          </h1>
          <p className="text-xs text-[#626B76] mt-0.5">
            Consolidated cross-PO vendor portfolios, delivery compliance records, contact directories, and qualification tiers.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search vendor name, code, location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F8FAFC] border border-[#E2E5E9] rounded-md text-[#17191D] placeholder-[#94A3B8] focus:outline-none focus:border-[#FF000F] focus:ring-1 focus:ring-[#FF000F]"
            />
          </div>

          <button
            onClick={() => setIsRegisterModalOpen(true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white text-xs font-semibold shadow-xs transition active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Vendor</span>
          </button>
        </div>
      </div>

      {/* Roster KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="bg-white border border-[#E2E5E9] p-4 rounded-lg shadow-subtle hover:border-[#CBD5E1] transition">
          <div className="text-[#626B76] font-semibold text-[10.5px] uppercase tracking-wider font-mono">Authorized Suppliers</div>
          <div className="text-2xl font-black font-mono text-[#17191D] mt-1.5 tabular-nums tracking-tight">{vendors.length}</div>
          <div className="text-[10px] text-[#16834A] mt-0.5 font-semibold">100% active ABB qualification</div>
        </div>
        <div className="bg-white border border-[#E2E5E9] p-4 rounded-lg shadow-subtle hover:border-[#CBD5E1] transition">
          <div className="text-[#626B76] font-semibold text-[10.5px] uppercase tracking-wider font-mono">Total Assigned Lines</div>
          <div className="text-2xl font-black font-mono text-[#0058A8] mt-1.5 tabular-nums tracking-tight">{totalAssignedLines}</div>
          <div className="text-[10px] text-[#626B76] mt-0.5">Across all commercial POs</div>
        </div>
        <div className="bg-white border border-[#E2E5E9] p-4 rounded-lg shadow-subtle hover:border-[#CBD5E1] transition">
          <div className="text-[#626B76] font-semibold text-[10.5px] uppercase tracking-wider font-mono">Contracted Volume</div>
          <div className="text-2xl font-black font-mono text-[#17191D] mt-1.5 tabular-nums tracking-tight">{totalContractedUnits.toLocaleString()}</div>
          <div className="text-[10px] text-[#626B76] mt-0.5 font-medium">Total baseline units</div>
        </div>
        <div className="bg-white border border-[#BCE3C8] p-4 rounded-lg shadow-subtle hover:border-[#16834A] transition bg-[#F9FDF9]">
          <div className="text-[#16834A] font-semibold text-[10.5px] uppercase tracking-wider font-mono">Delivered Volume</div>
          <div className="text-2xl font-black font-mono text-[#16834A] mt-1.5 tabular-nums tracking-tight">{totalDeliveredUnits.toLocaleString()}</div>
          <div className="text-[10.5px] text-[#16834A] mt-0.5 font-bold font-mono">Physical receipts verified</div>
        </div>
      </div>

      {/* Vendor Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredVendors.map((vendor) => {
          const completionPct = vendor.totalOrderedQuantity > 0
            ? Math.round((vendor.totalDeliveredQuantity / vendor.totalOrderedQuantity) * 100)
            : 0;

          return (
            <div
              key={vendor.id}
              className="bg-white border border-[#E2E5E9] hover:border-[#CBD5E1] rounded-lg p-5 shadow-subtle flex flex-col justify-between transition hover:shadow-card group"
            >
              <div>
                <div className="flex items-start justify-between pb-3 border-b border-[#EDF0F3]">
                  <div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#F1F5F9] text-[#17191D] border border-[#CBD5E1] font-bold">
                      {vendor.code}
                    </span>
                    <h3
                      className="font-bold text-sm text-[#17191D] mt-2 group-hover:text-[#FF000F] cursor-pointer transition"
                      onClick={() => navigateToVendor(vendor.id)}
                    >
                      {vendor.name}
                    </h3>
                  </div>
                  <div className="flex items-center space-x-1 text-xs text-[#B7791F] bg-[#FEF7EC] px-2 py-0.5 rounded border border-[#FDE68A] font-bold">
                    <Star className="w-3 h-3 fill-[#B7791F]" />
                    <span>{vendor.rating}</span>
                  </div>
                </div>

                <div className="mt-3.5 space-y-2 text-xs text-[#626B76]">
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-3.5 h-3.5 text-[#94A3B8] flex-shrink-0" />
                    <span className="truncate">{vendor.location}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Mail className="w-3.5 h-3.5 text-[#94A3B8] flex-shrink-0" />
                    <span className="truncate">{vendor.email}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Phone className="w-3.5 h-3.5 text-[#94A3B8] flex-shrink-0" />
                    <span>{vendor.phone}</span>
                  </div>
                </div>

                {/* Assigned Material Lines and POs summary */}
                <div className="mt-4 pt-3 border-t border-[#EDF0F3] grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-[#F8FAFC] p-2.5 rounded border border-[#E2E5E9]">
                    <div className="text-[10px] text-[#626B76] font-semibold flex items-center space-x-1 uppercase font-mono">
                      <Boxes className="w-3 h-3 text-[#FF000F]" />
                      <span>Material Lines</span>
                    </div>
                    <div className="font-bold text-[#17191D] font-mono mt-1 text-base">
                      {vendor.assignedLinesCount} Lines
                    </div>
                  </div>

                  <div className="bg-[#F8FAFC] p-2.5 rounded border border-[#E2E5E9]">
                    <div className="text-[10px] text-[#626B76] font-semibold flex items-center space-x-1 uppercase font-mono">
                      <FileText className="w-3 h-3 text-[#0058A8]" />
                      <span>Assigned POs</span>
                    </div>
                    <div className="font-bold text-[#17191D] font-mono mt-1 text-base">
                      {vendor.assignedPoCount} Orders
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-3 bg-[#F8FAFC] p-2.5 rounded border border-[#E2E5E9]">
                  <div className="flex justify-between text-[10.5px] text-[#626B76] font-semibold mb-1.5 font-mono">
                    <span>Fulfillment Rate</span>
                    <span className="font-bold text-[#16834A]">{completionPct}% ({vendor.totalDeliveredQuantity}/{vendor.totalOrderedQuantity})</span>
                  </div>
                  <div className="w-full bg-[#E2E5E9] rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-[#16834A] h-full rounded-full transition-all"
                      style={{ width: `${completionPct}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Action */}
              <div className="mt-4 pt-3.5 border-t border-[#EDF0F3] flex items-center justify-between">
                <span className="text-[11px] text-[#626B76] font-mono truncate max-w-[150px]">
                  {vendor.assignedPoNumbers.join(', ')}
                </span>
                <button
                  onClick={() => navigateToVendor(vendor.id)}
                  className="px-3 py-1.5 rounded bg-white hover:bg-[#FFF5F5] text-[#17191D] hover:text-[#FF000F] border border-[#E2E5E9] hover:border-[#FECACA] text-xs font-semibold flex items-center space-x-1 transition shadow-xs"
                >
                  <span>View Portfolio</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Register Vendor Modal */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E5E9] rounded-lg max-w-md w-full p-5 shadow-elevated">
            <h2 className="text-base font-bold text-[#202124] mb-1">Register New Industrial Vendor</h2>
            <p className="text-xs text-[#626B76] mb-4">
              Add an authorized vendor partner. Purchase order material lines can subsequently be routed to this supplier.
            </p>

            <form onSubmit={handleRegisterVendor} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Vendor Code *</label>
                <input
                  type="text"
                  placeholder="e.g. VEND-ABB-DRV"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F] font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Legal Entity Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Precision Actuators AG"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                  required
                />
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Official Contact Email *</label>
                <input
                  type="email"
                  placeholder="orders@precision-actuators.ch"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[#202124] mb-1 font-semibold">Phone</label>
                  <input
                    type="text"
                    placeholder="+41 44 123 45 67"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                  />
                </div>
                <div>
                  <label className="block text-[#202124] mb-1 font-semibold">Location</label>
                  <input
                    type="text"
                    placeholder="Baden, Switzerland"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Primary Operations Contact</label>
                <input
                  type="text"
                  placeholder="e.g. Thomas Berger (Plant Director)"
                  value={newContact}
                  onChange={(e) => setNewContact(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                />
              </div>

              <div className="pt-3 border-t border-[#EDF0F3] flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="px-3 py-1.5 rounded bg-[#F5F6F8] text-[#626B76] hover:text-[#202124] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white font-semibold text-xs shadow-xs"
                >
                  Register Vendor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
