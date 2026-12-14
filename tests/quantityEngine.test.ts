import { describe, it, expect } from 'vitest';
import { calculateLineQuantityState, validateDeliverySubmission, roundQty } from '../src/domain/quantityEngine';

describe('Quantity & Delivery Calculation Engine', () => {
  it('correctly calculates remaining quantity and completion percentage', () => {
    // Example from prompt: Ordered = 100, delivered = 35 -> remaining 65, 35%
    const result = calculateLineQuantityState(100, 35, 65);
    expect(result.orderedQuantity).toBe(100);
    expect(result.confirmedDeliveredQuantity).toBe(35);
    expect(result.calculatedRemainingQuantity).toBe(65);
    expect(result.completionPercentage).toBe(35);
    expect(result.isFullyDelivered).toBe(false);
    expect(result.derivedStatus).toBe('DELIVERED_PARTIAL');
  });

  it('correctly flags fully completed line', () => {
    const result = calculateLineQuantityState(100, 100, 0);
    expect(result.calculatedRemainingQuantity).toBe(0);
    expect(result.completionPercentage).toBe(100);
    expect(result.isFullyDelivered).toBe(true);
    expect(result.derivedStatus).toBe('COMPLETED');
  });

  it('handles zero delivery state', () => {
    const result = calculateLineQuantityState(200, 0, 200);
    expect(result.calculatedRemainingQuantity).toBe(200);
    expect(result.completionPercentage).toBe(0);
    expect(result.derivedStatus).toBe('PENDING_START');
  });

  it('validates proposed deliveries and blocks over-delivery', () => {
    const line = { orderedQuantity: 100, confirmedDeliveredQuantity: 70 };
    
    // Valid partial delivery
    const validCheck = validateDeliverySubmission(line, 20);
    expect(validCheck.isValid).toBe(true);
    expect(validCheck.projectedDeliveredQuantity).toBe(90);
    expect(validCheck.projectedRemainingQuantity).toBe(10);
    expect(validCheck.projectedCompletionPercentage).toBe(90);

    // Over-delivery attempt
    const overCheck = validateDeliverySubmission(line, 35);
    expect(overCheck.isValid).toBe(false);
    expect(overCheck.error).toContain('exceeds remaining quantity (30)');

    // Zero or negative delivery
    const zeroCheck = validateDeliverySubmission(line, 0);
    expect(zeroCheck.isValid).toBe(false);
    const negativeCheck = validateDeliverySubmission(line, -5);
    expect(negativeCheck.isValid).toBe(false);
  });

  it('prevents floating point imprecision', () => {
    expect(roundQty(0.1 + 0.2)).toBe(0.3);
    const res = calculateLineQuantityState(10.55, 3.25, 7.3);
    expect(res.calculatedRemainingQuantity).toBe(7.3);
  });
});
