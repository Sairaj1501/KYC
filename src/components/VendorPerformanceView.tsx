'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { VendorOtifRecord, ComponentLeadTimeRecord } from '@/domain/types';
import {
  TrendingUp,
  Award,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Building2,
  Boxes,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

export function VendorPerformanceView() {
  const { navigateToVendor } = useApp();

  const [otifRecords, setOtifRecords] = useState<VendorOtifRecord[]>([]);
  const [leadTimes, setLeadTimes] = useState<ComponentLeadTimeRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    Promise.all([
      fetch('/api/performance/otif').then((r) => r.json()),
      fetch('/api/performance/lead-times').then((r) => r.json()),
    ])
      .then(([otifRes, leadRes]) => {
        if (otifRes.success) setOtifRecords(otifRes.data);
        if (leadRes.success) setLeadTimes(leadRes.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, []);

  const avgOtif = otifRecords.length > 0
    ? Math.round(otifRecords.reduce((acc, r) => acc + r.otifPercentage, 0) / otifRecords.length)
    : 100;

  const avgOnTime = otifRecords.length > 0
    ? Math.round(otifRecords.reduce((acc, r) => acc + r.onTimePercentage, 0) / otifRecords.length)
    : 100;

  const avgInFull = otifRecords.length > 0
    ? Math.round(otifRecords.reduce((acc, r) => acc + r.inFullPercentage, 0) / otifRecords.length)
    : 100;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header Banner */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6 shadow-subtle abb-indicator-top flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#16834A]"></span>
            <span className="text-[10px] font-bold text-[#626B76] uppercase tracking-wider font-mono">
              Supplier Reliability & SLA Benchmarks
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#17191D] mt-1 flex items-center space-x-2">
            <Award className="w-6 h-6 text-[#FF000F]" />
            <span>Vendor Performance & OTIF Scorecards</span>
          </h1>
          <p className="text-xs text-[#626B76] mt-1 max-w-2xl leading-relaxed">
            Mathematical On-Time In-Full (OTIF) scoring and component manufacturing lead times derived from verified Goods Receipts and SAP delivery transactions.
          </p>
        </div>

        <div className="bg-[#F8F9FA] p-3 rounded-lg border border-[#E2E5E9] text-xs font-mono">
          <div className="text-[10px] text-[#626B76] uppercase">Governance Period</div>
          <div className="font-bold text-[#17191D]">Active Continuous Cycle</div>
        </div>
      </div>

      {/* Aggregate KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-lg border border-[#E2E5E9] shadow-2xs">
          <div className="text-[10px] uppercase font-bold text-[#626B76] tracking-wider">Portfolio OTIF</div>
          <div className="text-2xl font-black font-mono text-[#17191D] mt-1">{avgOtif}%</div>
          <div className="text-[10px] text-[#16834A] font-semibold mt-0.5">Compliant SLA Benchmark</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E2E5E9] shadow-2xs">
          <div className="text-[10px] uppercase font-bold text-[#626B76] tracking-wider">On-Time Score</div>
          <div className="text-2xl font-black font-mono text-[#0058A8] mt-1">{avgOnTime}%</div>
          <div className="text-[10px] text-[#626B76] mt-0.5">Within Target Date Buffer</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E2E5E9] shadow-2xs">
          <div className="text-[10px] uppercase font-bold text-[#626B76] tracking-wider">In-Full Delivery</div>
          <div className="text-2xl font-black font-mono text-[#16834A] mt-1">{avgInFull}%</div>
          <div className="text-[10px] text-[#626B76] mt-0.5">Volume Tolerance ±5%</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E2E5E9] shadow-2xs">
          <div className="text-[10px] uppercase font-bold text-[#626B76] tracking-wider">Rated Suppliers</div>
          <div className="text-2xl font-black font-mono text-[#B7791F] mt-1">{otifRecords.length}</div>
          <div className="text-[10px] text-[#626B76] mt-0.5">Qualified Active Partners</div>
        </div>
      </div>

      {/* Vendor OTIF Cards Grid */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#17191D] flex items-center space-x-1.5">
          <Building2 className="w-4 h-4 text-[#FF000F]" />
          <span>Vendor OTIF Scorecard Portfolio</span>
        </h2>

        {isLoading ? (
          <div className="p-12 text-center text-[#626B76]">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-[#FF000F] border-t-transparent mb-2"></div>
            <p className="text-xs font-mono">Computing mathematical OTIF scorecards...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {otifRecords.map((r) => (
              <div
                key={r.vendorId}
                className="bg-white border border-[#E2E5E9] hover:border-[#CBD5E1] rounded-lg p-5 shadow-subtle space-y-4 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3
                      onClick={() => navigateToVendor(r.vendorId)}
                      className="text-sm font-bold text-[#17191D] hover:text-[#FF000F] cursor-pointer transition-colors"
                    >
                      {r.vendorName}
                    </h3>
                    <div className="text-[11px] text-[#626B76] font-mono mt-0.5">
                      {r.totalOrders} assigned manufacturing lines evaluated
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded bg-[#EBF7EE] text-[#16834A] border border-[#BCE3C8] text-xs font-black font-mono">
                      ★ {r.rating.toFixed(1)} / 5.0
                    </span>
                  </div>
                </div>

                {/* Score breakdown meter */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#626B76]">OTIF Fulfillment Score</span>
                    <span className="font-mono text-[#17191D] font-bold">{r.otifPercentage}%</span>
                  </div>
                  <div className="w-full bg-[#E2E5E9] h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        r.otifPercentage >= 90 ? 'bg-[#16834A]' : r.otifPercentage >= 75 ? 'bg-[#B7791F]' : 'bg-[#FF000F]'
                      }`}
                      style={{ width: `${r.otifPercentage}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                  <div className="p-2 rounded bg-[#F8F9FA] border border-[#E2E5E9]">
                    <div className="text-[10px] text-[#626B76] uppercase">On-Time</div>
                    <div className="font-bold text-[#0058A8] font-mono mt-0.5">{r.onTimePercentage}%</div>
                  </div>
                  <div className="p-2 rounded bg-[#F8F9FA] border border-[#E2E5E9]">
                    <div className="text-[10px] text-[#626B76] uppercase">In-Full</div>
                    <div className="font-bold text-[#16834A] font-mono mt-0.5">{r.inFullPercentage}%</div>
                  </div>
                  <div className="p-2 rounded bg-[#F8F9FA] border border-[#E2E5E9]">
                    <div className="text-[10px] text-[#626B76] uppercase">Active Delays</div>
                    <div className="font-bold text-[#D92D20] font-mono mt-0.5">{r.activeDelaysCount} lines</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Component Lead Time Analysis Table */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg overflow-hidden shadow-subtle space-y-0">
        <div className="px-5 py-3.5 border-b border-[#E2E5E9] bg-[#F8F9FA] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-[#0058A8]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#17191D]">
              Component Manufacturing Lead Time History
            </h3>
          </div>
          <span className="text-[11px] text-[#626B76] font-mono">Planned vs Observed Turnaround</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs table-industrial">
            <thead>
              <tr>
                <th className="px-4 py-3">SAP Material #</th>
                <th className="px-4 py-3">Product Description</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3 text-right">Planned Lead Time</th>
                <th className="px-4 py-3 text-right">Actual Observed</th>
                <th className="px-4 py-3 text-right">Turnaround Variance</th>
                <th className="px-4 py-3 text-center">Lead Time Health</th>
              </tr>
            </thead>
            <tbody>
              {leadTimes.map((lt) => (
                <tr key={lt.materialNumber} className="hover:bg-[#F8F9FA]/80 transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-[#17191D]">
                    {lt.materialNumber}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#17191D]">
                    {lt.productShortName}
                  </td>
                  <td className="px-4 py-3 text-[#626B76]">
                    {lt.vendorName}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#17191D]">
                    {lt.plannedLeadTimeDays} days
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-[#17191D]">
                    {lt.actualAverageLeadTimeDays} days
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold">
                    <span className={lt.varianceDays > 0 ? 'text-[#D92D20]' : 'text-[#16834A]'}>
                      {lt.varianceDays > 0 ? `+${lt.varianceDays} days` : `${lt.varianceDays} days`}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                        lt.status === 'OPTIMAL'
                          ? 'bg-[#EBF7EE] text-[#16834A] border-[#BCE3C8]'
                          : lt.status === 'VARIANCE'
                          ? 'bg-[#FEF7EC] text-[#B7791F] border-[#FDE68A]'
                          : 'bg-[#FDF2F2] text-[#D92D20] border-[#FECACA]'
                      }`}
                    >
                      {lt.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
