'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { MaterialLine, Vendor } from '@/domain/types';
import { DashboardMetrics } from '@/data/mockStore';
import {
  Boxes,
  Building2,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Clock,
  TrendingUp,
  Search,
  RotateCcw,
  ChevronRight,
  ArrowUpDown,
  Activity,
  Layers,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  Truck,
  ExternalLink,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

export function DashboardView() {
  const { navigateToMaterial, navigateToVendor, navigateToPo, refreshTrigger, setActiveTab, setIsSearchModalOpen } = useApp();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [lines, setLines] = useState<MaterialLine[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [journeyLookupPo, setJourneyLookupPo] = useState<string>('PO-1001');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [vendorFilter, setVendorFilter] = useState('');
  const [poFilter, setPoFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortField, setSortField] = useState<keyof MaterialLine>('poNumber');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Load metrics & data
  useEffect(() => {
    setIsLoading(true);
    Promise.all([
      fetch('/api/metrics').then((r) => r.json()),
      fetch('/api/material-lines').then((r) => r.json()),
      fetch('/api/vendors').then((r) => r.json()),
    ])
      .then(([metricsRes, linesRes, vendorsRes]) => {
        if (metricsRes.success) setMetrics(metricsRes.data);
        if (linesRes.success) setLines(linesRes.data);
        if (vendorsRes.success) setVendors(vendorsRes.data);
      })
      .catch((err) => console.error('Error fetching dashboard data:', err))
      .finally(() => setIsLoading(false));
  }, [refreshTrigger]);

  // Unique PO options
  const uniquePos = useMemo(() => {
    return Array.from(new Set(lines.map((l) => l.poNumber))).sort();
  }, [lines]);

  // Lines with active concerns or delays
  const delayedOrIssueLines = useMemo(() => {
    return lines.filter((l) => l.hasOpenConcern || l.status === 'QUALITY_HOLD' || l.status === 'PENDING_START');
  }, [lines]);

  // Vendors requiring attention
  const vendorsNeedingAttention = useMemo(() => {
    const map = new Map<string, { vendor: Vendor; issueCount: number; remainingQty: number }>();
    for (const line of lines) {
      if (line.hasOpenConcern || line.status === 'QUALITY_HOLD') {
        const v = vendors.find((vend) => vend.id === line.vendorId);
        if (v) {
          const current = map.get(v.id) || { vendor: v, issueCount: 0, remainingQty: 0 };
          current.issueCount += 1;
          current.remainingQty += line.sourceRemainingQuantity;
          map.set(v.id, current);
        }
      }
    }
    return Array.from(map.values());
  }, [lines, vendors]);

  // Filtered & sorted lines
  const filteredLines = useMemo(() => {
    return lines
      .filter((line) => {
        if (vendorFilter && line.vendorId !== vendorFilter) return false;
        if (poFilter && line.poNumber !== poFilter) return false;
        if (statusFilter !== 'ALL' && line.status !== statusFilter) return false;
        if (searchQuery) {
          const q = searchQuery.toLowerCase().trim();
          const match =
            line.productShortName.toLowerCase().includes(q) ||
            line.materialNumber.toLowerCase().includes(q) ||
            line.poNumber.toLowerCase().includes(q) ||
            line.itemNumber.includes(q) ||
            line.vendorName.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const valA = a[sortField];
        const valB = b[sortField];
        if (valA === undefined || valB === undefined) return 0;
        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortOrder === 'asc' ? valA - valB : valB - valA;
        }
        return sortOrder === 'asc'
          ? String(valA).localeCompare(String(valB))
          : String(valB).localeCompare(String(valA));
      });
  }, [lines, vendorFilter, poFilter, statusFilter, searchQuery, sortField, sortOrder]);

  const resetFilters = () => {
    setSearchQuery('');
    setVendorFilter('');
    setPoFilter('');
    setStatusFilter('ALL');
  };

  // Chart data: Vendor completion breakdown
  const vendorChartData = useMemo(() => {
    const map = new Map<string, { name: string; ordered: number; delivered: number }>();
    for (const l of lines) {
      const vName = l.vendorName.replace('Industrial Components GmbH', '').replace('Precision Drives & Motors', '').trim();
      const curr = map.get(vName) || { name: vName, ordered: 0, delivered: 0 };
      curr.ordered += l.orderedQuantity;
      curr.delivered += l.confirmedDeliveredQuantity;
      map.set(vName, curr);
    }
    return Array.from(map.values());
  }, [lines]);

  const pieChartData = useMemo(() => {
    if (!metrics) return [];
    return [
      { name: 'Completed', value: metrics.linesCompleted, color: '#16834A' },
      { name: 'In Progress', value: metrics.linesOnTrack, color: '#0058A8' },
      { name: 'Delayed / Issues', value: metrics.linesDelayed, color: '#B7791F' },
    ];
  }, [metrics]);

  const toggleSort = (field: keyof MaterialLine) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto">
      {/* Top Header Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-lg border border-[#E2E5E9] shadow-subtle">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#16834A] animate-pulse"></span>
            <span className="text-[11px] font-bold text-[#626B76] uppercase tracking-wider font-mono">
              ABB Sourcing Command Center · Realtime Telemetry
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#17191D] mt-1 flex items-center space-x-2.5">
            <span>Material Journey Operations</span>
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]">
              SAP S/4HANA ECC
            </span>
          </h1>
          <p className="text-xs text-[#626B76] mt-0.5 max-w-3xl">
            Centralized purchase order tracking, multi-PO vendor coordination, material milestone verification, and delivery ledger reconciliation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={() => setIsSearchModalOpen(true)}
            className="px-3 py-1.5 rounded bg-white hover:bg-[#F8F9FA] text-[#17191D] border border-[#CBD5E1] hover:border-[#FF000F] font-semibold text-xs transition flex items-center space-x-1.5 shadow-2xs"
          >
            <Search className="w-3.5 h-3.5 text-[#FF000F]" />
            <span>Universal Search</span>
            <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.2 rounded bg-[#F8F9FA] border border-[#E2E5E9] text-[9px] font-mono text-[#626B76]">
              Ctrl+K
            </kbd>
          </button>

          <button
            onClick={() => setActiveTab('concerns')}
            className="px-3 py-1.5 rounded bg-[#FFF5F5] hover:bg-[#FFEBEB] text-[#FF000F] border border-[#FECACA] font-semibold text-xs transition flex items-center space-x-1.5 shadow-xs"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-[#FF000F]" />
            <span>Exceptions ({metrics?.criticalConcernsCount || 0})</span>
          </button>
        </div>
      </div>

      {/* Order Journey Pipeline Lookup Bar (Section 5.A) */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 shadow-subtle abb-indicator-top space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EDF0F3]">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-[#FF000F]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#17191D]">
              Order Journey Lifecycle Pipeline Lookup
            </h2>
          </div>
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-[#626B76] text-[11px]">Quick Select:</span>
            {['PO-1001', 'PO-1045', 'PO-1102', 'PO-2001', 'PO-3050'].map((po) => (
              <button
                key={po}
                type="button"
                onClick={() => setJourneyLookupPo(po)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold transition-colors ${
                  journeyLookupPo === po
                    ? 'bg-[#17191D] text-white'
                    : 'bg-[#F8F9FA] text-[#626B76] hover:text-[#17191D] border border-[#E2E5E9]'
                }`}
              >
                {po}
              </button>
            ))}
          </div>
        </div>

        {/* Selected PO Pipeline Progression */}
        {(() => {
          const matchedLines = lines.filter((l) => l.poNumber === journeyLookupPo);
          const totalOrd = matchedLines.reduce((acc, l) => acc + l.orderedQuantity, 0);
          const totalDel = matchedLines.reduce((acc, l) => acc + l.confirmedDeliveredQuantity, 0);
          const poPct = totalOrd > 0 ? Math.round((totalDel / totalOrd) * 100) : 0;
          const hasIssue = matchedLines.some((l) => l.hasOpenConcern);

          return (
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#F8F9FA] p-4 rounded-lg border border-[#E2E5E9]">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-base font-black font-mono text-[#0058A8]">{journeyLookupPo}</span>
                    <span className="px-2 py-0.5 rounded bg-white border border-[#CBD5E1] text-[10px] font-bold text-[#17191D] font-mono">
                      {matchedLines.length} Material {matchedLines.length === 1 ? 'Line' : 'Lines'}
                    </span>
                    {hasIssue ? (
                      <span className="px-2 py-0.5 rounded bg-[#FDF2F2] border border-[#FECACA] text-[10px] font-bold text-[#D92D20] font-mono">
                        Active Schedule Variance
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-[#EBF7EE] border border-[#BCE3C8] text-[10px] font-bold text-[#16834A] font-mono">
                        On Schedule
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#626B76] mt-1 font-mono">
                    Delivered: <strong className="text-[#16834A]">{totalDel.toLocaleString()}</strong> / {totalOrd.toLocaleString()} units ({poPct}% fulfilled)
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => navigateToPo(journeyLookupPo.toLowerCase())}
                    className="px-3.5 py-1.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white text-xs font-semibold shadow-2xs transition-colors flex items-center space-x-1.5"
                  >
                    <span>Inspect Full PO Dossier</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 5-Stage Visual Progress Ribbon */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                <div className="p-3 rounded-lg bg-[#EBF7EE] border border-[#BCE3C8] text-[#16834A]">
                  <CheckCircle2 className="w-4 h-4 mx-auto mb-1 text-[#16834A]" />
                  <div className="font-bold text-[11px]">1. PO Issuance</div>
                  <div className="text-[10px] text-[#16834A]/80 font-mono mt-0.5">Acknowledged</div>
                </div>

                <div className="p-3 rounded-lg bg-[#EBF7EE] border border-[#BCE3C8] text-[#16834A]">
                  <CheckCircle2 className="w-4 h-4 mx-auto mb-1 text-[#16834A]" />
                  <div className="font-bold text-[11px]">2. Engineering</div>
                  <div className="text-[10px] text-[#16834A]/80 font-mono mt-0.5">Drawings Released</div>
                </div>

                <div className="p-3 rounded-lg bg-[#EBF5FB] border border-[#BAE6FD] text-[#0058A8]">
                  <Clock className="w-4 h-4 mx-auto mb-1 text-[#0058A8]" />
                  <div className="font-bold text-[11px]">3. Manufacturing</div>
                  <div className="text-[10px] text-[#0058A8]/80 font-mono mt-0.5">Active Machining</div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8F9FA] border border-[#E2E5E9] text-[#626B76]">
                  <ShieldCheck className="w-4 h-4 mx-auto mb-1 text-[#94A3B8]" />
                  <div className="font-bold text-[11px]">4. Quality (FAT)</div>
                  <div className="text-[10px] text-[#94A3B8] font-mono mt-0.5">Gated Inspection</div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8F9FA] border border-[#E2E5E9] text-[#626B76]">
                  <Truck className="w-4 h-4 mx-auto mb-1 text-[#94A3B8]" />
                  <div className="font-bold text-[11px]">5. Goods Receipt</div>
                  <div className="text-[10px] text-[#94A3B8] font-mono mt-0.5">Dispatch & Delivery</div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* KPI Metrics Cards */}
      {metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Active POs */}
          <div className="bg-white border border-[#E2E5E9] rounded-lg p-3.5 shadow-subtle hover:border-[#CBD5E1] transition">
            <div className="flex items-center justify-between text-[#626B76] text-xs font-semibold">
              <span className="uppercase tracking-wider text-[10px]">Active POs</span>
              <FileText className="w-4 h-4 text-[#0058A8]" />
            </div>
            <div className="text-2xl font-black text-[#17191D] mt-1 font-mono tracking-tight">{metrics.totalPurchaseOrders}</div>
            <div className="text-[10px] text-[#626B76] mt-0.5 font-medium">Binding contracts</div>
          </div>

          {/* Material Lines */}
          <div className="bg-white border border-[#E2E5E9] rounded-lg p-3.5 shadow-subtle hover:border-[#CBD5E1] transition">
            <div className="flex items-center justify-between text-[#626B76] text-xs font-semibold">
              <span className="uppercase tracking-wider text-[10px]">Material Lines</span>
              <Boxes className="w-4 h-4 text-[#7C3AED]" />
            </div>
            <div className="text-2xl font-black text-[#17191D] mt-1 font-mono tracking-tight">{metrics.totalMaterialLines}</div>
            <div className="text-[10px] text-[#626B76] mt-0.5 font-medium">Assigned line items</div>
          </div>

          {/* Contracted Units */}
          <div className="bg-white border border-[#E2E5E9] rounded-lg p-3.5 shadow-subtle hover:border-[#CBD5E1] transition">
            <div className="flex items-center justify-between text-[#626B76] text-xs font-semibold">
              <span className="uppercase tracking-wider text-[10px]">Contracted Qty</span>
              <TrendingUp className="w-4 h-4 text-[#17191D]" />
            </div>
            <div className="text-2xl font-black text-[#17191D] mt-1 font-mono tracking-tight">
              {metrics.totalOrderedQuantity.toLocaleString()}
            </div>
            <div className="text-[10px] text-[#626B76] mt-0.5 font-medium">Total scope units</div>
          </div>

          {/* Confirmed Delivered */}
          <div className="bg-white border border-[#BCE3C8] rounded-lg p-3.5 shadow-subtle hover:border-[#16834A] transition bg-[#F9FDF9]">
            <div className="flex items-center justify-between text-[#16834A] text-xs font-semibold">
              <span className="uppercase tracking-wider text-[10px]">Delivered Qty</span>
              <CheckCircle2 className="w-4 h-4 text-[#16834A]" />
            </div>
            <div className="text-2xl font-black text-[#16834A] mt-1 font-mono tracking-tight">
              {metrics.totalDeliveredQuantity.toLocaleString()}
            </div>
            <div className="text-[10.5px] text-[#16834A] font-bold mt-0.5 flex items-center space-x-1 font-mono">
              <span>{metrics.overallCompletionPercentage}% fulfilled</span>
            </div>
          </div>

          {/* Remaining Balance */}
          <div className="bg-white border border-[#FDE68A] rounded-lg p-3.5 shadow-subtle hover:border-[#B7791F] transition bg-[#FFFDF9]">
            <div className="flex items-center justify-between text-[#B7791F] text-xs font-semibold">
              <span className="uppercase tracking-wider text-[10px]">Remaining Balance</span>
              <Clock className="w-4 h-4 text-[#B7791F]" />
            </div>
            <div className="text-2xl font-black text-[#B7791F] mt-1 font-mono tracking-tight">
              {metrics.totalRemainingQuantity.toLocaleString()}
            </div>
            <div className="text-[10px] text-[#626B76] mt-0.5 font-medium">Pending fulfillment</div>
          </div>

          {/* Critical Issues / Attention */}
          <div className="bg-white border border-[#FECACA] rounded-lg p-3.5 shadow-subtle hover:border-[#D92D20] transition bg-[#FFFDFD]">
            <div className="flex items-center justify-between text-[#D92D20] text-xs font-semibold">
              <span className="uppercase tracking-wider text-[10px]">Exceptions & Gates</span>
              <AlertTriangle className="w-4 h-4 text-[#D92D20]" />
            </div>
            <div className="text-2xl font-black text-[#D92D20] mt-1 font-mono tracking-tight">{metrics.criticalConcernsCount}</div>
            <div className="text-[10px] text-[#D92D20] font-semibold mt-0.5">
              {metrics.pendingApprovalsCount} pending sign-off
            </div>
          </div>
        </div>
      )}

      {/* Strategic Operational Focus: Action Required & Attention */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Suppliers Needing Attention */}
        <div className="bg-white border border-[#E2E5E9] rounded-lg p-4 shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-[#EDF0F3]">
              <div className="flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-[#FF000F]" />
                <h3 className="text-xs font-bold text-[#202124] uppercase tracking-wider">
                  Suppliers Needing Sourcing Attention
                </h3>
              </div>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FEF7EC] text-[#B7791F] border border-[#FDE68A]">
                {vendorsNeedingAttention.length} Vendors
              </span>
            </div>

            <div className="divide-y divide-[#EDF0F3] mt-2">
              {vendorsNeedingAttention.length === 0 ? (
                <div className="py-4 text-center text-xs text-[#626B76]">
                  All assigned vendors are operating within scheduled milestones.
                </div>
              ) : (
                vendorsNeedingAttention.map(({ vendor, issueCount, remainingQty }) => (
                  <div
                    key={vendor.id}
                    onClick={() => navigateToVendor(vendor.id)}
                    className="py-2.5 flex items-center justify-between hover:bg-[#F8F9FA] px-2 rounded cursor-pointer transition"
                  >
                    <div>
                      <div className="font-semibold text-xs text-[#202124] flex items-center space-x-1.5">
                        <span>{vendor.name}</span>
                        <span className="text-[10px] font-mono text-[#626B76]">({vendor.code})</span>
                      </div>
                      <div className="text-[11px] text-[#626B76] mt-0.5">
                        {remainingQty} units remaining to deliver
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#FDF2F2] text-[#D92D20] border border-[#FECACA]">
                        {issueCount} open exception{issueCount > 1 ? 's' : ''}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#626B76]" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-2 mt-2 border-t border-[#EDF0F3] flex justify-end">
            <button
              onClick={() => setActiveTab('vendors')}
              className="text-xs font-semibold text-[#FF000F] hover:underline flex items-center space-x-1"
            >
              <span>View Full Vendor Directory</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Delayed / Gated Material Lines */}
        <div className="bg-white border border-[#E2E5E9] rounded-lg p-4 shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-[#EDF0F3]">
              <div className="flex items-center space-x-2">
                <ShieldAlert className="w-4 h-4 text-[#D92D20]" />
                <h3 className="text-xs font-bold text-[#202124] uppercase tracking-wider">
                  Milestone Gated or Delayed Material Lines
                </h3>
              </div>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FDF2F2] text-[#D92D20] border border-[#FECACA]">
                {delayedOrIssueLines.length} Lines
              </span>
            </div>

            <div className="divide-y divide-[#EDF0F3] mt-2">
              {delayedOrIssueLines.slice(0, 3).map((line) => (
                <div
                  key={line.id}
                  onClick={() => navigateToMaterial(line.id)}
                  className="py-2.5 flex items-center justify-between hover:bg-[#F8F9FA] px-2 rounded cursor-pointer transition"
                >
                  <div>
                    <div className="font-semibold text-xs text-[#202124] flex items-center space-x-2">
                      <span className="font-mono text-[#0058A8]">{line.poNumber}</span>
                      <span>•</span>
                      <span className="truncate max-w-[200px]">{line.productShortName}</span>
                    </div>
                    <div className="text-[11px] text-[#626B76] mt-0.5 flex items-center space-x-2">
                      <span>Vendor: {line.vendorName}</span>
                      <span>•</span>
                      <span className="font-mono text-[#202124]">
                        Remaining: {line.sourceRemainingQuantity} {line.uom}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#FEF7EC] text-[#B7791F] border border-[#FDE68A]">
                      {line.currentMilestone}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#626B76]" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 mt-2 border-t border-[#EDF0F3] flex justify-end">
            <button
              onClick={() => setActiveTab('concerns')}
              className="text-xs font-semibold text-[#FF000F] hover:underline flex items-center space-x-1"
            >
              <span>Manage Quality Approvals</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Analytics Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Vendor Quantity Breakdown Chart */}
        <div className="lg:col-span-2 bg-white border border-[#E2E5E9] rounded-lg p-5 shadow-subtle">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#EDF0F3]">
            <div>
              <h3 className="text-xs font-bold text-[#17191D] uppercase tracking-wider flex items-center space-x-1.5 font-mono">
                <span>Contracted vs. Confirmed Physical Deliveries</span>
              </h3>
              <p className="text-[11px] text-[#626B76] mt-0.5">Authoritative unit accounting aggregated by assigned vendor</p>
            </div>
            <div className="flex items-center space-x-4 text-[11px] font-semibold text-[#626B76]">
              <div className="flex items-center space-x-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#17191D]"></span>
                <span className="text-[#17191D]">Contracted Scope</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#16834A]"></span>
                <span className="text-[#16834A]">Physical Receipt</span>
              </div>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vendorChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="2 2" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="name" stroke="#94A3B8" tick={{ fontSize: 10.5, fill: '#475569', fontWeight: 600 }} interval={0} angle={-10} textAnchor="end" />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 10.5, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#17191D',
                    borderColor: '#334155',
                    borderRadius: '6px',
                    fontSize: '11px',
                    color: '#FFFFFF',
                    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.2)',
                  }}
                  itemStyle={{ color: '#FFFFFF' }}
                  labelStyle={{ color: '#94A3B8', fontWeight: 700, marginBottom: '4px' }}
                />
                <Bar dataKey="ordered" name="Ordered Qty" fill="#17191D" radius={[2, 2, 0, 0]} />
                <Bar dataKey="delivered" name="Delivered Qty" fill="#16834A" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Milestone Status Distribution */}
        <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#EDF0F3] mb-2">
              <h3 className="text-xs font-bold text-[#17191D] uppercase tracking-wider font-mono">Milestone Distribution</h3>
              <span className="text-[10.5px] font-mono font-bold px-2 py-0.5 rounded bg-[#F1F5F9] text-[#475569]">{lines.length} Lines</span>
            </div>
            <div className="h-44 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={62}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="#FFFFFF" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#17191D',
                      borderColor: '#334155',
                      borderRadius: '6px',
                      fontSize: '11px',
                      color: '#FFFFFF',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#EDF0F3] text-xs">
            {pieChartData.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }}></span>
                  <span className="text-[#626B76] text-xs font-medium">{item.name}</span>
                </div>
                <span className="font-bold text-[#17191D] font-mono">{item.value} lines</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-3 shadow-subtle">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#626B76] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search product, material, PO, or vendor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F8F9FA] border border-[#E2E5E9] rounded-md text-[#202124] placeholder-[#626B76] focus:outline-none focus:border-[#FF000F] focus:ring-1 focus:ring-[#FF000F]"
            />
          </div>

          {/* Dropdown Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Vendor Filter */}
            <select
              value={vendorFilter}
              onChange={(e) => setVendorFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-[#F8F9FA] border border-[#E2E5E9] rounded-md text-[#202124] focus:outline-none focus:border-[#FF000F]"
            >
              <option value="">All Suppliers</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>

            {/* PO Filter */}
            <select
              value={poFilter}
              onChange={(e) => setPoFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-[#F8F9FA] border border-[#E2E5E9] rounded-md text-[#202124] focus:outline-none focus:border-[#FF000F]"
            >
              <option value="">All Purchase Orders</option>
              {uniquePos.map((po) => (
                <option key={po} value={po}>
                  {po}
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-[#F8F9FA] border border-[#E2E5E9] rounded-md text-[#202124] focus:outline-none focus:border-[#FF000F]"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING_START">Pending Start</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="DELIVERED_PARTIAL">Partially Delivered</option>
              <option value="COMPLETED">Completed</option>
            </select>

            {(searchQuery || vendorFilter || poFilter || statusFilter !== 'ALL') && (
              <button
                onClick={resetFilters}
                className="px-2 py-1.5 rounded text-xs text-[#626B76] hover:text-[#202124] bg-[#F5F6F8] hover:bg-[#E2E5E9] border border-[#E2E5E9] flex items-center space-x-1"
                title="Reset all filters"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Authoritative Material Lines Table */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg overflow-hidden shadow-subtle">
        <div className="px-5 py-3.5 border-b border-[#E2E5E9] flex flex-wrap items-center justify-between gap-2 bg-[#F8F9FA]">
          <div className="flex items-center space-x-2.5">
            <Boxes className="w-4 h-4 text-[#FF000F]" />
            <h2 className="text-xs font-bold text-[#17191D] uppercase tracking-wider font-mono">
              Material Line Portfolio ({filteredLines.length} Authoritative Lines)
            </h2>
          </div>
          <span className="text-[11px] text-[#626B76] font-mono">
            Direct drill-down · Cross-PO aggregation
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#17191D] table-industrial">
            <thead>
              <tr>
                <th
                  onClick={() => toggleSort('poNumber')}
                  className="px-4 py-3 cursor-pointer hover:text-[#17191D] transition"
                >
                  <div className="flex items-center space-x-1">
                    <span>PO / Item</span>
                    <ArrowUpDown className="w-3 h-3 text-[#94A3B8]" />
                  </div>
                </th>
                <th
                  onClick={() => toggleSort('productShortName')}
                  className="px-4 py-3 cursor-pointer hover:text-[#17191D] transition"
                >
                  <div className="flex items-center space-x-1">
                    <span>Product & Material Part No.</span>
                    <ArrowUpDown className="w-3 h-3 text-[#94A3B8]" />
                  </div>
                </th>
                <th
                  onClick={() => toggleSort('vendorName')}
                  className="px-4 py-3 cursor-pointer hover:text-[#17191D] transition"
                >
                  <div className="flex items-center space-x-1">
                    <span>Assigned Supplier</span>
                    <ArrowUpDown className="w-3 h-3 text-[#94A3B8]" />
                  </div>
                </th>
                <th className="px-4 py-3 text-right">Contracted</th>
                <th className="px-4 py-3 text-right">Delivered</th>
                <th className="px-4 py-3 text-right">Remaining</th>
                <th className="px-4 py-3">Fulfillment</th>
                <th className="px-4 py-3">Lifecycle Milestone</th>
                <th className="px-4 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF0F3]">
              {filteredLines.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-[#626B76]">
                    No material lines match the active search criteria.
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
                        <div className="font-bold text-[#0058A8] group-hover:text-[#FF000F] font-mono transition">
                          {line.poNumber}
                        </div>
                        <div className="text-[10.5px] text-[#626B76] font-mono">
                          Item {line.itemNumber}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#17191D] max-w-xs truncate">
                          {line.productShortName}
                        </div>
                        <div className="text-[10.5px] text-[#626B76] font-mono">
                          {line.materialNumber}
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            navigateToVendor(line.vendorId);
                          }}
                          className="text-[#17191D] hover:text-[#FF000F] hover:underline font-medium inline-flex items-center space-x-1.5"
                        >
                          <Building2 className="w-3.5 h-3.5 text-[#94A3B8]" />
                          <span>{line.vendorName}</span>
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right font-mono font-bold text-[#17191D] tabular-nums">
                        {line.orderedQuantity} <span className="text-[10px] text-[#626B76] font-normal">{line.uom}</span>
                      </td>

                      <td className="px-4 py-3 text-right font-mono font-bold text-[#16834A] tabular-nums">
                        {line.confirmedDeliveredQuantity} <span className="text-[10px] text-[#16834A]/80 font-normal">{line.uom}</span>
                      </td>

                      <td className="px-4 py-3 text-right font-mono font-bold text-[#B7791F] tabular-nums">
                        {line.sourceRemainingQuantity} <span className="text-[10px] text-[#B7791F]/80 font-normal">{line.uom}</span>
                      </td>

                      <td className="px-4 py-3 w-36">
                        <div className="flex items-center space-x-2.5">
                          <div className="w-full bg-[#E2E5E9] rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                pct === 100 ? 'bg-[#16834A]' : pct > 0 ? 'bg-[#0058A8]' : 'bg-[#94A3B8]'
                              }`}
                              style={{ width: `${pct}%` }}
                            ></div>
                          </div>
                          <span className="text-[10.5px] font-mono font-bold text-[#475569]">{pct}%</span>
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#F1F5F9] text-[#17191D] border border-[#CBD5E1]">
                          {line.currentMilestone}
                        </span>
                        {line.hasOpenConcern && (
                          <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FDF2F2] text-[#D92D20] border border-[#FECACA]">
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
                          className="px-2.5 py-1 rounded bg-white hover:bg-[#FFF5F5] text-[#17191D] hover:text-[#FF000F] border border-[#E2E5E9] hover:border-[#FECACA] text-[11px] font-semibold transition shadow-xs"
                        >
                          Inspect Line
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
