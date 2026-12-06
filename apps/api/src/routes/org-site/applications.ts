import { zValidator } from '@hono/zod-validator';

import { handleError } from '@api/utils/errors';
import { Hono } from '@api/utils/hono';
import {
  createApplicationDraft,
  createApplicationUpload,
  getPublicApplication,
  readApplicationDraft,
  submitApplication,
  updateApplicationDraft
} from '@api/services/application/public';
import {
  ZApplicationUploadRequest,
  ZPublicApplicationParams,
  ZPublicDraftParams,
  ZSaveApplicationDraft,
  ZSubmitApplication
} from '@cio/utils/validation/application';

export const publicApplicationRouter = new Hono()
  .get('/:siteName/:audience', zValidator('param', ZPublicApplicationParams), async (c) => {
    try {
      const { siteName, audience } = c.req.valid('param');
      const data = await getPublicApplication(siteName, audience);

      return c.json({ success: true, data });
    } catch (error) {
      return handleError(c, error, 'Failed to load application');
    }
  })
  .post('/:siteName/:audience/drafts', zValidator('param', ZPublicApplicationParams), async (c) => {
    try {
      const { siteName, audience } = c.req.valid('param');
      const data = await createApplicationDraft(siteName, audience);

      return c.json({ success: true, data }, 201);
    } catch (error) {
      return handleError(c, error, 'Failed to start application');
    }
  })
  .get('/:siteName/:audience/drafts/:draftId', zValidator('param', ZPublicDraftParams), async (c) => {
    try {
      const { siteName, audience, draftId } = c.req.valid('param');
      const data = await readApplicationDraft(siteName, audience, draftId);

      return c.json({ success: true, data });
    } catch (error) {
      return handleError(c, error, 'Failed to load application progress');
    }
  })
  .put(
    '/:siteName/:audience/drafts/:draftId',
    zValidator('param', ZPublicDraftParams),
    zValidator('json', ZSaveApplicationDraft),
    async (c) => {
      try {
        const { siteName, audience, draftId } = c.req.valid('param');
        const body = c.req.valid('json');
        const data = await updateApplicationDraft(siteName, audience, draftId, body);

        return c.json({ success: true, data });
      } catch (error) {
        return handleError(c, error, 'Failed to save application progress');
      }
    }
  )
  .post(
    '/:siteName/:audience/drafts/:draftId/files',
    zValidator('param', ZPublicDraftParams),
    zValidator('json', ZApplicationUploadRequest),
    async (c) => {
      try {
        const { siteName, audience, draftId } = c.req.valid('param');
        const body = c.req.valid('json');
        const data = await createApplicationUpload(siteName, audience, draftId, body);

        return c.json({ success: true, data }, 201);
      } catch (error) {
        return handleError(c, error, 'Failed to prepare application upload');
      }
    }
  )
  .post(
    '/:siteName/:audience/drafts/:draftId/submit',
    zValidator('param', ZPublicDraftParams),
    zValidator('json', ZSubmitApplication),
    async (c) => {
      try {
        const { siteName, audience, draftId } = c.req.valid('param');
        const body = c.req.valid('json');
        const data = await submitApplication(siteName, audience, draftId, body);

        return c.json({ success: true, data }, 201);
      } catch (error) {
        return handleError(c, error, 'Failed to submit application');
      }
    }
  );
