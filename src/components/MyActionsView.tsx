'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { ProcurementActionItem, ActionCategory, ActionPriority, ActionStatus } from '@/domain/types';
import {
  CheckSquare,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Search,
  Filter,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  FileText,
  UserCheck,
  Send,
  AlertCircle,
  ShieldAlert,
  History,
  FileSpreadsheet,
} from 'lucide-react';

export function MyActionsView() {
  const { currentUser, navigateToMaterial, navigateToPo, refreshTrigger, showNotification } = useApp();

  const [actions, setActions] = useState<ProcurementActionItem[]>([]);
  const [selectedActionId, setSelectedActionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mobilePane, setMobilePane] = useState<'queue' | 'detail'>('queue');

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Execution Modal / Form State
  const [actionNotes, setActionNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchActions = () => {
    setIsLoading(true);
    const vendorParam = currentUser.role === 'VENDOR_REPRESENTATIVE' && currentUser.vendorId
      ? `?vendorId=${currentUser.vendorId}`
      : '';

    fetch(`/api/actions${vendorParam}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setActions(res.data);
          if (res.data.length > 0 && !selectedActionId) {
            setSelectedActionId(res.data[0].id);
          }
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchActions();
  }, [currentUser, refreshTrigger]);

  const handleExecuteAction = async (actionType: 'ACKNOWLEDGE' | 'REQUEST_PROOF' | 'REQUEST_CLARIFICATION' | 'APPROVE' | 'REJECT' | 'ESCALATE') => {
    if (!selectedActionId) return;
    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/actions/${selectedActionId}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionType,
          actorId: currentUser.id,
          notes: actionNotes.trim() || undefined,
        }),
      });
      const json = await res.json();

      if (json.success) {
        showNotification(`Action '${actionType}' recorded in procurement ledger.`, 'success');
        setActionNotes('');
        fetchActions();
      } else {
        showNotification(json.error || 'Failed to record action.', 'error');
      }
    } catch {
      showNotification('Error communicating with action ledger.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = actions.filter((act) => {
    if (categoryFilter !== 'ALL' && act.category !== categoryFilter) return false;
    if (priorityFilter !== 'ALL' && act.priority !== priorityFilter) return false;
    if (statusFilter !== 'ALL' && act.status !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = act.title.toLowerCase().includes(q);
      const matchPo = act.poNumber.toLowerCase().includes(q);
      const matchVendor = act.vendorName.toLowerCase().includes(q);
      const matchProduct = act.productShortName.toLowerCase().includes(q);
      if (!matchTitle && !matchPo && !matchVendor && !matchProduct) return false;
    }
    return true;
  });

  const selectedAction = actions.find((a) => a.id === selectedActionId) || filtered[0];

  const pendingCount = actions.filter((a) => a.status === 'PENDING').length;
  const criticalCount = actions.filter((a) => a.priority === 'CRITICAL').length;
  const inProgressCount = actions.filter((a) => a.status === 'IN_PROGRESS' || a.status === 'ACKNOWLEDGED').length;

  const quickDirectives = [
    'Approved per compliance verification & FAT inspection standards.',
    'Authorized partial dispatch to prevent assembly cell standstill.',
    'Clarification requested on material test certification batch.',
    'Escalated to Sourcing Director due to critical schedule path.',
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header Banner */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6 shadow-subtle abb-indicator-top flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#FF000F] animate-pulse"></span>
            <span className="text-[10px] font-bold text-[#626B76] uppercase tracking-wider font-mono">
              Action Orchestration & Governance
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#17191D] mt-1 flex items-center space-x-2">
            <CheckSquare className="w-6 h-6 text-[#FF000F]" />
            <span>My Procurement Actions Queue</span>
          </h1>
          <p className="text-xs text-[#626B76] mt-1 max-w-2xl leading-relaxed">
            Consolidated action items across all supplier lines: schedule delay acceptances, quality FAT signoffs, partial dispatch authorizations, and technical clarifications.
          </p>
        </div>

        {/* Telemetry Stats */}
        <div className="flex items-center space-x-3 text-xs">
          <div className="bg-[#F8F9FA] px-3 py-2 rounded-lg border border-[#E2E5E9] text-center min-w-[72px]">
            <div className="text-[10px] text-[#626B76] uppercase font-bold">Pending</div>
            <div className="text-lg font-black font-mono text-[#FF000F]">{pendingCount}</div>
          </div>
          <div className="bg-[#F8F9FA] px-3 py-2 rounded-lg border border-[#E2E5E9] text-center min-w-[72px]">
            <div className="text-[10px] text-[#D92D20] uppercase font-bold">Critical</div>
            <div className="text-lg font-black font-mono text-[#D92D20]">{criticalCount}</div>
          </div>
          <div className="bg-[#F8F9FA] px-3 py-2 rounded-lg border border-[#E2E5E9] text-center min-w-[72px]">
            <div className="text-[10px] text-[#0058A8] uppercase font-bold">In Review</div>
            <div className="text-lg font-black font-mono text-[#0058A8]">{inProgressCount}</div>
          </div>
        </div>
      </div>

      {/* Filter Ribbon */}
      <div className="bg-white p-3 rounded-lg border border-[#E2E5E9] flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-bold text-[#17191D] text-[10px] uppercase tracking-wider flex items-center space-x-1 mr-1">
            <Filter className="w-3.5 h-3.5 text-[#626B76]" />
            <span>Category:</span>
          </span>
          {[
            { label: 'All Actions', code: 'ALL' },
            { label: 'Concerns', code: 'CONCERN_APPROVAL' },
            { label: 'Quality Signoff', code: 'QUALITY_SIGN_OFF' },
            { label: 'Partial Dispatch', code: 'PARTIAL_DISPATCH' },
            { label: 'Clarifications', code: 'DRAWING_CLARIFICATION' },
          ].map((cat) => (
            <button
              key={cat.code}
              onClick={() => setCategoryFilter(cat.code)}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                categoryFilter === cat.code
                  ? 'bg-[#17191D] text-white'
                  : 'bg-[#F8F9FA] text-[#626B76] hover:text-[#17191D] hover:bg-[#EEF2F6]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 text-[#626B76] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Filter actions or PO #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-xs text-[#17191D] focus:outline-none focus:border-[#FF000F]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-xs text-[#17191D] focus:outline-none focus:border-[#FF000F] font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="ACKNOWLEDGED">Acknowledged</option>
            <option value="RESOLVED">Resolved</option>
            <option value="ESCALATED">Escalated</option>
          </select>
        </div>
      </div>

      {/* Split-Panel Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Panel: Action Items Queue List */}
        <div className={`lg:col-span-5 bg-white border border-[#E2E5E9] rounded-lg shadow-subtle overflow-hidden ${mobilePane === 'detail' ? 'hidden lg:block' : 'block'}`}>
          <div className="px-4 py-3 border-b border-[#E2E5E9] bg-[#F8F9FA] flex items-center justify-between">
            <span className="font-bold text-xs uppercase tracking-wider text-[#17191D]">
              Items Requiring Action ({filtered.length})
            </span>
            <span className="text-[10px] text-[#626B76] font-mono">Sorted by Urgency</span>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-[#626B76]">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-[#FF000F] border-t-transparent mb-2"></div>
              <p className="text-xs font-mono">Loading procurement items...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-[#626B76] text-xs">
              <CheckSquare className="w-8 h-8 mx-auto text-[#16834A] mb-2" />
              <p className="font-bold text-[#17191D]">Zero Pending Actions</p>
              <p className="text-[11px] text-[#626B76] mt-0.5">All actions matching this criteria have been resolved.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF0F3] max-h-[750px] overflow-y-auto">
              {filtered.map((item) => {
                const isSelected = selectedAction?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedActionId(item.id);
                      setMobilePane('detail');
                    }}
                    className={`p-4 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#FFF5F5] border-l-4 border-l-[#FF000F]'
                        : 'hover:bg-[#F8FAFC] border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[9.5px] font-bold uppercase tracking-wider border ${
                          item.priority === 'CRITICAL'
                            ? 'bg-[#FDF2F2] text-[#D92D20] border-[#FECACA]'
                            : item.priority === 'HIGH'
                            ? 'bg-[#FEF7EC] text-[#B7791F] border-[#FDE68A]'
                            : 'bg-[#F5F6F8] text-[#626B76] border-[#E2E5E9]'
                        }`}
                      >
                        {item.priority}
                      </span>
                      <span className="font-mono text-[11px] text-[#626B76]">
                        Due: {item.dueDate.split('T')[0]}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-[#17191D] line-clamp-2 leading-snug">
                      {item.title}
                    </h4>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-[#626B76] font-mono">
                      <span className="text-[#0058A8] font-bold">{item.poNumber}</span>
                      <span>•</span>
                      <span>{item.vendorName.split(' ')[0]}</span>
                      <span>•</span>
                      <span className="capitalize">{item.category.replace(/_/g, ' ').toLowerCase()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Panel: Selected Action Details & Execution Workspace */}
        <div className={`lg:col-span-7 bg-white border border-[#E2E5E9] rounded-lg shadow-subtle p-5 sm:p-6 abb-indicator-top space-y-5 ${mobilePane === 'queue' ? 'hidden lg:block' : 'block'}`}>
          {selectedAction ? (
            <>
              {/* Mobile Back Button */}
              <button
                onClick={() => setMobilePane('queue')}
                className="lg:hidden flex items-center space-x-1.5 text-xs font-bold text-[#FF000F] pb-2 border-b border-[#EDF0F3] hover:underline"
              >
                <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                <span>Back to Actions Queue ({filtered.length})</span>
              </button>

              {/* Top Banner */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E2E5E9]">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase tracking-wider bg-[#F5F6F8] text-[#17191D] border border-[#E2E5E9]">
                      {selectedAction.category.replace(/_/g, ' ')}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                        selectedAction.status === 'RESOLVED'
                          ? 'bg-[#EBF7EE] text-[#16834A] border-[#BCE3C8]'
                          : selectedAction.status === 'ESCALATED'
                          ? 'bg-[#FDF2F2] text-[#D92D20] border-[#FECACA]'
                          : 'bg-[#FEF7EC] text-[#B7791F] border-[#FDE68A]'
                      }`}
                    >
                      Status: {selectedAction.status}
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-[#17191D] leading-tight">
                    {selectedAction.title}
                  </h2>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => navigateToMaterial(selectedAction.materialLineId)}
                    className="px-2.5 py-1.5 rounded bg-white hover:bg-[#F8FAFC] text-[#FF000F] border border-[#E2E5E9] hover:border-[#FF000F] text-xs font-semibold flex items-center space-x-1 shadow-2xs transition-colors"
                  >
                    <span>Inspect Line</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => navigateToPo(selectedAction.poNumber.toLowerCase())}
                    className="px-2.5 py-1.5 rounded bg-white hover:bg-[#F8FAFC] text-[#17191D] border border-[#E2E5E9] text-xs font-semibold flex items-center space-x-1 shadow-2xs transition-colors"
                  >
                    <span>PO Dossier</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Description Body */}
              <div className="space-y-3 text-xs">
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#626B76] tracking-wider mb-1">
                    Vendor Request Details & Context
                  </div>
                  <p className="bg-[#F8F9FA] p-3.5 rounded-lg border border-[#E2E5E9] text-[#17191D] leading-relaxed">
                    {selectedAction.description}
                  </p>
                </div>

                {/* Specs ribbon */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 rounded bg-[#F8F9FA] border border-[#E2E5E9]">
                    <div className="text-[10px] text-[#626B76] uppercase">Contract Ref</div>
                    <div className="font-mono font-bold text-[#0058A8] mt-0.5">{selectedAction.poNumber}</div>
                  </div>
                  <div className="p-2.5 rounded bg-[#F8F9FA] border border-[#E2E5E9]">
                    <div className="text-[10px] text-[#626B76] uppercase">Supplier Partner</div>
                    <div className="font-medium text-[#17191D] mt-0.5 truncate">{selectedAction.vendorName}</div>
                  </div>
                  <div className="p-2.5 rounded bg-[#F8F9FA] border border-[#E2E5E9]">
                    <div className="text-[10px] text-[#626B76] uppercase">Target Date</div>
                    <div className="font-mono font-bold text-[#B7791F] mt-0.5">{selectedAction.dueDate.split('T')[0]}</div>
                  </div>
                  <div className="p-2.5 rounded bg-[#F8F9FA] border border-[#E2E5E9]">
                    <div className="text-[10px] text-[#626B76] uppercase">Assigned Owner</div>
                    <div className="font-semibold text-[#17191D] mt-0.5 truncate">{selectedAction.assignedOwnerName}</div>
                  </div>
                </div>

                {/* Evidence Attachment */}
                {selectedAction.evidenceFileName && (
                  <div className="p-3 rounded-lg bg-[#EBF5FB] border border-[#BAE6FD] flex items-center justify-between text-xs text-[#0058A8]">
                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 flex-shrink-0" />
                      <div>
                        <div className="font-bold">Attached Vendor Proof: {selectedAction.evidenceFileName}</div>
                        <div className="text-[10px] text-[#0058A8]/80">Cryptographic hash verified under SAP compliance</div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 bg-white rounded border border-[#BAE6FD] text-[10px] font-bold">
                      VERIFIED ATTACHMENT
                    </span>
                  </div>
                )}
              </div>

              {/* Action History Trail */}
              <div className="space-y-2 pt-2 border-t border-[#E2E5E9]">
                <div className="text-[10px] uppercase font-bold text-[#626B76] tracking-wider flex items-center space-x-1.5">
                  <History className="w-3.5 h-3.5 text-[#16834A]" />
                  <span>Audit History & Decision Trail ({selectedAction.history.length})</span>
                </div>
                <div className="space-y-1.5 bg-[#F8F9FA] p-3 rounded-lg border border-[#E2E5E9]">
                  {selectedAction.history.map((h) => (
                    <div key={h.id} className="text-xs text-[#17191D] pl-2 border-l-2 border-[#16834A] py-0.5">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-[#16834A] text-[11px]">{h.actionTaken}</span>
                        <span className="text-[#626B76] text-[10px]">by {h.actorName} ({new Date(h.timestamp).toLocaleString()})</span>
                      </div>
                      {h.notes && <div className="text-[11px] text-[#626B76] mt-0.5 italic">"{h.notes}"</div>}
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Execution Controller */}
              {selectedAction.status !== 'RESOLVED' && currentUser.role !== 'VENDOR_REPRESENTATIVE' && (
                <div className="pt-4 border-t border-[#E2E5E9] space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#17191D] mb-1">
                      Action Decision Notes & Directives
                    </label>
                    <textarea
                      rows={3}
                      value={actionNotes}
                      onChange={(e) => setActionNotes(e.target.value)}
                      placeholder="Enter justification notes or directives for the supplier partner..."
                      className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-xs text-[#17191D] focus:outline-none focus:border-[#FF000F] font-mono"
                    />

                    {/* Quick Directives Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span className="text-[10px] text-[#626B76] font-medium mr-1">Quick text:</span>
                      {quickDirectives.map((qd, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActionNotes(qd)}
                          className="px-2 py-0.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#17191D] text-[10px] font-medium transition truncate max-w-xs"
                          title={qd}
                        >
                          {qd.slice(0, 32)}...
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleExecuteAction('APPROVE')}
                      className="px-4 py-2 rounded bg-[#16834A] hover:bg-[#136C3D] text-white text-xs font-bold shadow-2xs transition-colors flex items-center space-x-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Approve Request</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleExecuteAction('ACKNOWLEDGE')}
                      className="px-3.5 py-2 rounded bg-white hover:bg-[#F8F9FA] text-[#17191D] border border-[#CBD5E1] text-xs font-semibold shadow-2xs transition-colors"
                    >
                      Acknowledge
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleExecuteAction('REQUEST_PROOF')}
                      className="px-3.5 py-2 rounded bg-white hover:bg-[#F8F9FA] text-[#0058A8] border border-[#BAE6FD] text-xs font-semibold shadow-2xs transition-colors"
                    >
                      Request Additional Proof
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleExecuteAction('ESCALATE')}
                      className="px-3.5 py-2 rounded bg-white hover:bg-[#F8F9FA] text-[#D92D20] border border-[#FECACA] text-xs font-semibold shadow-2xs transition-colors flex items-center space-x-1"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-[#D92D20]" />
                      <span>Escalate</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleExecuteAction('REJECT')}
                      className="px-3.5 py-2 rounded bg-[#FDF2F2] hover:bg-[#FEE2E2] text-[#D92D20] text-xs font-semibold transition-colors ml-auto"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-12 text-center text-[#626B76] text-xs">
              Select an action item from the queue to review details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
