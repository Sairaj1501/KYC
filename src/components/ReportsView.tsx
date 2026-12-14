'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import * as XLSX from 'xlsx';
import {
  FileText,
  Download,
  Filter,
  Search,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Clock,
  Layers,
  Sparkles,
  FileSpreadsheet,
} from 'lucide-react';

export function ReportsView() {
  const { currentUser } = useApp();

  const [activeReport, setActiveReport] = useState<
    'PO_STATUS' | 'DELAYED_ORDERS' | 'PARTIAL_DELIVERIES' | 'CONCERNS' | 'OTIF' | 'LEAD_TIMES'
  >('PO_STATUS');

  const [vendorFilter, setVendorFilter] = useState('ALL');
  const [vendors, setVendors] = useState<{ id: string; name: string }[]>([]);
  const [reportData, setReportData] = useState<unknown[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load vendors list
  useEffect(() => {
    fetch('/api/vendors')
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setVendors(res.data);
      })
      .catch((err) => console.error(err));
  }, []);

  // Fetch report data dynamically from real database
  useEffect(() => {
    setIsLoading(true);

    if (activeReport === 'PO_STATUS') {
      fetch('/api/purchase-orders')
        .then((r) => r.json())
        .then((res) => {
          if (res.success) setReportData(res.data);
        })
        .finally(() => setIsLoading(false));
    } else if (activeReport === 'DELAYED_ORDERS') {
      fetch('/api/material-lines')
        .then((r) => r.json())
        .then((res) => {
          if (res.success) {
            const delayed = res.data.filter(
              (l: { hasOpenConcern: boolean; sourceRemainingQuantity: number }) =>
                l.hasOpenConcern || l.sourceRemainingQuantity > 0
            );
            setReportData(delayed);
          }
        })
        .finally(() => setIsLoading(false));
    } else if (activeReport === 'PARTIAL_DELIVERIES') {
      fetch('/api/material-lines')
        .then((r) => r.json())
        .then((res) => {
          if (res.success) {
            const partials = res.data.filter(
              (l: { confirmedDeliveredQuantity: number; sourceRemainingQuantity: number }) =>
                l.confirmedDeliveredQuantity > 0 && l.sourceRemainingQuantity > 0
            );
            setReportData(partials);
          }
        })
        .finally(() => setIsLoading(false));
    } else if (activeReport === 'CONCERNS') {
      fetch('/api/concerns')
        .then((r) => r.json())
        .then((res) => {
          if (res.success) setReportData(res.data);
        })
        .finally(() => setIsLoading(false));
    } else if (activeReport === 'OTIF') {
      fetch('/api/performance/otif')
        .then((r) => r.json())
        .then((res) => {
          if (res.success) setReportData(res.data);
        })
        .finally(() => setIsLoading(false));
    } else if (activeReport === 'LEAD_TIMES') {
      fetch('/api/performance/lead-times')
        .then((r) => r.json())
        .then((res) => {
          if (res.success) setReportData(res.data);
        })
        .finally(() => setIsLoading(false));
    }
  }, [activeReport]);

  // Export to CSV generator
  const exportToCsv = () => {
    if (!reportData || reportData.length === 0) return;

    // Extract headers
    const sample = reportData[0] as Record<string, unknown>;
    const headers = Object.keys(sample).filter(
      (k) => typeof sample[k] !== 'object' || sample[k] === null
    );

    const csvRows = [headers.join(',')];

    reportData.forEach((row) => {
      const r = row as Record<string, unknown>;
      const values = headers.map((h) => {
        const val = r[h] !== undefined && r[h] !== null ? String(r[h]).replace(/"/g, '""') : '';
        return `"${val}"`;
      });
      csvRows.push(values.join(','));
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvRows.join('\n'));
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', `ABB_${activeReport}_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to Excel (.xlsx) generator using SheetJS
  const exportToXlsx = () => {
    if (!reportData || reportData.length === 0) return;
    try {
      // Flatten any object fields for clean Excel workbook
      const cleanRows = reportData.map((row) => {
        const r = row as Record<string, unknown>;
        const flat: Record<string, unknown> = {};
        Object.keys(r).forEach((k) => {
          if (typeof r[k] !== 'object' || r[k] === null) {
            flat[k] = r[k];
          } else if (Array.isArray(r[k])) {
            flat[k] = (r[k] as unknown[]).length;
          }
        });
        return flat;
      });

      const worksheet = XLSX.utils.json_to_sheet(cleanRows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, activeReport.substring(0, 31));
      XLSX.writeFile(workbook, `ABB_${activeReport}_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (err) {
      console.error('XLSX export failed:', err);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header Banner */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6 shadow-subtle abb-indicator-top flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#16834A]"></span>
            <span className="text-[10px] font-bold text-[#626B76] uppercase tracking-wider font-mono">
              Operational Intelligence & Analytics
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#17191D] mt-1 flex items-center space-x-2">
            <FileText className="w-6 h-6 text-[#FF000F]" />
            <span>Authoritative Procurement Reports</span>
          </h1>
          <p className="text-xs text-[#626B76] mt-1 max-w-2xl leading-relaxed">
            Real-time compliance data derived from live SAP ERP records. Supports on-screen data review and export to CSV/XLSX.
          </p>
        </div>

        {/* Dual Export Buttons */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
          <button
            onClick={exportToXlsx}
            disabled={reportData.length === 0}
            className="px-3.5 py-2 rounded bg-[#16834A] hover:bg-[#126b3c] disabled:opacity-50 text-white text-xs font-bold shadow-2xs transition-colors flex items-center space-x-1.5"
            title="Download formatted Excel (.xlsx) workbook"
          >
            <FileSpreadsheet className="w-4 h-4 text-white" />
            <span>Export Excel (.xlsx)</span>
          </button>

          <button
            onClick={exportToCsv}
            disabled={reportData.length === 0}
            className="px-3.5 py-2 rounded bg-[#17191D] hover:bg-[#202124] disabled:opacity-50 text-white text-xs font-bold shadow-2xs transition-colors flex items-center space-x-1.5"
            title="Download raw Comma Separated Values (.csv)"
          >
            <Download className="w-4 h-4 text-[#94A3B8]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Report Selection Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2.5 rounded-lg border border-[#E2E5E9] shadow-2xs text-xs font-semibold">
        {[
          { label: 'Purchase Order Dossier', code: 'PO_STATUS' },
          { label: 'Delayed Material Lines', code: 'DELAYED_ORDERS' },
          { label: 'Partial Deliveries & Balances', code: 'PARTIAL_DELIVERIES' },
          { label: 'Exceptions & Concerns Volume', code: 'CONCERNS' },
          { label: 'Vendor OTIF Performance', code: 'OTIF' },
          { label: 'Component Lead Times', code: 'LEAD_TIMES' },
        ].map((rep) => (
          <button
            key={rep.code}
            onClick={() => setActiveReport(rep.code as typeof activeReport)}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              activeReport === rep.code
                ? 'bg-[#FF000F] text-white font-bold shadow-2xs'
                : 'bg-[#F8F9FA] text-[#626B76] hover:text-[#17191D]'
            }`}
          >
            {rep.label}
          </button>
        ))}
      </div>

      {/* Report Table Preview */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg overflow-hidden shadow-subtle">
        <div className="px-5 py-3.5 border-b border-[#E2E5E9] bg-[#F8F9FA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-xs uppercase tracking-wider text-[#17191D]">
              Live Records Preview ({reportData.length} records)
            </span>
          </div>
          <span className="text-[11px] text-[#626B76] font-mono">
            Derived directly from database singleton
          </span>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-[#626B76]">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-[#FF000F] border-t-transparent mb-2"></div>
            <p className="text-xs font-mono">Aggregating live report dataset...</p>
          </div>
        ) : reportData.length === 0 ? (
          <div className="p-12 text-center text-[#626B76] text-xs">
            No records found for the selected report criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs table-industrial">
              <thead>
                <tr>
                  {Object.keys(reportData[0] as Record<string, unknown>)
                    .filter((k) => typeof (reportData[0] as Record<string, unknown>)[k] !== 'object')
                    .slice(0, 7)
                    .map((header) => (
                      <th key={header} className="px-4 py-3 capitalize">
                        {header.replace(/([A-Z])/g, ' $1').trim()}
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {reportData.map((row, idx) => {
                  const r = row as Record<string, unknown>;
                  const keys = Object.keys(r)
                    .filter((k) => typeof r[k] !== 'object')
                    .slice(0, 7);

                  return (
                    <tr key={idx} className="hover:bg-[#F8F9FA]/80 transition-colors">
                      {keys.map((k) => (
                        <td key={k} className="px-4 py-2.5 font-mono text-[11px]">
                          {String(r[k])}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
