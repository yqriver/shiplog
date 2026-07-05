import { ValidationError } from '@/lib/errors';

export type Carrier = '4PX' | 'Yanwen' | 'Cainiao';

export interface ParsedShipmentRow {
  trackingNumber: string;
  carrier: Carrier;
  orderReference?: string;
}

export interface CsvValidationResult {
  valid: ParsedShipmentRow[];
  invalid: { row: number; raw: string[]; reason: string }[];
}

const SUPPORTED_CARRIERS: Carrier[] = ['4PX', 'Yanwen', 'Cainiao'];

function normalizeCarrier(input: string): Carrier | null {
  const normalized = input.trim().toLowerCase();
  for (const carrier of SUPPORTED_CARRIERS) {
    if (carrier.toLowerCase() === normalized) return carrier;
  }
  return null;
}

function isTrackingNumber(value: string): boolean {
  return value.trim().length >= 8 && /^[A-Za-z0-9]+$/.test(value.trim());
}

/**
 * Parse a CSV string of tracking numbers.
 *
 * Expected columns: tracking_number, carrier, [order_reference]
 * Header row is required.
 */
export function parseShipmentCsv(csv: string): CsvValidationResult {
  const lines = csv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    throw new ValidationError('CSV is empty');
  }

  const header = lines[0].split(',').map((cell) => cell.trim().toLowerCase());
  const trackingIdx = header.indexOf('tracking_number');
  const carrierIdx = header.indexOf('carrier');
  const orderIdx = header.indexOf('order_reference');

  if (trackingIdx === -1 || carrierIdx === -1) {
    throw new ValidationError(
      'CSV header must include tracking_number and carrier columns',
    );
  }

  const valid: ParsedShipmentRow[] = [];
  const invalid: CsvValidationResult['invalid'] = [];

  for (let i = 1; i < lines.length; i++) {
    const row = lines[i].split(',').map((cell) => cell.trim());
    const trackingNumber = row[trackingIdx];
    const carrierInput = row[carrierIdx];
    const orderReference = orderIdx >= 0 ? row[orderIdx] : undefined;

    const carrier = normalizeCarrier(carrierInput);
    const errors: string[] = [];

    if (!isTrackingNumber(trackingNumber)) {
      errors.push('tracking_number must be alphanumeric and at least 8 characters');
    }

    if (!carrier) {
      errors.push(`carrier must be one of ${SUPPORTED_CARRIERS.join(', ')}`);
    }

    if (errors.length > 0) {
      invalid.push({ row: i + 1, raw: row, reason: errors.join('; ') });
      continue;
    }

    // Type assertion is safe because we validated above.
    valid.push({
      trackingNumber: trackingNumber.trim(),
      carrier: carrier as Carrier,
      orderReference: orderReference || undefined,
    });
  }

  return { valid, invalid };
}
