import { describe, it, expect, beforeEach } from 'vitest';
import {
  buildMaterialLineKey,
  normalizeColumnHeader,
  evaluateImportRows,
  parseNumericQuantity,
  parseDocumentDate,
} from '../src/domain/excelEngine';
import { ExcelImportRow, MaterialLine, Vendor, ImportRowComparison } from '../src/domain/types';
import { dataStore } from '../src/data/mockStore';

describe('End-to-End Orders Module & Excel Import Engine', () => {
  beforeEach(() => {
    dataStore.reset();
  });

  describe('1. Canonical 8-Header Normalization & Aliases', () => {
    it('normalizes the exact 8 canonical column headers correctly', () => {
      expect(normalizeColumnHeader('PO No.')).toBe('poNumber');
      expect(normalizeColumnHeader('Document Date')).toBe('documentDate');
      expect(normalizeColumnHeader('Item')).toBe('item');
      expect(normalizeColumnHeader('Material')).toBe('material');
      expect(normalizeColumnHeader('Short Name of Product')).toBe('shortName');
      expect(normalizeColumnHeader('Vendor Name')).toBe('vendorName');
      expect(normalizeColumnHeader('Order Qty')).toBe('orderQty');
      expect(normalizeColumnHeader('Still to be Delivered (Qty)')).toBe('sourceRemainingQty');
    });

    it('normalizes common SAP, ERP, and case variations', () => {
      // PO variations
      expect(normalizeColumnHeader('po number')).toBe('poNumber');
      expect(normalizeColumnHeader('Purchase Order')).toBe('poNumber');
      expect(normalizeColumnHeader('Purchasing Document')).toBe('poNumber');
      expect(normalizeColumnHeader('PO#')).toBe('poNumber');
      expect(normalizeColumnHeader('EBELN')).toBe('poNumber');

      // Date variations
      expect(normalizeColumnHeader('PO Date')).toBe('documentDate');
      expect(normalizeColumnHeader('Order Date')).toBe('documentDate');
      expect(normalizeColumnHeader('BEDAT')).toBe('documentDate');

      // Item variations
      expect(normalizeColumnHeader('Item Number')).toBe('item');
      expect(normalizeColumnHeader('Line Number')).toBe('item');
      expect(normalizeColumnHeader('EBELP')).toBe('item');

      // Material variations
      expect(normalizeColumnHeader('Part Number')).toBe('material');
      expect(normalizeColumnHeader('Item Code')).toBe('material');
      expect(normalizeColumnHeader('MATNR')).toBe('material');

      // Product Short Name variations
      expect(normalizeColumnHeader('Material Description')).toBe('shortName');
      expect(normalizeColumnHeader('Product Name')).toBe('shortName');
      expect(normalizeColumnHeader('TXZ01')).toBe('shortName');

      // Vendor variations
      expect(normalizeColumnHeader('Supplier')).toBe('vendorName');
      expect(normalizeColumnHeader('Supplier Name')).toBe('vendorName');
      expect(normalizeColumnHeader('LIFNR')).toBe('vendorName');

      // Quantities
      expect(normalizeColumnHeader('Ordered Qty')).toBe('orderQty');
      expect(normalizeColumnHeader('Order Quantity')).toBe('orderQty');
      expect(normalizeColumnHeader('MENGE')).toBe('orderQty');
      expect(normalizeColumnHeader('Remaining Qty')).toBe('sourceRemainingQty');
      expect(normalizeColumnHeader('Open Quantity')).toBe('sourceRemainingQty');
    });
  });

  describe('2. Composite Natural Key Generation & Batch Duplicate Detection', () => {
    it('generates consistent canonical composite keys (PO Number + Item Number + Material Number)', () => {
      const key1 = buildMaterialLineKey('po-1001', '10', '3hac020536-001');
      const key2 = buildMaterialLineKey('PO-1001 ', ' 00010 ', ' 3HAC020536-001 ');
      expect(key1).toBe('PO-1001#00010#3HAC020536-001');
      expect(key1).toBe(key2);
    });

    it('detects and flags duplicate entries within the same uploaded file batch', () => {
      const existingLines = dataStore.getMaterialLines();
      const vendors = dataStore.getVendors();

      const batchWithDuplicates: ExcelImportRow[] = [
        {
          poNumber: 'PO-NEW-99',
          documentDate: '2026-10-15',
          item: '00010',
          material: 'MAT-UNIQUE-1',
          shortName: 'Precision Planetary Gear',
          vendorName: 'Nordic Steels Oy',
          orderQty: 50,
          sourceRemainingQty: 50,
        },
        {
          poNumber: 'PO-NEW-99',
          documentDate: '2026-10-15',
          item: '00010',
          material: 'MAT-UNIQUE-1', // Duplicate composite key in same batch!
          shortName: 'Duplicate Row Planetary Gear',
          vendorName: 'Nordic Steels Oy',
          orderQty: 50,
          sourceRemainingQty: 50,
        },
      ];

      const comparisons = evaluateImportRows(batchWithDuplicates, existingLines, vendors);
      expect(comparisons).toHaveLength(2);
      expect(comparisons[0].status).toBe('NEW');
      expect(comparisons[1].status).toBe('CONFLICT');
      expect(comparisons[1].validationError).toContain('Duplicate entry detected in uploaded file');
    });
  });

  describe('3. Non-Destructive Re-Import of Same File (Zero Duplication)', () => {
    it('evaluates exact re-import of existing lines as 100% UNCHANGED', () => {
      const existingLines = dataStore.getMaterialLines();
      const vendors = dataStore.getVendors();

      // Take first 3 lines directly from database state
      const reimportRows: ExcelImportRow[] = existingLines.slice(0, 3).map((l) => ({
        poNumber: l.poNumber,
        documentDate: l.documentDate,
        item: l.itemNumber,
        material: l.materialNumber,
        shortName: l.productShortName,
        vendorName: l.vendorName,
        orderQty: l.orderedQuantity,
        sourceRemainingQty: l.sourceRemainingQuantity,
      }));

      const comparisons = evaluateImportRows(reimportRows, existingLines, vendors);
      expect(comparisons).toHaveLength(3);
      expect(comparisons.every((c) => c.status === 'UNCHANGED')).toBe(true);
      expect(comparisons[0].existingLineId).toBe(existingLines[0].id);
    });

    it('applying an UNCHANGED batch creates 0 new lines, 0 duplicate assignments, and does not alter deliveries', () => {
      const lineCountBefore = dataStore.getMaterialLines().length;
      const assignCountBefore = dataStore.getVendorLineAssignments().length;
      const existingLines = dataStore.getMaterialLines();
      const vendors = dataStore.getVendors();

      const sample = existingLines[0];
      const deliveredBefore = sample.confirmedDeliveredQuantity;

      const identicalRow: ExcelImportRow = {
        poNumber: sample.poNumber,
        documentDate: sample.documentDate,
        item: sample.itemNumber,
        material: sample.materialNumber,
        shortName: sample.productShortName,
        vendorName: sample.vendorName,
        orderQty: sample.orderedQuantity,
        sourceRemainingQty: sample.sourceRemainingQuantity,
      };

      const comparisons = evaluateImportRows([identicalRow], existingLines, vendors);
      const batch = dataStore.applyImportBatch(comparisons, 'Reimport_Test.xlsx', 'user-abb-ops');

      expect(batch.unchangedCount).toBe(1);
      expect(batch.newCount).toBe(0);
      expect(batch.changedCount).toBe(0);
      expect(batch.appliedCount).toBe(0);

      // Verify line counts and assignment counts are unchanged
      expect(dataStore.getMaterialLines().length).toBe(lineCountBefore);
      expect(dataStore.getVendorLineAssignments().length).toBe(assignCountBefore);

      // Verify delivery quantity is not touched
      const sampleAfter = dataStore.getMaterialLineById(sample.id);
      expect(sampleAfter?.confirmedDeliveredQuantity).toBe(deliveredBefore);
    });
  });

  describe('4. Conflict Safeguard: Blocks Stale Overwrites of App Deliveries', () => {
    it('flags CONFLICT when external spreadsheet reports remaining quantity contradicting verified deliveries', () => {
      const existingLines = dataStore.getMaterialLines();
      const vendors = dataStore.getVendors();

      // Find a line with verified deliveries
      const partialLine = existingLines.find((l) => l.confirmedDeliveredQuantity > 0)!;
      expect(partialLine).toBeDefined();

      // External sheet claims remaining qty is higher than (ordered - delivered)
      // e.g. Ordered = 100, Delivered = 35. Max possible remaining is 65.
      // If external sheet claims remaining is 90:
      const conflictingRemaining = partialLine.orderedQuantity - partialLine.confirmedDeliveredQuantity + 25;

      const conflictingRow: ExcelImportRow[] = [
        {
          poNumber: partialLine.poNumber,
          documentDate: partialLine.documentDate,
          item: partialLine.itemNumber,
          material: partialLine.materialNumber,
          shortName: partialLine.productShortName,
          vendorName: partialLine.vendorName,
          orderQty: partialLine.orderedQuantity,
          sourceRemainingQty: conflictingRemaining,
        },
      ];

      const comparisons = evaluateImportRows(conflictingRow, existingLines, vendors);
      expect(comparisons).toHaveLength(1);
      expect(comparisons[0].status).toBe('CONFLICT');
      expect(comparisons[0].validationError).toContain('Conflict: External sheet reports remaining qty of');
      expect(comparisons[0].validationError).toContain('Silently accepting this would rollback confirmed delivery records');

      // Applying the batch must NOT mutate the line
      const batch = dataStore.applyImportBatch(comparisons, 'Stale_Conflict.xlsx', 'user-abb-ops');
      expect(batch.conflictCount).toBe(1);
      expect(batch.appliedCount).toBe(0);

      const lineAfter = dataStore.getMaterialLineById(partialLine.id);
      expect(lineAfter?.confirmedDeliveredQuantity).toBe(partialLine.confirmedDeliveredQuantity);
      expect(lineAfter?.sourceRemainingQuantity).toBe(partialLine.sourceRemainingQuantity);
    });
  });

  describe('5. Preservation of Source Remaining Qty vs Confirmed Deliveries', () => {
    it('preserves source-reported remaining quantity separately when changed without overwriting delivery transactions', () => {
      const existingLines = dataStore.getMaterialLines();
      const vendors = dataStore.getVendors();

      const line = existingLines.find((l) => l.confirmedDeliveredQuantity > 0)!;
      const initialDelivered = line.confirmedDeliveredQuantity;

      // Legitimate adjustment: Ordered increases from 100 to 120, remaining from 65 to 85
      const newOrdered = line.orderedQuantity + 20;
      const newRemaining = line.sourceRemainingQuantity + 20;

      const validUpdateRow: ExcelImportRow[] = [
        {
          poNumber: line.poNumber,
          documentDate: line.documentDate,
          item: line.itemNumber,
          material: line.materialNumber,
          shortName: line.productShortName,
          vendorName: line.vendorName,
          orderQty: newOrdered,
          sourceRemainingQty: newRemaining,
        },
      ];

      const comparisons = evaluateImportRows(validUpdateRow, existingLines, vendors);
      expect(comparisons[0].status).toBe('CHANGED');

      const batch = dataStore.applyImportBatch(comparisons, 'Quantity_Increase.xlsx', 'user-abb-ops');
      expect(batch.changedCount).toBe(1);
      expect(batch.appliedCount).toBe(1);

      const updatedLine = dataStore.getMaterialLineById(line.id)!;
      expect(updatedLine.orderedQuantity).toBe(newOrdered);
      expect(updatedLine.sourceRemainingQuantity).toBe(newRemaining);
      // Confirmed delivered quantity must NOT have changed!
      expect(updatedLine.confirmedDeliveredQuantity).toBe(initialDelivered);
    });
  });

  describe('6. Import History & Row-Level Audits Persistence', () => {
    it('persists import batches with row-level results and chronological ordering', () => {
      const initialBatches = dataStore.getImportBatches();
      expect(initialBatches.length).toBeGreaterThan(0);

      const comparison: ImportRowComparison = {
        rowNumber: 1,
        input: {
          poNumber: 'PO-HIST-1',
          documentDate: '2026-10-15',
          item: '00010',
          material: 'MAT-HIST-01',
          shortName: 'Optical Encoder Ring',
          vendorName: 'Nordic Steels Oy',
          orderQty: 40,
          sourceRemainingQty: 40,
        },
        status: 'NEW',
        matchedVendorId: 'ven-nordic-01',
        changesSummary: 'New line created',
      };

      const appliedBatch = dataStore.applyImportBatch([comparison], 'Audit_Check.xlsx', 'user-abb-ops');
      expect(appliedBatch.id).toBeDefined();

      const batchesAfter = dataStore.getImportBatches();
      expect(batchesAfter[0].id).toBe(appliedBatch.id);
      expect(batchesAfter[0].fileName).toBe('Audit_Check.xlsx');

      const retrievedBatch = dataStore.getImportBatchById(appliedBatch.id);
      expect(retrievedBatch).toBeDefined();
      expect(retrievedBatch?.rows).toHaveLength(1);
      expect(retrievedBatch?.rows[0].status).toBe('NEW');
      expect(retrievedBatch?.rows[0].input.material).toBe('MAT-HIST-01');

      // Verify audit trail logged
      const audits = dataStore.getAuditEvents();
      const importAudit = audits.find((a) => a.entityType === 'IMPORT' && a.entityId === appliedBatch.id);
      expect(importAudit).toBeDefined();
      expect(importAudit?.action).toBe('EXCEL_BATCH_APPLIED');
    });
  });

  describe('7. Orders List & Details Persistence and Searchability', () => {
    it('retrieves purchase orders with enriched lines, vendors, and quantities', () => {
      const orders = dataStore.getPurchaseOrders();
      expect(orders.length).toBeGreaterThan(0);

      const po = orders[0];
      const lines = dataStore.getMaterialLines({ poNumber: po.poNumber });
      expect(lines.length).toBeGreaterThan(0);

      // Verify lines have the 8 canonical fields populated
      const firstLine = lines[0];
      expect(firstLine.poNumber).toBeDefined();
      expect(firstLine.documentDate).toBeDefined();
      expect(firstLine.itemNumber).toBeDefined();
      expect(firstLine.materialNumber).toBeDefined();
      expect(firstLine.productShortName).toBeDefined();
      expect(firstLine.vendorName).toBeDefined();
      expect(firstLine.orderedQuantity).toBeGreaterThan(0);
      expect(firstLine.sourceRemainingQuantity).toBeGreaterThanOrEqual(0);
    });

    it('supports deep multi-attribute search across PO #, vendor name, material #, and product description', () => {
      const allLines = dataStore.getMaterialLines();
      const allPos = dataStore.getPurchaseOrders();

      const targetLine = allLines[0];

      // 1. Search by Material Number
      const searchByMaterial = allPos.filter((p) => {
        const poLines = allLines.filter((l) => l.poId === p.id || l.poNumber === p.poNumber);
        return poLines.some((l) => l.materialNumber.toLowerCase().includes(targetLine.materialNumber.toLowerCase()));
      });
      expect(searchByMaterial.length).toBeGreaterThan(0);
      expect(searchByMaterial.some((p) => p.poNumber === targetLine.poNumber)).toBe(true);

      // 2. Search by Product Short Name keyword
      const keyword = targetLine.productShortName.split(' ')[0].toLowerCase();
      const searchByProduct = allPos.filter((p) => {
        const poLines = allLines.filter((l) => l.poId === p.id || l.poNumber === p.poNumber);
        return poLines.some((l) => l.productShortName.toLowerCase().includes(keyword));
      });
      expect(searchByProduct.length).toBeGreaterThan(0);

      // 3. Search by Vendor Name
      const vendorKeyword = targetLine.vendorName.split(' ')[0].toLowerCase();
      const searchByVendor = allPos.filter((p) => {
        const poLines = allLines.filter((l) => l.poId === p.id || l.poNumber === p.poNumber);
        return poLines.some((l) => l.vendorName.toLowerCase().includes(vendorKeyword));
      });
      expect(searchByVendor.length).toBeGreaterThan(0);
    });
  });

  describe('8. Resilient Excel Numeric & Date Normalization', () => {
    it('correctly parses numbers with comma separators, decimals, and string inputs', () => {
      expect(parseNumericQuantity(100)).toBe(100);
      expect(parseNumericQuantity('1,000')).toBe(1000);
      expect(parseNumericQuantity('2,500.50')).toBe(2500.5);
      expect(parseNumericQuantity(' 450 ')).toBe(450);
      expect(parseNumericQuantity('')).toBe(0);
      expect(parseNumericQuantity(null)).toBe(0);
      expect(parseNumericQuantity(undefined)).toBe(0);
    });

    it('correctly standardizes dates from ISO strings, Date instances, and Excel serial numbers', () => {
      expect(parseDocumentDate('2026-10-15')).toBe('2026-10-15');
      expect(parseDocumentDate('2026-10-15T14:30:00.000Z')).toBe('2026-10-15');
      expect(parseDocumentDate(new Date('2026-10-15T00:00:00Z'))).toBe('2026-10-15');
      // Excel serial date 46250 is in 2026
      const serialDate = parseDocumentDate(46250);
      expect(serialDate).toMatch(/^2026-/);
    });
  });

  describe('9. Order Quantity Reduction Below Confirmed Deliveries Conflict Safeguard', () => {
    it('flags CONFLICT when imported order quantity is less than already confirmed delivered quantity', () => {
      const existingLines = dataStore.getMaterialLines();
      const vendors = dataStore.getVendors();

      // Find a line with confirmed deliveries (e.g. 35 units delivered)
      const lineWithDeliveries = existingLines.find((l) => l.confirmedDeliveredQuantity > 0)!;
      expect(lineWithDeliveries).toBeDefined();

      const illegalReductionRow: ExcelImportRow[] = [
        {
          poNumber: lineWithDeliveries.poNumber,
          documentDate: lineWithDeliveries.documentDate,
          item: lineWithDeliveries.itemNumber,
          material: lineWithDeliveries.materialNumber,
          shortName: lineWithDeliveries.productShortName,
          vendorName: lineWithDeliveries.vendorName,
          orderQty: lineWithDeliveries.confirmedDeliveredQuantity - 5, // Less than already delivered!
          sourceRemainingQty: 0,
        },
      ];

      const comparisons = evaluateImportRows(illegalReductionRow, existingLines, vendors);
      expect(comparisons).toHaveLength(1);
      expect(comparisons[0].status).toBe('CONFLICT');
      expect(comparisons[0].validationError).toContain('cannot be reduced below verified confirmed deliveries');
    });
  });

  describe('10. Comprehensive End-to-End Orders & Import Lifecycle Verification', () => {
    it('executes full cycle: upload preview -> conflict detection -> apply batch -> verify persistence -> re-import safety', () => {
      const linesBefore = dataStore.getMaterialLines();
      const posBefore = dataStore.getPurchaseOrders();
      const vendors = dataStore.getVendors();

      // Step 1: Prepare synthetic multi-PO batch with 1 NEW line, 1 UNCHANGED line, and 1 CONFLICT line
      const sampleExisting = linesBefore.find((l) => l.confirmedDeliveredQuantity > 0)!;

      const importBatchRows: ExcelImportRow[] = [
        // 1. Valid New Line
        {
          poNumber: 'PO-TEST-8800',
          documentDate: '2026-10-16',
          item: '00010',
          material: '3HAC-NEW-VAL-01',
          shortName: 'High Precision Servo Sensor',
          vendorName: 'Vendor XYZ Industrial Components GmbH',
          orderQty: 80,
          sourceRemainingQty: 80,
        },
        // 2. Exact Unchanged Line
        {
          poNumber: sampleExisting.poNumber,
          documentDate: sampleExisting.documentDate,
          item: sampleExisting.itemNumber,
          material: sampleExisting.materialNumber,
          shortName: sampleExisting.productShortName,
          vendorName: sampleExisting.vendorName,
          orderQty: sampleExisting.orderedQuantity,
          sourceRemainingQty: sampleExisting.sourceRemainingQuantity,
        },
        // 3. Conflicting Stale Overwrite Row
        {
          poNumber: sampleExisting.poNumber,
          documentDate: sampleExisting.documentDate,
          item: sampleExisting.itemNumber,
          material: sampleExisting.materialNumber,
          shortName: sampleExisting.productShortName,
          vendorName: sampleExisting.vendorName,
          orderQty: sampleExisting.orderedQuantity,
          sourceRemainingQty: sampleExisting.orderedQuantity, // Contradicts verified deliveries
        },
      ];

      // Step 2: Evaluate preview
      const previewComparisons = evaluateImportRows(importBatchRows, linesBefore, vendors);
      expect(previewComparisons).toHaveLength(3);
      expect(previewComparisons[0].status).toBe('NEW');
      expect(previewComparisons[1].status).toBe('UNCHANGED');
      expect(previewComparisons[2].status).toBe('CONFLICT');

      // Step 3: Apply Authoritative Import
      const appliedBatch = dataStore.applyImportBatch(
        previewComparisons,
        'Lifecycle_Verification.xlsx',
        'user-abb-ops'
      );
      expect(appliedBatch.newCount).toBe(1);
      expect(appliedBatch.unchangedCount).toBe(1);
      expect(appliedBatch.conflictCount).toBe(1);
      expect(appliedBatch.appliedCount).toBe(1);

      // Step 4: Verify Purchase Orders and Lines are persistent and accurately tracked
      const newPo = dataStore.getPurchaseOrders().find((p) => p.poNumber === 'PO-TEST-8800');
      expect(newPo).toBeDefined();
      expect(newPo?.lineCount).toBe(1);

      const newLine = dataStore.getMaterialLines({ poNumber: 'PO-TEST-8800' })[0];
      expect(newLine).toBeDefined();
      expect(newLine.orderedQuantity).toBe(80);
      expect(newLine.sourceRemainingQuantity).toBe(80);
      expect(newLine.confirmedDeliveredQuantity).toBe(0);

      // Verify vendor line assignment created
      const assignments = dataStore.getVendorLineAssignments();
      const newAssignment = assignments.find((a) => a.materialLineId === newLine.id);
      expect(newAssignment).toBeDefined();
      expect(newAssignment?.status).toBe('ACTIVE');

      // Step 5: Verify existing delivered quantity was NOT altered
      const sampleAfter = dataStore.getMaterialLineById(sampleExisting.id);
      expect(sampleAfter?.confirmedDeliveredQuantity).toBe(sampleExisting.confirmedDeliveredQuantity);
      expect(sampleAfter?.sourceRemainingQuantity).toBe(sampleExisting.sourceRemainingQuantity);

      // Step 6: Verify Import History & Row-Level Results
      const retrievedBatch = dataStore.getImportBatchById(appliedBatch.id);
      expect(retrievedBatch).toBeDefined();
      expect(retrievedBatch?.rows).toHaveLength(3);
      expect(retrievedBatch?.rows[0].status).toBe('NEW');
      expect(retrievedBatch?.rows[1].status).toBe('UNCHANGED');
      expect(retrievedBatch?.rows[2].status).toBe('CONFLICT');

      // Step 7: RE-IMPORTING the exact newly applied state
      // Must be 100% UNCHANGED, zero duplicate lines, zero duplicate assignments
      const reimportNewRow: ExcelImportRow = {
        poNumber: newLine.poNumber,
        documentDate: newLine.documentDate,
        item: newLine.itemNumber,
        material: newLine.materialNumber,
        shortName: newLine.productShortName,
        vendorName: newLine.vendorName,
        orderQty: newLine.orderedQuantity,
        sourceRemainingQty: newLine.sourceRemainingQuantity,
      };

      const reimportPreview = evaluateImportRows(
        [reimportNewRow],
        dataStore.getMaterialLines(),
        dataStore.getVendors()
      );
      expect(reimportPreview).toHaveLength(1);
      expect(reimportPreview[0].status).toBe('UNCHANGED');

      const linesBeforeReimport = dataStore.getMaterialLines().length;
      const assignmentsBeforeReimport = dataStore.getVendorLineAssignments().length;

      const reimportBatch = dataStore.applyImportBatch(
        reimportPreview,
        'Reimport_Lifecycle.xlsx',
        'user-abb-ops'
      );
      expect(reimportBatch.unchangedCount).toBe(1);
      expect(reimportBatch.appliedCount).toBe(0);

      expect(dataStore.getMaterialLines().length).toBe(linesBeforeReimport);
      expect(dataStore.getVendorLineAssignments().length).toBe(assignmentsBeforeReimport);
    });
  });
});

