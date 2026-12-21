import { zValidator } from '@hono/zod-validator';

import { handleError } from '@api/utils/errors';
import { Hono } from '@api/utils/hono';
import {
  checkWardAddress,
  createApplicationDraft,
  createApplicationUpload,
  getPublicApplication,
  readApplicationDraft,
  recordApplicationInterest,
  submitApplication,
  updateApplicationDraft
} from '@api/services/application/public';
import { confirmGuardianConsent, readGuardianConsent } from '@api/services/application/guardian';
import {
  ZApplicationUploadRequest,
  ZCheckWardAddress,
  ZConfirmGuardianConsent,
  ZGuardianConsentParams,
  ZPublicApplicationParams,
  ZPublicDraftParams,
  ZRecordApplicationInterest,
  ZSaveApplicationDraft,
  ZSubmitApplication
} from '@cio/utils/validation/application';

export const publicApplicationRouter = new Hono()
  .get('/:siteName/guardian-consent/:token', zValidator('param', ZGuardianConsentParams), async (c) => {
    try {
      const { siteName, token } = c.req.valid('param');
      const data = await readGuardianConsent(siteName, token);

      return c.json({ success: true, data });
    } catch (error) {
      return handleError(c, error, 'Failed to load guardian consent');
    }
  })
  .post(
    '/:siteName/guardian-consent/:token',
    zValidator('param', ZGuardianConsentParams),
    zValidator('json', ZConfirmGuardianConsent),
    async (c) => {
      try {
        const { siteName, token } = c.req.valid('param');
        const { confirmedName } = c.req.valid('json');
        const data = await confirmGuardianConsent(siteName, token, confirmedName);

        return c.json({ success: true, data });
      } catch (error) {
        return handleError(c, error, 'Failed to confirm guardian consent');
      }
    }
  )
  .get('/:siteName/:audience', zValidator('param', ZPublicApplicationParams), async (c) => {
    try {
      const { siteName, audience } = c.req.valid('param');
      const data = await getPublicApplication(siteName, audience);

      return c.json({ success: true, data });
    } catch (error) {
      return handleError(c, error, 'Failed to load application');
    }
  })
  .post(
    '/:siteName/:audience/ward-check',
    zValidator('param', ZPublicApplicationParams),
    zValidator('json', ZCheckWardAddress),
    async (c) => {
      try {
        const { siteName, audience } = c.req.valid('param');
        const { address } = c.req.valid('json');
        const data = await checkWardAddress(siteName, audience, address);

        return c.json({ success: true, data });
      } catch (error) {
        return handleError(c, error, 'Failed to check address');
      }
    }
  )
  .post(
    '/:siteName/:audience/interest',
    zValidator('param', ZPublicApplicationParams),
    zValidator('json', ZRecordApplicationInterest),
    async (c) => {
      try {
        const { siteName, audience } = c.req.valid('param');
        const data = await recordApplicationInterest(siteName, audience, c.req.valid('json'));

        return c.json({ success: true, data }, 201);
      } catch (error) {
        return handleError(c, error, 'Failed to save interest');
      }
    }
  )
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
