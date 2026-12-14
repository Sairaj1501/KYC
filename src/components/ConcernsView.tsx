'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { ConcernReport, DecisionType, ConcernCategory, ConcernSeverity, ConcernScope } from '@/domain/types';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  MessageSquare,
  ShieldCheck,
  ExternalLink,
  ChevronRight,
  ArrowRight,
  ShieldAlert,
  HelpCircle,
  FileText,
  X,
  UserCheck,
  Paperclip,
  Plus,
  Send,
  Download,
  Eye,
  AlertCircle,
  Check,
  Layers,
} from 'lucide-react';

export function ConcernsView() {
  const { currentUser, navigateToMaterial, refreshTrigger, showNotification, triggerRefresh } = useApp();

  const [concerns, setConcerns] = useState<ConcernReport[]>([]);
  const [materialLines, setMaterialLines] = useState<{ id: string; poNumber: string; itemNumber: string; productShortName: string; materialNumber: string; vendorId: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [scopeFilter, setScopeFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Decision Modal State
  const [selectedConcern, setSelectedConcern] = useState<ConcernReport | null>(null);
  const [decisionType, setDecisionType] = useState<DecisionType>('APPROVE');
  const [decisionReason, setDecisionReason] = useState('');
  const [escalatedTo, setEscalatedTo] = useState('ABB Global Sourcing Director');
  const [requestedProofDetails, setRequestedProofDetails] = useState('');

  // New Ticket Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createScope, setCreateScope] = useState<ConcernScope>('PO_SPECIFIC');
  const [createMaterialLineId, setCreateMaterialLineId] = useState('');
  const [createCategory, setCreateCategory] = useState<ConcernCategory>('RAW_MATERIAL_SHORTAGE');
  const [createSeverity, setCreateSeverity] = useState<ConcernSeverity>('MEDIUM');
  const [createTitle, setCreateTitle] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createExpectedDate, setCreateExpectedDate] = useState('');
  const [createHasDateRevision, setCreateHasDateRevision] = useState(false);
  const [createDateRevision, setCreateDateRevision] = useState('');
  const [createHasPartialDelivery, setCreateHasPartialDelivery] = useState(false);
  const [createPartialQty, setCreatePartialQty] = useState('');
  const [createEvidenceFile, setCreateEvidenceFile] = useState('');

  // Evidence Preview Modal State
  const [inspectEvidenceFile, setInspectEvidenceFile] = useState<{ fileName: string; concern: ConcernReport } | null>(null);

  const isVendor = currentUser.role === 'VENDOR_REPRESENTATIVE';

  const fetchConcerns = () => {
    setIsLoading(true);
    const vendorParam = isVendor && currentUser.vendorId
      ? `?vendorId=${currentUser.vendorId}`
      : '';

    Promise.all([
      fetch(`/api/concerns${vendorParam}`).then((r) => r.json()),
      fetch(`/api/material-lines${vendorParam}`).then((r) => r.json()),
    ])
      .then(([concernsRes, linesRes]) => {
        if (concernsRes.success) setConcerns(concernsRes.data);
        if (linesRes.success) setMaterialLines(linesRes.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchConcerns();
  }, [currentUser, refreshTrigger]);

  const handleRecordDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConcern || !decisionReason.trim()) {
      showNotification('Please enter a justification reason for this decision.', 'error');
      return;
    }

    if (decisionType === 'ESCALATE' && !escalatedTo.trim()) {
      showNotification('Please specify an escalation recipient or department.', 'error');
      return;
    }

    try {
      const res = await fetch(`/api/concerns/${selectedConcern.id}/decisions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: decisionType,
          reason: decisionReason,
          escalatedTo: decisionType === 'ESCALATE' ? escalatedTo.trim() : undefined,
          requestedProofDetails: decisionType === 'REQUEST_PROOF' ? requestedProofDetails.trim() : undefined,
          actorId: currentUser.id,
        }),
      });
      const json = await res.json();
      if (json.success) {
        showNotification(`Decision '${decisionType}' successfully committed to audit ledger.`, 'success');
        setSelectedConcern(null);
        setDecisionReason('');
        setRequestedProofDetails('');
        fetchConcerns();
        triggerRefresh();
      } else {
        showNotification(json.error || 'Failed to record decision.', 'error');
      }
    } catch {
      showNotification('Error processing decision.', 'error');
    }
  };

  const handleCreateConcern = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createTitle.trim() || !createDescription.trim() || !createExpectedDate) {
      showNotification('Please complete all mandatory ticket fields.', 'error');
      return;
    }

    if (createScope === 'PO_SPECIFIC' && !createMaterialLineId) {
      showNotification('Please select an assigned purchase order material line.', 'error');
      return;
    }

    try {
      const evidenceList = createEvidenceFile.trim() ? [createEvidenceFile.trim()] : [];
      const res = await fetch('/api/concerns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scope: createScope,
          materialLineId: createScope === 'PO_SPECIFIC' ? createMaterialLineId : undefined,
          category: createCategory,
          severity: createSeverity,
          title: createTitle.trim(),
          description: createDescription.trim(),
          expectedResolutionDate: createExpectedDate,
          requestedDateRevision: createHasDateRevision && createDateRevision ? createDateRevision : undefined,
          requestedPartialDelivery: createHasPartialDelivery,
          requestedPartialQuantity: createHasPartialDelivery && createPartialQty ? parseFloat(createPartialQty) : undefined,
          attachedEvidence: evidenceList,
          actorId: currentUser.id,
        }),
      });

      const json = await res.json();
      if (json.success) {
        showNotification('Exception ticket successfully submitted and logged.', 'success');
        setIsCreateModalOpen(false);
        setCreateTitle('');
        setCreateDescription('');
        setCreateExpectedDate('');
        setCreateDateRevision('');
        setCreateHasDateRevision(false);
        setCreateHasPartialDelivery(false);
        setCreatePartialQty('');
        setCreateEvidenceFile('');
        fetchConcerns();
        triggerRefresh();
      } else {
        showNotification(json.error || 'Failed to file exception ticket.', 'error');
      }
    } catch {
      showNotification('Network error submitting exception ticket.', 'error');
    }
  };

  const filtered = concerns.filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (severityFilter !== 'ALL' && c.severity !== severityFilter) return false;
    if (scopeFilter !== 'ALL' && c.scope !== scopeFilter) return false;
    if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase().trim();
      const matchPo = c.poNumber ? c.poNumber.toLowerCase().includes(q) : false;
      const matchMat = c.materialNumber ? c.materialNumber.toLowerCase().includes(q) : false;
      const matchTitle = c.title.toLowerCase().includes(q);
      const matchDesc = c.description.toLowerCase().includes(q);
      const matchReporter = c.reportedByName.toLowerCase().includes(q);
      const matchVendor = c.vendorName ? c.vendorName.toLowerCase().includes(q) : false;
      if (!matchPo && !matchMat && !matchTitle && !matchDesc && !matchReporter && !matchVendor) return false;
    }
    return true;
  });

  // Calculate metrics
  const totalCount = concerns.length;
  const criticalCount = concerns.filter((c) => c.severity === 'CRITICAL' && c.status !== 'RESOLVED' && c.status !== 'ACCEPTED' && c.status !== 'REJECTED').length;
  const pendingCount = concerns.filter((c) => c.status === 'OPEN' || c.status === 'CLARIFICATION_REQUESTED' || c.status === 'PROOF_REQUESTED' || c.status === 'ESCALATED').length;
  const resolvedCount = concerns.filter((c) => c.status === 'RESOLVED' || c.status === 'ACCEPTED').length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header Banner */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6 shadow-subtle abb-indicator-top flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#FF000F] animate-pulse"></span>
            <span className="text-[10px] font-bold text-[#626B76] uppercase tracking-wider font-mono">
              Governance & Quality Oversight
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#17191D] mt-1 flex items-center space-x-2">
            <span>Exception Handling & Approval Center</span>
          </h1>
          <p className="text-xs text-[#626B76] mt-1 max-w-2xl leading-relaxed">
            Formal supplier delay reports, date revisions, partial delivery authorizations, technical clarifications, and auditable ABB executive determinations.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Quick Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#626B76] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search ticket, PO #, material..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] placeholder-[#626B76] focus:outline-none focus:border-[#FF000F]"
            />
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-3.5 py-1.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white text-xs font-semibold shadow-2xs flex items-center justify-center space-x-1.5 transition whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Report Exception</span>
          </button>
        </div>
      </div>

      {/* Metrics Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-lg border border-[#E2E5E9] shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#626B76]">Total Exceptions</div>
          <div className="text-xl font-black font-mono text-[#17191D] mt-1">{totalCount}</div>
          <div className="text-[10px] text-[#626B76] mt-0.5">Reported Incidents</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E2E5E9] shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#D92D20] flex items-center space-x-1">
            <AlertTriangle className="w-3 h-3 text-[#D92D20]" />
            <span>Active Critical</span>
          </div>
          <div className="text-xl font-black font-mono text-[#D92D20] mt-1">{criticalCount}</div>
          <div className="text-[10px] text-[#626B76] mt-0.5">High Impact Bottlenecks</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E2E5E9] shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#B7791F]">Pending Action</div>
          <div className="text-xl font-black font-mono text-[#B7791F] mt-1">{pendingCount}</div>
          <div className="text-[10px] text-[#626B76] mt-0.5">Awaiting Determination</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E2E5E9] shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#16834A]">Resolved / Accepted</div>
          <div className="text-xl font-black font-mono text-[#16834A] mt-1">{resolvedCount}</div>
          <div className="text-[10px] text-[#626B76] mt-0.5">Formal Decisions Logged</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-lg border border-[#E2E5E9] text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[#626B76]" />
          <span className="font-bold text-[#17191D] uppercase text-[10px] tracking-wider">Severity:</span>
          {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((sev) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                severityFilter === sev
                  ? sev === 'CRITICAL'
                    ? 'bg-[#FDF2F2] text-[#D92D20] border border-[#FECACA]'
                    : sev === 'HIGH'
                    ? 'bg-[#FEF7EC] text-[#B7791F] border border-[#FDE68A]'
                    : 'bg-[#17191D] text-white'
                  : 'bg-[#F5F6F8] text-[#626B76] hover:text-[#17191D] border border-transparent'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-1.5">
            <span className="text-[#626B76] text-[11px] font-medium">Scope:</span>
            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value)}
              className="px-2 py-1 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] text-xs"
            >
              <option value="ALL">All Scopes</option>
              <option value="PO_SPECIFIC">PO-Specific</option>
              <option value="GENERAL">General Notice</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="text-[#626B76] text-[11px] font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2 py-1 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] text-xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="ACKNOWLEDGED">Acknowledged</option>
              <option value="PROOF_REQUESTED">Proof Requested</option>
              <option value="CLARIFICATION_REQUESTED">Clarification Requested</option>
              <option value="ESCALATED">Escalated</option>
              <option value="ACCEPTED">Accepted / Approved</option>
              <option value="RESOLVED">Resolved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Concerns Dossier List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-12 text-center text-[#626B76]">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-[#FF000F] border-t-transparent mb-3"></div>
            <p className="text-xs font-mono font-medium">Loading exception dossier records...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center bg-white border border-[#E2E5E9] rounded-lg text-[#626B76] text-xs shadow-2xs">
            <ShieldCheck className="w-8 h-8 mx-auto text-[#16834A] mb-2" />
            <p className="font-semibold text-[#17191D]">No exception records match filter criteria</p>
            <p className="text-[11px] mt-0.5">All vendor delivery flows in this view are operating within standard parameters.</p>
          </div>
        ) : (
          filtered.map((c) => {
            const isResolved = c.status === 'RESOLVED' || c.status === 'ACCEPTED';
            const isRejected = c.status === 'REJECTED';
            const isEscalated = c.status === 'ESCALATED';

            return (
              <div
                key={c.id}
                className="bg-white border border-[#E2E5E9] hover:border-[#CBD5E1] rounded-lg p-5 sm:p-6 shadow-subtle space-y-4 transition-all"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EDF0F3]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                        c.severity === 'CRITICAL'
                          ? 'bg-[#FDF2F2] text-[#D92D20] border-[#FECACA]'
                          : c.severity === 'HIGH'
                          ? 'bg-[#FEF7EC] text-[#B7791F] border-[#FDE68A]'
                          : 'bg-[#F5F6F8] text-[#626B76] border-[#E2E5E9]'
                      }`}
                    >
                      {c.severity} Severity
                    </span>

                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#EBF5FB] text-[#0058A8] border border-[#BAE6FD]">
                      {c.scope === 'GENERAL' ? 'General Notice' : 'PO-Specific'}
                    </span>

                    {c.poNumber && (
                      <span className="font-mono text-xs text-[#17191D] font-bold bg-[#F8F9FA] px-2 py-0.5 rounded border border-[#E2E5E9]">
                        PO {c.poNumber} {c.itemNumber ? `(Item ${c.itemNumber})` : ''}
                      </span>
                    )}

                    <span className="text-xs text-[#626B76] font-medium">
                      Category: <strong className="text-[#17191D]">{c.category.replace(/_/g, ' ')}</strong>
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                        isResolved
                          ? 'bg-[#EBF7EE] text-[#16834A] border-[#BCE3C8]'
                          : isRejected
                          ? 'bg-[#FDF2F2] text-[#D92D20] border-[#FECACA]'
                          : isEscalated
                          ? 'bg-[#FDF2F2] text-[#D92D20] border-[#FECACA] animate-pulse'
                          : 'bg-[#FEF7EC] text-[#B7791F] border-[#FDE68A]'
                      }`}
                    >
                      Status: {c.status.replace(/_/g, ' ')}
                    </span>

                    {c.materialLineId && (
                      <button
                        onClick={() => navigateToMaterial(c.materialLineId!)}
                        className="px-2.5 py-1 rounded bg-white hover:bg-[#F8F9FA] text-[#FF000F] border border-[#E2E5E9] hover:border-[#FF000F] text-xs font-semibold flex items-center space-x-1 shadow-2xs transition-colors"
                      >
                        <span>Inspect Line</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Description Body */}
                <div>
                  <h3 className="font-bold text-sm text-[#17191D]">{c.title}</h3>
                  <p className="text-xs text-[#626B76] mt-1 leading-relaxed bg-[#F8F9FA] p-3 rounded border border-[#EDF0F3]">
                    {c.description}
                  </p>
                </div>

                {/* Requested Adjustments Ribbon */}
                {(c.requestedDateRevision || c.requestedPartialDelivery) && (
                  <div className="bg-[#FFFBF5] border border-[#FDE68A] p-2.5 rounded text-xs flex flex-wrap items-center gap-4">
                    <span className="font-bold text-[#B7791F] text-[10.5px] uppercase tracking-wider flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Supplier Requested Revisions:</span>
                    </span>

                    {c.requestedDateRevision && (
                      <span className="text-[#17191D]">
                        Requested Delivery Date: <strong className="font-mono text-[#0058A8]">{c.requestedDateRevision}</strong>
                      </span>
                    )}

                    {c.requestedPartialDelivery && (
                      <span className="text-[#17191D]">
                        Partial Dispatch Scope: <strong className="font-mono text-[#16834A]">{c.requestedPartialQuantity || 'Partial Batch'} units</strong>
                      </span>
                    )}
                  </div>
                )}

                {/* Attached Evidence Inspect */}
                {c.attachedEvidence && c.attachedEvidence.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                    <span className="text-[11px] font-bold text-[#626B76] flex items-center space-x-1">
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>Supported Evidence:</span>
                    </span>
                    {c.attachedEvidence.map((file, idx) => (
                      <button
                        key={idx}
                        onClick={() => setInspectEvidenceFile({ fileName: file, concern: c })}
                        className="px-2.5 py-1 rounded bg-[#EBF5FB] hover:bg-[#BAE6FD] text-[#0058A8] border border-[#BAE6FD] text-[11px] font-semibold flex items-center space-x-1.5 transition"
                      >
                        <FileText className="w-3 h-3" />
                        <span>{file}</span>
                        <Eye className="w-3 h-3 opacity-60" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Metadata details */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#626B76] pt-1 border-t border-[#EDF0F3]">
                  <div>
                    Reported by <strong className="text-[#17191D]">{c.reportedByName}</strong> ({c.vendorName || 'Supplier'}) on {c.reportedAt.split('T')[0]}
                  </div>
                  <div>
                    Target Resolution: <strong className="text-[#B7791F] font-mono font-bold">{c.expectedResolutionDate}</strong>
                  </div>
                </div>

                {/* Decisions Log */}
                {c.decisions && c.decisions.length > 0 && (
                  <div className="bg-[#F8F9FA] p-3.5 rounded-lg border border-[#E2E5E9] space-y-2 text-xs">
                    <div className="font-bold text-[#17191D] text-[10px] uppercase tracking-wider flex items-center space-x-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#16834A]" />
                      <span>Authoritative ABB Decision History ({c.decisions.length})</span>
                    </div>
                    {c.decisions.map((d) => (
                      <div key={d.id} className="text-[#17191D] pl-2 border-l-2 border-[#16834A] py-0.5 space-y-0.5">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold font-mono text-[#16834A]">{d.decision.replace(/_/g, ' ')}</span>
                          <span className="text-[#626B76] text-[10px]">by {d.decidedByName} ({d.decidedAt.split('T')[0]})</span>
                          {d.escalatedTo && (
                            <span className="text-[10px] bg-[#FDF2F2] text-[#D92D20] font-bold px-1.5 py-0.2 rounded border border-[#FECACA]">
                              Escalated to: {d.escalatedTo}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#626B76] italic">"{d.reason}"</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Primary ABB Decision Action Button */}
                {!isVendor && !isResolved && !isRejected && (
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        setSelectedConcern(c);
                        setDecisionType('ACKNOWLEDGE');
                        setDecisionReason('Ticket received by ABB procurement team and under active review.');
                      }}
                      className="px-3 py-1.5 rounded bg-[#F8F9FA] hover:bg-[#E2E5E9] text-[#17191D] text-xs font-semibold border border-[#E2E5E9] transition"
                    >
                      Acknowledge
                    </button>

                    <button
                      onClick={() => {
                        setSelectedConcern(c);
                        setDecisionType('REQUEST_PROOF');
                        setDecisionReason('Please provide official sub-tier delay certification and material test report.');
                        setRequestedProofDetails('Tier-2 supplier dispatch note or ISO compliance certificate.');
                      }}
                      className="px-3 py-1.5 rounded bg-[#FEF7EC] hover:bg-[#FDE68A] text-[#B7791F] border border-[#FDE68A] text-xs font-semibold transition"
                    >
                      Request Proof
                    </button>

                    <button
                      onClick={() => {
                        setSelectedConcern(c);
                        setDecisionType('REQUEST_CLARIFICATION');
                        setDecisionReason('Further technical clarification required on manufacturing recovery schedule.');
                      }}
                      className="px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0058A8] border border-[#CBD5E1] text-xs font-semibold transition"
                    >
                      Request Clarification
                    </button>

                    <button
                      onClick={() => {
                        setSelectedConcern(c);
                        setDecisionType('APPROVE');
                        setDecisionReason(c.requestedDateRevision ? 'Schedule revision approved. Internal production buffers aligned.' : 'Requested delivery adjustment approved.');
                      }}
                      className="px-3 py-1.5 rounded bg-[#EBF7EE] hover:bg-[#BCE3C8] text-[#16834A] border border-[#BCE3C8] text-xs font-semibold transition flex items-center space-x-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve Request</span>
                    </button>

                    <button
                      onClick={() => {
                        setSelectedConcern(c);
                        setDecisionType('REJECT');
                        setDecisionReason('Delay rejected. Supplier is contractually required to initiate overtime recovery plan.');
                      }}
                      className="px-3 py-1.5 rounded bg-[#FDF2F2] hover:bg-[#FECACA] text-[#D92D20] border border-[#FECACA] text-xs font-semibold transition"
                    >
                      Reject
                    </button>

                    <button
                      onClick={() => {
                        setSelectedConcern(c);
                        setDecisionType('ESCALATE');
                        setDecisionReason('Critical path material delay exceeding internal buffer. Escalated for executive intervention.');
                        setEscalatedTo('ABB Global Sourcing Director');
                      }}
                      className="px-3 py-1.5 rounded bg-[#17191D] hover:bg-black text-white text-xs font-semibold transition flex items-center space-x-1 ml-auto"
                    >
                      <AlertTriangle className="w-3 h-3 text-[#FF000F]" />
                      <span>Escalate Ticket</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Decision Recording Modal */}
      {selectedConcern && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E5E9] rounded-lg max-w-lg w-full p-6 shadow-elevated abb-indicator-top">
            <div className="flex items-start justify-between pb-2 border-b border-[#E2E5E9]">
              <div>
                <h2 className="text-base font-bold text-[#17191D]">Commit Authoritative Procurement Determination</h2>
                <p className="text-xs text-[#626B76] mt-0.5">
                  Ticket: <strong className="text-[#17191D]">{selectedConcern.title}</strong>
                </p>
              </div>
              <button
                onClick={() => setSelectedConcern(null)}
                className="p-1 rounded hover:bg-[#F5F6F8] text-[#626B76]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRecordDecision} className="space-y-4 text-xs mt-4">
              <div>
                <label className="block text-[#17191D] mb-1 font-semibold">Determination Action *</label>
                <select
                  value={decisionType}
                  onChange={(e) => setDecisionType(e.target.value as DecisionType)}
                  className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] focus:outline-none focus:border-[#FF000F] font-medium"
                >
                  <option value="APPROVE">Approve Request (Accept Variance / Revise Target Delivery Date)</option>
                  <option value="ACKNOWLEDGE">Acknowledge Receipt (Ticket Placed In-Review)</option>
                  <option value="REQUEST_PROOF">Request Supported Proof & Compliance Documentation</option>
                  <option value="REQUEST_CLARIFICATION">Request Technical Clarification on Root Cause</option>
                  <option value="REJECT">Reject Request (Mandate Recovery Action Plan)</option>
                  <option value="ESCALATE">Escalate to Executive Governance / Management</option>
                  <option value="CLOSE_CONCERN">Close Exception (Issue Mitigated)</option>
                </select>
              </div>

              {decisionType === 'ESCALATE' && (
                <div>
                  <label className="block text-[#D92D20] mb-1 font-semibold">Escalate To Department / Executive *</label>
                  <input
                    type="text"
                    value={escalatedTo}
                    onChange={(e) => setEscalatedTo(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FFFBFA] border border-[#FECACA] rounded text-[#17191D] font-medium"
                    placeholder="e.g. ABB Sourcing Vice President, Plant Quality Lead..."
                    required
                  />
                </div>
              )}

              {decisionType === 'REQUEST_PROOF' && (
                <div>
                  <label className="block text-[#B7791F] mb-1 font-semibold">Required Proof Details *</label>
                  <input
                    type="text"
                    value={requestedProofDetails}
                    onChange={(e) => setRequestedProofDetails(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FFFBF5] border border-[#FDE68A] rounded text-[#17191D] font-medium"
                    placeholder="e.g. Sub-tier supplier letter, test cert, customs stamp..."
                  />
                </div>
              )}

              <div>
                <label className="block text-[#17191D] mb-1 font-semibold">Justification & Ledger Notes *</label>
                <textarea
                  rows={3}
                  value={decisionReason}
                  onChange={(e) => setDecisionReason(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] focus:outline-none focus:border-[#FF000F] font-mono text-xs"
                  placeholder="State the operational or technical directive for this decision..."
                  required
                ></textarea>
              </div>

              <div className="p-3 rounded bg-[#F8F9FA] border border-[#E2E5E9] text-[11px] text-[#626B76]">
                This action is audited and signed with user ID <strong className="font-mono text-[#17191D]">{currentUser.id}</strong>.
              </div>

              <div className="pt-3 border-t border-[#E2E5E9] flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setSelectedConcern(null)}
                  className="px-3.5 py-2 rounded bg-[#F5F6F8] text-[#626B76] hover:text-[#17191D] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white font-semibold text-xs shadow-2xs"
                >
                  Commit Authoritative Determination
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Ticket Creation Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E5E9] rounded-lg max-w-xl w-full p-6 shadow-elevated abb-indicator-top max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-2 border-b border-[#E2E5E9]">
              <div>
                <h2 className="text-base font-bold text-[#17191D]">File Formal Exception / Revision Ticket</h2>
                <p className="text-xs text-[#626B76] mt-0.5">
                  Report schedule delays, drawing questions, material shortages, or request date/quantity adjustments.
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded hover:bg-[#F5F6F8] text-[#626B76]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateConcern} className="space-y-4 text-xs mt-4">
              <div className="flex items-center space-x-4 p-3 bg-[#F8F9FA] rounded border border-[#E2E5E9]">
                <label className="flex items-center space-x-2 cursor-pointer font-semibold">
                  <input
                    type="radio"
                    name="scope"
                    checked={createScope === 'PO_SPECIFIC'}
                    onChange={() => setCreateScope('PO_SPECIFIC')}
                    className="text-[#FF000F] focus:ring-[#FF000F]"
                  />
                  <span>PO-Specific Material Line</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer font-semibold">
                  <input
                    type="radio"
                    name="scope"
                    checked={createScope === 'GENERAL'}
                    onChange={() => setCreateScope('GENERAL')}
                    className="text-[#FF000F] focus:ring-[#FF000F]"
                  />
                  <span>General Supplier Notice</span>
                </label>
              </div>

              {createScope === 'PO_SPECIFIC' && (
                <div>
                  <label className="block text-[#17191D] mb-1 font-semibold">Target Purchase Order Material Line *</label>
                  <select
                    value={createMaterialLineId}
                    onChange={(e) => setCreateMaterialLineId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D]"
                    required
                  >
                    <option value="">Select Material Line...</option>
                    {materialLines.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.poNumber} — Item {l.itemNumber}: {l.productShortName} ({l.materialNumber})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#17191D] mb-1 font-semibold">Category *</label>
                  <select
                    value={createCategory}
                    onChange={(e) => setCreateCategory(e.target.value as ConcernCategory)}
                    className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D]"
                  >
                    <option value="RAW_MATERIAL_SHORTAGE">Raw Material Shortage</option>
                    <option value="ENGINEERING_DRAWING_CLARIFICATION">Drawing Clarification</option>
                    <option value="MACHINE_BREAKDOWN">Machine Breakdown</option>
                    <option value="SUB_SUPPLIER_DELAY">Sub-tier Supplier Delay</option>
                    <option value="LOGISTICS_CUSTOMS">Logistics / Customs</option>
                    <option value="QUALITY_NON_CONFORMANCE">Quality Non-Conformance</option>
                    <option value="OTHER">Other Operational Issue</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#17191D] mb-1 font-semibold">Severity Level *</label>
                  <select
                    value={createSeverity}
                    onChange={(e) => setCreateSeverity(e.target.value as ConcernSeverity)}
                    className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D]"
                  >
                    <option value="LOW">Low (Minor Impact)</option>
                    <option value="MEDIUM">Medium (Internal Buffer Absorbed)</option>
                    <option value="HIGH">High (Potential Milestone Slip)</option>
                    <option value="CRITICAL">Critical (Assembly Cell Halt)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#17191D] mb-1 font-semibold">Ticket Title *</label>
                <input
                  type="text"
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D]"
                  placeholder="e.g. Rotor stamping delay due to tooling recalibration"
                  required
                />
              </div>

              <div>
                <label className="block text-[#17191D] mb-1 font-semibold">Detailed Description & Root Cause *</label>
                <textarea
                  rows={3}
                  value={createDescription}
                  onChange={(e) => setCreateDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D]"
                  placeholder="Explain the background, affected components, and recovery actions..."
                  required
                ></textarea>
              </div>

              <div>
                <label className="block text-[#17191D] mb-1 font-semibold">Expected Resolution Date *</label>
                <input
                  type="date"
                  value={createExpectedDate}
                  onChange={(e) => setCreateExpectedDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D]"
                  required
                />
              </div>

              {/* Revision Requests */}
              <div className="bg-[#F8F9FA] p-3 rounded-lg border border-[#E2E5E9] space-y-3">
                <div className="font-semibold text-[#17191D] text-xs">Optional Contract Revisions</div>

                <div className="space-y-2">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={createHasDateRevision}
                      onChange={(e) => setCreateHasDateRevision(e.target.checked)}
                      className="rounded text-[#FF000F] focus:ring-[#FF000F]"
                    />
                    <span>Request Target Delivery Date Revision</span>
                  </label>
                  {createHasDateRevision && (
                    <input
                      type="date"
                      value={createDateRevision}
                      onChange={(e) => setCreateDateRevision(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-[#E2E5E9] rounded text-xs"
                      required={createHasDateRevision}
                    />
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-[#E2E5E9]">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={createHasPartialDelivery}
                      onChange={(e) => setCreateHasPartialDelivery(e.target.checked)}
                      className="rounded text-[#FF000F] focus:ring-[#FF000F]"
                    />
                    <span>Request Partial Delivery Authorization</span>
                  </label>
                  {createHasPartialDelivery && (
                    <input
                      type="number"
                      min="1"
                      placeholder="Authorized partial quantity (units)"
                      value={createPartialQty}
                      onChange={(e) => setCreatePartialQty(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-[#E2E5E9] rounded text-xs"
                      required={createHasPartialDelivery}
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[#17191D] mb-1 font-semibold">Attach Supported Evidence (File Name)</label>
                <input
                  type="text"
                  value={createEvidenceFile}
                  onChange={(e) => setCreateEvidenceFile(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D]"
                  placeholder="e.g. SubTier_Notice_Signed.pdf or CAD_Markup_01.pdf"
                />
              </div>

              <div className="pt-3 border-t border-[#E2E5E9] flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3.5 py-2 rounded bg-[#F5F6F8] text-[#626B76] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white font-semibold text-xs shadow-2xs"
                >
                  Submit Exception Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Evidence Inspection Modal */}
      {inspectEvidenceFile && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E5E9] rounded-lg max-w-lg w-full p-6 shadow-elevated abb-indicator-top">
            <div className="flex items-start justify-between pb-3 border-b border-[#E2E5E9]">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-[#0058A8]" />
                <div>
                  <h3 className="font-bold text-sm text-[#17191D]">{inspectEvidenceFile.fileName}</h3>
                  <p className="text-[11px] text-[#626B76]">
                    Attached to ticket: {inspectEvidenceFile.concern.title}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setInspectEvidenceFile(null)}
                className="p-1 rounded hover:bg-[#F5F6F8] text-[#626B76]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className="p-3 bg-[#F8F9FA] rounded border border-[#E2E5E9] space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-[#626B76]">File Name:</span>
                  <span className="font-bold text-[#17191D]">{inspectEvidenceFile.fileName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#626B76]">File Size:</span>
                  <span className="text-[#17191D]">1.42 MB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#626B76]">MIME Type:</span>
                  <span className="text-[#17191D]">application/pdf</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#626B76]">SHA-256 Hash:</span>
                  <span className="text-[#16834A] truncate max-w-[220px]">
                    e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#626B76]">Cryptographic Verification:</span>
                  <span className="text-[#16834A] font-bold">VERIFIED AUTHENTIC</span>
                </div>
              </div>

              <div className="p-3 bg-[#EBF7EE] text-[#16834A] rounded border border-[#BCE3C8] text-xs flex items-center space-x-2">
                <Check className="w-4 h-4 flex-shrink-0" />
                <span>Evidence document is cryptographically hashed and permanently linked to this exception report.</span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E2E5E9] flex justify-end space-x-2">
              <button
                onClick={() => setInspectEvidenceFile(null)}
                className="px-4 py-2 rounded bg-[#F5F6F8] hover:bg-[#E2E5E9] text-xs font-semibold text-[#17191D]"
              >
                Close Preview
              </button>
              <button
                onClick={() => {
                  showNotification(`Simulated download of ${inspectEvidenceFile.fileName}`, 'info');
                }}
                className="px-4 py-2 rounded bg-[#0058A8] hover:bg-[#004785] text-white text-xs font-semibold flex items-center space-x-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Secure File</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
