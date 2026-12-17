import { describe, expect, it, vi } from 'vitest';

import {
  isLastAddressCheckAttempt,
  runDocumentAddressCheck,
  type DocumentAddressCheckDeps
} from './document-address-check';

const DOCUMENT_ID = '11111111-1111-4111-8111-111111111111';
const TYPED = '4800 Nannie Helen Burroughs Ave NE, Washington, DC 20019';

function deps(overrides: Partial<DocumentAddressCheckDeps> = {}): DocumentAddressCheckDeps {
  return {
    load: vi.fn(async () => ({
      questionRole: 'proof_of_address',
      contentType: 'image/png',
      storageKey: 'org/proof.png',
      fileName: 'bill.png',
      typedAddress: TYPED
    })),
    download: vi.fn(async () => '/tmp/bill.png'),
    removeFile: vi.fn(async () => undefined),
    readText: vi.fn(async () => ({
      text: 'Avery Example\navery.example@example.com\n4800 Nannie Helen Burroughs Ave NE\nWashington DC 20019',
      source: 'ocr' as const,
      confidence: 88
    })),
    lookupWard: vi.fn(async () => ({ status: 'eligible' as const, ward: '7', message: 'Ward 7' })),
    save: vi.fn(async () => undefined),
    ...overrides
  };
}

describe('document address check job', () => {
  it('stores a match from mocked storage and a mocked ward lookup', async () => {
    const used = deps();
    const status = await runDocumentAddressCheck(DOCUMENT_ID, { lastAttempt: false }, used);

    expect(status).toBe('match');
    expect(used.download).toHaveBeenCalledWith('org/proof.png', 'bill.png');
    expect(used.removeFile).toHaveBeenCalledWith('/tmp/bill.png');
    expect(used.lookupWard).toHaveBeenCalledWith('4800 Nannie Helen Burroughs Avenue NE, Washington, DC');
    expect(used.save).toHaveBeenCalledWith(
      DOCUMENT_ID,
      expect.objectContaining({
        addressCheckStatus: 'match',
        extractedAddress: '4800 Nannie Helen Burroughs Avenue NE',
        addressWard: '7',
        addressConfidence: 88,
        addressTextSource: 'ocr'
      })
    );
    const saved = JSON.stringify(used.save.mock.calls[0]?.[1]);
    expect(saved).not.toContain('avery.example@example.com');
    expect(saved).not.toContain('Avery Example');
  });

  it('stores not_ward_7 when the matched address is outside Ward 7', async () => {
    const used = deps({
      lookupWard: vi.fn(async () => ({ status: 'outside', ward: '2', message: 'Outside' }))
    });

    await expect(runDocumentAddressCheck(DOCUMENT_ID, { lastAttempt: false }, used)).resolves.toBe('not_ward_7');
    expect(used.save).toHaveBeenCalledWith(
      DOCUMENT_ID,
      expect.objectContaining({ addressCheckStatus: 'not_ward_7', addressWard: '2' })
    );
  });

  it('stores unavailable when the ward lookup fails for a matching address', async () => {
    const used = deps({
      lookupWard: vi.fn(async () => ({ status: 'unavailable', ward: '', message: 'unavailable' }))
    });

    await expect(runDocumentAddressCheck(DOCUMENT_ID, { lastAttempt: false }, used)).resolves.toBe('unavailable');
  });

  it('stores different when the only address does not match', async () => {
    const used = deps({
      readText: vi.fn(async () => ({
        text: '1600 Pennsylvania Ave NW',
        source: 'pdf_text' as const,
        confidence: null
      })),
      lookupWard: vi.fn(async () => ({ status: 'outside', ward: '2', message: 'Outside' }))
    });

    await expect(runDocumentAddressCheck(DOCUMENT_ID, { lastAttempt: false }, used)).resolves.toBe('different');
    expect(used.save).toHaveBeenCalledWith(
      DOCUMENT_ID,
      expect.objectContaining({
        addressCheckStatus: 'different',
        extractedAddress: '1600 Pennsylvania Avenue NW',
        addressWard: '2',
        addressTextSource: 'pdf_text'
      })
    );
  });

  it('stores unreadable when the file has no address', async () => {
    const used = deps({
      readText: vi.fn(async () => ({ text: 'smudge', source: 'ocr' as const, confidence: 12 }))
    });

    await expect(runDocumentAddressCheck(DOCUMENT_ID, { lastAttempt: false }, used)).resolves.toBe('unreadable');
    expect(used.lookupWard).not.toHaveBeenCalled();
    expect(used.save).toHaveBeenCalledWith(
      DOCUMENT_ID,
      expect.objectContaining({ addressCheckStatus: 'unreadable', extractedAddress: '', addressConfidence: 12 })
    );
  });

  it('skips a photo id', async () => {
    const used = deps({
      load: vi.fn(async () => ({
        questionRole: null,
        contentType: 'image/png',
        storageKey: 'org/id.png',
        fileName: 'id.png',
        typedAddress: TYPED
      }))
    });

    await expect(runDocumentAddressCheck(DOCUMENT_ID, { lastAttempt: false }, used)).resolves.toBeNull();
    expect(used.download).not.toHaveBeenCalled();
    expect(used.save).not.toHaveBeenCalled();
  });

  it('retries a transient read failure once and then stores unavailable', async () => {
    const failing = deps({
      readText: vi.fn(async () => {
        throw new Error('tesseract timed out');
      })
    });

    await expect(runDocumentAddressCheck(DOCUMENT_ID, { lastAttempt: false }, failing)).rejects.toThrow('timed out');
    expect(failing.save).not.toHaveBeenCalled();
    expect(failing.removeFile).toHaveBeenCalled();

    const last = deps({
      readText: vi.fn(async () => {
        throw new Error('tesseract timed out');
      })
    });
    await expect(runDocumentAddressCheck(DOCUMENT_ID, { lastAttempt: true }, last)).resolves.toBe('unavailable');
    expect(last.save).toHaveBeenCalledWith(
      DOCUMENT_ID,
      expect.objectContaining({ addressCheckStatus: 'unavailable', extractedAddress: '' })
    );
  });

  it('treats the second BullMQ attempt as the last one', () => {
    expect(isLastAddressCheckAttempt(0, 2)).toBe(false);
    expect(isLastAddressCheckAttempt(1, 2)).toBe(true);
  });
});
