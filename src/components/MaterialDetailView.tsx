'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '@/context/AppContext';
import {
  MaterialLine,
  PurchaseOrder,
  Vendor,
  MaterialWorkflowInstance,
  DeliveryTransaction,
  ConcernReport,
  ChatMessage,
  WorkflowStageCode,
  StageProgressStatus,
} from '@/domain/types';
import { STANDARD_WORKFLOW_STAGES } from '@/domain/workflowEngine';
import { QuantityCalculationResult } from '@/domain/quantityEngine';
import {
  Boxes,
  Building2,
  FileText,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowLeft,
  Truck,
  MessageSquare,
  FileCheck,
  ChevronRight,
  ShieldAlert,
  Send,
  Plus,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Lock,
  FileSpreadsheet,
  Check,
} from 'lucide-react';

export function MaterialDetailView() {
  const {
    selectedMaterialLineId,
    setActiveTab,
    navigateToVendor,
    navigateToPo,
    currentUser,
    refreshTrigger,
    showNotification,
    triggerRefresh,
  } = useApp();

  const [data, setData] = useState<{
    line: MaterialLine;
    parentPo?: PurchaseOrder;
    vendor?: Vendor;
    workflow?: MaterialWorkflowInstance;
    quantityState: QuantityCalculationResult;
    deliveryTransactions: DeliveryTransaction[];
    concerns: ConcernReport[];
    messages: ChatMessage[];
  } | null>(null);

  const [isLoading, setIsLoading] = useState(true);

  // Modals state
  const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [isAdvanceModalOpen, setIsAdvanceModalOpen] = useState(false);
  const [isConcernModalOpen, setIsConcernModalOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Delivery Form State
  const [deliveryQty, setDeliveryQty] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [deliveryBatch, setDeliveryBatch] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  // Dispatch Form State
  const [dispatchQty, setDispatchQty] = useState('');
  const [dispatchNoticeNumber, setDispatchNoticeNumber] = useState('');
  const [dispatchNotes, setDispatchNotes] = useState('');

  // Workflow Advance Form State
  const [targetStageCode, setTargetStageCode] = useState<WorkflowStageCode>('ORDER_ACKNOWLEDGED');
  const [targetStatus, setTargetStatus] = useState<StageProgressStatus>('COMPLETED');
  const [workflowNotes, setWorkflowNotes] = useState('');
  const [evidenceName, setEvidenceName] = useState('');

  // Concern Form State
  const [concernCategory, setConcernCategory] = useState('RAW_MATERIAL_SHORTAGE');
  const [concernSeverity, setConcernSeverity] = useState('MEDIUM');
  const [concernTitle, setConcernTitle] = useState('');
  const [concernDescription, setConcernDescription] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [hasDateRevision, setHasDateRevision] = useState(false);
  const [requestedDateRevision, setRequestedDateRevision] = useState('');
  const [hasPartialDelivery, setHasPartialDelivery] = useState(false);
  const [requestedPartialQty, setRequestedPartialQty] = useState('');
  const [concernEvidenceFile, setConcernEvidenceFile] = useState('');

  // Chat message input
  const [chatInput, setChatInput] = useState('');

  const fetchLineDetail = useCallback(() => {
    if (!selectedMaterialLineId) return;
    setIsLoading(true);
    fetch(`/api/material-lines/${selectedMaterialLineId}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, [selectedMaterialLineId]);

  useEffect(() => {
    fetchLineDetail();
  }, [fetchLineDetail, refreshTrigger]);

  if (isLoading || !data) {
    return (
      <div className="p-12 text-center text-[#626B76]">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF000F] mb-3"></div>
        <p className="text-xs font-medium">Loading material line journey, workflow milestones, and ledger records...</p>
      </div>
    );
  }

  const {
    line,
    parentPo,
    vendor,
    workflow,
    quantityState,
    deliveryTransactions,
    concerns,
    messages,
  } = data;

  const isVendor = currentUser.role === 'VENDOR_REPRESENTATIVE';
  const isLineVendor = isVendor && currentUser.vendorId === line.vendorId;
  const isAuthorized = !isVendor || isLineVendor;

  // Submit delivery transaction
  const handleRecordDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(deliveryQty);
    if (isNaN(qty) || qty <= 0) {
      showNotification('Please enter a valid positive delivery quantity.', 'error');
      return;
    }

    try {
      const res = await fetch(`/api/material-lines/${line.id}/deliveries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deliveredQuantity: qty,
          deliveryNoteNumber: deliveryNote,
          batchNumber: deliveryBatch,
          notes: deliveryNotes,
          expectedVersion: line.version,
          actorId: currentUser.id,
        }),
      });
      const json = await res.json();
      if (json.success) {
        showNotification(`Delivery of ${qty} ${line.uom} successfully recorded.`, 'success');
        setIsDeliveryModalOpen(false);
        setDeliveryQty('');
        setDeliveryNote('');
        setDeliveryBatch('');
        setDeliveryNotes('');
        fetchLineDetail();
        triggerRefresh();
      } else {
        showNotification(json.error || 'Failed to record delivery.', 'error');
      }
    } catch {
      showNotification('Error submitting delivery transaction.', 'error');
    }
  };

  // Submit dispatch transaction
  const handleRecordDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(dispatchQty);
    if (isNaN(qty) || qty <= 0) {
      showNotification('Please enter a valid positive dispatch quantity.', 'error');
      return;
    }

    try {
      const res = await fetch(`/api/material-lines/${line.id}/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dispatchedQuantity: qty,
          dispatchNoticeNumber: dispatchNoticeNumber.trim() || undefined,
          notes: dispatchNotes.trim() || undefined,
          expectedVersion: line.version,
          actorId: currentUser.id,
        }),
      });
      const json = await res.json();
      if (json.success) {
        showNotification(`Dispatch of ${qty} ${line.uom} recorded and placed in-transit.`, 'success');
        setIsDispatchModalOpen(false);
        setDispatchQty('');
        setDispatchNoticeNumber('');
        setDispatchNotes('');
        fetchLineDetail();
        triggerRefresh();
      } else {
        showNotification(json.error || 'Failed to record dispatch.', 'error');
      }
    } catch {
      showNotification('Error submitting dispatch transaction.', 'error');
    }
  };

  // Advance workflow milestone
  const handleAdvanceWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/material-lines/${line.id}/workflow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetStageCode,
          targetStatus,
          notes: workflowNotes,
          evidenceFileName: evidenceName || undefined,
          expectedVersion: workflow?.version,
          actorId: currentUser.id,
        }),
      });
      const json = await res.json();
      if (json.success) {
        showNotification('Workflow milestone updated successfully.', 'success');
        setIsAdvanceModalOpen(false);
        setWorkflowNotes('');
        setEvidenceName('');
        fetchLineDetail();
        triggerRefresh();
      } else {
        showNotification(json.error || 'Workflow transition blocked.', 'error');
      }
    } catch {
      showNotification('Error submitting workflow transition.', 'error');
    }
  };

  // Submit concern
  const handleReportConcern = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!concernTitle || !concernDescription || !expectedDate) {
      showNotification('Please complete all required fields.', 'error');
      return;
    }

    try {
      const evidenceList = concernEvidenceFile.trim() ? [concernEvidenceFile.trim()] : [];
      const res = await fetch('/api/concerns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materialLineId: line.id,
          scope: 'PO_SPECIFIC',
          category: concernCategory,
          severity: concernSeverity,
          title: concernTitle,
          description: concernDescription,
          expectedResolutionDate: expectedDate,
          requestedDateRevision: hasDateRevision && requestedDateRevision ? requestedDateRevision : undefined,
          requestedPartialDelivery: hasPartialDelivery,
          requestedPartialQuantity: hasPartialDelivery && requestedPartialQty ? parseFloat(requestedPartialQty) : undefined,
          attachedEvidence: evidenceList,
          actorId: currentUser.id,
        }),
      });
      const json = await res.json();
      if (json.success) {
        showNotification('Exception ticket recorded and notified to ABB procurement.', 'success');
        setIsConcernModalOpen(false);
        setConcernTitle('');
        setConcernDescription('');
        setExpectedDate('');
        setRequestedDateRevision('');
        setHasDateRevision(false);
        setHasPartialDelivery(false);
        setRequestedPartialQty('');
        setConcernEvidenceFile('');
        fetchLineDetail();
        triggerRefresh();
      } else {
        showNotification(json.error || 'Failed to record concern.', 'error');
      }
    } catch {
      showNotification('Error reporting concern.', 'error');
    }
  };

  // Submit chat message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    try {
      const res = await fetch(`/api/material-lines/${line.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: chatInput,
          actorId: currentUser.id,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setChatInput('');
        fetchLineDetail();
      }
    } catch {
      showNotification('Error sending message.', 'error');
    }
  };

  // Decision on concern (ABB only)
  const handleDecision = async (concernId: string, decision: string, reason: string) => {
    try {
      const res = await fetch(`/api/concerns/${concernId}/decisions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          reason,
          actorId: currentUser.id,
        }),
      });
      const json = await res.json();
      if (json.success) {
        showNotification(`Decision '${decision}' recorded.`, 'success');
        fetchLineDetail();
        triggerRefresh();
      } else {
        showNotification(json.error || 'Failed to record decision.', 'error');
      }
    } catch {
      showNotification('Error processing approval decision.', 'error');
    }
  };

  // Next recommended action calculation
  let recommendedActionText = 'Awaiting next operational stage.';
  let isActionPermitted = false;

  const currentStageDef = STANDARD_WORKFLOW_STAGES.find(
    (s) => s.stageCode === workflow?.currentStageCode
  );

  if (currentStageDef) {
    if (currentStageDef.stageCode === 'QUALITY_VERIFICATION') {
      if (currentUser.role === 'ABB_QUALITY' || currentUser.role === 'ABB_OPERATIONS') {
        recommendedActionText = 'Execute Factory Acceptance Test (FAT) sign-off.';
        isActionPermitted = true;
      } else {
        recommendedActionText = 'Quality verification in progress. Awaiting ABB Quality engineer approval.';
        isActionPermitted = false;
      }
    } else if (currentStageDef.responsibleRole === 'VENDOR_REPRESENTATIVE') {
      if (isLineVendor || !isVendor) {
        recommendedActionText = `Vendor action required: Advance ${currentStageDef.name} or record delivery shipment.`;
        isActionPermitted = true;
      }
    } else {
      if (!isVendor) {
        recommendedActionText = `ABB action required: Complete ${currentStageDef.name}.`;
        isActionPermitted = true;
      }
    }
  }

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center space-x-2 text-xs text-[#626B76]">
        <button
          onClick={() => setActiveTab(isVendor ? 'vendor-home' : 'dashboard')}
          className="flex items-center space-x-1 hover:text-[#202124] transition font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isVendor ? 'Supplier Portal' : 'Command Center'}</span>
        </button>
        <span>/</span>
        <span
          onClick={() => navigateToPo(line.poId)}
          className="hover:text-[#FF000F] cursor-pointer font-mono font-semibold text-[#0058A8]"
        >
          {line.poNumber}
        </span>
        <span>/</span>
        <span className="text-[#202124] font-medium font-mono">Item {line.itemNumber}</span>
      </div>

      {/* Main Material Header Card */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 shadow-subtle abb-indicator-top">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-[#EBF5FB] text-[#0058A8] border border-[#BAE6FD]">
                {line.poNumber} · Item {line.itemNumber}
              </span>
              <span className="px-2.5 py-0.5 rounded text-xs font-mono font-semibold bg-[#F1F5F9] text-[#17191D] border border-[#CBD5E1]">
                Part: {line.materialNumber}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded text-xs font-bold border ${
                  line.status === 'COMPLETED'
                    ? 'bg-[#EBF7EE] text-[#16834A] border-[#BCE3C8]'
                    : line.status === 'DELIVERED_PARTIAL'
                    ? 'bg-[#EBF5FB] text-[#0058A8] border-[#BAE6FD]'
                    : line.status === 'QUALITY_HOLD'
                    ? 'bg-[#FDF2F2] text-[#D92D20] border-[#FECACA]'
                    : 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]'
                }`}
              >
                {line.status}
              </span>
              {line.hasOpenConcern && (
                <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-[#FDF2F2] text-[#D92D20] border border-[#FECACA] flex items-center space-x-1">
                  <AlertTriangle className="w-3.5 h-3.5 mr-1" />
                  Exception Active
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-[#17191D] mt-2">
              {line.productShortName}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#626B76] mt-2">
              <div className="flex items-center space-x-1.5">
                <Building2 className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span>Assigned Supplier:</span>
                <span
                  onClick={() => navigateToVendor(line.vendorId)}
                  className="text-[#FF000F] font-bold hover:underline cursor-pointer ml-1"
                >
                  {line.vendorName}
                </span>
              </div>
              <div className="flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span className="font-mono">Contract Date: {line.documentDate}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <Clock className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span>Target Due Date: <strong className="text-[#17191D] font-mono">{line.targetDeliveryDate}</strong></span>
              </div>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsChatOpen(!isChatOpen)}
              className="px-3 py-1.5 rounded bg-white hover:bg-[#F8FAFC] text-[#17191D] border border-[#E2E5E9] hover:border-[#CBD5E1] text-xs font-semibold flex items-center space-x-1.5 transition shadow-xs"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#0058A8]" />
              <span>Conversation ({messages.length})</span>
            </button>
            {isAuthorized && (
              <>
                <button
                  onClick={() => setIsConcernModalOpen(true)}
                  className="px-3 py-1.5 rounded bg-[#FEF7EC] hover:bg-[#FDE68A] text-[#B7791F] border border-[#FDE68A] text-xs font-semibold flex items-center space-x-1.5 transition shadow-xs"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Report Exception</span>
                </button>

                <button
                  onClick={() => {
                    setTargetStageCode(workflow?.currentStageCode || 'ORDER_ACKNOWLEDGED');
                    setIsAdvanceModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded bg-white hover:bg-[#F8FAFC] text-[#17191D] border border-[#E2E5E9] hover:border-[#CBD5E1] text-xs font-semibold flex items-center space-x-1.5 transition shadow-xs"
                >
                  <FileCheck className="w-3.5 h-3.5 text-[#16834A]" />
                  <span>Update Milestone</span>
                </button>

                {isVendor && (
                  <button
                    onClick={() => setIsDispatchModalOpen(true)}
                    className="px-3 py-1.5 rounded bg-[#0058A8] hover:bg-[#004785] text-white text-xs font-semibold shadow-xs flex items-center space-x-1.5 transition active:scale-95"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Dispatch Shipment</span>
                  </button>
                )}

                <button
                  onClick={() => setIsDeliveryModalOpen(true)}
                  className="px-3 py-1.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white text-xs font-semibold shadow-xs flex items-center space-x-1.5 transition active:scale-95"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Record Inbound Delivery</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Recommended Action Prompt */}
        <div className="mt-4 pt-3.5 border-t border-[#EDF0F3] flex flex-wrap items-center justify-between text-xs bg-[#F8FAFC] p-3 rounded-md border border-[#E2E5E9]">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-[#17191D] font-mono uppercase text-[11px]">Immediate Action:</span>
            <span className="text-[#0058A8] font-medium">{recommendedActionText}</span>
          </div>
          <span className="text-[11px] text-[#626B76] font-mono mt-1 sm:mt-0">
            Active Milestone: <strong className="text-[#17191D]">{line.currentMilestone}</strong>
          </span>
        </div>

        {/* Approved Partial Quantity Notice if applicable */}
        {line.approvedQuantity && line.approvedQuantity > 0 && (
          <div className="mt-2.5 p-2 rounded bg-[#EBF7EE] border border-[#BCE3C8] text-xs text-[#16834A] flex items-center justify-between font-medium">
            <span>ABB Procurement Approved Partial Dispatch Authorization:</span>
            <strong className="font-mono text-sm">{line.approvedQuantity} {line.uom}</strong>
          </div>
        )}
      </div>

      {/* Authoritative Quantity & Fulfillment Balance Card */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
        <div className="bg-white border border-[#E2E5E9] p-4 rounded-lg shadow-subtle hover:border-[#CBD5E1] transition">
          <div className="text-[#626B76] font-semibold text-[10.5px] uppercase tracking-wider font-mono">Contracted Total</div>
          <div className="text-2xl font-black font-mono text-[#17191D] mt-1.5 tabular-nums tracking-tight">
            {quantityState.orderedQuantity} <span className="text-xs font-normal text-[#626B76]">{line.uom}</span>
          </div>
          <div className="text-[10px] text-[#626B76] mt-0.5 font-medium">Authoritative PO specification</div>
        </div>

        <div className="bg-white border border-[#BAE6FD] p-4 rounded-lg shadow-subtle hover:border-[#0058A8] transition bg-[#F0F9FF]">
          <div className="text-[#0058A8] font-semibold text-[10.5px] uppercase tracking-wider font-mono">Dispatched / En-Route</div>
          <div className="text-2xl font-black font-mono text-[#0058A8] mt-1.5 tabular-nums tracking-tight">
            {quantityState.dispatchedQuantity} <span className="text-xs font-normal text-[#0058A8]/80">{line.uom}</span>
          </div>
          <div className="text-[10px] text-[#0058A8] mt-0.5 font-medium">
            In-transit: <span className="font-mono font-bold">{quantityState.inTransitQuantity} {line.uom}</span>
          </div>
        </div>

        <div className="bg-white border border-[#BCE3C8] p-4 rounded-lg shadow-subtle hover:border-[#16834A] transition bg-[#F9FDF9]">
          <div className="text-[#16834A] font-semibold text-[10.5px] uppercase tracking-wider font-mono">Confirmed Deliveries</div>
          <div className="text-2xl font-black font-mono text-[#16834A] mt-1.5 tabular-nums tracking-tight">
            {quantityState.confirmedDeliveredQuantity} <span className="text-xs font-normal text-[#16834A]/80">{line.uom}</span>
          </div>
          <div className="text-[10.5px] text-[#16834A] mt-0.5 font-bold font-mono">
            {quantityState.completionPercentage}% verified receipt
          </div>
        </div>

        <div className="bg-white border border-[#FDE68A] p-4 rounded-lg shadow-subtle hover:border-[#B7791F] transition bg-[#FFFDF9]">
          <div className="text-[#B7791F] font-semibold text-[10.5px] uppercase tracking-wider font-mono">Remaining Balance</div>
          <div className="text-2xl font-black font-mono text-[#B7791F] mt-1.5 tabular-nums tracking-tight">
            {quantityState.calculatedRemainingQuantity} <span className="text-xs font-normal text-[#B7791F]/80">{line.uom}</span>
          </div>
          <div className="text-[10px] text-[#626B76] mt-0.5">
            Source-reported: <span className="font-mono">{quantityState.sourceRemainingQuantity} {line.uom}</span>
          </div>
        </div>

        <div className="bg-white border border-[#E2E5E9] p-4 rounded-lg shadow-subtle flex flex-col justify-between hover:border-[#CBD5E1] transition col-span-2 md:col-span-1">
          <div>
            <div className="text-[#626B76] font-semibold text-[10.5px] uppercase tracking-wider font-mono">Overall Fulfillment</div>
            <div className="text-2xl font-black font-mono text-[#17191D] mt-1.5 tabular-nums tracking-tight">
              {quantityState.completionPercentage}% <span className="text-xs font-normal text-[#626B76]">Fulfilled</span>
            </div>
          </div>
          <div className="w-full bg-[#E2E5E9] rounded-full h-2 overflow-hidden mt-2">
            <div
              className={`h-full rounded-full transition-all ${
                quantityState.isFullyDelivered ? 'bg-[#16834A]' : 'bg-[#FF000F]'
              }`}
              style={{ width: `${quantityState.completionPercentage}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Visual Journey Milestone Stepper (Requirement 5) */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 shadow-subtle">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#EDF0F3] gap-2 mb-5">
          <div>
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-[#FF000F]"></span>
              <h2 className="text-xs font-bold text-[#17191D] uppercase tracking-wider font-mono flex items-center space-x-1.5">
                <span>Material Lifecycle Milestone Timeline</span>
              </h2>
            </div>
            <p className="text-[11px] text-[#626B76] mt-0.5">
              7-stage industrial workflow verification engine. Enforces separation of duties between Vendor execution and ABB Quality sign-off.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium">
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#16834A]"></span>
              <span className="text-[#626B76]">Completed</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF000F] animate-pulse"></span>
              <span className="text-[#17191D] font-bold">Active Stage</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#7C3AED]"></span>
              <span className="text-[#626B76]">ABB Gated Quality</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1]"></span>
              <span className="text-[#626B76]">Pending Stage</span>
            </div>
          </div>
        </div>

        {/* Milestone Interconnected Timeline Grid */}
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {STANDARD_WORKFLOW_STAGES.map((stage, idx) => {
            const currentIdx = STANDARD_WORKFLOW_STAGES.findIndex(
              (s) => s.stageCode === workflow?.currentStageCode
            );
            const isCompleted = idx < currentIdx || (idx === currentIdx && workflow?.currentStageStatus === 'COMPLETED');
            const isCurrent = idx === currentIdx;
            const isPending = idx > currentIdx;

            const historyRecord = workflow?.history?.find((h) => h.stageCode === stage.stageCode);

            // Gated or locked explanation
            let lockReason = '';
            if (isPending) {
              if (stage.stageCode === 'QUALITY_VERIFICATION') {
                lockReason = 'Locked: Factory Acceptance Testing (FAT) gated by ABB Quality.';
              } else if (stage.stageCode === 'DELIVERY_CONFIRMATION') {
                lockReason = 'Locked: Requires physical site receipt by ABB Operations.';
              } else {
                lockReason = 'Locked: Awaiting completion of preceding stage.';
              }
            }

            return (
              <div
                key={stage.stageCode}
                className={`p-3.5 rounded-lg border text-xs flex flex-col justify-between relative transition ${
                  isCompleted
                    ? 'bg-[#F9FDF9] border-[#BCE3C8] text-[#17191D]'
                    : isCurrent
                    ? 'bg-[#FFF8F8] border-[#FF000F] text-[#17191D] shadow-xs ring-2 ring-[#FF000F]/20'
                    : 'bg-[#F8F9FA] border-[#E2E5E9] text-[#626B76]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-[10px] font-bold text-[#626B76]">
                      0{stage.order}
                    </span>
                    {isCompleted ? (
                      <span className="w-5 h-5 rounded-full bg-[#16834A] text-white flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    ) : isCurrent ? (
                      <span className="w-5 h-5 rounded-full bg-[#FF000F] text-white flex items-center justify-center font-bold text-[10px] animate-pulse shadow-xs">
                        {stage.order}
                      </span>
                    ) : (
                      <span className="w-5 h-5 rounded-full bg-[#E2E5E9] text-[#626B76] flex items-center justify-center">
                        <Lock className="w-2.5 h-2.5 text-[#626B76]" />
                      </span>
                    )}
                  </div>

                  <div className={`font-bold text-xs leading-snug ${isCurrent ? 'text-[#FF000F]' : isCompleted ? 'text-[#17191D]' : 'text-[#626B76]'}`}>
                    {stage.name}
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    <span
                      className={`text-[9.5px] font-semibold px-1.5 py-0.2 rounded font-mono ${
                        stage.responsibleRole === 'ABB_QUALITY'
                          ? 'bg-[#F5F3FF] text-[#7C3AED] border border-[#DDD6FE]'
                          : stage.responsibleRole === 'ABB_OPERATIONS'
                          ? 'bg-[#EBF5FB] text-[#0058A8] border border-[#BAE6FD]'
                          : 'bg-[#F1F5F9] text-[#17191D] border border-[#CBD5E1]'
                      }`}
                    >
                      {stage.responsibleRole === 'VENDOR_REPRESENTATIVE'
                        ? 'Vendor'
                        : stage.responsibleRole === 'ABB_QUALITY'
                        ? 'ABB Quality'
                        : 'ABB Ops'}
                    </span>
                    {stage.isGatedApproval && (
                      <span className="text-[9.5px] font-bold px-1.5 py-0.2 rounded bg-[#FEF7EC] text-[#B7791F] border border-[#FDE68A]">
                        Gated
                      </span>
                    )}
                  </div>

                  {isPending && (
                    <div className="text-[10px] text-[#626B76] mt-2.5 italic border-t border-[#EDF0F3] pt-1.5 leading-tight">
                      {lockReason}
                    </div>
                  )}
                </div>

                {/* History details if completed */}
                {historyRecord && (
                  <div className="mt-3 pt-2 border-t border-[#E2E5E9] text-[10px] text-[#626B76] space-y-0.5">
                    <div className="font-semibold text-[#17191D] truncate">{historyRecord.actorName}</div>
                    <div className="font-mono text-[9.5px]">{historyRecord.timestamp.split('T')[0]}</div>
                    {historyRecord.notes && (
                      <div className="italic text-[#626B76] truncate">"{historyRecord.notes}"</div>
                    )}
                    {historyRecord.evidenceFileName && (
                      <div className="text-[#0058A8] font-semibold flex items-center space-x-1 mt-1 truncate">
                        <FileCheck className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{historyRecord.evidenceFileName}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* 1-Click Action Button on active stage */}
                {isCurrent && isAuthorized && (
                  <div className="mt-3 pt-2.5 border-t border-[#FECACA]">
                    <button
                      onClick={() => {
                        setTargetStageCode(stage.stageCode);
                        setIsAdvanceModalOpen(true);
                      }}
                      className="w-full py-1.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white text-[11px] font-semibold shadow-xs transition active:scale-95"
                    >
                      {stage.stageCode === 'QUALITY_VERIFICATION' ? 'Sign Off FAT' : 'Advance Stage'}
                    </button>
                  </div>
                )}

                {isCurrent && !isAuthorized && (
                  <div className="mt-3 pt-2 border-t border-[#FECACA] text-[10px] text-[#D92D20] font-medium italic">
                    {stage.responsibleRole === 'ABB_QUALITY'
                      ? 'Requires ABB Quality Engineer approval'
                      : 'Requires Vendor Representative sign-off'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Column Section: Confirmed Deliveries & Delay Exceptions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Delivery Transactions Table */}
        <div className="bg-white border border-[#E2E5E9] rounded-lg p-4 shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-[#EDF0F3] mb-3">
              <h3 className="text-xs font-bold text-[#202124] uppercase tracking-wider flex items-center space-x-1.5">
                <Truck className="w-4 h-4 text-[#16834A]" />
                <span>Confirmed Physical Deliveries ({deliveryTransactions.length})</span>
              </h3>
              {isAuthorized && (
                <button
                  onClick={() => setIsDeliveryModalOpen(true)}
                  className="text-xs text-[#0058A8] hover:underline font-semibold flex items-center space-x-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Log Shipment</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              {deliveryTransactions.length === 0 ? (
                <div className="text-center py-8 text-xs text-[#626B76]">
                  No delivery transactions recorded yet for this material line.
                </div>
              ) : (
                deliveryTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 rounded bg-[#F8F9FA] border border-[#E2E5E9] text-xs space-y-1 hover:border-[#CBD5E1] transition"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-[#16834A] font-mono text-sm">
                        +{tx.deliveredQuantity} {line.uom}
                      </div>
                      <div className="font-mono text-[11px] font-semibold text-[#202124] bg-white px-2 py-0.5 rounded border border-[#E2E5E9]">
                        DN: {tx.deliveryNoteNumber}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#626B76]">
                      <span>Logged by {tx.recordedByName}</span>
                      <span>{new Date(tx.transactionDate).toLocaleDateString()}</span>
                    </div>

                    {tx.notes && (
                      <div className="text-[11px] text-[#202124] italic pt-1 border-t border-[#EDF0F3]">
                        "{tx.notes}"
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Exceptions & Concerns Log */}
        <div className="bg-white border border-[#E2E5E9] rounded-lg p-4 shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-[#EDF0F3] mb-3">
              <h3 className="text-xs font-bold text-[#202124] uppercase tracking-wider flex items-center space-x-1.5">
                <AlertTriangle className="w-4 h-4 text-[#B7791F]" />
                <span>Exceptions & Delay Reports ({concerns.length})</span>
              </h3>
              {isAuthorized && (
                <button
                  onClick={() => setIsConcernModalOpen(true)}
                  className="text-xs text-[#FF000F] hover:underline font-semibold flex items-center space-x-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Report Exception</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
              {concerns.length === 0 ? (
                <div className="text-center py-8 text-xs text-[#626B76]">
                  No active bottlenecks or delay reports logged.
                </div>
              ) : (
                concerns.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded bg-[#F8F9FA] border border-[#E2E5E9] text-xs space-y-2 hover:border-[#CBD5E1] transition"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FDF2F2] text-[#D92D20] border border-[#FECACA] mr-2">
                          {c.severity}
                        </span>
                        <span className="font-bold text-[#202124]">{c.title}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-white text-[#202124] border border-[#E2E5E9]">
                        {c.status}
                      </span>
                    </div>

                    <p className="text-[#626B76] text-[11px] leading-relaxed">
                      {c.description}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-[#626B76] pt-1.5 border-t border-[#EDF0F3]">
                      <span>Target Resolution: <strong className="text-[#202124] font-mono">{c.expectedResolutionDate}</strong></span>
                      <span>Reported by {c.reportedByName}</span>
                    </div>

                    {/* Decision History */}
                    {c.decisions && c.decisions.length > 0 && (
                      <div className="bg-white p-2.5 rounded border border-[#E2E5E9] space-y-1">
                        <div className="font-bold text-[10px] text-[#0058A8] uppercase tracking-wider">ABB Review Decisions:</div>
                        {c.decisions.map((d) => (
                          <div key={d.id} className="text-[11px] text-[#202124]">
                            <strong className="text-[#16834A]">{d.decision}</strong> by {d.decidedByName}: "{d.reason}"
                          </div>
                        ))}
                      </div>
                    )}

                    {/* ABB Operations Approval Actions */}
                    {currentUser.role !== 'VENDOR_REPRESENTATIVE' && c.status === 'OPEN' && (
                      <div className="pt-2 flex items-center space-x-2">
                        <button
                          onClick={() => handleDecision(c.id, 'ACCEPT_DELAY', 'Delay impact reviewed and adjusted in assembly master plan.')}
                          className="px-2.5 py-1 rounded bg-[#EBF7EE] hover:bg-[#BCE3C8] text-[#16834A] border border-[#BCE3C8] text-xs font-semibold"
                        >
                          Accept Delay
                        </button>
                        <button
                          onClick={() => handleDecision(c.id, 'REQUEST_CLARIFICATION', 'Please upload sub-tier supplier dispatch tracking or expedite quotation.')}
                          className="px-2.5 py-1 rounded bg-[#FEF7EC] hover:bg-[#FDE68A] text-[#B7791F] border border-[#FDE68A] text-xs font-semibold"
                        >
                          Request Clarification
                        </button>
                        <button
                          onClick={() => handleDecision(c.id, 'REJECT_DELAY', 'Commercial schedule recovery plan required within 48h.')}
                          className="px-2.5 py-1 rounded bg-[#FDF2F2] hover:bg-[#FECACA] text-[#D92D20] border border-[#FECACA] text-xs font-semibold"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Contextual Conversation Drawer */}
      {isChatOpen && (
        <div className="bg-white border border-[#E2E5E9] rounded-lg p-4 shadow-elevated">
          <div className="flex items-center justify-between pb-3 border-b border-[#EDF0F3]">
            <h3 className="text-xs font-bold text-[#202124] uppercase tracking-wider flex items-center space-x-1.5">
              <MessageSquare className="w-4 h-4 text-[#0058A8]" />
              <span>Direct Order Discussion — {line.productShortName} ({line.poNumber})</span>
            </h3>
            <button
              onClick={() => setIsChatOpen(false)}
              className="text-[#626B76] hover:text-[#202124] text-xs font-semibold"
            >
              Close
            </button>
          </div>

          <div className="h-48 overflow-y-auto space-y-2 py-3">
            {messages.length === 0 ? (
              <div className="text-center text-xs text-[#626B76] py-8">
                No discussion messages recorded for this material line yet.
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-2.5 rounded-lg max-w-lg text-xs ${
                    m.senderId === currentUser.id
                      ? 'bg-[#FFF5F5] border border-[#FECACA] ml-auto text-[#202124]'
                      : 'bg-[#F8F9FA] border border-[#E2E5E9] mr-auto text-[#202124]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] text-[#626B76] mb-1">
                    <span className="font-bold text-[#202124]">{m.senderName}</span>
                    <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div>{m.message}</div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSendMessage} className="pt-2 border-t border-[#EDF0F3] flex items-center space-x-2">
            <input
              type="text"
              placeholder="Type engineering clarification or delivery notification..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-xs text-[#202124] focus:outline-none focus:border-[#FF000F]"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white text-xs font-semibold flex items-center space-x-1"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}

      {/* Record Delivery Modal */}
      {isDeliveryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E5E9] rounded-lg max-w-md w-full p-5 shadow-elevated">
            <h2 className="text-base font-bold text-[#202124] mb-1">Record Inbound Delivery Receipt</h2>
            <p className="text-xs text-[#626B76] mb-3">
              Shipment for <strong className="text-[#202124]">{line.productShortName}</strong> ({line.poNumber}).
            </p>

            <div className="p-3 rounded bg-[#F8F9FA] border border-[#E2E5E9] mb-4 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[#626B76]">Contracted Total:</span>
                <span className="font-bold text-[#202124] font-mono ml-1">{line.orderedQuantity} {line.uom}</span>
              </div>
              <div>
                <span className="text-[#626B76]">Confirmed Delivered:</span>
                <span className="font-bold text-[#16834A] font-mono ml-1">{line.confirmedDeliveredQuantity} {line.uom}</span>
              </div>
              <div className="col-span-2 pt-1 border-t border-[#E2E5E9]">
                <span className="text-[#626B76]">Permitted Delivery Balance:</span>
                <span className="font-bold text-[#B7791F] font-mono ml-1">
                  {quantityState.calculatedRemainingQuantity} {line.uom}
                </span>
              </div>
            </div>

            <form onSubmit={handleRecordDelivery} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Delivered Quantity ({line.uom}) *</label>
                <input
                  type="number"
                  step="any"
                  max={quantityState.calculatedRemainingQuantity}
                  min="0.01"
                  placeholder={`Max deliverable: ${quantityState.calculatedRemainingQuantity}`}
                  value={deliveryQty}
                  onChange={(e) => setDeliveryQty(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F] font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Delivery Note / Bill of Lading Number *</label>
                <input
                  type="text"
                  placeholder="e.g. DN-2026-9901"
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F] font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Manufacturing Heat / Batch Lot Number</label>
                <input
                  type="text"
                  placeholder="e.g. LOT-ZURICH-881"
                  value={deliveryBatch}
                  onChange={(e) => setDeliveryBatch(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                />
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Inspection Remarks / Carrier Tracking</label>
                <textarea
                  rows={2}
                  placeholder="Carrier name, customs tracking code, packaging inspection notes..."
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                ></textarea>
              </div>

              <div className="pt-3 border-t border-[#EDF0F3] flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsDeliveryModalOpen(false)}
                  className="px-3 py-1.5 rounded bg-[#F5F6F8] text-[#626B76] hover:text-[#202124] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white font-semibold text-xs shadow-xs"
                >
                  Commit Inbound Delivery
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Advance Workflow Milestone Modal */}
      {isAdvanceModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E5E9] rounded-lg max-w-md w-full p-5 shadow-elevated">
            <h2 className="text-base font-bold text-[#202124] mb-1">Update Lifecycle Milestone</h2>
            <p className="text-xs text-[#626B76] mb-3">
              Progress stage status with compliance checks and audit recording.
            </p>

            <form onSubmit={handleAdvanceWorkflow} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Select Target Milestone *</label>
                <select
                  value={targetStageCode}
                  onChange={(e) => setTargetStageCode(e.target.value as WorkflowStageCode)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                  required
                >
                  {STANDARD_WORKFLOW_STAGES.map((s) => (
                    <option key={s.stageCode} value={s.stageCode}>
                      Step 0{s.order}: {s.name} ({s.responsibleRole === 'VENDOR_REPRESENTATIVE' ? 'Vendor' : 'ABB'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Stage Status *</label>
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value as StageProgressStatus)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                  required
                >
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed / Verified</option>
                  <option value="BLOCKED">Blocked</option>
                </select>
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Inspection / FAT Protocol Evidence File</label>
                <input
                  type="text"
                  placeholder="e.g. FAT_Acceptance_Report_Signed.pdf"
                  value={evidenceName}
                  onChange={(e) => setEvidenceName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                />
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Milestone Transition Notes</label>
                <textarea
                  rows={3}
                  placeholder="Document results, verified parameters, or test notes..."
                  value={workflowNotes}
                  onChange={(e) => setWorkflowNotes(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                ></textarea>
              </div>

              <div className="pt-3 border-t border-[#EDF0F3] flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAdvanceModalOpen(false)}
                  className="px-3 py-1.5 rounded bg-[#F5F6F8] text-[#626B76] hover:text-[#202124] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white font-semibold text-xs shadow-xs"
                >
                  Save Milestone Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Concern Modal */}
      {isConcernModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E5E9] rounded-lg max-w-md w-full p-5 shadow-elevated">
            <h2 className="text-base font-bold text-[#202124] mb-1">Report Production Delay or Exception</h2>
            <p className="text-xs text-[#626B76] mb-3">
              Notify ABB procurement of delays, drawing clarifications, or material shortages.
            </p>

            <form onSubmit={handleReportConcern} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[#202124] mb-1 font-semibold">Category *</label>
                  <select
                    value={concernCategory}
                    onChange={(e) => setConcernCategory(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                  >
                    <option value="RAW_MATERIAL_SHORTAGE">Raw Material Shortage</option>
                    <option value="ENGINEERING_DRAWING_CLARIFICATION">Drawing Clarification</option>
                    <option value="MACHINE_BREAKDOWN">Machine Breakdown</option>
                    <option value="SUB_SUPPLIER_DELAY">Sub-tier Supplier Delay</option>
                    <option value="QUALITY_NON_CONFORMANCE">Quality Non-Conformance</option>
                    <option value="LOGISTICS_CUSTOMS">Logistics / Customs</option>
                    <option value="OTHER">Other Issue</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#202124] mb-1 font-semibold">Severity *</label>
                  <select
                    value={concernSeverity}
                    onChange={(e) => setConcernSeverity(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                  >
                    <option value="LOW">Low - Informational</option>
                    <option value="MEDIUM">Medium - Schedule Impact</option>
                    <option value="HIGH">High - Immediate Bottleneck</option>
                    <option value="CRITICAL">Critical - Stoppage</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Concern Summary *</label>
                <input
                  type="text"
                  placeholder="e.g. Magnet supplier shipment delayed 10 days"
                  value={concernTitle}
                  onChange={(e) => setConcernTitle(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                  required
                />
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Detailed Justification & Mitigation Plan *</label>
                <textarea
                  rows={3}
                  placeholder="Describe root cause and compensatory actions planned..."
                  value={concernDescription}
                  onChange={(e) => setConcernDescription(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                  required
                ></textarea>
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Expected Resolution Date *</label>
                <input
                  type="date"
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                  required
                />
              </div>

              {/* Revision Requests */}
              <div className="bg-[#F8F9FA] p-3 rounded-lg border border-[#E2E5E9] space-y-2.5">
                <div className="font-semibold text-[#17191D] text-xs">Contract Revision Requests</div>

                <div className="space-y-1.5">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasDateRevision}
                      onChange={(e) => setHasDateRevision(e.target.checked)}
                      className="rounded text-[#FF000F] focus:ring-[#FF000F]"
                    />
                    <span className="font-medium text-[#17191D]">Request Target Delivery Date Revision</span>
                  </label>
                  {hasDateRevision && (
                    <input
                      type="date"
                      value={requestedDateRevision}
                      onChange={(e) => setRequestedDateRevision(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-[#E2E5E9] rounded text-xs"
                      required={hasDateRevision}
                    />
                  )}
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#E2E5E9]">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasPartialDelivery}
                      onChange={(e) => setHasPartialDelivery(e.target.checked)}
                      className="rounded text-[#FF000F] focus:ring-[#FF000F]"
                    />
                    <span className="font-medium text-[#17191D]">Request Partial Delivery Authorization</span>
                  </label>
                  {hasPartialDelivery && (
                    <input
                      type="number"
                      min="1"
                      max={quantityState.calculatedRemainingQuantity}
                      placeholder={`Max deliverable: ${quantityState.calculatedRemainingQuantity} ${line.uom}`}
                      value={requestedPartialQty}
                      onChange={(e) => setRequestedPartialQty(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-[#E2E5E9] rounded text-xs"
                      required={hasPartialDelivery}
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Attach Supported Evidence (Document Filename)</label>
                <input
                  type="text"
                  placeholder="e.g. SubTier_Supplier_Delay_Letter.pdf"
                  value={concernEvidenceFile}
                  onChange={(e) => setConcernEvidenceFile(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] focus:outline-none focus:border-[#FF000F]"
                />
              </div>

              <div className="pt-3 border-t border-[#EDF0F3] flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsConcernModalOpen(false)}
                  className="px-3 py-1.5 rounded bg-[#F5F6F8] text-[#626B76] hover:text-[#202124] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white font-semibold text-xs shadow-xs"
                >
                  Submit Delay Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Dispatch Modal */}
      {isDispatchModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E5E9] rounded-lg max-w-md w-full p-5 shadow-elevated">
            <h2 className="text-base font-bold text-[#202124] mb-1">Record Material Batch Dispatch</h2>
            <p className="text-xs text-[#626B76] mb-3">
              Shipment departure from factory for <strong className="text-[#202124]">{line.productShortName}</strong>.
            </p>

            <form onSubmit={handleRecordDispatch} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#202124] mb-1 font-semibold">
                  Dispatched Quantity ({line.uom}) *
                </label>
                <input
                  type="number"
                  min="1"
                  max={line.orderedQuantity - (line.dispatchedQuantity || 0)}
                  placeholder={`Max un-dispatched: ${line.orderedQuantity - (line.dispatchedQuantity || 0)}`}
                  value={dispatchQty}
                  onChange={(e) => setDispatchQty(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] font-mono text-xs focus:outline-none focus:border-[#FF000F]"
                  required
                />
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Dispatch Notice / Waybill #</label>
                <input
                  type="text"
                  placeholder="e.g. DISP-2026-0041"
                  value={dispatchNoticeNumber}
                  onChange={(e) => setDispatchNoticeNumber(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] font-mono text-xs focus:outline-none focus:border-[#FF000F]"
                />
              </div>

              <div>
                <label className="block text-[#202124] mb-1 font-semibold">Carrier Tracking & Logistics Notes</label>
                <textarea
                  rows={2}
                  placeholder="Carrier name, customs documentation, container number..."
                  value={dispatchNotes}
                  onChange={(e) => setDispatchNotes(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#202124] text-xs focus:outline-none focus:border-[#FF000F]"
                ></textarea>
              </div>

              <div className="pt-3 border-t border-[#EDF0F3] flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsDispatchModalOpen(false)}
                  className="px-3 py-1.5 rounded bg-[#F5F6F8] text-[#626B76] hover:text-[#202124] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#0058A8] hover:bg-[#004785] text-white font-semibold text-xs shadow-xs"
                >
                  Confirm Dispatch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
