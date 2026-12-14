'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { PurchaseOrder, MaterialLine } from '@/domain/types';
import {
  FileText,
  Search,
  Calendar,
  Building2,
  Boxes,
  ChevronRight,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  Clock,
  Layers,
  ExternalLink,
  Filter,
  ArrowRight,
  ShieldAlert,
  FileSpreadsheet,
} from 'lucide-react';

interface EnrichedPo extends PurchaseOrder {
  lines: MaterialLine[];
  assignedVendors: string[];
  totalOrderedQuantity: number;
  totalDeliveredQuantity: number;
  completionPercentage: number;
}

export type PoCategory = 'ACTIVE' | 'DELAYED' | 'PARTIAL' | 'COMPLETED';

export function PurchaseOrdersView() {
  const {
    navigateToPo,
    navigateToMaterial,
    navigateToVendor,
    refreshTrigger,
    selectedPoId,
    setSelectedPoId,
    setIsImportModalOpen,
  } = useApp();
  const [orders, setOrders] = useState<EnrichedPo[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PoCategory>('ACTIVE');
  const [selectedPoNumber, setSelectedPoNumber] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mobilePane, setMobilePane] = useState<'list' | 'detail'>('list');

  useEffect(() => {
    setIsLoading(true);
    fetch('/api/purchase-orders')
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setOrders(res.data);
          setSelectedPoNumber((prev) => {
            if (prev && res.data.some((p: EnrichedPo) => p.poNumber === prev)) return prev;
            return res.data[0]?.poNumber || null;
          });
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, [refreshTrigger]);

  // Synchronize with external selectedPoId if passed from AppContext
  useEffect(() => {
    if (selectedPoId && orders.length > 0) {
      const match = orders.find((p) => p.id === selectedPoId || p.poNumber.toLowerCase() === selectedPoId.toLowerCase());
      if (match) {
        setSelectedPoNumber(match.poNumber);
      }
    }
  }, [selectedPoId, orders]);

  // Categorize orders
  const categorizedOrders = useMemo(() => {
    return {
      ACTIVE: orders.filter((po) => po.status !== 'COMPLETED'),
      DELAYED: orders.filter((po) => po.lines.some((l) => l.hasOpenConcern || l.status === 'QUALITY_HOLD')),
      PARTIAL: orders.filter((po) => po.totalDeliveredQuantity > 0 && po.totalDeliveredQuantity < po.totalOrderedQuantity),
      COMPLETED: orders.filter((po) => po.status === 'COMPLETED' || po.completionPercentage >= 100),
    };
  }, [orders]);

  // Filtered by selected category and search query
  const filteredOrders = useMemo(() => {
    const baseList = categorizedOrders[selectedCategory] || orders;
    if (!searchQuery.trim()) return baseList;
    const q = searchQuery.toLowerCase().trim();
    return baseList.filter(
      (po) =>
        po.poNumber.toLowerCase().includes(q) ||
        po.buyerName.toLowerCase().includes(q) ||
        (po.documentDate && po.documentDate.includes(q)) ||
        po.assignedVendors.some((v) => v.toLowerCase().includes(q)) ||
        po.lines.some(
          (l) =>
            l.materialNumber.toLowerCase().includes(q) ||
            l.productShortName.toLowerCase().includes(q) ||
            l.itemNumber.includes(q) ||
            l.vendorName.toLowerCase().includes(q) ||
            (l.documentDate && l.documentDate.includes(q)) ||
            String(l.orderedQuantity) === q ||
            String(l.sourceRemainingQuantity) === q
        )
    );
  }, [categorizedOrders, selectedCategory, searchQuery, orders]);

  // Authoritative selected PO
  const selectedPo = useMemo(() => {
    if (!selectedPoNumber) return filteredOrders[0] || orders[0] || null;
    return orders.find((p) => p.poNumber === selectedPoNumber) || filteredOrders[0] || orders[0] || null;
  }, [selectedPoNumber, filteredOrders, orders]);

  const totalContractValue = orders.reduce((acc, po) => acc + po.totalAmount, 0);
  const totalLineCount = orders.reduce((acc, po) => acc + po.lines.length, 0);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header Banner */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6 shadow-subtle abb-indicator-top flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#FF000F] animate-pulse"></span>
            <span className="text-[10px] font-bold text-[#626B76] uppercase tracking-wider font-mono">
              SAP S/4HANA Contract Ledger
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#17191D] mt-1 flex items-center space-x-2">
            <FileText className="w-6 h-6 text-[#FF000F]" />
            <span>Purchase Order Management</span>
          </h1>
          <p className="text-xs text-[#626B76] mt-1 max-w-2xl leading-relaxed">
            Enterprise procurement dossiers, multi-vendor line allocations, material milestone progression, and goods receipt ledgers.
          </p>
        </div>

        {/* Global Search & Excel Import Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search PO #, buyer, vendor, part #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E5E9] rounded-md text-[#17191D] placeholder-[#94A3B8] focus:outline-none focus:border-[#FF000F] focus:ring-1 focus:ring-[#FF000F]"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="px-3.5 py-2 rounded-md bg-[#FF000F] hover:bg-[#D6000D] text-white text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all shadow-2xs whitespace-nowrap active:scale-95"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel Import & Sync</span>
          </button>
        </div>
      </div>

      {/* Contract Telemetry Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="bg-white border border-[#E2E5E9] p-4 rounded-lg shadow-subtle hover:border-[#CBD5E1] transition">
          <div className="text-[#626B76] font-semibold text-[10.5px] uppercase tracking-wider font-mono flex items-center justify-between">
            <span>Active Contracts</span>
            <FileText className="w-4 h-4 text-[#0058A8]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#17191D] mt-1.5 tabular-nums tracking-tight">
            {orders.length} Orders
          </div>
          <div className="text-[10px] text-[#626B76] mt-0.5 font-medium">Legally committed</div>
        </div>

        <div className="bg-white border border-[#E2E5E9] p-4 rounded-lg shadow-subtle hover:border-[#CBD5E1] transition">
          <div className="text-[#626B76] font-semibold text-[10.5px] uppercase tracking-wider font-mono flex items-center justify-between">
            <span>Total Value</span>
            <TrendingUp className="w-4 h-4 text-[#17191D]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#17191D] mt-1.5 tabular-nums tracking-tight">
            CHF {totalContractValue.toLocaleString()}
          </div>
          <div className="text-[10px] text-[#626B76] mt-0.5 font-medium">Commercial commitment</div>
        </div>

        <div className="bg-white border border-[#E2E5E9] p-4 rounded-lg shadow-subtle hover:border-[#CBD5E1] transition">
          <div className="text-[#626B76] font-semibold text-[10.5px] uppercase tracking-wider font-mono flex items-center justify-between">
            <span>Material Line Items</span>
            <Boxes className="w-4 h-4 text-[#7C3AED]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#7C3AED] mt-1.5 tabular-nums tracking-tight">
            {totalLineCount} Line Items
          </div>
          <div className="text-[10px] text-[#626B76] mt-0.5 font-medium">Assigned across suppliers</div>
        </div>

        <div className="bg-white border border-[#BCE3C8] p-4 rounded-lg shadow-subtle hover:border-[#16834A] transition bg-[#F9FDF9]">
          <div className="text-[#16834A] font-semibold text-[10.5px] uppercase tracking-wider font-mono flex items-center justify-between">
            <span>Contract Compliance</span>
            <CheckCircle2 className="w-4 h-4 text-[#16834A]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#16834A] mt-1.5 tracking-tight">100% Verifiable</div>
          <div className="text-[10.5px] text-[#16834A] mt-0.5 font-bold font-mono">Strict multi-vendor isolation</div>
        </div>
      </div>

      {/* Section 5.C Category Tabs Ribbon */}
      <div className="bg-white p-2 rounded-lg border border-[#E2E5E9] flex flex-wrap items-center justify-between gap-2 text-xs shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-bold text-[#17191D] text-[10px] uppercase tracking-wider flex items-center space-x-1 px-2">
            <Filter className="w-3.5 h-3.5 text-[#626B76]" />
            <span>Category:</span>
          </span>
          {[
            { id: 'ACTIVE', label: 'Active Orders', count: categorizedOrders.ACTIVE.length },
            { id: 'DELAYED', label: 'Delayed Orders', count: categorizedOrders.DELAYED.length },
            { id: 'PARTIAL', label: 'Partial Dispatch', count: categorizedOrders.PARTIAL.length },
            { id: 'COMPLETED', label: 'Completed Orders', count: categorizedOrders.COMPLETED.length },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id as PoCategory)}
              className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#17191D] text-white shadow-2xs'
                  : 'bg-[#F8F9FA] text-[#626B76] hover:text-[#17191D] hover:bg-[#EDF0F3]'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                  selectedCategory === cat.id ? 'bg-[#FF000F] text-white' : 'bg-[#E2E5E9] text-[#626B76]'
                }`}
              >
                {cat.count}
              </span>
            </button>
          ))}
        </div>

        <div className="text-[11px] text-[#626B76] font-mono pr-2">
          Showing <strong className="text-[#17191D]">{filteredOrders.length}</strong> matching contracts
        </div>
      </div>

      {/* Two-Panel Workspace on Desktop (Section 5.C) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Panel: Searchable Order List */}
        <div className={`lg:col-span-5 bg-white border border-[#E2E5E9] rounded-lg shadow-subtle overflow-hidden ${mobilePane === 'detail' ? 'hidden lg:block' : 'block'}`}>
          <div className="px-4 py-3 border-b border-[#E2E5E9] bg-[#F8F9FA] flex items-center justify-between">
            <span className="font-bold text-xs uppercase tracking-wider text-[#17191D]">
              Contracts ({filteredOrders.length})
            </span>
            <span className="text-[10px] text-[#626B76] font-mono">Select to Inspect</span>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-[#626B76]">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-[#FF000F] border-t-transparent mb-2"></div>
              <p className="text-xs font-mono">Loading contract orders...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-8 text-center text-[#626B76] text-xs">
              <FileText className="w-8 h-8 mx-auto text-[#CBD5E1] mb-2" />
              <p className="font-bold text-[#17191D]">No Orders Match Filter</p>
              <p className="text-[11px] text-[#626B76] mt-0.5">Try switching categories or clearing search keywords.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF0F3] max-h-[750px] overflow-y-auto">
              {filteredOrders.map((po) => {
                const isSelected = selectedPo?.poNumber === po.poNumber;
                const hasDelay = po.lines.some((l) => l.hasOpenConcern || l.status === 'QUALITY_HOLD');

                return (
                  <div
                    key={po.id}
                    onClick={() => {
                      setSelectedPoNumber(po.poNumber);
                      setMobilePane('detail');
                    }}
                    className={`p-4 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#FFF5F5] border-l-4 border-l-[#FF000F]'
                        : 'hover:bg-[#F8F9FA] border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-sm text-[#0058A8] hover:text-[#FF000F] transition">
                          {po.poNumber}
                        </span>
                        {hasDelay && (
                          <span className="px-1.5 py-0.2 rounded bg-[#FDF2F2] text-[#D92D20] border border-[#FECACA] text-[9px] font-bold uppercase font-mono">
                            Delay
                          </span>
                        )}
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[9.5px] font-mono font-bold uppercase tracking-wider border ${
                          po.status === 'COMPLETED'
                            ? 'bg-[#EBF7EE] text-[#16834A] border-[#BCE3C8]'
                            : po.status === 'PARTIALLY_DELIVERED'
                            ? 'bg-[#EBF5FB] text-[#0058A8] border-[#BAE6FD]'
                            : 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]'
                        }`}
                      >
                        {po.status}
                      </span>
                    </div>

                    <div className="text-xs text-[#17191D] font-semibold">{po.buyerName}</div>
                    <div className="text-[11px] text-[#626B76] mt-0.5 truncate">
                      Suppliers: <span className="text-[#17191D]">{po.assignedVendors.join(', ')}</span>
                    </div>

                    {/* Progress Bar & Telemetry */}
                    <div className="mt-2.5 pt-2 border-t border-[#EDF0F3] flex items-center justify-between text-[11px]">
                      <div className="flex items-center space-x-2 flex-1 mr-4">
                        <div className="w-full bg-[#E2E5E9] h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              po.completionPercentage === 100 ? 'bg-[#16834A]' : 'bg-[#FF000F]'
                            }`}
                            style={{ width: `${po.completionPercentage}%` }}
                          ></div>
                        </div>
                        <span className="font-mono font-bold text-[10px] text-[#17191D] whitespace-nowrap">
                          {po.completionPercentage}%
                        </span>
                      </div>

                      <div className="font-mono text-[10px] text-[#626B76] whitespace-nowrap">
                        {po.lines.length} Line{po.lines.length === 1 ? '' : 's'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Panel: Selected Order Detailed Dossier */}
        <div className={`lg:col-span-7 bg-white border border-[#E2E5E9] rounded-lg shadow-subtle p-5 sm:p-6 space-y-5 ${mobilePane === 'list' ? 'hidden lg:block' : 'block'}`}>
          {selectedPo ? (
            <>
              {/* Mobile Back Button */}
              <button
                onClick={() => setMobilePane('list')}
                className="lg:hidden flex items-center space-x-1.5 text-xs font-bold text-[#FF000F] pb-2 border-b border-[#EDF0F3] hover:underline mb-2"
              >
                <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                <span>Back to Contracts List ({filteredOrders.length})</span>
              </button>

              {/* Top Dossier Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#EDF0F3]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xl sm:text-2xl font-black font-mono text-[#17191D] tracking-tight">
                      {selectedPo.poNumber}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-bold border ${
                        selectedPo.status === 'COMPLETED'
                          ? 'bg-[#EBF7EE] text-[#16834A] border-[#BCE3C8]'
                          : selectedPo.status === 'PARTIALLY_DELIVERED'
                          ? 'bg-[#EBF5FB] text-[#0058A8] border-[#BAE6FD]'
                          : 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]'
                      }`}
                    >
                      {selectedPo.status}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#F8F9FA] text-[#626B76] border border-[#E2E5E9]">
                      Doc Date: {selectedPo.documentDate}
                    </span>
                  </div>

                  <div className="text-xs text-[#626B76] mt-1.5">
                    Buyer Division: <strong className="text-[#17191D] font-semibold">{selectedPo.buyerName}</strong>
                    <span className="mx-2 text-[#CBD5E1]">·</span>
                    Value: <strong className="text-[#17191D] font-mono">{selectedPo.currency} {selectedPo.totalAmount.toLocaleString()}</strong>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => navigateToPo(selectedPo.id)}
                    className="px-3.5 py-1.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white text-xs font-semibold shadow-2xs transition flex items-center space-x-1.5"
                  >
                    <span>Full PO Dossier</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Progress Summary Ribbon */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8F9FA] p-3.5 rounded-lg border border-[#E2E5E9] text-xs">
                <div>
                  <div className="text-[10px] text-[#626B76] uppercase font-mono font-bold">Ordered Qty</div>
                  <div className="text-lg font-black font-mono text-[#17191D] mt-0.5">
                    {selectedPo.totalOrderedQuantity.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#16834A] uppercase font-mono font-bold">Delivered Qty</div>
                  <div className="text-lg font-black font-mono text-[#16834A] mt-0.5">
                    {selectedPo.totalDeliveredQuantity.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#B7791F] uppercase font-mono font-bold">Remaining</div>
                  <div className="text-lg font-black font-mono text-[#B7791F] mt-0.5">
                    {Math.max(0, selectedPo.totalOrderedQuantity - selectedPo.totalDeliveredQuantity).toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#0058A8] uppercase font-mono font-bold">Completion</div>
                  <div className="text-lg font-black font-mono text-[#0058A8] mt-0.5">
                    {selectedPo.completionPercentage}%
                  </div>
                </div>
              </div>

              {/* Assigned Material Lines Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#17191D] flex items-center space-x-1.5">
                    <Boxes className="w-4 h-4 text-[#FF000F]" />
                    <span>Included Material Lines ({selectedPo.lines.length})</span>
                  </h3>
                  <span className="text-[10px] text-[#626B76] font-mono">Click line to inspect journey</span>
                </div>

                <div className="border border-[#E2E5E9] rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F8F9FA] text-[#626B76] text-[10px] font-bold uppercase tracking-wider border-b border-[#E2E5E9]">
                        <th className="py-2 px-3">Item #</th>
                        <th className="py-2 px-3">Product / Part</th>
                        <th className="py-2 px-3">Supplier</th>
                        <th className="py-2 px-3 text-right">Delivered / Total</th>
                        <th className="py-2 px-3">Milestone</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF0F3]">
                      {selectedPo.lines.map((line) => {
                        const linePct = line.orderedQuantity > 0
                          ? Math.round((line.confirmedDeliveredQuantity / line.orderedQuantity) * 100)
                          : 0;

                        return (
                          <tr
                            key={line.id}
                            onClick={() => navigateToMaterial(line.id)}
                            className="hover:bg-[#FFF5F5]/60 cursor-pointer transition group"
                          >
                            <td className="py-2.5 px-3 font-mono font-bold text-[#0058A8] group-hover:text-[#FF000F]">
                              {line.itemNumber}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-[#17191D] group-hover:text-[#FF000F] transition">
                                {line.productShortName}
                              </div>
                              <div className="text-[10px] text-[#626B76] font-mono flex items-center gap-1.5 mt-0.5">
                                <span>{line.materialNumber}</span>
                                {line.documentDate && (
                                  <>
                                    <span>&bull;</span>
                                    <span>Doc Date: {line.documentDate}</span>
                                  </>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-[#17191D] text-[11px] font-medium">
                              {line.vendorName}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-[11px]">
                              <div>
                                <span className="font-bold text-[#16834A]">{line.confirmedDeliveredQuantity}</span>
                                <span className="text-[#626B76]"> / </span>
                                <span className="font-bold text-[#17191D]">{line.orderedQuantity} {line.uom}</span>
                              </div>
                              <div className="text-[10px] text-[#B7791F] font-semibold">
                                Remaining: {line.sourceRemainingQuantity} {line.uom}
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#F8F9FA] text-[#17191D] border border-[#E2E5E9] whitespace-nowrap">
                                {line.currentMilestone}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Vendors Summary */}
              <div className="p-3.5 bg-[#F8F9FA] rounded-lg border border-[#E2E5E9] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[#17191D]">Assigned Vendors on PO: </span>
                  <span className="text-[#626B76]">{selectedPo.assignedVendors.join(', ')}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => navigateToPo(selectedPo.id)}
                    className="text-xs font-semibold text-[#0058A8] hover:underline flex items-center space-x-1"
                  >
                    <span>Inspect Supplier Reassignment</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-[#626B76] text-xs">
              <FileText className="w-8 h-8 mx-auto text-[#CBD5E1] mb-2" />
              <p className="font-bold text-[#17191D]">No Purchase Order Selected</p>
              <p className="text-[11px] text-[#626B76] mt-0.5">Select a contract from the list on the left to inspect its detailed specifications.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
