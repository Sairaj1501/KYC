'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { PurchaseOrder, MaterialLine, DeliveryTransaction, Vendor } from '@/domain/types';
import {
  FileText,
  ArrowLeft,
  Calendar,
  Building2,
  Boxes,
  CheckCircle2,
  Clock,
  UserCheck,
  ChevronRight,
  ShieldCheck,
  Layers,
  ArrowRight,
  Truck,
  ExternalLink,
  Users,
  AlertCircle,
  Hash,
  FileSpreadsheet,
} from 'lucide-react';

export function PoDetailView() {
  const {
    selectedPoId,
    setActiveTab,
    navigateToMaterial,
    navigateToVendor,
    refreshTrigger,
    showNotification,
    currentUser,
    setIsImportModalOpen,
  } = useApp();

  const [poData, setPoData] = useState<{
    purchaseOrder: PurchaseOrder;
    lines: MaterialLine[];
    deliveryTransactions: DeliveryTransaction[];
  } | null>(null);

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Reassignment Modal State
  const [reassignLineId, setReassignLineId] = useState<string | null>(null);
  const [targetVendorId, setTargetVendorId] = useState('');

  useEffect(() => {
    if (!selectedPoId) return;
    setIsLoading(true);
    Promise.all([
      fetch(`/api/purchase-orders/${selectedPoId}`).then((r) => r.json()),
      fetch('/api/vendors').then((r) => r.json()),
    ])
      .then(([poRes, vRes]) => {
        if (poRes.success) setPoData(poRes.data);
        if (vRes.success) setVendors(vRes.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, [selectedPoId, refreshTrigger]);

  const handleReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassignLineId || !targetVendorId) return;

    try {
      const res = await fetch(`/api/material-lines/${reassignLineId}/reassign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetVendorId,
          actorId: currentUser.id,
        }),
      });
      const json = await res.json();
      if (json.success) {
        showNotification('Vendor reassignment successfully recorded with audit log.', 'success');
        setReassignLineId(null);
        setTargetVendorId('');
        // Refresh PO
        const refreshRes = await fetch(`/api/purchase-orders/${selectedPoId}`).then((r) => r.json());
        if (refreshRes.success) setPoData(refreshRes.data);
      } else {
        showNotification(json.error || 'Reassignment failed.', 'error');
      }
    } catch {
      showNotification('Error executing vendor reassignment.', 'error');
    }
  };

  if (isLoading || !poData) {
    return (
      <div className="p-12 text-center text-[#626B76]">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-[#FF000F] border-t-transparent mb-3"></div>
        <p className="text-xs font-mono font-medium tracking-wide">Loading purchase order contract dossier...</p>
      </div>
    );
  }

  const { purchaseOrder, lines, deliveryTransactions } = poData;
  const lineToReassign = lines.find((l) => l.id === reassignLineId);

  // Compute PO-level fulfillment metrics
  const totalOrdered = lines.reduce((acc, l) => acc + l.orderedQuantity, 0);
  const totalDelivered = lines.reduce((acc, l) => acc + l.confirmedDeliveredQuantity, 0);
  const fulfillmentPct = totalOrdered > 0 ? Math.round((totalDelivered / totalOrdered) * 100) : 0;
  const uniqueVendorsCount = new Set(lines.map((l) => l.vendorId)).size;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Navigation Breadcrumb & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('pos')}
            className="flex items-center space-x-1 text-[#626B76] hover:text-[#17191D] transition-colors font-medium px-2 py-1 rounded hover:bg-white border border-transparent hover:border-[#E2E5E9]"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#FF000F]" />
            <span>Purchase Orders Dossier</span>
          </button>
          <span className="text-[#CBD5E1]">/</span>
          <span className="font-mono font-bold text-[#17191D] bg-white px-2 py-0.5 rounded border border-[#E2E5E9]">
            {purchaseOrder.poNumber}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsImportModalOpen(true)}
          className="px-3.5 py-1.5 rounded bg-white hover:bg-[#F5F6F8] text-[#17191D] hover:text-[#FF000F] border border-[#CBD5E1] text-xs font-semibold shadow-2xs flex items-center space-x-1.5 transition-colors self-start sm:self-auto"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-[#FF000F]" />
          <span>Excel Sync & Re-import</span>
        </button>
      </div>

      {/* PO Master Specification Header Card */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6 shadow-subtle abb-indicator-top">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xl sm:text-2xl font-black font-mono text-[#17191D] tracking-tight">
                {purchaseOrder.poNumber}
              </span>
              <span className="px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-[#F5F6F8] text-[#17191D] border border-[#E2E5E9]">
                Status: {purchaseOrder.status}
              </span>
              <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-[#EBF7EE] text-[#16834A] border border-[#BCE3C8]">
                SAP ERP Verified
              </span>
            </div>

            <p className="text-xs text-[#626B76] leading-relaxed">
              Official ABB Industrial Purchase Contract covering multi-vendor manufacturing lines, delivery milestones,
              and compliance verification under SAP S/4HANA governance.
            </p>

            {/* Contract Specs Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="bg-[#F8F9FA] p-3 rounded border border-[#E2E5E9]">
                <div className="text-[10px] uppercase font-bold text-[#626B76] tracking-wider">Authorized Buyer</div>
                <div className="text-xs font-bold text-[#17191D] mt-1 truncate">{purchaseOrder.buyerName}</div>
                <div className="text-[10px] text-[#626B76]">ABB Procurement AG</div>
              </div>

              <div className="bg-[#F8F9FA] p-3 rounded border border-[#E2E5E9]">
                <div className="text-[10px] uppercase font-bold text-[#626B76] tracking-wider">Document Date</div>
                <div className="text-xs font-mono font-bold text-[#17191D] mt-1">{purchaseOrder.documentDate}</div>
                <div className="text-[10px] text-[#626B76]">Effective PO Date</div>
              </div>

              <div className="bg-[#F8F9FA] p-3 rounded border border-[#E2E5E9]">
                <div className="text-[10px] uppercase font-bold text-[#626B76] tracking-wider">Contract Value</div>
                <div className="text-xs font-mono font-black text-[#16834A] mt-1">
                  {purchaseOrder.currency} {purchaseOrder.totalAmount.toLocaleString()}
                </div>
                <div className="text-[10px] text-[#626B76]">Fixed Enterprise Price</div>
              </div>

              <div className="bg-[#F8F9FA] p-3 rounded border border-[#E2E5E9]">
                <div className="text-[10px] uppercase font-bold text-[#626B76] tracking-wider">Suppliers Involved</div>
                <div className="text-xs font-mono font-bold text-[#17191D] mt-1">
                  {uniqueVendorsCount} Qualified {uniqueVendorsCount === 1 ? 'Vendor' : 'Vendors'}
                </div>
                <div className="text-[10px] text-[#626B76]">{lines.length} Total Lines</div>
              </div>
            </div>
          </div>

          {/* Fulfillment Meter Card */}
          <div className="bg-[#F8F9FA] p-4 rounded-lg border border-[#E2E5E9] lg:min-w-[280px] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-[10px] text-[#626B76]">
                Cumulative PO Fulfillment
              </span>
              <span className="font-mono font-bold text-[#17191D]">{fulfillmentPct}%</span>
            </div>

            <div className="w-full bg-[#E2E5E9] h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  fulfillmentPct >= 100 ? 'bg-[#16834A]' : fulfillmentPct > 0 ? 'bg-[#FF000F]' : 'bg-[#CBD5E1]'
                }`}
                style={{ width: `${Math.min(100, fulfillmentPct)}%` }}
              ></div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-mono">
              <div className="bg-white p-2 rounded border border-[#E2E5E9]">
                <div className="text-[10px] text-[#626B76] uppercase">Delivered</div>
                <div className="font-bold text-[#16834A]">{totalDelivered.toLocaleString()} units</div>
              </div>
              <div className="bg-white p-2 rounded border border-[#E2E5E9]">
                <div className="text-[10px] text-[#626B76] uppercase">Ordered</div>
                <div className="font-bold text-[#17191D]">{totalOrdered.toLocaleString()} units</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PO Material Line Items Table */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg overflow-hidden shadow-subtle">
        <div className="px-5 py-3.5 border-b border-[#E2E5E9] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8F9FA]">
          <div className="flex items-center space-x-2">
            <Boxes className="w-4 h-4 text-[#FF000F]" />
            <h2 className="text-xs font-bold text-[#17191D] uppercase tracking-wider">
              Assigned Material Lines ({lines.length})
            </h2>
          </div>
          <span className="text-[11px] text-[#626B76]">
            Each material line holds individual supplier accountability & journey milestone tracking.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs table-industrial">
            <thead>
              <tr>
                <th className="px-4 py-3">Item #</th>
                <th className="px-4 py-3">Product Name & SAP Material #</th>
                <th className="px-4 py-3">Assigned Supplier</th>
                <th className="px-4 py-3 text-right">Order Qty</th>
                <th className="px-4 py-3 text-right">Delivered Qty</th>
                <th className="px-4 py-3 text-right">Still to be Delivered (Qty)</th>
                <th className="px-4 py-3">Milestone Status</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line) => {
                const linePct = line.orderedQuantity > 0
                  ? Math.round((line.confirmedDeliveredQuantity / line.orderedQuantity) * 100)
                  : 0;

                return (
                  <tr key={line.id} className="hover:bg-[#F8F9FA]/80 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-[#17191D]">
                      Item {line.itemNumber}
                    </td>

                    <td className="px-4 py-3">
                      <div
                        onClick={() => navigateToMaterial(line.id)}
                        className="font-bold text-[#17191D] hover:text-[#FF000F] cursor-pointer transition-colors"
                      >
                        {line.productShortName}
                      </div>
                      <div className="text-[11px] text-[#626B76] font-mono mt-0.5 flex items-center gap-1.5">
                        <span>{line.materialNumber}</span>
                        {line.documentDate && (
                          <>
                            <span>&bull;</span>
                            <span>Doc Date: {line.documentDate}</span>
                          </>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => navigateToVendor(line.vendorId)}
                          className="hover:text-[#FF000F] text-[#17191D] font-semibold transition-colors flex items-center space-x-1"
                        >
                          <span>{line.vendorName}</span>
                          <ExternalLink className="w-3 h-3 text-[#626B76]" />
                        </button>
                        {currentUser.role === 'ABB_OPERATIONS' && (
                          <button
                            onClick={() => {
                              setReassignLineId(line.id);
                              setTargetVendorId(line.vendorId);
                            }}
                            className="text-[10px] text-[#17191D] hover:text-white hover:bg-[#17191D] px-2 py-0.5 rounded bg-[#F5F6F8] border border-[#CBD5E1] font-semibold transition-colors"
                            title="Reassign line to an alternative supplier partner"
                          >
                            Reassign
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right font-mono font-semibold text-[#17191D]">
                      {line.orderedQuantity.toLocaleString()} {line.uom}
                    </td>

                    <td className="px-4 py-3 text-right font-mono font-bold text-[#16834A]">
                      {line.confirmedDeliveredQuantity.toLocaleString()} {line.uom}
                    </td>

                    <td className="px-4 py-3 text-right font-mono font-bold text-[#B7791F]">
                      {line.sourceRemainingQuantity.toLocaleString()} {line.uom}
                    </td>

                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#F5F6F8] text-[#17191D] border border-[#E2E5E9] inline-block">
                          {line.currentMilestone.replace(/_/g, ' ')}
                        </span>
                        <div className="flex items-center space-x-1.5 text-[10px] text-[#626B76] font-mono">
                          <div className="w-12 bg-[#E2E5E9] h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-[#FF000F] h-full rounded-full"
                              style={{ width: `${Math.min(100, linePct)}%` }}
                            ></div>
                          </div>
                          <span>{linePct}%</span>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => navigateToMaterial(line.id)}
                        className="px-3 py-1.5 rounded bg-white hover:bg-[#F5F6F8] text-[#FF000F] border border-[#E2E5E9] hover:border-[#FF000F] text-xs font-semibold shadow-2xs transition-colors flex items-center space-x-1 mx-auto"
                      >
                        <span>Inspect Journey</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Contract Delivery Ledger / Good Receipts (GR) Records */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg overflow-hidden shadow-subtle">
        <div className="px-5 py-3.5 border-b border-[#E2E5E9] flex items-center justify-between bg-[#F8F9FA]">
          <div className="flex items-center space-x-2">
            <Truck className="w-4 h-4 text-[#16834A]" />
            <h3 className="text-xs font-bold text-[#17191D] uppercase tracking-wider">
              Confirmed Goods Receipt (GR) & Delivery Ledger
            </h3>
          </div>
          <span className="text-[11px] font-mono text-[#626B76]">
            {deliveryTransactions.length} Recorded Transactions
          </span>
        </div>

        {deliveryTransactions.length === 0 ? (
          <div className="p-8 text-center text-[#626B76] text-xs">
            <Truck className="w-8 h-8 mx-auto text-[#CBD5E1] mb-2" />
            <p className="font-semibold text-[#17191D]">No delivery receipts posted yet</p>
            <p className="text-[11px] mt-0.5">
              When suppliers dispatch partial or full material batches, verified goods receipt records will appear here with audit timestamps.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs table-industrial">
              <thead>
                <tr>
                  <th className="px-4 py-2.5">Date & Time</th>
                  <th className="px-4 py-2.5">Associated Material Line</th>
                  <th className="px-4 py-2.5">Delivery Note / Tracking</th>
                  <th className="px-4 py-2.5 text-right">Delivered Quantity</th>
                  <th className="px-4 py-2.5">Recorded By</th>
                  <th className="px-4 py-2.5">Verification Status</th>
                </tr>
              </thead>
              <tbody>
                {deliveryTransactions.map((tx) => {
                  const matchedLine = lines.find((l) => l.id === tx.materialLineId);

                  return (
                    <tr key={tx.id} className="hover:bg-[#F8F9FA]/80 transition-colors">
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[#626B76] whitespace-nowrap">
                        {new Date(tx.transactionDate).toLocaleString()}
                      </td>

                      <td className="px-4 py-2.5 font-medium text-[#17191D]">
                        {matchedLine ? matchedLine.productShortName : tx.materialLineId}
                      </td>

                      <td className="px-4 py-2.5 font-mono text-xs text-[#17191D]">
                        {tx.deliveryNoteNumber || 'GR-STANDARD'}
                      </td>

                      <td className="px-4 py-2.5 text-right font-mono font-bold text-[#16834A]">
                        +{tx.deliveredQuantity.toLocaleString()} units
                      </td>

                      <td className="px-4 py-2.5 text-[11px] text-[#626B76]">
                        {tx.recordedByName || 'System Dispatch'}
                      </td>

                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#EBF7EE] text-[#16834A] border border-[#BCE3C8] inline-flex items-center space-x-1">
                          <CheckCircle2 className="w-3 h-3 text-[#16834A]" />
                          <span>Audit Verified</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reassign Vendor Modal */}
      {reassignLineId && lineToReassign && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E5E9] rounded-lg max-w-md w-full p-6 shadow-elevated abb-indicator-top">
            <h2 className="text-base font-bold text-[#17191D]">Reassign Material Line Supplier</h2>
            <p className="text-xs text-[#626B76] mt-1">
              Line: <strong className="text-[#17191D]">{lineToReassign.productShortName}</strong> (PO {lineToReassign.poNumber}, Item {lineToReassign.itemNumber})
            </p>

            <div className="my-4 p-3 rounded bg-[#FEF7EC] border border-[#FDE68A] text-[#B7791F] text-xs">
              <strong>Enterprise Governance:</strong> Reassigning immediately shifts supplier milestone obligations, notifications, and portal access to the newly appointed supplier partner. An immutable audit record will be logged.
            </div>

            <form onSubmit={handleReassign} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#17191D] mb-1 font-semibold">Select Target Qualified Supplier *</label>
                <select
                  value={targetVendorId}
                  onChange={(e) => setTargetVendorId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] focus:outline-none focus:border-[#FF000F] font-medium"
                  required
                >
                  <option value="">-- Choose Qualified Supplier --</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-[#E2E5E9] flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setReassignLineId(null)}
                  className="px-3.5 py-2 rounded bg-[#F5F6F8] text-[#626B76] hover:text-[#17191D] text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white font-semibold text-xs shadow-2xs transition-colors"
                >
                  Confirm Reassignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
