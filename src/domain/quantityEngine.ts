/**
 * Quantity & Delivery Accounting Business Logic Engine
 * Industrial Vendor & Material Journey Management System
 */

import { MaterialLine, MaterialLineStatus } from './types';

export interface QuantityCalculationResult {
  orderedQuantity: number;
  requestedQuantity: number;
  approvedQuantity: number;
  dispatchedQuantity: number;
  confirmedDeliveredQuantity: number;
  calculatedRemainingQuantity: number;
  sourceRemainingQuantity: number;
  inTransitQuantity: number;
  completionPercentage: number;
  isOverDelivered: boolean;
  isFullyDelivered: boolean;
  derivedStatus: MaterialLineStatus;
}

export interface DeliveryValidationResult {
  isValid: boolean;
  error?: string;
  projectedDeliveredQuantity?: number;
  projectedRemainingQuantity?: number;
  projectedCompletionPercentage?: number;
}

export interface DispatchValidationResult {
  isValid: boolean;
  error?: string;
  projectedDispatchedQuantity?: number;
  projectedInTransitQuantity?: number;
}

/**
 * Normalizes numbers to 2 decimal places to prevent floating point inaccuracies.
 */
export function roundQty(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Computes authoritative real-time quantity status for a material line.
 */
export function calculateLineQuantityState(
  orderedQuantity: number,
  confirmedDeliveredQuantity: number,
  sourceRemainingQuantity: number,
  options?: {
    requestedQuantity?: number;
    approvedQuantity?: number;
    dispatchedQuantity?: number;
  }
): QuantityCalculationResult {
  const ordered = Math.max(0, roundQty(orderedQuantity));
  const delivered = Math.max(0, roundQty(confirmedDeliveredQuantity));
  const sourceRemaining = Math.max(0, roundQty(sourceRemainingQuantity));
  const requested = Math.max(0, roundQty(options?.requestedQuantity || 0));
  const approved = Math.max(0, roundQty(options?.approvedQuantity || 0));
  const dispatched = Math.max(0, roundQty(options?.dispatchedQuantity || delivered));

  // Authoritative remaining quantity is calculated from confirmed delivered quantity
  const calculatedRemaining = Math.max(0, roundQty(ordered - delivered));
  const inTransit = Math.max(0, roundQty(dispatched - delivered));

  const completionPercentage = ordered > 0 
    ? Math.min(100, roundQty((delivered / ordered) * 100))
    : 0;

  const isFullyDelivered = delivered >= ordered && ordered > 0;
  const isOverDelivered = delivered > ordered;

  let derivedStatus: MaterialLineStatus = 'IN_PROGRESS';
  if (delivered === 0 && dispatched === 0) {
    derivedStatus = 'PENDING_START';
  } else if (isFullyDelivered) {
    derivedStatus = 'COMPLETED';
  } else {
    derivedStatus = 'DELIVERED_PARTIAL';
  }

  return {
    orderedQuantity: ordered,
    requestedQuantity: requested,
    approvedQuantity: approved,
    dispatchedQuantity: dispatched,
    confirmedDeliveredQuantity: delivered,
    calculatedRemainingQuantity: calculatedRemaining,
    sourceRemainingQuantity: sourceRemaining,
    inTransitQuantity: inTransit,
    completionPercentage,
    isOverDelivered,
    isFullyDelivered,
    derivedStatus,
  };
}

/**
 * Validates a proposed delivery quantity transaction.
 * Invariants:
 * 1. Must be a valid positive number.
 * 2. Cannot exceed remaining quantity (strict over-delivery prevention).
 */
export function validateDeliverySubmission(
  line: Pick<MaterialLine, 'orderedQuantity' | 'confirmedDeliveredQuantity'>,
  newDeliveryQty: number
): DeliveryValidationResult {
  if (typeof newDeliveryQty !== 'number' || isNaN(newDeliveryQty)) {
    return { isValid: false, error: 'Delivery quantity must be a valid number.' };
  }

  const deliveryAmount = roundQty(newDeliveryQty);

  if (deliveryAmount <= 0) {
    return { isValid: false, error: 'Delivery quantity must be strictly greater than zero. Negative or zero deliveries are forbidden.' };
  }

  const currentDelivered = roundQty(line.confirmedDeliveredQuantity || 0);
  const ordered = roundQty(line.orderedQuantity || 0);
  const remaining = roundQty(ordered - currentDelivered);

  if (deliveryAmount > remaining) {
    return {
      isValid: false,
      error: `Delivery quantity (${deliveryAmount}) exceeds remaining quantity (${remaining}). Maximum deliverable is ${remaining}. Over-delivery is strictly blocked.`,
    };
  }

  const projectedDelivered = roundQty(currentDelivered + deliveryAmount);
  const projectedRemaining = roundQty(ordered - projectedDelivered);
  const projectedPct = ordered > 0 ? roundQty((projectedDelivered / ordered) * 100) : 0;

  return {
    isValid: true,
    projectedDeliveredQuantity: projectedDelivered,
    projectedRemainingQuantity: projectedRemaining,
    projectedCompletionPercentage: projectedPct,
  };
}

/**
 * Validates a dispatch readiness submission.
 */
export function validateDispatchSubmission(
  line: Pick<MaterialLine, 'orderedQuantity' | 'dispatchedQuantity' | 'confirmedDeliveredQuantity'>,
  newDispatchQty: number
): DispatchValidationResult {
  if (typeof newDispatchQty !== 'number' || isNaN(newDispatchQty)) {
    return { isValid: false, error: 'Dispatch quantity must be a valid number.' };
  }

  const dispatchAmount = roundQty(newDispatchQty);

  if (dispatchAmount <= 0) {
    return { isValid: false, error: 'Dispatch quantity must be strictly greater than zero.' };
  }

  const currentDispatched = roundQty(line.dispatchedQuantity || line.confirmedDeliveredQuantity || 0);
  const ordered = roundQty(line.orderedQuantity || 0);
  const maxDispatchable = roundQty(ordered - currentDispatched);

  if (dispatchAmount > maxDispatchable) {
    return {
      isValid: false,
      error: `Dispatch quantity (${dispatchAmount}) exceeds un-dispatched scope (${maxDispatchable}). Maximum dispatchable is ${maxDispatchable}.`,
    };
  }

  const projectedDispatched = roundQty(currentDispatched + dispatchAmount);
  const delivered = roundQty(line.confirmedDeliveredQuantity || 0);
  const projectedInTransit = roundQty(projectedDispatched - delivered);

  return {
    isValid: true,
    projectedDispatchedQuantity: projectedDispatched,
    projectedInTransitQuantity: projectedInTransit,
  };
}

/**
 * Validates requested revision or partial delivery quantities.
 */
export function validateQuantityRevision(
  orderedQuantity: number,
  remainingQuantity: number,
  requestedPartialQuantity?: number
): { isValid: boolean; error?: string } {
  if (requestedPartialQuantity !== undefined) {
    if (typeof requestedPartialQuantity !== 'number' || isNaN(requestedPartialQuantity)) {
      return { isValid: false, error: 'Requested partial quantity must be a valid number.' };
    }
    if (requestedPartialQuantity <= 0) {
      return { isValid: false, error: 'Requested partial quantity must be greater than zero.' };
    }
    if (requestedPartialQuantity > remainingQuantity) {
      return {
        isValid: false,
        error: `Requested partial quantity (${requestedPartialQuantity}) cannot exceed remaining unfulfilled quantity (${remainingQuantity}).`,
      };
    }
  }
  return { isValid: true };
}

/**
 * Checks for duplicate delivery note numbers. Accepts either string notes or objects with deliveryNoteNumber.
 */
export function isDuplicateDeliveryNote(
  existingNotes: (string | { deliveryNoteNumber?: string })[],
  newNote: string
): boolean {
  if (!newNote || !newNote.trim()) return false;
  const normalized = newNote.trim().toLowerCase();
  return existingNotes.some((item) => {
    if (!item) return false;
    const note = typeof item === 'string' ? item : item.deliveryNoteNumber;
    return typeof note === 'string' && note.trim().toLowerCase() === normalized;
  });
}

/**
 * Optimistic concurrency conflict check.
 */
export function checkConcurrencyConflict(
  currentVersion?: number,
  expectedVersion?: number
): { conflict: boolean; reason?: string } {
  if (expectedVersion !== undefined && currentVersion !== undefined) {
    if (expectedVersion !== currentVersion) {
      return {
        conflict: true,
        reason: `Concurrent modification detected: entity was modified by another transaction (expected version ${expectedVersion}, current version ${currentVersion}). Please refresh and retry.`,
      };
    }
  }
  return { conflict: false };
}
