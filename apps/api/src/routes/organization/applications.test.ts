import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Context, Next } from 'hono';

import { Hono } from '@api/utils/hono';
import { ErrorCodes } from '@api/utils/errors';
import { ROLE } from '@cio/utils/constants';

import { applicationAdminRouter } from './applications';

const mocks = vi.hoisted(() => ({
  readAdminApplicationDocument: vi.fn(),
  verifySubmissionDocument: vi.fn()
}));

vi.mock('@api/services/application/admin', () => ({
  readAdminApplicationDocument: mocks.readAdminApplicationDocument,
  listForms: vi.fn(),
  createForm: vi.fn(),
  getForm: vi.fn(),
  saveForm: vi.fn(),
  listSubmissions: vi.fn(),
  getSubmission: vi.fn(),
  saveSubmission: vi.fn(),
  exportSubmissions: vi.fn(),
  verifySubmissionDocument: mocks.verifySubmissionDocument
}));

vi.mock('@api/services/application/guardian', () => ({
  resendGuardianConfirmation: vi.fn()
}));

const ORG_ID = '2ef33d04-7131-47e4-a493-25729c2849aa';
const DOCUMENT_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function buildApp(roleId?: number) {
  const setContext = async (c: Context, next: Next) => {
    if (roleId === undefined) {
      await next();
      return;
    }

    c.set('user', { id: 'user' } as never);
    c.set('session', { id: 'session' } as never);
    c.set('orgRoles', { [ORG_ID]: roleId });
    await next();
  };

  return new Hono().use(setContext).route('/organization/applications', applicationAdminRouter);
}

describe('application document downloads are admin only', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects an anonymous request before reading the document', async () => {
    const response = await buildApp().request(`/organization/applications/documents/${DOCUMENT_ID}`, {
      headers: { 'cio-org-id': ORG_ID }
    });

    expect(response.status).toBe(401);
    expect(mocks.readAdminApplicationDocument).not.toHaveBeenCalled();
  });

  it('rejects a student and a tutor', async () => {
    for (const roleId of [ROLE.STUDENT, ROLE.TUTOR]) {
      const response = await buildApp(roleId).request(`/organization/applications/documents/${DOCUMENT_ID}`, {
        headers: { 'cio-org-id': ORG_ID }
      });
      const body = (await response.json()) as { code?: string };

      expect(response.status).toBe(403);
      expect(body.code).toBe(ErrorCodes.ORG_TEAM_NOT_AUTHORIZED);
    }

    expect(mocks.readAdminApplicationDocument).not.toHaveBeenCalled();
  });

  it('streams the file for an org admin without a public url', async () => {
    mocks.readAdminApplicationDocument.mockResolvedValue({
      fileName: 'photo.pdf',
      contentType: 'application/pdf',
      bytes: new Uint8Array([9])
    });

    const response = await buildApp(ROLE.ADMIN).request(`/organization/applications/documents/${DOCUMENT_ID}`, {
      headers: { 'cio-org-id': ORG_ID }
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/pdf');
    expect(response.headers.get('cache-control')).toContain('private');
    expect(await response.text()).not.toContain('storageKey');
    expect(mocks.readAdminApplicationDocument).toHaveBeenCalledWith(ORG_ID, DOCUMENT_ID);
  });
});

const FORM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const SUBMISSION_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

describe('marking a document verified is admin only', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects a student before recording a verification', async () => {
    const response = await buildApp(ROLE.STUDENT).request(
      `/organization/applications/${FORM_ID}/submissions/${SUBMISSION_ID}/documents/${DOCUMENT_ID}/verify`,
      { method: 'POST', headers: { 'cio-org-id': ORG_ID } }
    );

    expect(response.status).toBe(403);
    expect(mocks.verifySubmissionDocument).not.toHaveBeenCalled();
  });

  it('records the signed-in admin', async () => {
    mocks.verifySubmissionDocument.mockResolvedValue({
      documentId: DOCUMENT_ID,
      addressVerifiedAt: '2026-12-13T12:00:00.000Z'
    });

    const response = await buildApp(ROLE.ADMIN).request(
      `/organization/applications/${FORM_ID}/submissions/${SUBMISSION_ID}/documents/${DOCUMENT_ID}/verify`,
      { method: 'POST', headers: { 'cio-org-id': ORG_ID } }
    );
    const body = (await response.json()) as { success?: boolean };

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(mocks.verifySubmissionDocument).toHaveBeenCalledWith(ORG_ID, FORM_ID, SUBMISSION_ID, DOCUMENT_ID, 'user');
  });
});
