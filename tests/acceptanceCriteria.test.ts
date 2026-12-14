import { describe, it, expect, beforeEach } from 'vitest';
import { dataStore } from '../src/data/mockStore';

describe('Master Acceptance Test Scenario: Multi-PO Vendor XYZ Portfolio', () => {
  beforeEach(() => {
    dataStore.reset();
  });

  it('Verifies ABB employee can locate Vendor XYZ in directory', () => {
    const vendors = dataStore.getVendors();
    const vendorXYZ = vendors.find((v) => v.id === 'vendor-xyz');
    expect(vendorXYZ).toBeDefined();
    expect(vendorXYZ?.name).toContain('Vendor XYZ Industrial');
    expect(vendorXYZ?.code).toBe('VEND-XYZ');
  });

  it('Verifies selecting Vendor XYZ returns all 3 material lines across independent POs', () => {
    const xyzLines = dataStore.getMaterialLines({ vendorId: 'vendor-xyz' });
    expect(xyzLines).toHaveLength(3);

    const poNumbers = xyzLines.map((l) => l.poNumber);
    expect(poNumbers).toContain('PO-1001');
    expect(poNumbers).toContain('PO-1045');
    expect(poNumbers).toContain('PO-1102');
  });

  it('Verifies Product A opens exact line on PO-1001 with independent quantity and workflow', () => {
    const xyzLines = dataStore.getMaterialLines({ vendorId: 'vendor-xyz' });
    const prodA = xyzLines.find((l) => l.productShortName.includes('Product A'));
    expect(prodA).toBeDefined();
    expect(prodA?.poNumber).toBe('PO-1001');
    expect(prodA?.orderedQuantity).toBe(100);
    expect(prodA?.confirmedDeliveredQuantity).toBe(35);
    expect(prodA?.sourceRemainingQuantity).toBe(65);

    const wfA = dataStore.getWorkflowInstance(prodA!.id);
    expect(wfA?.currentStageCode).toBe('MANUFACTURING_PROCESSING');
  });

  it('Verifies Product B and Product C show independent POs and states', () => {
    const xyzLines = dataStore.getMaterialLines({ vendorId: 'vendor-xyz' });
    
    const prodB = xyzLines.find((l) => l.productShortName.includes('Product B'));
    expect(prodB?.poNumber).toBe('PO-1045');
    expect(prodB?.orderedQuantity).toBe(200);
    expect(prodB?.confirmedDeliveredQuantity).toBe(0);
    expect(prodB?.sourceRemainingQuantity).toBe(200);

    const prodC = xyzLines.find((l) => l.productShortName.includes('Product C'));
    expect(prodC?.poNumber).toBe('PO-1102');
    expect(prodC?.orderedQuantity).toBe(50);
    expect(prodC?.confirmedDeliveredQuantity).toBe(50);
    expect(prodC?.status).toBe('COMPLETED');
  });

  it('Verifies recording a delivery on Product A affects only Product A and updates dashboard metrics', () => {
    const xyzLines = dataStore.getMaterialLines({ vendorId: 'vendor-xyz' });
    const prodA = xyzLines.find((l) => l.productShortName.includes('Product A'))!;
    const prodB = xyzLines.find((l) => l.productShortName.includes('Product B'))!;

    const initialMetrics = dataStore.getDashboardMetrics();
    const initialDelivered = initialMetrics.totalDeliveredQuantity;

    // Vendor records 15 more units on Product A
    const result = dataStore.recordDeliveryTransaction({
      materialLineId: prodA.id,
      deliveredQuantity: 15,
      deliveryNoteNumber: 'DN-TEST-15',
      notes: 'Second shipment',
      actorId: 'user-xyz-rep',
    });

    expect(result.success).toBe(true);
    expect(result.line?.confirmedDeliveredQuantity).toBe(50);
    expect(result.line?.sourceRemainingQuantity).toBe(50);

    // Product B remains completely unaffected
    const refreshedProdB = dataStore.getMaterialLineById(prodB.id);
    expect(refreshedProdB?.confirmedDeliveredQuantity).toBe(0);

    // Dynamic metrics recalculation
    const updatedMetrics = dataStore.getDashboardMetrics();
    expect(updatedMetrics.totalDeliveredQuantity).toBe(initialDelivered + 15);
  });

  it('Blocks cross-vendor delivery tampering (vendor isolation)', () => {
    // Siemens line
    const siemensLine = dataStore.getMaterialLines().find((l) => l.vendorId === 'vendor-siemens')!;
    
    // Vendor XYZ attempts to deliver on Siemens line
    const attackResult = dataStore.recordDeliveryTransaction({
      materialLineId: siemensLine.id,
      deliveredQuantity: 5,
      deliveryNoteNumber: 'DN-TAMPER',
      actorId: 'user-xyz-rep', // XYZ user
    });

    expect(attackResult.success).toBe(false);
    expect(attackResult.error).toContain('Forbidden');
  });
});
