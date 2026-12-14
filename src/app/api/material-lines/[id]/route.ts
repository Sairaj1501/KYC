import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { calculateLineQuantityState } from '@/domain/quantityEngine';
import { deriveNextAction } from '@/domain/workflowEngine';
import { getAuthorizedActor } from '@/lib/authGuard';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = getAuthorizedActor(request);

  const line = dataStore.getMaterialLineById(params.id);
  if (!line) {
    return jsonError(`Material line not found with ID: ${params.id}`, 404);
  }

  // Strict backend vendor isolation: A vendor cannot view lines belonging to another vendor
  if (auth.isVendor && line.vendorId !== auth.vendorId) {
    return jsonError(
      `Forbidden: You are not authorized to view material line "${line.materialNumber}". It is assigned to another vendor.`,
      403
    );
  }

  const workflow = dataStore.getWorkflowInstance(line.id);
  const deliveryTransactions = dataStore.getDeliveryTransactions({ materialLineId: line.id });
  const concerns = dataStore.getConcerns({ materialLineId: line.id });
  const messages = dataStore.getChatMessages(line.id);
  const parentPo = dataStore.getPurchaseOrderById(line.poId);
  const vendor = dataStore.getVendorById(line.vendorId);
  const assignments = dataStore.getVendorLineAssignments({ materialLineId: line.id });
  const evidence = dataStore.getEvidenceMetadata({ materialLineId: line.id });

  const quantityState = calculateLineQuantityState(
    line.orderedQuantity,
    line.confirmedDeliveredQuantity,
    line.sourceRemainingQuantity,
    {
      requestedQuantity: line.requestedQuantity,
      approvedQuantity: line.approvedQuantity,
      dispatchedQuantity: line.dispatchedQuantity,
    }
  );

  const nextAction = workflow
    ? deriveNextAction(workflow, line, auth.user.role)
    : undefined;

  return jsonSuccess({
    line,
    parentPo,
    vendor,
    workflow,
    nextAction,
    quantityState,
    deliveryTransactions,
    concerns,
    messages,
    assignments,
    evidence,
  });
}

