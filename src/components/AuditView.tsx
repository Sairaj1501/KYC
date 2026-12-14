'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { AuditEvent } from '@/domain/types';
import { History, ShieldCheck, Search, Filter, Layers, FileText, CheckCircle2, UserCheck } from 'lucide-react';

export function AuditView() {
  const { refreshTrigger } = useApp();
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  useEffect(() => {
    setIsLoading(true);
    fetch('/api/audit')
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setEvents(res.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, [refreshTrigger]);

  const filtered = events.filter((e) => {
    if (actionFilter !== 'ALL' && !e.action.includes(actionFilter)) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      e.action.toLowerCase().includes(q) ||
      e.actorName.toLowerCase().includes(q) ||
      e.details.toLowerCase().includes(q) ||
      e.entityType.toLowerCase().includes(q)
    );
  });

  const milestoneCount = events.filter((e) => e.action.includes('TRANSITION') || e.action.includes('MILESTONE')).length;
  const deliveryCount = events.filter((e) => e.action.includes('DELIVERY')).length;
  const reassignCount = events.filter((e) => e.action.includes('REASSIGN')).length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header Banner */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6 shadow-subtle abb-indicator-top flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#16834A]"></span>
            <span className="text-[10px] font-bold text-[#626B76] uppercase tracking-wider font-mono">
              Compliance & Verification Ledger
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#17191D] mt-1 flex items-center space-x-2">
            <span>Immutable Audit Trail & Compliance Ledger</span>
          </h1>
          <p className="text-xs text-[#626B76] mt-1 max-w-2xl leading-relaxed">
            Cryptographically timestamped compliance history logging vendor reassignments, milestone transitions, delivery receipts, quality gates, and ERP synchronization.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-[#626B76] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search action, actor, details..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] placeholder-[#626B76] focus:outline-none focus:border-[#FF000F]"
          />
        </div>
      </div>

      {/* Metrics Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-lg border border-[#E2E5E9] shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#626B76]">Total Audit Records</div>
          <div className="text-xl font-black font-mono text-[#17191D] mt-1">{events.length}</div>
          <div className="text-[10px] text-[#626B76] mt-0.5">Authoritative Ledger Entries</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E2E5E9] shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#0058A8]">Milestone Events</div>
          <div className="text-xl font-black font-mono text-[#0058A8] mt-1">{milestoneCount}</div>
          <div className="text-[10px] text-[#626B76] mt-0.5">Lifecycle Stage Advances</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E2E5E9] shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#16834A]">Goods Receipts (GR)</div>
          <div className="text-xl font-black font-mono text-[#16834A] mt-1">{deliveryCount}</div>
          <div className="text-[10px] text-[#626B76] mt-0.5">Verified Delivery Batches</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E2E5E9] shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#B7791F]">Reassignments</div>
          <div className="text-xl font-black font-mono text-[#B7791F] mt-1">{reassignCount}</div>
          <div className="text-[10px] text-[#626B76] mt-0.5">Supplier Portfolio Shifts</div>
        </div>
      </div>

      {/* Action Filter Chips */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-lg border border-[#E2E5E9] text-xs">
        <Filter className="w-3.5 h-3.5 text-[#626B76]" />
        <span className="font-bold text-[#17191D] uppercase text-[10px] tracking-wider">Filter Action:</span>
        {[
          { label: 'All Actions', code: 'ALL' },
          { label: 'Milestones', code: 'TRANSITION' },
          { label: 'Deliveries', code: 'DELIVERY' },
          { label: 'Reassignments', code: 'REASSIGN' },
          { label: 'Decisions', code: 'DECISION' },
          { label: 'Excel Imports', code: 'IMPORT' },
        ].map((f) => (
          <button
            key={f.code}
            onClick={() => setActionFilter(f.code)}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
              actionFilter === f.code
                ? 'bg-[#17191D] text-white'
                : 'bg-[#F5F6F8] text-[#626B76] hover:text-[#17191D]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Events Table */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg overflow-hidden shadow-subtle">
        {isLoading ? (
          <div className="p-12 text-center text-[#626B76]">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-[#FF000F] border-t-transparent mb-3"></div>
            <p className="text-xs font-mono font-medium">Loading ledger events...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs table-industrial">
              <thead>
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Action Code</th>
                  <th className="px-4 py-3">Target Entity</th>
                  <th className="px-4 py-3">Actor & Role</th>
                  <th className="px-4 py-3">Audit Details & Cryptographic Hash</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-[#626B76]">
                      No audit events match the current filter or search criteria.
                    </td>
                  </tr>
                ) : (
                  filtered.map((e) => (
                    <tr key={e.id} className="hover:bg-[#F8F9FA]/80 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap text-[#626B76] font-mono text-[11px]">
                        {new Date(e.timestamp).toLocaleString()}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap font-mono font-bold text-[#17191D]">
                        <span className="px-2 py-0.5 rounded text-[10px] bg-[#F5F6F8] border border-[#CBD5E1]">
                          {e.action}
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-[#F8F9FA] text-[#17191D] border border-[#E2E5E9] text-[10px] font-mono font-semibold">
                          {e.entityType}
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap text-[#17191D]">
                        <div className="font-semibold">{e.actorName}</div>
                        <div className="text-[10px] font-mono text-[#626B76]">{e.actorRole}</div>
                      </td>

                      <td className="px-4 py-3 text-xs text-[#17191D] leading-relaxed max-w-lg">
                        <div>{e.details}</div>
                        <div className="text-[10px] font-mono text-[#94A3B8] mt-0.5">
                          Hash ID: {e.id.slice(0, 16)}...
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
