'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { ImportRowComparison, ImportBatch } from '@/domain/types';
import {
  FileSpreadsheet,
  Upload,
  AlertTriangle,
  CheckCircle2,
  X,
  FileCheck,
  RotateCcw,
  Sparkles,
  Info,
  ArrowRight,
  ShieldAlert,
  Layers,
  Database,
  History,
  Check,
  Filter,
  Eye,
  Calendar,
  UserCheck,
  Download,
} from 'lucide-react';
import * as XLSX from 'xlsx';

export function ExcelImportModal() {
  const { isImportModalOpen, setIsImportModalOpen, showNotification, triggerRefresh, currentUser } = useApp();

  const [modalTab, setModalTab] = useState<'upload' | 'history'>('upload');
  const [isProcessing, setIsProcessing] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [comparisons, setComparisons] = useState<ImportRowComparison[] | null>(null);
  const [counts, setCounts] = useState<{
    total: number;
    new: number;
    changed: number;
    unchanged: number;
    conflict: number;
    invalid: number;
  } | null>(null);
  const [rowFilter, setRowFilter] = useState<'ALL' | 'NEW' | 'CHANGED' | 'UNCHANGED' | 'CONFLICT' | 'INVALID'>('ALL');

  // History state
  const [importBatches, setImportBatches] = useState<ImportBatch[]>([]);
  const [selectedBatchDetails, setSelectedBatchDetails] = useState<ImportBatch | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'ALL' | 'NEW' | 'CHANGED' | 'UNCHANGED' | 'CONFLICT' | 'INVALID'>('ALL');
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const handleDownloadTemplate = () => {
    try {
      const templateData = [
        {
          'PO No.': 'PO-4001',
          'Document Date': '2026-10-15',
          'Item': '00010',
          'Material': '3HAC050123-001',
          'Short Name of Product': 'Precision Harmonic Gear Unit',
          'Vendor Name': 'Vendor XYZ Industrial Components GmbH',
          'Order Qty': 100,
          'Still to be Delivered (Qty)': 100,
        },
        {
          'PO No.': 'PO-4001',
          'Document Date': '2026-10-15',
          'Item': '00020',
          'Material': '3HAC050124-001',
          'Short Name of Product': 'Direct Drive Flange Motor',
          'Vendor Name': 'Vendor XYZ Industrial Components GmbH',
          'Order Qty': 50,
          'Still to be Delivered (Qty)': 50,
        },
        {
          'PO No.': 'PO-4002',
          'Document Date': '2026-10-16',
          'Item': '00010',
          'Material': '3HAC060890-001',
          'Short Name of Product': 'Industrial Optical Rotary Sensor',
          'Vendor Name': 'Nordic Steels Oy',
          'Order Qty': 80,
          'Still to be Delivered (Qty)': 80,
        },
      ];

      const worksheet = XLSX.utils.json_to_sheet(templateData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Orders_Import');
      XLSX.writeFile(workbook, 'ABB_Canonical_Order_Import_Template.xlsx');
      showNotification('Canonical Excel template downloaded successfully.', 'success');
    } catch (err) {
      console.error(err);
      showNotification('Failed to generate Excel template.', 'error');
    }
  };

  useEffect(() => {
    if (isImportModalOpen && modalTab === 'history') {
      loadImportHistory();
    }
  }, [isImportModalOpen, modalTab]);

  const loadImportHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const res = await fetch('/api/import/history');
      const json = await res.json();
      if (json.success) {
        setImportBatches(json.data);
      }
    } catch {
      showNotification('Failed to load import history.', 'error');
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleSelectBatch = async (batchId: string) => {
    try {
      const res = await fetch(`/api/import/history/${batchId}`);
      const json = await res.json();
      if (json.success) {
        setSelectedBatchDetails(json.data);
        setHistoryFilter('ALL');
      } else {
        showNotification(json.error || 'Failed to load batch details.', 'error');
      }
    } catch {
      showNotification('Error loading batch details.', 'error');
    }
  };

  if (!isImportModalOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setFileName(file.name);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/import/preview', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (json.success) {
        setComparisons(json.data.comparisons);
        setCounts(json.data.counts);
        setRowFilter('ALL');
      } else {
        showNotification(json.error || 'Failed to parse Excel file.', 'error');
      }
    } catch {
      showNotification('Error processing spreadsheet upload.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  // Demo synthetic sample loader: Standard Multi-PO XYZ dataset
  const loadDemoDataset = async (type: 'STANDARD_XYZ' | 'REIMPORT_IDENTICAL' | 'CONFLICT_ROLLBACK' | 'REIMPORT_DUPLICATE') => {
    setIsProcessing(true);
    let sampleRows: unknown[] = [];
    let name = 'SAP_ERP_Standard_Extract.xlsx';

    if (type === 'STANDARD_XYZ') {
      name = 'ABB_Vendor_XYZ_Master_Export.xlsx';
      sampleRows = [
        {
          poNumber: 'PO-1001',
          documentDate: '2026-08-15',
          item: '00010',
          material: '3HAC020536-001',
          shortName: 'Product A - Robotic Drive Servo Unit',
          vendorName: 'Vendor XYZ Industrial Components GmbH',
          orderQty: 100,
          sourceRemainingQty: 65,
        },
        {
          poNumber: 'PO-1045',
          documentDate: '2026-09-01',
          item: '00020',
          material: '3HAC028357-001',
          shortName: 'Product B - Harmonic Precision Gearbox Assembly',
          vendorName: 'Vendor XYZ Industrial Components GmbH',
          orderQty: 200,
          sourceRemainingQty: 200,
        },
        {
          poNumber: 'PO-1102',
          documentDate: '2026-09-20',
          item: '00010',
          material: '3HAC031849-001',
          shortName: 'Product C - Dynamic Safety Brake Actuator',
          vendorName: 'Vendor XYZ Industrial Components GmbH',
          orderQty: 50,
          sourceRemainingQty: 0,
        },
        {
          poNumber: 'PO-3050',
          documentDate: '2026-10-14',
          item: '00010',
          material: '3HAC044199-001',
          shortName: 'New Product D - Precision Angular Optical Encoder',
          vendorName: 'Vendor XYZ Industrial Components GmbH',
          orderQty: 75,
          sourceRemainingQty: 75,
        },
      ];
    } else if (type === 'REIMPORT_IDENTICAL') {
      name = 'ABB_Vendor_XYZ_Identical_Reimport.xlsx';
      sampleRows = [
        {
          poNumber: 'PO-1001',
          documentDate: '2026-08-15',
          item: '00010',
          material: '3HAC020536-001',
          shortName: 'Product A - Robotic Drive Servo Unit',
          vendorName: 'Vendor XYZ Industrial Components GmbH',
          orderQty: 100,
          sourceRemainingQty: 65,
        },
        {
          poNumber: 'PO-1045',
          documentDate: '2026-09-01',
          item: '00020',
          material: '3HAC028357-001',
          shortName: 'Product B - Harmonic Precision Gearbox Assembly',
          vendorName: 'Vendor XYZ Industrial Components GmbH',
          orderQty: 200,
          sourceRemainingQty: 200,
        },
        {
          poNumber: 'PO-1102',
          documentDate: '2026-09-20',
          item: '00010',
          material: '3HAC031849-001',
          shortName: 'Product C - Dynamic Safety Brake Actuator',
          vendorName: 'Vendor XYZ Industrial Components GmbH',
          orderQty: 50,
          sourceRemainingQty: 0,
        },
      ];
    } else if (type === 'CONFLICT_ROLLBACK') {
      name = 'Outdated_ERP_Rollback_Attempt.xlsx';
      sampleRows = [
        {
          poNumber: 'PO-1001',
          documentDate: '2026-08-15',
          item: '00010',
          material: '3HAC020536-001',
          shortName: 'Product A - Robotic Drive Servo Unit',
          vendorName: 'Vendor XYZ Industrial Components GmbH',
          orderQty: 100,
          sourceRemainingQty: 95, // Conflict! 35 units were already delivered and verified in app!
        },
      ];
    } else if (type === 'REIMPORT_DUPLICATE') {
      name = 'Internal_File_Duplicate_Error.xlsx';
      sampleRows = [
        {
          poNumber: 'PO-9900',
          documentDate: '2026-10-01',
          item: '00010',
          material: 'MAT-DUP-01',
          shortName: 'Stator Core Assembly',
          vendorName: 'Vendor XYZ Industrial Components GmbH',
          orderQty: 50,
          sourceRemainingQty: 50,
        },
        {
          poNumber: 'PO-9900',
          documentDate: '2026-10-01',
          item: '00010',
          material: 'MAT-DUP-01', // Identical key in same upload batch
          shortName: 'Stator Core Assembly Duplicate',
          vendorName: 'Vendor XYZ Industrial Components GmbH',
          orderQty: 50,
          sourceRemainingQty: 50,
        },
      ];
    }

    try {
      const res = await fetch('/api/import/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: sampleRows, fileName: name }),
      });
      const json = await res.json();
      if (json.success) {
        setFileName(name);
        setComparisons(json.data.comparisons);
        setCounts(json.data.counts);
        setRowFilter('ALL');
      }
    } catch {
      showNotification('Error loading demo sample dataset.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApplyImport = async () => {
    if (!comparisons) return;
    setIsProcessing(true);

    try {
      const res = await fetch('/api/import/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          comparisons,
          fileName: fileName || 'Imported_Spreadsheet.xlsx',
          actorId: currentUser.id,
        }),
      });
      const json = await res.json();
      if (json.success) {
        showNotification(
          `Excel batch successfully synchronized! ${json.data.appliedCount} line records processed, ${json.data.unchangedCount} unchanged, ${json.data.conflictCount} conflicts safeguarded.`,
          'success'
        );
        setIsImportModalOpen(false);
        triggerRefresh();
      } else {
        showNotification(json.error || 'Failed to apply import.', 'error');
      }
    } catch {
      showNotification('Error applying import batch.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const displayedComparisons = (comparisons || []).filter((c) => {
    if (rowFilter === 'ALL') return true;
    return c.status === rowFilter;
  });

  const displayedHistoryRows = (selectedBatchDetails?.rows || []).filter((r) => {
    if (historyFilter === 'ALL') return true;
    return r.status === historyFilter;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fade-in">
      <div className="bg-white border border-[#E2E5E9] rounded-xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-elevated overflow-hidden abb-indicator-top">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E2E5E9] flex items-center justify-between bg-[#F8F9FA]">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded bg-[#EBF7EE] border border-[#BCE3C8] flex items-center justify-center text-[#16834A]">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#17191D]">Excel Import & Reconciliation Center</h2>
              <p className="text-[11px] text-[#626B76]">
                Authoritative columns: <span className="font-mono text-[#17191D]">PO No, Document Date, Item, Material, Short Name of Product, Vendor Name, Order Qty, Still to be Delivered (Qty)</span>
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsImportModalOpen(false)}
            className="p-1.5 rounded hover:bg-[#E2E5E9] text-[#626B76] hover:text-[#17191D] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="px-6 border-b border-[#E2E5E9] bg-white flex items-center space-x-4">
          <button
            type="button"
            onClick={() => setModalTab('upload')}
            className={`py-2.5 px-3 border-b-2 text-xs font-bold transition-all flex items-center space-x-2 ${
              modalTab === 'upload'
                ? 'border-[#FF000F] text-[#FF000F]'
                : 'border-transparent text-[#626B76] hover:text-[#17191D]'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Upload & Staging Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setModalTab('history')}
            className={`py-2.5 px-3 border-b-2 text-xs font-bold transition-all flex items-center space-x-2 ${
              modalTab === 'history'
                ? 'border-[#FF000F] text-[#FF000F]'
                : 'border-transparent text-[#626B76] hover:text-[#17191D]'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Import History & Row Audits</span>
          </button>
        </div>

        {/* Tab 1: Upload & Preview */}
        {modalTab === 'upload' && (
          <>
            <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
              {/* Quick Demo Pre-load buttons */}
              <div className="bg-[#F8F9FA] p-4 rounded-lg border border-[#E2E5E9] space-y-2.5">
                <div className="flex items-center space-x-1.5 text-[#17191D] font-bold text-xs">
                  <Sparkles className="w-4 h-4 text-[#FF000F]" />
                  <span>Evaluation Test Scenarios</span>
                </div>
                <p className="text-[11px] text-[#626B76] leading-relaxed">
                  Verify multi-PO allocation, non-destructive re-imports, and conflict rejection using synthetic test files:
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => loadDemoDataset('STANDARD_XYZ')}
                    className="px-3 py-1.5 rounded bg-white hover:bg-[#F5F6F8] text-[#17191D] hover:text-[#FF000F] border border-[#CBD5E1] font-semibold text-xs transition-colors shadow-2xs"
                  >
                    1. Standard Multi-PO (XYZ + Product D)
                  </button>
                  <button
                    type="button"
                    onClick={() => loadDemoDataset('REIMPORT_IDENTICAL')}
                    className="px-3 py-1.5 rounded bg-white hover:bg-[#F5F6F8] text-[#16834A] border border-[#BCE3C8] font-semibold text-xs transition-colors shadow-2xs"
                  >
                    2. Re-import Same File (100% Unchanged)
                  </button>
                  <button
                    type="button"
                    onClick={() => loadDemoDataset('CONFLICT_ROLLBACK')}
                    className="px-3 py-1.5 rounded bg-white hover:bg-[#F5F6F8] text-[#D92D20] border border-[#FECACA] font-semibold text-xs transition-colors shadow-2xs"
                  >
                    3. Conflicting Stale Overwrite (Rollback Blocked)
                  </button>
                  <button
                    type="button"
                    onClick={() => loadDemoDataset('REIMPORT_DUPLICATE')}
                    className="px-3 py-1.5 rounded bg-white hover:bg-[#F5F6F8] text-[#B7791F] border border-[#FDE68A] font-semibold text-xs transition-colors shadow-2xs"
                  >
                    4. In-File Duplicate Key Rejection
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="px-3 py-1.5 rounded bg-[#17191D] hover:bg-black text-white font-semibold text-xs transition-colors shadow-2xs flex items-center space-x-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#FF000F]" />
                    <span>Download Canonical Template (.xlsx)</span>
                  </button>
                </div>
              </div>

              {/* File Drag/Drop Box */}
              <div className="border-2 border-dashed border-[#CBD5E1] hover:border-[#FF000F] rounded-lg p-6 text-center bg-[#F8F9FA] transition-colors group">
                <input
                  type="file"
                  id="excel-file-input"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <label htmlFor="excel-file-input" className="cursor-pointer block">
                  <Upload className="w-8 h-8 text-[#626B76] group-hover:text-[#FF000F] mx-auto mb-2 transition-colors" />
                  <div className="font-bold text-xs text-[#17191D]">
                    Click to browse or drop an Excel spreadsheet (.xlsx, .xls, .csv)
                  </div>
                  <div className="text-[11px] text-[#626B76] mt-1 font-mono">
                    Mandatory Columns: PO No, Document Date, Item, Material, Short Name of Product, Vendor Name, Order Qty, Still to be Delivered (Qty)
                  </div>
                </label>
              </div>

              {/* Diff Summary Chips */}
              {counts && (
                <div className="space-y-3 pt-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="font-bold text-xs text-[#17191D]">
                      Loaded: <strong className="text-[#17191D] font-mono">{fileName}</strong> ({counts.total} rows)
                    </span>
                    {/* Status Filter Chips */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] uppercase font-bold text-[#626B76] mr-1">Filter View:</span>
                      {[
                        { id: 'ALL', label: `All (${counts.total})`, bg: 'bg-[#17191D] text-white' },
                        { id: 'NEW', label: `New (${counts.new})`, bg: 'bg-[#16834A] text-white' },
                        { id: 'CHANGED', label: `Changed (${counts.changed})`, bg: 'bg-[#0058A8] text-white' },
                        { id: 'UNCHANGED', label: `Unchanged (${counts.unchanged})`, bg: 'bg-[#626B76] text-white' },
                        { id: 'CONFLICT', label: `Conflicts (${counts.conflict})`, bg: 'bg-[#D92D20] text-white' },
                        { id: 'INVALID', label: `Invalid (${counts.invalid})`, bg: 'bg-[#B7791F] text-white' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setRowFilter(f.id as typeof rowFilter)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                            rowFilter === f.id ? f.bg : 'bg-[#E2E5E9] text-[#475569] hover:bg-[#CBD5E1]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {counts.conflict > 0 && (
                    <div className="p-3 rounded bg-[#FDF2F2] border border-[#FECACA] text-[#D92D20] text-xs flex items-start space-x-2">
                      <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#D92D20]" />
                      <div>
                        <strong>Conflict Safeguard Active:</strong> {counts.conflict} rows contradict newer delivery transactions recorded in the application. Older ERP spreadsheets cannot overwrite confirmed deliveries.
                      </div>
                    </div>
                  )}

                  {/* Rows Comparison Table */}
                  <div className="border border-[#E2E5E9] rounded-lg overflow-hidden max-h-72 overflow-y-auto">
                    <table className="w-full text-left text-[11px] table-industrial">
                      <thead className="sticky top-0 z-10 bg-[#F1F3F5]">
                        <tr>
                          <th className="px-3 py-2">Row</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2">PO / Item / Material / Date</th>
                          <th className="px-3 py-2">Short Name of Product</th>
                          <th className="px-3 py-2">Vendor Name</th>
                          <th className="px-3 py-2 text-right">Order Qty</th>
                          <th className="px-3 py-2 text-right">Still to be Delivered (Qty)</th>
                          <th className="px-3 py-2">Diagnostic Summary</th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayedComparisons.map((c) => {
                          return (
                            <tr key={c.rowNumber} className="hover:bg-[#F8F9FA]/80 transition-colors">
                              <td className="px-3 py-2 font-mono text-[#626B76]">#{c.rowNumber}</td>
                              <td className="px-3 py-2">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                    c.status === 'NEW'
                                      ? 'bg-[#EBF7EE] text-[#16834A] border-[#BCE3C8]'
                                      : c.status === 'CHANGED'
                                      ? 'bg-[#EBF5FB] text-[#0058A8] border-[#BAE6FD]'
                                      : c.status === 'UNCHANGED'
                                      ? 'bg-[#F5F6F8] text-[#626B76] border-[#E2E5E9]'
                                      : c.status === 'CONFLICT'
                                      ? 'bg-[#FDF2F2] text-[#D92D20] border-[#FECACA]'
                                      : 'bg-[#FEF7EC] text-[#B7791F] border-[#FDE68A]'
                                  }`}
                                >
                                  {c.status}
                                </span>
                              </td>
                              <td className="px-3 py-2 font-mono">
                                <div className="text-[#17191D] font-bold">{c.input.poNumber} (Item {c.input.item})</div>
                                <div className="text-[#626B76] text-[10px] font-semibold">{c.input.material}</div>
                                <div className="text-[#626B76] text-[10px] flex items-center gap-1 mt-0.5">
                                  <Calendar className="w-2.5 h-2.5 text-[#94A3B8]" />
                                  <span>Date: {c.input.documentDate || 'N/A'}</span>
                                </div>
                              </td>
                              <td className="px-3 py-2 truncate max-w-[150px] font-medium text-[#17191D]">
                                {c.input.shortName || '—'}
                              </td>
                              <td className="px-3 py-2 truncate max-w-[140px] font-medium text-[#17191D]">
                                {c.input.vendorName || '—'}
                              </td>
                              <td className="px-3 py-2 text-right font-mono font-bold text-[#17191D]">{c.input.orderQty}</td>
                              <td className="px-3 py-2 text-right font-mono font-bold text-[#17191D]">{c.input.sourceRemainingQty}</td>
                              <td className="px-3 py-2 text-[10px]">
                                {c.validationError ? (
                                  <span className="text-[#D92D20] font-semibold">{c.validationError}</span>
                                ) : (
                                  <span className="text-[#626B76]">{c.changesSummary}</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-[#E2E5E9] bg-[#F8F9FA] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setComparisons(null);
                  setCounts(null);
                  setFileName(null);
                }}
                className="text-xs text-[#626B76] hover:text-[#17191D] font-semibold transition-colors"
              >
                Clear Staged Data
              </button>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 rounded bg-white border border-[#E2E5E9] text-[#626B76] hover:text-[#17191D] text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!comparisons || isProcessing}
                  onClick={handleApplyImport}
                  className={`px-5 py-2 rounded text-xs font-semibold shadow-2xs transition-all ${
                    !comparisons || isProcessing
                      ? 'bg-[#E2E5E9] text-[#94A3B8] cursor-not-allowed'
                      : 'bg-[#FF000F] hover:bg-[#D6000D] text-white active:scale-95'
                  }`}
                >
                  {isProcessing ? 'Synchronizing...' : 'Confirm & Apply Authoritative Import'}
                </button>
              </div>
            </div>
          </>
        )}

        {/* Tab 2: Historical Import Batches & Row Audits */}
        {modalTab === 'history' && (
          <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
            {isLoadingHistory ? (
              <div className="p-12 text-center text-[#626B76]">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-[#FF000F] border-t-transparent mb-2"></div>
                <p className="font-mono">Loading historical synchronization batches...</p>
              </div>
            ) : selectedBatchDetails ? (
              /* Selected Batch Row-Level Results View */
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-[#F8F9FA] p-4 rounded-lg border border-[#E2E5E9]">
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedBatchDetails(null)}
                      className="text-xs text-[#FF000F] hover:underline font-bold mb-1 block"
                    >
                      &larr; Back to all batches
                    </button>
                    <h3 className="text-sm font-bold text-[#17191D] font-mono">{selectedBatchDetails.fileName}</h3>
                    <div className="text-[11px] text-[#626B76] mt-0.5">
                      Imported by <strong className="text-[#17191D]">{selectedBatchDetails.importedBy}</strong> on{' '}
                      {new Date(selectedBatchDetails.importedAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-1 rounded bg-[#EBF7EE] text-[#16834A] border border-[#BCE3C8] font-bold text-[11px]">
                      {selectedBatchDetails.status}
                    </span>
                  </div>
                </div>

                {/* Batch Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center text-xs">
                  <div className="p-2.5 rounded bg-white border border-[#E2E5E9]">
                    <div className="text-sm font-black font-mono text-[#17191D]">{selectedBatchDetails.totalRows}</div>
                    <div className="text-[10px] text-[#626B76] font-semibold uppercase">Total Rows</div>
                  </div>
                  <div className="p-2.5 rounded bg-[#EBF7EE] border border-[#BCE3C8]">
                    <div className="text-sm font-black font-mono text-[#16834A]">{selectedBatchDetails.newCount}</div>
                    <div className="text-[10px] text-[#16834A] font-semibold uppercase">New</div>
                  </div>
                  <div className="p-2.5 rounded bg-[#EBF5FB] border border-[#BAE6FD]">
                    <div className="text-sm font-black font-mono text-[#0058A8]">{selectedBatchDetails.changedCount}</div>
                    <div className="text-[10px] text-[#0058A8] font-semibold uppercase">Changed</div>
                  </div>
                  <div className="p-2.5 rounded bg-[#F8F9FA] border border-[#E2E5E9]">
                    <div className="text-sm font-black font-mono text-[#626B76]">{selectedBatchDetails.unchangedCount}</div>
                    <div className="text-[10px] text-[#626B76] font-semibold uppercase">Unchanged</div>
                  </div>
                  <div className="p-2.5 rounded bg-[#FDF2F2] border border-[#FECACA]">
                    <div className="text-sm font-black font-mono text-[#D92D20]">{selectedBatchDetails.conflictCount}</div>
                    <div className="text-[10px] text-[#D92D20] font-semibold uppercase">Conflicts</div>
                  </div>
                  <div className="p-2.5 rounded bg-[#FEF7EC] border border-[#FDE68A]">
                    <div className="text-sm font-black font-mono text-[#B7791F]">{selectedBatchDetails.invalidCount}</div>
                    <div className="text-[10px] text-[#B7791F] font-semibold uppercase">Invalid</div>
                  </div>
                </div>

                {/* Row-Level Results Table */}
                <div className="border border-[#E2E5E9] rounded-lg overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F8F9FA] border-b border-[#E2E5E9] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="font-bold text-xs text-[#17191D]">
                      Row-Level Synchronization Ledger ({displayedHistoryRows.length} of {selectedBatchDetails.rows?.length || 0} rows)
                    </span>
                    {/* Status Filter Chips for Historical View */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] uppercase font-bold text-[#626B76] mr-1">Filter:</span>
                      {[
                        { id: 'ALL', label: `All (${selectedBatchDetails.totalRows})`, bg: 'bg-[#17191D] text-white' },
                        { id: 'NEW', label: `New (${selectedBatchDetails.newCount})`, bg: 'bg-[#16834A] text-white' },
                        { id: 'CHANGED', label: `Changed (${selectedBatchDetails.changedCount})`, bg: 'bg-[#0058A8] text-white' },
                        { id: 'UNCHANGED', label: `Unchanged (${selectedBatchDetails.unchangedCount})`, bg: 'bg-[#626B76] text-white' },
                        { id: 'CONFLICT', label: `Conflicts (${selectedBatchDetails.conflictCount})`, bg: 'bg-[#D92D20] text-white' },
                        { id: 'INVALID', label: `Invalid (${selectedBatchDetails.invalidCount})`, bg: 'bg-[#B7791F] text-white' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setHistoryFilter(f.id as typeof historyFilter)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                            historyFilter === f.id ? f.bg : 'bg-[#E2E5E9] text-[#475569] hover:bg-[#CBD5E1]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <table className="w-full text-left text-[11px] table-industrial">
                    <thead>
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">PO / Item / Material / Date</th>
                        <th className="px-3 py-2">Short Name of Product</th>
                        <th className="px-3 py-2">Vendor Name</th>
                        <th className="px-3 py-2 text-right">Order Qty</th>
                        <th className="px-3 py-2 text-right">Still to be Delivered (Qty)</th>
                        <th className="px-3 py-2">Diagnostic Summary</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayedHistoryRows.map((row) => (
                        <tr key={row.rowNumber} className="hover:bg-[#F8F9FA]/80 transition-colors">
                          <td className="px-3 py-2 font-mono text-[#626B76]">#{row.rowNumber}</td>
                          <td className="px-3 py-2">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                row.status === 'NEW'
                                  ? 'bg-[#EBF7EE] text-[#16834A] border-[#BCE3C8]'
                                  : row.status === 'CHANGED'
                                  ? 'bg-[#EBF5FB] text-[#0058A8] border-[#BAE6FD]'
                                  : row.status === 'UNCHANGED'
                                  ? 'bg-[#F5F6F8] text-[#626B76] border-[#E2E5E9]'
                                  : row.status === 'CONFLICT'
                                  ? 'bg-[#FDF2F2] text-[#D92D20] border-[#FECACA]'
                                  : 'bg-[#FEF7EC] text-[#B7791F] border-[#FDE68A]'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="px-3 py-2 font-mono">
                            <div className="text-[#17191D] font-bold">{row.input.poNumber} (Item {row.input.item})</div>
                            <div className="text-[#626B76] text-[10px] font-semibold">{row.input.material}</div>
                            <div className="text-[#626B76] text-[10px] flex items-center gap-1 mt-0.5">
                              <Calendar className="w-2.5 h-2.5 text-[#94A3B8]" />
                              <span>Date: {row.input.documentDate || 'N/A'}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2 truncate max-w-[150px] font-medium text-[#17191D]">
                            {row.input.shortName || '—'}
                          </td>
                          <td className="px-3 py-2 truncate max-w-[140px] font-medium text-[#17191D]">
                            {row.input.vendorName || '—'}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-[#17191D]">{row.input.orderQty}</td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-[#17191D]">{row.input.sourceRemainingQty}</td>
                          <td className="px-3 py-2 text-[10px]">
                            {row.validationError ? (
                              <span className="text-[#D92D20] font-semibold">{row.validationError}</span>
                            ) : (
                              <span className="text-[#626B76]">{row.changesSummary}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* Batches List */
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-xs text-[#17191D]">
                    Historical Import Batches ({importBatches.length})
                  </h3>
                  <span className="text-[11px] text-[#626B76]">Click a batch to inspect row-level diffs</span>
                </div>

                {importBatches.length === 0 ? (
                  <div className="p-8 text-center text-[#626B76] border border-[#E2E5E9] rounded-lg">
                    <FileSpreadsheet className="w-8 h-8 mx-auto text-[#CBD5E1] mb-2" />
                    <p className="font-bold text-[#17191D]">No Import History Found</p>
                    <p className="text-[11px] text-[#626B76] mt-0.5">Upload a spreadsheet to generate the first reconciliation batch.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {importBatches.map((batch) => (
                      <div
                        key={batch.id}
                        onClick={() => handleSelectBatch(batch.id)}
                        className="bg-white hover:bg-[#F8F9FA] border border-[#E2E5E9] hover:border-[#FF000F] rounded-lg p-4 transition-all cursor-pointer shadow-subtle group"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-start space-x-3">
                            <div className="w-8 h-8 rounded bg-[#F1F3F5] group-hover:bg-[#FF000F]/10 flex items-center justify-center text-[#17191D] group-hover:text-[#FF000F] transition-colors mt-0.5">
                              <FileCheck className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold text-xs text-[#17191D] group-hover:text-[#FF000F] transition-colors font-mono">
                                {batch.fileName}
                              </div>
                              <div className="text-[11px] text-[#626B76] mt-0.5 flex flex-wrap items-center gap-3">
                                <span>Imported by <strong>{batch.importedBy}</strong></span>
                                <span>&bull;</span>
                                <span>{new Date(batch.importedAt).toLocaleString()}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2 text-[10px] font-mono">
                            <span className="px-2 py-0.5 rounded bg-[#F8F9FA] border border-[#E2E5E9] text-[#17191D] font-bold">
                              {batch.totalRows} rows
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#EBF7EE] border border-[#BCE3C8] text-[#16834A] font-bold">
                              +{batch.appliedCount} applied
                            </span>
                            {batch.conflictCount > 0 && (
                              <span className="px-2 py-0.5 rounded bg-[#FDF2F2] border border-[#FECACA] text-[#D92D20] font-bold">
                                {batch.conflictCount} conflicts
                              </span>
                            )}
                            <Eye className="w-4 h-4 text-[#94A3B8] group-hover:text-[#17191D] transition-colors ml-1" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
