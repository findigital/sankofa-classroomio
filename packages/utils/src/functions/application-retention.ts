import { DEFAULT_APPLICATION_DOCUMENT_RETENTION_DAYS } from '../constants/application';

const DAY_MS = 86_400_000;

export function applicationDocumentRetentionDays(value: string | number | undefined): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) return DEFAULT_APPLICATION_DOCUMENT_RETENTION_DAYS;

  return Math.floor(parsed);
}

export function applicationDocumentRetentionCutoff(now: Date, days: number): Date {
  const safeDays = applicationDocumentRetentionDays(days);

  return new Date(now.getTime() - safeDays * DAY_MS);
}

export type ApplicationDocumentRetentionOutcome = 'deleted' | 'missing' | 'failed';

export async function retainApplicationDocuments<T extends { id: string; storageKey: string }>(
  documents: T[],
  actions: {
    deleteObject: (storageKey: string) => Promise<Exclude<ApplicationDocumentRetentionOutcome, 'deleted'> | 'deleted'>;
    deleteRow: (id: string) => Promise<void>;
  }
): Promise<{ deleted: number; failed: number }> {
  let deleted = 0;
  let failed = 0;

  for (const document of documents) {
    const outcome = await actions.deleteObject(document.storageKey);
    if (outcome === 'failed') {
      failed += 1;
      continue;
    }

    await actions.deleteRow(document.id);
    deleted += 1;
  }

  return { deleted, failed };
}
