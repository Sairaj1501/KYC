import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { evaluateImportRows, normalizeColumnHeader, parseNumericQuantity, parseDocumentDate } from '@/domain/excelEngine';
import { ExcelImportRow } from '@/domain/types';
import * as XLSX from 'xlsx';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let parsedRows: ExcelImportRow[] = [];
    let fileName = 'Uploaded_Spreadsheet.xlsx';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      if (!file) {
        return jsonError('No spreadsheet file provided.', 400);
      }
      fileName = file.name;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const rawJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '' });

      parsedRows = rawJson.map((row) => {
        const normalized: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(row)) {
          const normKey = normalizeColumnHeader(key);
          normalized[normKey] = val;
        }

        return {
          poNumber: String(normalized.poNumber || '').trim(),
          documentDate: parseDocumentDate(normalized.documentDate),
          item: String(normalized.item || '').trim(),
          material: String(normalized.material || '').trim(),
          shortName: String(normalized.shortName || '').trim(),
          vendorName: String(normalized.vendorName || '').trim(),
          orderQty: parseNumericQuantity(normalized.orderQty),
          sourceRemainingQty: parseNumericQuantity(normalized.sourceRemainingQty),
        };
      });
    } else {
      const body = await request.json();
      const rawRows: Record<string, unknown>[] = body.rows || [];
      if (body.fileName) fileName = body.fileName;

      parsedRows = rawRows.map((row) => {
        const normalized: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(row)) {
          const normKey = normalizeColumnHeader(key);
          normalized[normKey] = val;
        }

        return {
          poNumber: String(normalized.poNumber || '').trim(),
          documentDate: parseDocumentDate(normalized.documentDate),
          item: String(normalized.item || '').trim(),
          material: String(normalized.material || '').trim(),
          shortName: String(normalized.shortName || '').trim(),
          vendorName: String(normalized.vendorName || '').trim(),
          orderQty: parseNumericQuantity(normalized.orderQty),
          sourceRemainingQty: parseNumericQuantity(normalized.sourceRemainingQty),
        };
      });
    }

    if (parsedRows.length === 0) {
      return jsonError('Spreadsheet contains no valid data rows.', 400);
    }

    const comparisons = evaluateImportRows(
      parsedRows,
      dataStore.getMaterialLines(),
      dataStore.getVendors()
    );

    const counts = {
      total: comparisons.length,
      new: comparisons.filter((c) => c.status === 'NEW').length,
      changed: comparisons.filter((c) => c.status === 'CHANGED').length,
      unchanged: comparisons.filter((c) => c.status === 'UNCHANGED').length,
      conflict: comparisons.filter((c) => c.status === 'CONFLICT').length,
      invalid: comparisons.filter((c) => c.status === 'INVALID').length,
    };

    return jsonSuccess({
      fileName,
      counts,
      comparisons,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error parsing Excel spreadsheet.';
    return jsonError(message, 500);
  }
}
