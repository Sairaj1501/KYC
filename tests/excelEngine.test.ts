import { describe, it, expect } from 'vitest';
import {
  buildMaterialLineKey,
  normalizeColumnHeader,
  evaluateImportRows,
} from '../src/domain/excelEngine';
import { ExcelImportRow, MaterialLine, Vendor } from '../src/domain/types';

describe('Excel Import, Matching & Conflict Engine', () => {
  const dummyVendors: Vendor[] = [
    {
      id: 'vendor-xyz',
      code: 'VEND-XYZ',
      name: 'Vendor XYZ Industrial',
      email: 'contact@vendorxyz.com',
      phone: '+41 43 317 71 11',
      location: 'Zurich, Switzerland',
      status: 'ACTIVE',
      primaryContact: 'Marcus Weber',
      rating: 4.8,
    },
  ];

  const existingLines: MaterialLine[] = [
    {
      id: 'line-prod-a',
      poId: 'po-1001',
      poNumber: 'PO-1001',
      vendorId: 'vendor-xyz',
      vendorName: 'Vendor XYZ Industrial',
      itemNumber: '00010',
      materialNumber: '3HAC020536-001',
      productShortName: 'Product A - Robotic Drive Unit',
      documentDate: '2026-09-01',
      orderedQuantity: 100,
      sourceRemainingQuantity: 65,
      confirmedDeliveredQuantity: 35,
      uom: 'EA',
      targetDeliveryDate: '2026-11-15',
      status: 'DELIVERED_PARTIAL',
      workflowInstanceId: 'wf-prod-a',
      currentMilestone: 'Manufacturing & Processing',
      hasOpenConcern: false,
      createdAt: '2026-09-01T08:00:00Z',
      updatedAt: '2026-09-10T12:00:00Z',
    },
  ];

  it('generates consistent composite natural keys', () => {
    const key = buildMaterialLineKey('PO-1001', '10', '3HAC020536-001');
    expect(key).toBe('PO-1001#00010#3HAC020536-001');
  });

  it('normalizes diverse header formats', () => {
    expect(normalizeColumnHeader('PO No.')).toBe('poNumber');
    expect(normalizeColumnHeader('Still to be Delivered (Qty)')).toBe('sourceRemainingQty');
    expect(normalizeColumnHeader('Short Name of Product')).toBe('shortName');
    expect(normalizeColumnHeader('Order Qty')).toBe('orderQty');
  });

  it('detects identical re-import as UNCHANGED without duplicating lines', () => {
    const importRows: ExcelImportRow[] = [
      {
        poNumber: 'PO-1001',
        documentDate: '2026-09-01',
        item: '00010',
        material: '3HAC020536-001',
        shortName: 'Product A - Robotic Drive Unit',
        vendorName: 'Vendor XYZ Industrial',
        orderQty: 100,
        sourceRemainingQty: 65,
      },
    ];

    const comparisons = evaluateImportRows(importRows, existingLines, dummyVendors);
    expect(comparisons).toHaveLength(1);
    expect(comparisons[0].status).toBe('UNCHANGED');
    expect(comparisons[0].existingLineId).toBe('line-prod-a');
  });

  it('detects CONFLICT when imported spreadsheet contradicts newer application deliveries', () => {
    // Application already has 35 units confirmed delivered out of 100. Max valid remaining is 65.
    // If incoming older spreadsheet claims 90 still to be delivered:
    const conflictingRows: ExcelImportRow[] = [
      {
        poNumber: 'PO-1001',
        documentDate: '2026-09-01',
        item: '00010',
        material: '3HAC020536-001',
        shortName: 'Product A - Robotic Drive Unit',
        vendorName: 'Vendor XYZ Industrial',
        orderQty: 100,
        sourceRemainingQty: 90, // CONFLICT! App already confirmed 35 delivered!
      },
    ];

    const comparisons = evaluateImportRows(conflictingRows, existingLines, dummyVendors);
    expect(comparisons).toHaveLength(1);
    expect(comparisons[0].status).toBe('CONFLICT');
    expect(comparisons[0].validationError).toContain('Conflict: External sheet reports remaining qty of 90');
  });

  it('identifies NEW lines to be imported', () => {
    const newRows: ExcelImportRow[] = [
      {
        poNumber: 'PO-1045',
        documentDate: '2026-09-15',
        item: '00020',
        material: '3HAC028357-001',
        shortName: 'Product B - Harmonic Gearbox Assembly',
        vendorName: 'Vendor XYZ Industrial',
        orderQty: 200,
        sourceRemainingQty: 200,
      },
    ];

    const comparisons = evaluateImportRows(newRows, existingLines, dummyVendors);
    expect(comparisons).toHaveLength(1);
    expect(comparisons[0].status).toBe('NEW');
    expect(comparisons[0].matchedVendorId).toBe('vendor-xyz');
  });

  it('flags internal batch duplicates', () => {
    const duplicateRows: ExcelImportRow[] = [
      {
        poNumber: 'PO-9999',
        documentDate: '2026-09-15',
        item: '00010',
        material: 'MAT-999',
        shortName: 'Sensor Unit',
        vendorName: 'Vendor XYZ Industrial',
        orderQty: 50,
        sourceRemainingQty: 50,
      },
      {
        poNumber: 'PO-9999',
        documentDate: '2026-09-15',
        item: '00010',
        material: 'MAT-999', // duplicate key in same upload
        shortName: 'Sensor Unit duplicate',
        vendorName: 'Vendor XYZ Industrial',
        orderQty: 50,
        sourceRemainingQty: 50,
      },
    ];

    const comparisons = evaluateImportRows(duplicateRows, existingLines, dummyVendors);
    expect(comparisons).toHaveLength(2);
    expect(comparisons[0].status).toBe('NEW');
    expect(comparisons[1].status).toBe('CONFLICT');
    expect(comparisons[1].validationError).toContain('Duplicate entry detected in uploaded file');
  });
});
