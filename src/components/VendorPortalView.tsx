'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { MaterialLine, ConcernReport } from '@/domain/types';
import {
  Boxes,
  Truck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Calendar,
  Search,
  MessageSquare,
  ChevronRight,
  TrendingUp,
  FileCheck,
  ShieldCheck,
  ExternalLink,
  LayoutGrid,
  List,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';

export function VendorPortalView() {
  const { currentUser, navigateToMaterial, refreshTrigger, setActiveTab } = useApp();

  const [lines, setLines] = useState<MaterialLine[]>([]);
  const [concerns, setConcerns] = useState<ConcernReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTION_REQUIRED' | 'READY_DISPATCH' | 'COMPLETED'>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');

  const vendorId = currentUser.vendorId || 'vendor-xyz';

  // Mobile-first: Default to card grid view on smaller screens
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setViewMode('grid');
    }
  }, []);

  useEffect(() => {
    setIsLoading(true);
    Promise.all([
      fetch(`/api/material-lines?vendorId=${vendorId}`).then((r) => r.json()),
      fetch(`/api/concerns?vendorId=${vendorId}`).then((r) => r.json()),
    ])
      .then(([linesRes, concernsRes]) => {
        if (linesRes.success) setLines(linesRes.data);
        if (concernsRes.success) setConcerns(concernsRes.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, [vendorId, refreshTrigger]);

  const uniquePos = useMemo(() => {
    return Array.from(new Set(lines.map((l) => l.poNumber)));
  }, [lines]);

  const totalOrdered = lines.reduce((acc, l) => acc + l.orderedQuantity, 0);
  const totalDelivered = lines.reduce((acc, l) => acc + l.confirmedDeliveredQuantity, 0);
  const totalRemaining = Math.max(0, totalOrdered - totalDelivered);
  const completionPct = totalOrdered > 0 ? Math.round((totalDelivered / totalOrdered) * 100) : 0;

  // Filter lines requiring immediate vendor action
  const linesRequiringAction = useMemo(() => {
    return lines.filter(
      (l) =>
        l.status !== 'COMPLETED' &&
        (l.currentMilestone === 'Order Acknowledged' ||
          l.currentMilestone === 'Material Preparation' ||
          l.currentMilestone === 'Manufacturing & Processing' ||
          l.currentMilestone === 'Dispatch Readiness')
    );
  }, [lines]);

  const filteredLines = useMemo(() => {
    return lines.filter((l) => {
      if (activeFilter === 'ACTION_REQUIRED') {
        if (!linesRequiringAction.some((a) => a.id === l.id)) return false;
      } else if (activeFilter === 'READY_DISPATCH') {
        if (l.currentMilestone !== 'Dispatch Readiness') return false;
      } else if (activeFilter === 'COMPLETED') {
        if (l.status !== 'COMPLETED') return false;
      }

      if (searchQuery) {
        const q = searchQuery.toLowerCase().trim();
        return (
          l.productShortName.toLowerCase().includes(q) ||
          l.materialNumber.toLowerCase().includes(q) ||
          l.poNumber.toLowerCase().includes(q) ||
          l.itemNumber.includes(q)
        );
      }
      return true;
    });
  }, [lines, searchQuery, activeFilter, linesRequiringAction]);

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto">
      {/* Vendor Extranet Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-lg border border-[#E2E5E9] shadow-subtle">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10.5px] font-mono font-bold bg-[#EBF5FB] text-[#0058A8] border border-[#BAE6FD]">
              ABB SUPPLIER EXTRANET
            </span>
            <span className="text-xs text-[#626B76]">
              Partner: <strong className="text-[#17191D] font-semibold">{currentUser.vendorId === 'vendor-xyz' ? 'Vendor XYZ Industrial Components GmbH' : 'Siemens AG'}</strong>
            </span>
            <span className="text-[#CBD5E1]">·</span>
            <span className="text-xs text-[#626B76] font-mono">
              ID: <strong className="text-[#17191D]">{vendorId}</strong>
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#17191D] mt-1.5 flex items-center space-x-2">
            <span>Supplier Fulfillment & Delivery Portal</span>
          </h1>
          <p className="text-xs text-[#626B76] mt-0.5 max-w-3xl">
            Cross-PO material commitments, milestone compliance, factory acceptance readiness, and inbound logistics dispatch for ABB plants.
          </p>
        </div>

        <div className="bg-[#F8F9FA] border border-[#E2E5E9] p-4 rounded-lg text-xs min-w-[240px] shadow-xs">
          <div className="flex items-center justify-between text-[#626B76] font-bold text-[11px] uppercase tracking-wider font-mono">
            <span>Portfolio Fulfillment</span>
            <span className="text-[#16834A]">{completionPct}%</span>
          </div>
          <div className="w-full bg-[#E2E5E9] rounded-full h-2 mt-2 overflow-hidden">
            <div
              className="bg-[#16834A] h-full rounded-full transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            ></div>
          </div>
          <div className="text-[11px] text-[#626B76] mt-2.5 flex justify-between font-mono font-semibold">
            <span className="text-[#16834A]">Delivered: {totalDelivered}</span>
            <span className="text-[#17191D]">Contracted: {totalOrdered}</span>
          </div>
        </div>
      </div>

      {/* The 3 Core Vendor Questions Dashboard Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Question 1: What do I need to deliver? */}
        <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 shadow-subtle flex flex-col justify-between hover:border-[#CBD5E1] transition">
          <div>
            <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-[#EDF0F3]">
              <span className="text-[10px] font-bold text-[#0058A8] uppercase tracking-wider font-mono">
                01 · Overview & Scope
              </span>
              <Truck className="w-4 h-4 text-[#0058A8]" />
            </div>
            <h2 className="text-sm font-bold text-[#17191D] mb-1">What do I need to deliver?</h2>
            <p className="text-xs text-[#626B76]">
              Consolidated commitments across <strong className="text-[#17191D]">{uniquePos.length} purchase orders</strong>.
            </p>

            <div className="mt-3.5 space-y-2 text-xs bg-[#F8FAFC] p-3 rounded-md border border-[#E2E5E9]">
              <div className="flex justify-between items-center">
                <span className="text-[#626B76]">Contracted Scope:</span>
                <span className="font-bold text-[#17191D] font-mono">{totalOrdered} units</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#626B76]">Confirmed Delivered:</span>
                <span className="font-bold text-[#16834A] font-mono">{totalDelivered} units</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-[#E2E5E9]">
                <span className="text-[#626B76] font-semibold">Remaining to Ship:</span>
                <span className="font-bold text-[#B7791F] font-mono">{totalRemaining} units</span>
              </div>
            </div>
          </div>

          <div className="mt-4 text-[11px] text-[#626B76] border-t border-[#EDF0F3] pt-2.5 flex items-center justify-between">
            <span>Active Contracts:</span>
            <span className="font-mono font-bold text-[#17191D]">{uniquePos.join(', ')}</span>
          </div>
        </div>

        {/* Question 2: What action must I take now? */}
        <div className="bg-white border border-[#FECACA] rounded-lg p-5 shadow-subtle flex flex-col justify-between hover:border-[#FF000F] transition bg-[#FFFBFA]">
          <div>
            <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-[#FECACA]">
              <span className="text-[10px] font-bold text-[#FF000F] uppercase tracking-wider font-mono">
                02 · Priority Action Queue
              </span>
              <Clock className="w-4 h-4 text-[#FF000F]" />
            </div>
            <h2 className="text-sm font-bold text-[#17191D] mb-1">What action must I take now?</h2>
            <p className="text-xs text-[#626B76]">
              <strong className="text-[#FF000F] font-bold">{linesRequiringAction.length} material lines</strong> currently require vendor progress updates.
            </p>

            <div className="mt-3.5 space-y-2 text-xs">
              {linesRequiringAction.length === 0 ? (
                <div className="p-3 text-center bg-[#F8F9FA] rounded border border-[#E2E5E9] text-[#626B76]">
                  All assigned milestones are up to date.
                </div>
              ) : (
                linesRequiringAction.slice(0, 2).map((l) => (
                  <div
                    key={l.id}
                    onClick={() => navigateToMaterial(l.id)}
                    className="p-2.5 rounded bg-white border border-[#FECACA] hover:border-[#FF000F] cursor-pointer transition shadow-xs group"
                  >
                    <div className="font-bold text-xs text-[#17191D] truncate group-hover:text-[#FF000F] transition">{l.productShortName}</div>
                    <div className="text-[11px] text-[#626B76] flex justify-between items-center mt-1.5">
                      <span className="font-mono text-[#0058A8] font-bold">{l.poNumber}</span>
                      <span className="font-semibold text-[#FF000F] bg-[#FFF5F5] px-2 py-0.5 rounded border border-[#FECACA] text-[10.5px]">
                        Advance {l.currentMilestone}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-2.5 border-t border-[#FECACA]/60">
            <button
              onClick={() => setActiveFilter(activeFilter === 'ACTION_REQUIRED' ? 'ALL' : 'ACTION_REQUIRED')}
              className="text-xs font-semibold text-[#FF000F] hover:underline flex items-center space-x-1"
            >
              <span>{activeFilter === 'ACTION_REQUIRED' ? 'View all assigned products' : 'Focus on action required lines'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Question 3: What is blocking completion? */}
        <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 shadow-subtle flex flex-col justify-between hover:border-[#CBD5E1] transition">
          <div>
            <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-[#EDF0F3]">
              <span className="text-[10px] font-bold text-[#D92D20] uppercase tracking-wider font-mono">
                03 · Bottlenecks & Exceptions
              </span>
              <AlertTriangle className="w-4 h-4 text-[#D92D20]" />
            </div>
            <h2 className="text-sm font-bold text-[#17191D] mb-1">What is blocking completion?</h2>
            <p className="text-xs text-[#626B76]">
              Active delay notifications, technical queries, and ABB Quality decisions.
            </p>

            <div className="mt-3.5 space-y-2 text-xs">
              {concerns.length === 0 ? (
                <div className="p-3 text-center bg-[#F8F9FA] rounded border border-[#E2E5E9] text-[#626B76]">
                  No active exceptions or delay notices.
                </div>
              ) : (
                concerns.slice(0, 2).map((c) => (
                  <div key={c.id} className="p-2.5 rounded bg-[#FEF7EC] border border-[#FDE68A] text-xs shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#17191D] truncate">{c.title}</span>
                      <span className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#FDF2F2] text-[#D92D20] border border-[#FECACA]">{c.severity}</span>
                    </div>
                    <div className="text-[11px] text-[#626B76] mt-1.5 flex justify-between">
                      <span>Status: <strong className="text-[#B7791F] font-semibold">{c.status}</strong></span>
                      <span className="font-mono">Target: {c.expectedResolutionDate}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-2.5 border-t border-[#EDF0F3] flex justify-between items-center text-xs">
            <span className="text-[#626B76] text-[11px]">{concerns.length} recorded report{concerns.length === 1 ? '' : 's'}</span>
            <button
              onClick={() => setActiveTab('concerns')}
              className="font-semibold text-[#0058A8] hover:underline flex items-center space-x-1"
            >
              <span>Manage Exception Reports</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Filter Toolbar & View Switcher */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-3 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveFilter('ALL')}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
              activeFilter === 'ALL'
                ? 'bg-[#202124] text-white shadow-xs'
                : 'bg-[#F8F9FA] text-[#626B76] hover:text-[#202124] border border-[#E2E5E9]'
            }`}
          >
            All Products ({lines.length})
          </button>
          <button
            onClick={() => setActiveFilter('ACTION_REQUIRED')}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition flex items-center space-x-1.5 ${
              activeFilter === 'ACTION_REQUIRED'
                ? 'bg-[#FF000F] text-white shadow-xs'
                : 'bg-[#F8F9FA] text-[#626B76] hover:text-[#202124] border border-[#E2E5E9]'
            }`}
          >
            <span>Action Required</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${activeFilter === 'ACTION_REQUIRED' ? 'bg-white text-[#FF000F]' : 'bg-[#FFF0F0] text-[#FF000F]'}`}>
              {linesRequiringAction.length}
            </span>
          </button>
          <button
            onClick={() => setActiveFilter('READY_DISPATCH')}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
              activeFilter === 'READY_DISPATCH'
                ? 'bg-[#0058A8] text-white shadow-xs'
                : 'bg-[#F8F9FA] text-[#626B76] hover:text-[#202124] border border-[#E2E5E9]'
            }`}
          >
            Ready for Dispatch
          </button>
          <button
            onClick={() => setActiveFilter('COMPLETED')}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
              activeFilter === 'COMPLETED'
                ? 'bg-[#16834A] text-white shadow-xs'
                : 'bg-[#F8F9FA] text-[#626B76] hover:text-[#202124] border border-[#E2E5E9]'
            }`}
          >
            Delivered / Completed
          </button>
        </div>

        {/* Search & Grid/Table Toggle */}
        <div className="flex items-center space-x-2">
          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-[#626B76] absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Filter product, PO #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
            />
          </div>

          <div className="flex items-center border border-[#E2E5E9] rounded overflow-hidden">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 transition ${viewMode === 'table' ? 'bg-[#202124] text-white' : 'bg-white text-[#626B76] hover:bg-[#F5F6F8]'}`}
              title="Table view"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 transition ${viewMode === 'grid' ? 'bg-[#202124] text-white' : 'bg-white text-[#626B76] hover:bg-[#F5F6F8]'}`}
              title="Card grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* View: Cards or Table */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLines.length === 0 ? (
            <div className="col-span-full bg-white border border-[#E2E5E9] rounded-lg p-10 text-center text-[#626B76]">
              No material commitments match the active filter.
            </div>
          ) : (
            filteredLines.map((line) => {
              const pct = line.orderedQuantity > 0
                ? Math.round((line.confirmedDeliveredQuantity / line.orderedQuantity) * 100)
                : 0;

              return (
                <div
                  key={line.id}
                  onClick={() => navigateToMaterial(line.id)}
                  className="bg-white border border-[#E2E5E9] hover:border-[#CBD5E1] rounded-lg p-5 shadow-subtle hover:shadow-card cursor-pointer transition flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-[#EDF0F3]">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-xs text-[#0058A8] bg-[#EBF5FB] px-2 py-0.5 rounded border border-[#BAE6FD]">
                          {line.poNumber}
                        </span>
                        <span className="text-[10.5px] font-mono text-[#626B76]">Item {line.itemNumber}</span>
                      </div>
                      <span className="text-[11px] font-mono text-[#626B76] flex items-center space-x-1">
                        <Calendar className="w-3 h-3 text-[#94A3B8]" />
                        <span>Due {line.targetDeliveryDate}</span>
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-[#17191D] mt-2.5 leading-snug group-hover:text-[#FF000F] transition">
                      {line.productShortName}
                    </h3>
                    <div className="text-[11px] font-mono text-[#626B76] mt-0.5">
                      Part No: {line.materialNumber}
                    </div>

                    {/* Progress Bar & Quantities */}
                    <div className="mt-4 bg-[#F8FAFC] p-3 rounded-md border border-[#E2E5E9]">
                      <div className="flex justify-between text-xs font-semibold text-[#17191D]">
                        <span className="uppercase text-[10px] tracking-wider text-[#626B76]">Delivery Fulfillment</span>
                        <span className="font-mono text-[#16834A] font-bold">{pct}%</span>
                      </div>
                      <div className="w-full bg-[#E2E5E9] rounded-full h-1.5 mt-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${pct === 100 ? 'bg-[#16834A]' : 'bg-[#0058A8]'}`}
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                      <div className="grid grid-cols-3 gap-1 text-[11px] text-[#626B76] mt-2.5 pt-2 border-t border-[#E2E5E9] font-mono">
                        <div>
                          <div className="text-[9.5px] uppercase text-[#94A3B8]">Ordered</div>
                          <div className="font-bold text-[#17191D]">{line.orderedQuantity} {line.uom}</div>
                        </div>
                        <div>
                          <div className="text-[9.5px] uppercase text-[#94A3B8]">Delivered</div>
                          <div className="font-bold text-[#16834A]">{line.confirmedDeliveredQuantity} {line.uom}</div>
                        </div>
                        <div>
                          <div className="text-[9.5px] uppercase text-[#94A3B8]">Remaining</div>
                          <div className="font-bold text-[#B7791F]">{line.sourceRemainingQuantity} {line.uom}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#EDF0F3] flex items-center justify-between">
                    <div>
                      <span className="text-[9.5px] text-[#626B76] uppercase font-bold tracking-wider block">Current Milestone</span>
                      <span className="text-xs font-bold text-[#17191D] flex items-center space-x-1.5 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0058A8]"></span>
                        <span>{line.currentMilestone}</span>
                      </span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigateToMaterial(line.id);
                      }}
                      className="px-3 py-1.5 rounded bg-[#17191D] hover:bg-[#FF000F] text-white text-xs font-semibold shadow-xs flex items-center space-x-1 transition active:scale-95"
                    >
                      <span>Update</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Consolidated Table View */
        <div className="bg-white border border-[#E2E5E9] rounded-lg overflow-hidden shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#17191D] table-industrial">
              <thead>
                <tr>
                  <th className="px-4 py-3">PO & Line</th>
                  <th className="px-4 py-3">Product Name & Part #</th>
                  <th className="px-4 py-3 text-right">Contracted</th>
                  <th className="px-4 py-3 text-right">Delivered</th>
                  <th className="px-4 py-3 text-right">Remaining</th>
                  <th className="px-4 py-3">Fulfillment</th>
                  <th className="px-4 py-3">Current Milestone</th>
                  <th className="px-4 py-3">Target Date</th>
                  <th className="px-4 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF0F3]">
                {filteredLines.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-[#626B76]">
                      No assigned material commitments match the active filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredLines.map((line) => {
                    const pct = line.orderedQuantity > 0
                      ? Math.round((line.confirmedDeliveredQuantity / line.orderedQuantity) * 100)
                      : 0;

                    return (
                      <tr
                        key={line.id}
                        onClick={() => navigateToMaterial(line.id)}
                        className="hover:bg-[#F8FAFC] cursor-pointer transition group"
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-bold text-[#0058A8] font-mono group-hover:text-[#FF000F] transition">{line.poNumber}</div>
                          <div className="text-[10.5px] text-[#626B76] font-mono">Item {line.itemNumber}</div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-bold text-[#17191D] group-hover:text-[#FF000F] transition">
                            {line.productShortName}
                          </div>
                          <div className="text-[10.5px] text-[#626B76] font-mono">
                            Part: {line.materialNumber}
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right font-mono font-semibold text-[#17191D] tabular-nums">
                          {line.orderedQuantity} <span className="text-[10px] text-[#626B76] font-normal">{line.uom}</span>
                        </td>

                        <td className="px-4 py-3 text-right font-mono font-bold text-[#16834A] tabular-nums">
                          {line.confirmedDeliveredQuantity} <span className="text-[10px] text-[#16834A]/80 font-normal">{line.uom}</span>
                        </td>

                        <td className="px-4 py-3 text-right font-mono font-bold text-[#B7791F] tabular-nums">
                          {line.sourceRemainingQuantity} <span className="text-[10px] text-[#B7791F]/80 font-normal">{line.uom}</span>
                        </td>

                        <td className="px-4 py-3 w-32">
                          <div className="flex items-center space-x-2">
                            <div className="w-full bg-[#E2E5E9] rounded-full h-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${pct === 100 ? 'bg-[#16834A]' : 'bg-[#0058A8]'}`}
                                style={{ width: `${pct}%` }}
                              ></div>
                            </div>
                            <span className="text-[10.5px] font-mono font-bold text-[#475569]">{pct}%</span>
                          </div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#F1F5F9] text-[#17191D] border border-[#CBD5E1]">
                            {line.currentMilestone}
                          </span>
                          {line.hasOpenConcern && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] bg-[#FDF2F2] text-[#D92D20] border border-[#FECACA] font-bold">
                              Issue
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap text-[#626B76] font-mono text-[11px]">
                          {line.targetDeliveryDate}
                        </td>

                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigateToMaterial(line.id);
                            }}
                            className="px-2.5 py-1 rounded bg-white hover:bg-[#FFF5F5] text-[#17191D] hover:text-[#FF000F] border border-[#E2E5E9] hover:border-[#FECACA] text-xs font-semibold shadow-xs flex items-center space-x-1 mx-auto transition"
                          >
                            <span>Update Line</span>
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
      )}
    </div>
  );
}
