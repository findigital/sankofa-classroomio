import { describe, expect, it } from 'vitest';

import {
  applicationDocumentRetentionCutoff,
  applicationDocumentRetentionDays,
  retainApplicationDocuments
} from '../src/functions/application-retention';

describe('application document retention', () => {
  it('defaults to 90 days and ignores invalid values', () => {
    expect(applicationDocumentRetentionDays(undefined)).toBe(90);
    expect(applicationDocumentRetentionDays('0')).toBe(90);
    expect(applicationDocumentRetentionDays('30')).toBe(30);
  });

  it('places the cutoff that many days before now', () => {
    const now = new Date('2027-04-19T04:00:00.000Z');
    const cutoff = applicationDocumentRetentionCutoff(now, 90);

    expect(cutoff.toISOString()).toBe('2027-01-19T04:00:00.000Z');
  });

  it('deletes the row when storage is already gone and leaves a failed object for the next run', async () => {
    const deletedRows: string[] = [];
    const result = await retainApplicationDocuments(
      [
        { id: 'gone', storageKey: 'a' },
        { id: 'kept', storageKey: 'b' },
        { id: 'removed', storageKey: 'c' }
      ],
      {
        deleteObject: async (storageKey) => {
          if (storageKey === 'a') return 'missing';
          if (storageKey === 'b') return 'failed';

          return 'deleted';
        },
        deleteRow: async (id) => {
          deletedRows.push(id);
        }
      }
    );

    expect(result).toEqual({ deleted: 2, failed: 1 });
    expect(deletedRows).toEqual(['gone', 'removed']);
  });

  it('deletes the document row, which removes the address check stored on that row', async () => {
    const deletedRows: string[] = [];
    await retainApplicationDocuments(
      [
        {
          id: 'doc-1',
          storageKey: 'proof.pdf',
          addressCheckStatus: 'match',
          extractedAddress: '4800 Nannie Helen Burroughs Avenue NE'
        }
      ],
      {
        deleteObject: async () => 'deleted',
        deleteRow: async (id) => {
          deletedRows.push(id);
        }
      }
    );

    expect(deletedRows).toEqual(['doc-1']);
  });
});
