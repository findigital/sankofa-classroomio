import { zValidator } from '@hono/zod-validator';

import { authMiddleware } from '@api/middlewares/auth';
import { orgAdminMiddleware } from '@api/middlewares/org-admin';
import {
  createForm,
  exportSubmissions,
  getForm,
  getSubmission,
  listForms,
  listSubmissions,
  readAdminApplicationDocument,
  saveForm,
  saveSubmission,
  verifySubmissionDocument
} from '@api/services/application/admin';
import { resendGuardianConfirmation } from '@api/services/application/guardian';
import { handleError } from '@api/utils/errors';
import { Hono } from '@api/utils/hono';
import {
  ZApplicationDocumentParams,
  ZApplicationFormParams,
  ZApplicationSubmissionListQuery,
  ZApplicationSubmissionParams,
  ZCreateApplicationForm,
  ZUpdateApplicationForm,
  ZUpdateApplicationSubmission,
  ZVerifyApplicationDocumentParams
} from '@cio/utils/validation/application';

const guard = [authMiddleware, orgAdminMiddleware] as const;

function orgId(header: string | undefined): string {
  return header ?? '';
}

export const applicationAdminRouter = new Hono()
  .get('/', ...guard, async (c) => {
    try {
      const data = await listForms(orgId(c.req.header('cio-org-id')));

      return c.json({ success: true, data });
    } catch (error) {
      return handleError(c, error, 'Failed to list application forms');
    }
  })
  .post('/', ...guard, zValidator('json', ZCreateApplicationForm), async (c) => {
    try {
      const data = await createForm(orgId(c.req.header('cio-org-id')), c.req.valid('json'));

      return c.json({ success: true, data }, 201);
    } catch (error) {
      return handleError(c, error, 'Failed to create application form');
    }
  })
  .get('/documents/:documentId', ...guard, zValidator('param', ZApplicationDocumentParams), async (c) => {
    try {
      const { documentId } = c.req.valid('param');
      const file = await readAdminApplicationDocument(orgId(c.req.header('cio-org-id')), documentId);
      const fileName = file.fileName.replace(/[\r\n"]/g, '');
      c.header('Content-Type', file.contentType);
      c.header('Content-Disposition', `attachment; filename="${fileName}"`);
      c.header('Cache-Control', 'private, no-store');
      c.header('X-Content-Type-Options', 'nosniff');
      const body = file.bytes.slice().buffer;

      return c.body(body);
    } catch (error) {
      return handleError(c, error, 'Failed to open application document');
    }
  })
  .get(
    '/:formId/submissions/export',
    ...guard,
    zValidator('param', ZApplicationFormParams),
    zValidator('query', ZApplicationSubmissionListQuery),
    async (c) => {
      try {
        const { formId } = c.req.valid('param');
        const query = c.req.valid('query');
        const data = await exportSubmissions(orgId(c.req.header('cio-org-id')), formId, query.status);

        return c.json({ success: true, data });
      } catch (error) {
        return handleError(c, error, 'Failed to export applications');
      }
    }
  )
  .get(
    '/:formId/submissions',
    ...guard,
    zValidator('param', ZApplicationFormParams),
    zValidator('query', ZApplicationSubmissionListQuery),
    async (c) => {
      try {
        const { formId } = c.req.valid('param');
        const data = await listSubmissions(orgId(c.req.header('cio-org-id')), formId, c.req.valid('query'));

        return c.json({ success: true, data });
      } catch (error) {
        return handleError(c, error, 'Failed to list applications');
      }
    }
  )
  .get('/:formId/submissions/:submissionId', ...guard, zValidator('param', ZApplicationSubmissionParams), async (c) => {
    try {
      const { formId, submissionId } = c.req.valid('param');
      const data = await getSubmission(orgId(c.req.header('cio-org-id')), formId, submissionId);

      return c.json({ success: true, data });
    } catch (error) {
      return handleError(c, error, 'Failed to load application');
    }
  })
  .post(
    '/:formId/submissions/:submissionId/documents/:documentId/verify',
    ...guard,
    zValidator('param', ZVerifyApplicationDocumentParams),
    async (c) => {
      try {
        const user = c.get('user')!;
        const { formId, submissionId, documentId } = c.req.valid('param');
        const data = await verifySubmissionDocument(
          orgId(c.req.header('cio-org-id')),
          formId,
          submissionId,
          documentId,
          user.id
        );

        return c.json({ success: true, data });
      } catch (error) {
        return handleError(c, error, 'Failed to verify application document');
      }
    }
  )
  .post(
    '/:formId/submissions/:submissionId/guardian-consent/resend',
    ...guard,
    zValidator('param', ZApplicationSubmissionParams),
    async (c) => {
      try {
        const { formId, submissionId } = c.req.valid('param');
        const data = await resendGuardianConfirmation(orgId(c.req.header('cio-org-id')), formId, submissionId);

        return c.json({ success: true, data });
      } catch (error) {
        return handleError(c, error, 'Failed to resend guardian confirmation');
      }
    }
  )
  .patch(
    '/:formId/submissions/:submissionId',
    ...guard,
    zValidator('param', ZApplicationSubmissionParams),
    zValidator('json', ZUpdateApplicationSubmission),
    async (c) => {
      try {
        const { formId, submissionId } = c.req.valid('param');
        const data = await saveSubmission(orgId(c.req.header('cio-org-id')), formId, submissionId, c.req.valid('json'));

        return c.json({ success: true, data });
      } catch (error) {
        return handleError(c, error, 'Failed to update application');
      }
    }
  )
  .get('/:formId', ...guard, zValidator('param', ZApplicationFormParams), async (c) => {
    try {
      const { formId } = c.req.valid('param');
      const data = await getForm(orgId(c.req.header('cio-org-id')), formId);

      return c.json({ success: true, data });
    } catch (error) {
      return handleError(c, error, 'Failed to load application form');
    }
  })
  .put(
    '/:formId',
    ...guard,
    zValidator('param', ZApplicationFormParams),
    zValidator('json', ZUpdateApplicationForm),
    async (c) => {
      try {
        const { formId } = c.req.valid('param');
        const data = await saveForm(orgId(c.req.header('cio-org-id')), formId, c.req.valid('json'));

        return c.json({ success: true, data });
      } catch (error) {
        return handleError(c, error, 'Failed to save application form');
      }
    }
  );
