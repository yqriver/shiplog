import { describe, expect, it } from 'vitest';
import { parseShipmentCsv, type Carrier } from '@/lib/csv';
import { ValidationError } from '@/lib/errors';

describe('parseShipmentCsv', () => {
  it('parses valid rows', () => {
    const csv = `tracking_number,carrier,order_reference
ABC123456789,4PX,ORDER-1
XYZ987654321,Yanwen,ORDER-2`;

    const result = parseShipmentCsv(csv);

    expect(result.valid).toHaveLength(2);
    expect(result.valid[0]).toEqual({
      trackingNumber: 'ABC123456789',
      carrier: '4PX' as Carrier,
      orderReference: 'ORDER-1',
    });
    expect(result.invalid).toHaveLength(0);
  });

  it('returns invalid rows without throwing', () => {
    const csv = `tracking_number,carrier
BAD,Yanwen
GOOD123456,unknown`;

    const result = parseShipmentCsv(csv);

    expect(result.valid).toHaveLength(0);
    expect(result.invalid).toHaveLength(2);
    expect(result.invalid[0].reason).toContain('tracking_number');
    expect(result.invalid[1].reason).toContain('carrier');
  });

  it('throws on empty CSV', () => {
    expect(() => parseShipmentCsv('')).toThrow(ValidationError);
  });

  it('throws when required columns are missing', () => {
    expect(() => parseShipmentCsv('foo,bar\n1,2')).toThrow(ValidationError);
  });

  it('tolerates missing optional order_reference', () => {
    const csv = `tracking_number,carrier
ABC123456789,4PX`;

    const result = parseShipmentCsv(csv);

    expect(result.valid[0].orderReference).toBeUndefined();
  });
});
