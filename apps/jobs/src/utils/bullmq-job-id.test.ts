import { Job, type JobJson } from 'bullmq';
import { describe, expect, it } from 'vitest';

import { agentCourseGenerationJobId } from '../../../../packages/jobs/src/enqueue/agent-course-generation';
import { toEmailJobId } from '../../../../packages/jobs/src/enqueue/emails';
import { applicationDocumentAddressCheckJobId } from '../../../../packages/jobs/src/enqueue/maintenance';
import { hlsEncodeJobId } from '../../../../packages/jobs/src/enqueue/media';
import { webhookDeliveryJobId } from '../../../../packages/jobs/src/enqueue/webhooks';
import { youtubeCaptionsJobId } from '../../../../packages/jobs/src/enqueue/youtube-captions';

const DOCUMENT_ID = '11111111-1111-4111-8111-111111111111';

function assertBullmqAccepts(jobId: string) {
  const probe = Object.create(Job.prototype) as Job;
  probe.opts = { jobId };
  probe.name = 'job-id-check';
  const validate = (Job.prototype as unknown as { validateOptions(data: JobJson): void }).validateOptions;
  validate.call(probe, { data: '{}' } as JobJson);
}

describe('custom BullMQ job ids', () => {
  it('queues the address check with a dash and no colon', () => {
    const jobId = applicationDocumentAddressCheckJobId(DOCUMENT_ID);

    expect(jobId).toBe(`application-document-address-check-${DOCUMENT_ID}`);
    expect(jobId).not.toContain(':');
    expect(() => assertBullmqAccepts(jobId)).not.toThrow();
  });

  it('rejects the colon form BullMQ refused on staging', () => {
    expect(() => assertBullmqAccepts(`application-document-address-check:${DOCUMENT_ID}`)).toThrow(
      'Custom Id cannot contain :'
    );
  });

  it('keeps the other custom job ids free of colons', () => {
    const jobIds = [
      toEmailJobId('welcome:user:1'),
      agentCourseGenerationJobId('run-1', 2),
      hlsEncodeJobId(DOCUMENT_ID),
      webhookDeliveryJobId('endpoint-1', 'nonce-1'),
      youtubeCaptionsJobId(DOCUMENT_ID, 'en')
    ];

    for (const jobId of jobIds) {
      expect(jobId).not.toContain(':');
      expect(() => assertBullmqAccepts(jobId)).not.toThrow();
    }
  });
});
