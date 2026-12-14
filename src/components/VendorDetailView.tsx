'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { Vendor, MaterialLine, DeliveryTransaction, ConcernReport } from '@/domain/types';
import {
  Building2,
  Boxes,
  FileText,
  MapPin,
  Mail,
  Phone,
  Search,
  ArrowLeft,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  TrendingUp,
  Star,
  ArrowRight,
} from 'lucide-react';

export function VendorDetailView() {
  const {
    selectedVendorId,
    setActiveTab,
    navigateToMaterial,
    navigateToPo,
    refreshTrigger,
  } = useApp();

  const [vendorData, setVendorData] = useState<{
    vendor: Vendor;
    portfolio: MaterialLine[];
    assignedPoNumbers: string[];
    recentDeliveries: DeliveryTransaction[];
    concerns: ConcernReport[];
    totalAssignedLines: number;
    activePoCount: number;
  } | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    if (!selectedVendorId) return;
    setIsLoading(true);
    fetch(`/api/vendors/${selectedVendorId}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setVendorData(res.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, [selectedVendorId, refreshTrigger]);

  const filteredPortfolio = useMemo(() => {
    if (!vendorData) return [];
    return vendorData.portfolio.filter((line) => {
      if (statusFilter !== 'ALL' && line.status !== statusFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase().trim();
        return (
          line.productShortName.toLowerCase().includes(q) ||
          line.materialNumber.toLowerCase().includes(q) ||
          line.poNumber.toLowerCase().includes(q) ||
          line.itemNumber.includes(q)
        );
      }
      return true;
    });
  }, [vendorData, searchQuery, statusFilter]);

  if (isLoading || !vendorData) {
    return (
      <div className="p-12 text-center text-[#626B76]">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF000F] mb-3"></div>
        <p className="text-xs font-medium">Loading vendor dossier and cross-PO assignments...</p>
      </div>
    );
  }

  const { vendor, portfolio, assignedPoNumbers, recentDeliveries, concerns } = vendorData;

  const totalOrdered = portfolio.reduce((acc, l) => acc + l.orderedQuantity, 0);
  const totalDelivered = portfolio.reduce((acc, l) => acc + l.confirmedDeliveredQuantity, 0);
  const totalRemaining = Math.max(0, totalOrdered - totalDelivered);
  const completionPct = totalOrdered > 0 ? Math.round((totalDelivered / totalOrdered) * 100) : 0;

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto">
      {/* Back button & Breadcrumb */}
      <div className="flex items-center space-x-2 text-xs text-[#626B76]">
        <button
          onClick={() => setActiveTab('vendors')}
          className="flex items-center space-x-1 hover:text-[#17191D] transition font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Vendor Directory</span>
        </button>
        <span>/</span>
        <span className="text-[#17191D] font-bold">{vendor.name}</span>
      </div>

      {/* Vendor Profile Card */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 shadow-subtle abb-indicator-top">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-[#F1F5F9] text-[#17191D] border border-[#CBD5E1]">
                {vendor.code}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#EBF7EE] text-[#16834A] border border-[#BCE3C8]">
                <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                Qualified Industrial Supplier
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#17191D] mt-2">{vendor.name}</h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#626B76] mt-2">
              <span className="flex items-center space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span>{vendor.location}</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <Mail className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span className="font-mono">{vendor.email}</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <Phone className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span className="font-mono">{vendor.phone}</span>
              </span>
              <span className="text-[#17191D] font-semibold">Contact: {vendor.primaryContact}</span>
            </div>
          </div>

          <div className="flex items-center space-x-4 bg-[#F8FAFC] p-4 rounded-lg border border-[#E2E5E9]">
            <div className="text-right">
              <div className="text-[10px] text-[#626B76] uppercase tracking-wider font-bold font-mono">Fulfillment Rate</div>
              <div className="text-2xl font-black font-mono text-[#16834A] mt-0.5">{completionPct}%</div>
              <div className="text-[10px] text-[#626B76] font-mono">{totalDelivered} / {totalOrdered} units</div>
            </div>
            <div className="w-12 h-12 rounded-full border-2 border-[#BCE3C8] bg-white flex items-center justify-center font-bold text-xs text-[#16834A] shadow-xs">
              ★ {vendor.rating}
            </div>
          </div>
        </div>

        {/* PO Association Pills */}
        <div className="mt-4 pt-3 border-t border-[#EDF0F3] flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#626B76] font-semibold text-[11px] uppercase tracking-wider font-mono">Assigned PO Contracts:</span>
          {assignedPoNumbers.map((poNum) => (
            <button
              key={poNum}
              onClick={() => {
                const line = portfolio.find((l) => l.poNumber === poNum);
                if (line) navigateToPo(line.poId);
              }}
              className="px-2.5 py-1 rounded bg-[#EBF5FB] hover:bg-[#BAE6FD] text-[#0058A8] font-mono font-bold border border-[#BAE6FD] text-xs transition shadow-xs"
            >
              {poNum}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Stats for this Vendor */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="bg-white border border-[#E2E5E9] p-4 rounded-lg shadow-subtle hover:border-[#CBD5E1] transition">
          <div className="text-[#626B76] font-semibold text-[10.5px] uppercase tracking-wider font-mono flex items-center justify-between">
            <span>Material Scope</span>
            <Boxes className="w-4 h-4 text-[#7C3AED]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#17191D] mt-1.5">{portfolio.length} Lines</div>
          <div className="text-[10px] text-[#626B76] mt-0.5 font-medium">Across {assignedPoNumbers.length} commercial POs</div>
        </div>

        <div className="bg-white border border-[#E2E5E9] p-4 rounded-lg shadow-subtle hover:border-[#CBD5E1] transition">
          <div className="text-[#626B76] font-semibold text-[10.5px] uppercase tracking-wider font-mono flex items-center justify-between">
            <span>Contracted Volume</span>
            <TrendingUp className="w-4 h-4 text-[#17191D]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#17191D] mt-1.5">{totalOrdered.toLocaleString()} units</div>
          <div className="text-[10px] text-[#626B76] mt-0.5 font-medium">Total contractual baseline</div>
        </div>

        <div className="bg-white border border-[#BCE3C8] p-4 rounded-lg shadow-subtle hover:border-[#16834A] transition bg-[#F9FDF9]">
          <div className="text-[#16834A] font-semibold text-[10.5px] uppercase tracking-wider font-mono flex items-center justify-between">
            <span>Confirmed Delivered</span>
            <CheckCircle2 className="w-4 h-4 text-[#16834A]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#16834A] mt-1.5">{totalDelivered.toLocaleString()} units</div>
          <div className="text-[10.5px] text-[#16834A] mt-0.5 font-bold font-mono">{completionPct}% completed</div>
        </div>

        <div className="bg-white border border-[#FDE68A] p-4 rounded-lg shadow-subtle hover:border-[#B7791F] transition bg-[#FFFDF9]">
          <div className="text-[#B7791F] font-semibold text-[10.5px] uppercase tracking-wider font-mono flex items-center justify-between">
            <span>Remaining Balance</span>
            <Clock className="w-4 h-4 text-[#B7791F]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#B7791F] mt-1.5">{totalRemaining.toLocaleString()} units</div>
          <div className="text-[10px] text-[#626B76] mt-0.5 font-medium">Pending site receipt</div>
        </div>
      </div>

      {/* Cross-PO Consolidated Material Lines Table */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg overflow-hidden shadow-subtle">
        <div className="px-5 py-3.5 border-b border-[#E2E5E9] flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#F8F9FA]">
          <div>
            <h2 className="text-xs font-bold text-[#17191D] uppercase tracking-wider flex items-center space-x-1.5 font-mono">
              <Boxes className="w-4 h-4 text-[#FF000F]" />
              <span>Consolidated Material Portfolio ({filteredPortfolio.length} Lines Across {assignedPoNumbers.length} POs)</span>
            </h2>
            <p className="text-[11px] text-[#626B76] mt-0.5">
              Strict PO line separation: Selecting any line inspects that exact line in its authoritative purchase order.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <div className="relative w-48 sm:w-60">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-2" />
              <input
                type="text"
                placeholder="Filter products or materials..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1 text-xs bg-white border border-[#E2E5E9] rounded text-[#17191D] placeholder-[#94A3B8] focus:outline-none focus:border-[#FF000F]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1 text-xs bg-white border border-[#E2E5E9] rounded text-[#17191D] focus:outline-none focus:border-[#FF000F]"
            >
              <option value="ALL">All Status</option>
              <option value="PENDING_START">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="DELIVERED_PARTIAL">Partial</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#17191D] table-industrial">
            <thead className="bg-[#F8F9FA] text-[#626B76] uppercase tracking-wider text-[10px] border-b border-[#E2E5E9] font-bold">
              <tr>
                <th className="px-4 py-2.5">Specific Purchase Order</th>
                <th className="px-4 py-2.5">Product Short Name & Material #</th>
                <th className="px-4 py-2.5 text-right">Ordered</th>
                <th className="px-4 py-2.5 text-right">Delivered</th>
                <th className="px-4 py-2.5 text-right">Remaining</th>
                <th className="px-4 py-2.5">Fulfillment</th>
                <th className="px-4 py-2.5">Workflow Milestone</th>
                <th className="px-4 py-2.5 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF0F3]">
              {filteredPortfolio.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-[#626B76]">
                    No material lines found for this vendor.
                  </td>
                </tr>
              ) : (
                filteredPortfolio.map((line) => {
                  const pct = line.orderedQuantity > 0
                    ? Math.round((line.confirmedDeliveredQuantity / line.orderedQuantity) * 100)
                    : 0;

                  return (
                    <tr
                      key={line.id}
                      onClick={() => navigateToMaterial(line.id)}
                      className="hover:bg-[#F8F9FA] cursor-pointer transition"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-bold text-[#0058A8] font-mono">
                          {line.poNumber}
                        </div>
                        <div className="text-[10px] text-[#626B76] font-mono">
                          Item Line {line.itemNumber}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-bold text-[#202124] hover:text-[#FF000F] transition">
                          {line.productShortName}
                        </div>
                        <div className="text-[10px] text-[#626B76] font-mono">
                          Part: {line.materialNumber}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right font-mono font-semibold text-[#202124]">
                        {line.orderedQuantity} <span className="text-[10px] text-[#626B76]">{line.uom}</span>
                      </td>

                      <td className="px-4 py-3 text-right font-mono font-bold text-[#16834A]">
                        {line.confirmedDeliveredQuantity} <span className="text-[10px] text-[#16834A]/80">{line.uom}</span>
                      </td>

                      <td className="px-4 py-3 text-right font-mono font-bold text-[#B7791F]">
                        {line.sourceRemainingQuantity} <span className="text-[10px] text-[#B7791F]/80">{line.uom}</span>
                      </td>

                      <td className="px-4 py-3 w-32">
                        <div className="flex items-center space-x-2">
                          <div className="w-full bg-[#E2E5E9] rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                pct === 100 ? 'bg-[#16834A]' : 'bg-[#0058A8]'
                              }`}
                              style={{ width: `${pct}%` }}
                            ></div>
                          </div>
                          <span className="text-[10px] font-mono font-bold text-[#626B76]">{pct}%</span>
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#F5F6F8] text-[#202124] border border-[#E2E5E9]">
                          {line.currentMilestone}
                        </span>
                        {line.hasOpenConcern && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FDF2F2] text-[#D92D20] border border-[#FECACA]">
                            Exception
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigateToMaterial(line.id);
                          }}
                          className="px-2.5 py-1 rounded bg-white hover:bg-[#F8F9FA] text-[#FF000F] border border-[#E2E5E9] hover:border-[#FF000F] text-xs font-semibold flex items-center space-x-1 mx-auto transition shadow-xs"
                        >
                          <span>Open Line</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
