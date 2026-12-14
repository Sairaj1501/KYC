/**
 * Excel Parsing, Normalization, Matching & Conflict Engine
 * Industrial Vendor & Material Journey Management System
 */

import { ExcelImportRow, ImportRowComparison, ImportRowStatus, MaterialLine, Vendor } from './types';
import { roundQty } from './quantityEngine';

/**
 * Authoritative composite key generator.
 * PO Number + Item Number + Material Number.
 */
export function buildMaterialLineKey(poNumber: string, itemNumber: string, materialNumber: string): string {
  const cleanPo = (poNumber || '').trim().toUpperCase();
  const cleanItem = (itemNumber || '').trim().padStart(5, '0');
  const cleanMat = (materialNumber || '').trim().toUpperCase();
  return `${cleanPo}#${cleanItem}#${cleanMat}`;
}

/**
 * Normalizes an arbitrary Excel header string into a canonical field name.
 * Canonical columns:
 * 1. PO No. -> poNumber
 * 2. Document Date -> documentDate
 * 3. Item -> item
 * 4. Material -> material
 * 5. Short Name of Product -> shortName
 * 6. Vendor Name -> vendorName
 * 7. Order Qty -> orderQty
 * 8. Still to be Delivered (Qty) -> sourceRemainingQty
 */
export function normalizeColumnHeader(header: string): string {
  const cleaned = (header || '').toString().trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  
  if (
    cleaned.includes('pono') ||
    cleaned.includes('ponumber') ||
    cleaned.includes('purchaseorder') ||
    cleaned.includes('purchasingdocument') ||
    cleaned === 'po' ||
    cleaned === 'ebeln'
  ) {
    return 'poNumber';
  }
  if (
    cleaned.includes('documentdate') ||
    cleaned.includes('podate') ||
    cleaned.includes('orderdate') ||
    cleaned === 'date' ||
    cleaned === 'bedat'
  ) {
    return 'documentDate';
  }
  if (
    cleaned === 'item' ||
    cleaned.includes('itemno') ||
    cleaned.includes('itemnumber') ||
    cleaned.includes('linenumber') ||
    cleaned.includes('lineitem') ||
    cleaned === 'ebelp'
  ) {
    return 'item';
  }
  if (
    cleaned.includes('shortname') ||
    cleaned.includes('productname') ||
    cleaned.includes('description') ||
    cleaned.includes('materialdescription') ||
    cleaned === 'txz01'
  ) {
    return 'shortName';
  }
  if (
    cleaned.includes('material') ||
    cleaned.includes('partnumber') ||
    cleaned.includes('partno') ||
    cleaned.includes('itemcode') ||
    cleaned === 'matnr'
  ) {
    return 'material';
  }
  if (
    cleaned.includes('vendor') ||
    cleaned.includes('supplier') ||
    cleaned === 'lifnr' ||
    cleaned === 'name1'
  ) {
    return 'vendorName';
  }
  if (
    cleaned.includes('orderqty') ||
    cleaned.includes('orderedqty') ||
    cleaned.includes('orderquantity') ||
    cleaned.includes('orderedquantity') ||
    cleaned === 'qty' ||
    cleaned === 'quantity' ||
    cleaned === 'menge'
  ) {
    return 'orderQty';
  }
  if (
    cleaned.includes('stilltobedelivered') ||
    cleaned.includes('remainingqty') ||
    cleaned.includes('remainingquantity') ||
    cleaned.includes('balanceqty') ||
    cleaned.includes('openqty') ||
    cleaned.includes('openquantity')
  ) {
    return 'sourceRemainingQty';
  }

  return header;
}

/**
 * Evaluates and compares incoming rows against current material lines and registered vendors.
 */
export function evaluateImportRows(
  rows: ExcelImportRow[],
  existingLines: MaterialLine[],
  registeredVendors: Vendor[]
): ImportRowComparison[] {
  const lineMap = new Map<string, MaterialLine>();
  for (const line of existingLines) {
    const key = buildMaterialLineKey(line.poNumber, line.itemNumber, line.materialNumber);
    lineMap.set(key, line);
  }

  const vendorMap = new Map<string, Vendor>();
  for (const v of registeredVendors) {
    vendorMap.set(v.name.trim().toLowerCase(), v);
    vendorMap.set(v.code.trim().toLowerCase(), v);
  }

  const seenKeysInBatch = new Set<string>();
  const comparisons: ImportRowComparison[] = [];

  rows.forEach((row, index) => {
    const rowNum = index + 1;

    // Validate essential keys
    if (!row.poNumber || !row.item || !row.material) {
      comparisons.push({
        rowNumber: rowNum,
        input: row,
        status: 'INVALID',
        validationError: 'Missing mandatory identifiers (PO No, Item Number, or Material Number).',
      });
      return;
    }

    if (typeof row.orderQty !== 'number' || isNaN(row.orderQty) || row.orderQty <= 0) {
      comparisons.push({
        rowNumber: rowNum,
        input: row,
        status: 'INVALID',
        validationError: `Invalid Order Quantity: ${row.orderQty}. Must be a positive number.`,
      });
      return;
    }

    if (typeof row.sourceRemainingQty !== 'number' || isNaN(row.sourceRemainingQty) || row.sourceRemainingQty < 0) {
      comparisons.push({
        rowNumber: rowNum,
        input: row,
        status: 'INVALID',
        validationError: `Invalid Remaining Quantity: ${row.sourceRemainingQty}. Must be non-negative.`,
      });
      return;
    }

    if (row.sourceRemainingQty > row.orderQty) {
      comparisons.push({
        rowNumber: rowNum,
        input: row,
        status: 'INVALID',
        validationError: `Remaining Quantity (${row.sourceRemainingQty}) cannot exceed Order Quantity (${row.orderQty}).`,
      });
      return;
    }

    const key = buildMaterialLineKey(row.poNumber, row.item, row.material);

    // Detect duplicates inside the same file batch
    if (seenKeysInBatch.has(key)) {
      comparisons.push({
        rowNumber: rowNum,
        input: row,
        status: 'CONFLICT',
        validationError: `Duplicate entry detected in uploaded file for key ${key}. Each PO Line + Material must be unique.`,
      });
      return;
    }
    seenKeysInBatch.add(key);

    // Match vendor
    const normalizedVendorName = (row.vendorName || '').trim().toLowerCase();
    let matchedVendor = vendorMap.get(normalizedVendorName);
    if (!matchedVendor && normalizedVendorName.length >= 3) {
      matchedVendor = registeredVendors.find(
        (v) =>
          v.name.toLowerCase().includes(normalizedVendorName) ||
          normalizedVendorName.includes(v.name.toLowerCase()) ||
          v.code.toLowerCase() === normalizedVendorName
      );
    }

    const existing = lineMap.get(key);

    if (!existing) {
      // New line
      comparisons.push({
        rowNumber: rowNum,
        input: row,
        status: 'NEW',
        matchedVendorId: matchedVendor?.id,
        changesSummary: matchedVendor 
          ? `New line to be created and assigned to vendor ${matchedVendor.name}.`
          : `New line created. Vendor "${row.vendorName}" is unassigned or pending registration.`,
      });
      return;
    }

    // Line already exists: compare values
    const existingDelivered = roundQty(existing.confirmedDeliveredQuantity);
    const existingOrdered = roundQty(existing.orderedQuantity);
    const incomingOrdered = roundQty(row.orderQty);
    const incomingRemaining = roundQty(row.sourceRemainingQty);

    // Conflict Check 1: Order quantity cannot be reduced below verified confirmed deliveries
    if (existingDelivered > 0 && incomingOrdered < existingDelivered) {
      comparisons.push({
        rowNumber: rowNum,
        input: row,
        status: 'CONFLICT',
        existingLineId: existing.id,
        matchedVendorId: matchedVendor?.id,
        validationError: `Conflict: Incoming Order Quantity (${incomingOrdered}) cannot be reduced below verified confirmed deliveries (${existingDelivered}).`,
      });
      return;
    }

    // Conflict Check 2: If the imported remaining quantity would contradict verified deliveries in the app
    // e.g., if app already confirmed 50 units delivered out of 100, but imported spreadsheet says 90 remaining
    const maxPossibleRemaining = roundQty(incomingOrdered - existingDelivered);
    if (existingDelivered > 0 && incomingRemaining > maxPossibleRemaining) {
      comparisons.push({
        rowNumber: rowNum,
        input: row,
        status: 'CONFLICT',
        existingLineId: existing.id,
        matchedVendorId: matchedVendor?.id,
        validationError: `Conflict: External sheet reports remaining qty of ${incomingRemaining}, but application has already confirmed ${existingDelivered} delivered out of ${incomingOrdered} (expected remaining <= ${maxPossibleRemaining}). Silently accepting this would rollback confirmed delivery records.`,
      });
      return;
    }

    // Unchanged Check
    const vendorMatches =
      existing.vendorName.trim().toLowerCase() === normalizedVendorName ||
      (matchedVendor && matchedVendor.id === existing.vendorId);

    const cleanIncomingShortName = (row.shortName || '').trim();
    const cleanExistingShortName = (existing.productShortName || '').trim();
    const nameMatches = !cleanIncomingShortName || cleanExistingShortName === cleanIncomingShortName;

    const isUnchanged = 
      existingOrdered === incomingOrdered &&
      roundQty(existing.sourceRemainingQuantity) === incomingRemaining &&
      vendorMatches &&
      nameMatches;

    if (isUnchanged) {
      comparisons.push({
        rowNumber: rowNum,
        input: row,
        status: 'UNCHANGED',
        existingLineId: existing.id,
        matchedVendorId: existing.vendorId,
        changesSummary: 'Record matches existing database state exactly.',
      });
      return;
    }

    // Changed Check
    const changes: string[] = [];
    if (existingOrdered !== incomingOrdered) {
      changes.push(`Ordered Qty: ${existingOrdered} -> ${incomingOrdered}`);
    }
    if (roundQty(existing.sourceRemainingQuantity) !== incomingRemaining) {
      changes.push(`Source Remaining Qty: ${roundQty(existing.sourceRemainingQuantity)} -> ${incomingRemaining}`);
    }
    if (existing.vendorName.trim().toLowerCase() !== normalizedVendorName) {
      changes.push(`Vendor: "${existing.vendorName}" -> "${row.vendorName}"`);
    }
    if (cleanIncomingShortName && cleanExistingShortName !== cleanIncomingShortName) {
      changes.push(`Product Name: "${cleanExistingShortName}" -> "${cleanIncomingShortName}"`);
    }

    comparisons.push({
      rowNumber: rowNum,
      input: row,
      status: 'CHANGED',
      existingLineId: existing.id,
      matchedVendorId: matchedVendor?.id || existing.vendorId,
      changesSummary: changes.join('; '),
    });
  });

  return comparisons;
}

/**
 * Parses numeric quantities from arbitrary inputs (handles strings with commas, decimals, etc.)
 */
export function parseNumericQuantity(val: unknown): number {
  if (typeof val === 'number') {
    return isNaN(val) ? 0 : val;
  }
  if (!val) return 0;
  const str = String(val).replace(/,/g, '').trim();
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

/**
 * Parses document dates from Excel serials, ISO strings, or standard date formats
 */
export function parseDocumentDate(val: unknown): string {
  if (!val) return new Date().toISOString().split('T')[0];
  if (val instanceof Date) {
    return !isNaN(val.getTime()) ? val.toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
  }
  if (typeof val === 'number') {
    // Excel serial date representation
    if (val > 10000 && val < 100000) {
      const date = new Date(Math.round((val - 25569) * 86400 * 1000));
      if (!isNaN(date.getTime())) {
        return date.toISOString().split('T')[0];
      }
    }
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.substring(0, 10);
  }
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }
  return str;
}

