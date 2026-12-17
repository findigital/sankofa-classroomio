import { JOB_NAMES, QUEUE_NAMES } from '../queues/names';
import { QUEUE_DEFAULTS } from '../queues/defaults';
import { getQueue } from '../queues/factories';
import type {
  TAssetStorageCleanupPayload,
  TCourseRoleReconcilePayload,
  TApplicationDocumentAddressCheckPayload
} from '../payloads/maintenance';

/**
 * Enqueue a background sweep of a deleted asset's object-storage files. The
 * payload carries the concrete buckets/keys/prefixes because the asset row is
 * already deleted by the time this runs.
 */
export async function enqueueAssetStorageCleanup(payload: TAssetStorageCleanupPayload): Promise<string> {
  const job = await getQueue(QUEUE_NAMES.maintenance).add(
    JOB_NAMES.maintenance.assetStorageCleanup,
    payload,
    QUEUE_DEFAULTS[QUEUE_NAMES.maintenance]
  );

  return job.id ?? '';
}

/**
 * Enqueue a reconciliation of one person's course roles against their current org role.
 */
export async function enqueueCourseRoleReconcile(payload: TCourseRoleReconcilePayload): Promise<string> {
  const job = await getQueue(QUEUE_NAMES.maintenance).add(
    JOB_NAMES.maintenance.courseRoleReconcile,
    payload,
    QUEUE_DEFAULTS[QUEUE_NAMES.maintenance]
  );

  return job.id ?? '';
}

export function applicationDocumentAddressCheckJobId(documentId: string): string {
  return `application-document-address-check-${documentId}`;
}

export async function enqueueApplicationDocumentAddressCheck(
  payload: TApplicationDocumentAddressCheckPayload
): Promise<string> {
  const job = await getQueue(QUEUE_NAMES.maintenance).add(
    JOB_NAMES.maintenance.applicationDocumentAddressCheck,
    payload,
    {
      ...QUEUE_DEFAULTS[QUEUE_NAMES.maintenance],
      attempts: 2,
      backoff: { type: 'exponential', delay: 15_000 },
      jobId: applicationDocumentAddressCheckJobId(payload.documentId)
    }
  );

  return job.id ?? '';
}
