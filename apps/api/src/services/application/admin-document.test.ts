import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readAdminApplicationDocument } from './admin';

const mocks = vi.hoisted(() => ({
  getApplicationDocument: vi.fn(),
  readDocumentObject: vi.fn()
}));

vi.mock('@cio/db/queries/application', () => ({
  getApplicationDocument: mocks.getApplicationDocument
}));

vi.mock('./storage', () => ({
  readDocumentObject: mocks.readDocumentObject
}));

const ORG_ID = '2ef33d04-7131-47e4-a493-25729c2849aa';
const OTHER_ORG_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const DOCUMENT_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('admin application documents', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not read storage when the document belongs to another organization', async () => {
    mocks.getApplicationDocument.mockResolvedValue({
      id: DOCUMENT_ID,
      organizationId: OTHER_ORG_ID,
      storageKey: `${OTHER_ORG_ID}/applications/photo.pdf`,
      fileName: 'photo.pdf',
      contentType: 'application/pdf'
    });

    await expect(readAdminApplicationDocument(ORG_ID, DOCUMENT_ID)).rejects.toMatchObject({ statusCode: 404 });
    expect(mocks.readDocumentObject).not.toHaveBeenCalled();
  });

  it('does not read storage when the key is outside the applications prefix', async () => {
    mocks.getApplicationDocument.mockResolvedValue({
      id: DOCUMENT_ID,
      organizationId: ORG_ID,
      storageKey: `${ORG_ID}/course/secret.pdf`,
      fileName: 'secret.pdf',
      contentType: 'application/pdf'
    });

    await expect(readAdminApplicationDocument(ORG_ID, DOCUMENT_ID)).rejects.toMatchObject({ statusCode: 404 });
    expect(mocks.readDocumentObject).not.toHaveBeenCalled();
  });

  it('returns file bytes for an admin of the owning organization and omits the storage key', async () => {
    const storageKey = `${ORG_ID}/applications/11111111-1111-4111-8111-111111111111-photo.pdf`;
    mocks.getApplicationDocument.mockResolvedValue({
      id: DOCUMENT_ID,
      organizationId: ORG_ID,
      storageKey,
      fileName: 'photo.pdf',
      contentType: 'application/pdf'
    });
    mocks.readDocumentObject.mockResolvedValue({
      bytes: new Uint8Array([1, 2, 3]),
      contentType: 'application/pdf'
    });

    const file = await readAdminApplicationDocument(ORG_ID, DOCUMENT_ID);

    expect(mocks.readDocumentObject).toHaveBeenCalledWith(storageKey);
    expect(file.fileName).toBe('photo.pdf');
    expect(file.bytes).toEqual(new Uint8Array([1, 2, 3]));
    expect(file).not.toHaveProperty('storageKey');
  });
});
