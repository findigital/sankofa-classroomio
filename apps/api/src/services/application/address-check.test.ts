import { describe, expect, it } from 'vitest';

import { scheduleProofAddressChecks } from './address-check';

describe('scheduling a proof-of-address check', () => {
  it('enqueues only the proof document and leaves the photo id alone', async () => {
    const marks: Array<[string, string]> = [];
    const queued: string[] = [];

    await scheduleProofAddressChecks(
      [
        { id: 'proof-question', config: { role: 'proof_of_address' } },
        { id: 'photo-question', config: {} }
      ],
      [
        { id: 'proof-doc', questionId: 'proof-question' },
        { id: 'photo-doc', questionId: 'photo-question' }
      ],
      {
        redisConfigured: () => true,
        mark: async (documentId, status) => {
          marks.push([documentId, status]);
        },
        enqueue: async (documentId) => {
          queued.push(documentId);
        }
      }
    );

    expect(marks).toEqual([['proof-doc', 'checking']]);
    expect(queued).toEqual(['proof-doc']);
  });

  it('stores unavailable when the queue is down and does not throw', async () => {
    const marks: Array<[string, string]> = [];

    await expect(
      scheduleProofAddressChecks(
        [{ id: 'proof-question', config: { role: 'proof_of_address' } }],
        [{ id: 'proof-doc', questionId: 'proof-question' }],
        {
          redisConfigured: () => true,
          mark: async (documentId, status) => {
            marks.push([documentId, status]);
          },
          enqueue: async () => {
            throw new Error('redis down');
          }
        }
      )
    ).resolves.toBeUndefined();

    expect(marks).toEqual([
      ['proof-doc', 'checking'],
      ['proof-doc', 'unavailable']
    ]);
  });

  it('stores unavailable without enqueueing when redis is not configured', async () => {
    const marks: Array<[string, string]> = [];
    let queued = 0;

    await scheduleProofAddressChecks(
      [{ id: 'proof-question', config: { role: 'proof_of_address' } }],
      [{ id: 'proof-doc', questionId: 'proof-question' }],
      {
        redisConfigured: () => false,
        mark: async (documentId, status) => {
          marks.push([documentId, status]);
        },
        enqueue: async () => {
          queued += 1;
        }
      }
    );

    expect(marks).toEqual([['proof-doc', 'unavailable']]);
    expect(queued).toBe(0);
  });
});
