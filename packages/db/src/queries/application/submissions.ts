import * as schema from '@db/schema';

import { and, asc, desc, eq, ilike, inArray, isNotNull, lt, or, sql } from 'drizzle-orm';

import { type DbOrTxClient, db } from '@db/drizzle';
import type {
  ApplicationSubmissionStatus,
  DocumentAddressCheckStatus,
  DocumentAddressTextSource
} from '@cio/utils/constants/application';

export type ApplicationDraftRow = typeof schema.applicationDraft.$inferSelect;
export type ApplicationSubmissionRow = typeof schema.applicationSubmission.$inferSelect;
export type ApplicationDocumentRow = typeof schema.applicationDocument.$inferSelect;
export type ApplicationConsentRow = typeof schema.applicationConsent.$inferSelect;
export type ApplicationAnswerRow = typeof schema.applicationAnswer.$inferSelect;

export async function insertApplicationDraft(
  values: { formId: string; expiresAt: string },
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient.insert(schema.applicationDraft).values(values).returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('insertApplicationDraft error:', error);
    throw new Error('Failed to save application progress');
  }
}

export async function getApplicationDraft(draftId: string, dbClient: DbOrTxClient = db) {
  try {
    const rows = await dbClient
      .select()
      .from(schema.applicationDraft)
      .where(eq(schema.applicationDraft.id, draftId))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('getApplicationDraft error:', error);
    throw new Error('Failed to load application progress');
  }
}

export async function saveApplicationDraft(
  draftId: string,
  values: { answers: Record<string, unknown>; consent: Record<string, unknown> | null; updatedAt: string },
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient
      .update(schema.applicationDraft)
      .set(values)
      .where(eq(schema.applicationDraft.id, draftId))
      .returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('saveApplicationDraft error:', error);
    throw new Error('Failed to save application progress');
  }
}

export async function deleteApplicationDraft(draftId: string, dbClient: DbOrTxClient = db) {
  try {
    await dbClient.delete(schema.applicationDraft).where(eq(schema.applicationDraft.id, draftId));
  } catch (error) {
    console.error('deleteApplicationDraft error:', error);
    throw new Error('Failed to finish application draft');
  }
}

export async function insertApplicationDocument(
  values: typeof schema.applicationDocument.$inferInsert,
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient.insert(schema.applicationDocument).values(values).returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('insertApplicationDocument error:', error);
    throw new Error('Failed to store application document');
  }
}

export async function listDraftDocuments(draftId: string, dbClient: DbOrTxClient = db) {
  try {
    return await dbClient
      .select()
      .from(schema.applicationDocument)
      .where(eq(schema.applicationDocument.draftId, draftId))
      .orderBy(asc(schema.applicationDocument.createdAt));
  } catch (error) {
    console.error('listDraftDocuments error:', error);
    throw new Error('Failed to load application documents');
  }
}

export async function listSubmissionDocuments(submissionId: string, dbClient: DbOrTxClient = db) {
  try {
    return await dbClient
      .select()
      .from(schema.applicationDocument)
      .where(eq(schema.applicationDocument.submissionId, submissionId))
      .orderBy(asc(schema.applicationDocument.createdAt));
  } catch (error) {
    console.error('listSubmissionDocuments error:', error);
    throw new Error('Failed to load application documents');
  }
}

export async function listExpiredApplicationDocuments(cutoffIso: string, limit = 200, dbClient: DbOrTxClient = db) {
  try {
    return await dbClient
      .select({
        id: schema.applicationDocument.id,
        storageKey: schema.applicationDocument.storageKey,
        submittedAt: schema.applicationSubmission.submittedAt
      })
      .from(schema.applicationDocument)
      .innerJoin(
        schema.applicationSubmission,
        eq(schema.applicationDocument.submissionId, schema.applicationSubmission.id)
      )
      .where(
        and(isNotNull(schema.applicationDocument.submissionId), lt(schema.applicationSubmission.submittedAt, cutoffIso))
      )
      .limit(limit);
  } catch (error) {
    console.error('listExpiredApplicationDocuments error:', error);
    throw new Error('Failed to list expired application documents');
  }
}

export async function deleteApplicationDocumentRow(documentId: string, dbClient: DbOrTxClient = db) {
  try {
    await dbClient.delete(schema.applicationDocument).where(eq(schema.applicationDocument.id, documentId));
  } catch (error) {
    console.error('deleteApplicationDocumentRow error:', error);
    throw new Error('Failed to delete application document');
  }
}

export async function getApplicationDocument(documentId: string, dbClient: DbOrTxClient = db) {
  try {
    const rows = await dbClient
      .select()
      .from(schema.applicationDocument)
      .where(eq(schema.applicationDocument.id, documentId))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('getApplicationDocument error:', error);
    throw new Error('Failed to load application document');
  }
}

export async function updateApplicationDocumentAddressCheck(
  documentId: string,
  values: {
    addressCheckStatus: DocumentAddressCheckStatus;
    extractedAddress: string;
    addressWard: string;
    addressConfidence: number | null;
    addressTextSource: DocumentAddressTextSource | null;
    addressCheckedAt: string | null;
  },
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient
      .update(schema.applicationDocument)
      .set(values)
      .where(eq(schema.applicationDocument.id, documentId))
      .returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('updateApplicationDocumentAddressCheck error:', error instanceof Error ? error.name : 'error');
    throw new Error('Failed to store application document address check');
  }
}

export async function verifyApplicationDocument(
  documentId: string,
  organizationId: string,
  submissionId: string,
  verifiedBy: string,
  verifiedAt: string,
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient
      .update(schema.applicationDocument)
      .set({ addressVerifiedBy: verifiedBy, addressVerifiedAt: verifiedAt })
      .where(
        and(
          eq(schema.applicationDocument.id, documentId),
          eq(schema.applicationDocument.organizationId, organizationId),
          eq(schema.applicationDocument.submissionId, submissionId)
        )
      )
      .returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('verifyApplicationDocument error:', error instanceof Error ? error.name : 'error');
    throw new Error('Failed to verify application document');
  }
}

export async function listSubmissionAddressCheckStatuses(submissionIds: string[], dbClient: DbOrTxClient = db) {
  if (submissionIds.length === 0) return [];

  try {
    return await dbClient
      .select({
        submissionId: schema.applicationDocument.submissionId,
        addressCheckStatus: schema.applicationDocument.addressCheckStatus
      })
      .from(schema.applicationDocument)
      .where(
        and(
          inArray(schema.applicationDocument.submissionId, submissionIds),
          isNotNull(schema.applicationDocument.addressCheckStatus)
        )
      );
  } catch (error) {
    console.error('listSubmissionAddressCheckStatuses error:', error);
    throw new Error('Failed to load application document address checks');
  }
}

export async function attachDraftDocuments(draftId: string, submissionId: string, dbClient: DbOrTxClient = db) {
  try {
    await dbClient
      .update(schema.applicationDocument)
      .set({ submissionId, draftId: null })
      .where(eq(schema.applicationDocument.draftId, draftId));
  } catch (error) {
    console.error('attachDraftDocuments error:', error);
    throw new Error('Failed to attach application documents');
  }
}

export async function insertApplicationSubmission(
  values: typeof schema.applicationSubmission.$inferInsert,
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient.insert(schema.applicationSubmission).values(values).returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('insertApplicationSubmission error:', error);
    throw new Error('Failed to save application');
  }
}

export async function insertApplicationAnswers(
  values: Array<typeof schema.applicationAnswer.$inferInsert>,
  dbClient: DbOrTxClient = db
) {
  try {
    if (values.length === 0) return;

    await dbClient.insert(schema.applicationAnswer).values(values);
  } catch (error) {
    console.error('insertApplicationAnswers error:', error);
    throw new Error('Failed to save application answers');
  }
}

export async function insertApplicationConsent(
  values: typeof schema.applicationConsent.$inferInsert,
  dbClient: DbOrTxClient = db
) {
  try {
    await dbClient.insert(schema.applicationConsent).values(values);
  } catch (error) {
    console.error('insertApplicationConsent error:', error);
    throw new Error('Failed to save guardian consent');
  }
}

function submissionSearch(term: string | undefined) {
  const query = term?.trim();
  if (!query) return undefined;

  const pattern = `%${query.replace(/[%_\\]/g, '')}%`;

  return or(
    ilike(schema.applicationSubmission.applicantName, pattern),
    ilike(schema.applicationSubmission.applicantEmail, pattern)
  );
}

export async function listApplicationSubmissions(
  organizationId: string,
  formId: string,
  filters: { status?: ApplicationSubmissionStatus; q?: string; limit: number; offset: number },
  dbClient: DbOrTxClient = db
) {
  try {
    const where = and(
      eq(schema.applicationSubmission.organizationId, organizationId),
      eq(schema.applicationSubmission.formId, formId),
      filters.status ? eq(schema.applicationSubmission.status, filters.status) : undefined,
      submissionSearch(filters.q)
    );
    const rows = await dbClient
      .select()
      .from(schema.applicationSubmission)
      .where(where)
      .orderBy(desc(schema.applicationSubmission.submittedAt))
      .limit(filters.limit)
      .offset(filters.offset);
    const totals = await dbClient
      .select({ total: sql<number>`count(*)::int` })
      .from(schema.applicationSubmission)
      .where(where);

    return { rows, total: totals[0]?.total ?? 0 };
  } catch (error) {
    console.error('listApplicationSubmissions error:', error);
    throw new Error('Failed to list applications');
  }
}

export async function getApplicationSubmission(
  organizationId: string,
  formId: string,
  submissionId: string,
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient
      .select()
      .from(schema.applicationSubmission)
      .where(
        and(
          eq(schema.applicationSubmission.id, submissionId),
          eq(schema.applicationSubmission.formId, formId),
          eq(schema.applicationSubmission.organizationId, organizationId)
        )
      )
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('getApplicationSubmission error:', error);
    throw new Error('Failed to load application');
  }
}

export async function listApplicationAnswers(submissionId: string, dbClient: DbOrTxClient = db) {
  try {
    return await dbClient
      .select()
      .from(schema.applicationAnswer)
      .where(eq(schema.applicationAnswer.submissionId, submissionId))
      .orderBy(asc(schema.applicationAnswer.position));
  } catch (error) {
    console.error('listApplicationAnswers error:', error);
    throw new Error('Failed to load application answers');
  }
}

export async function getApplicationConsent(submissionId: string, dbClient: DbOrTxClient = db) {
  try {
    const rows = await dbClient
      .select()
      .from(schema.applicationConsent)
      .where(eq(schema.applicationConsent.submissionId, submissionId))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('getApplicationConsent error:', error);
    throw new Error('Failed to load guardian consent');
  }
}

export async function getGuardianConsentByTokenHash(tokenHash: string, dbClient: DbOrTxClient = db) {
  try {
    const rows = await dbClient
      .select({
        consent: schema.applicationConsent,
        applicantName: schema.applicationSubmission.applicantName,
        organizationId: schema.applicationSubmission.organizationId,
        siteName: schema.organization.siteName
      })
      .from(schema.applicationConsent)
      .innerJoin(
        schema.applicationSubmission,
        eq(schema.applicationConsent.submissionId, schema.applicationSubmission.id)
      )
      .innerJoin(schema.organization, eq(schema.applicationSubmission.organizationId, schema.organization.id))
      .where(eq(schema.applicationConsent.confirmationTokenHash, tokenHash))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('getGuardianConsentByTokenHash error:', error);
    throw new Error('Failed to load guardian consent');
  }
}

export async function confirmGuardianConsentRecord(
  input: { submissionId: string; tokenHash: string; confirmedAt: string; confirmedName: string },
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient
      .update(schema.applicationConsent)
      .set({
        confirmedAt: input.confirmedAt,
        confirmedName: input.confirmedName,
        confirmationTokenHash: null,
        confirmationExpiresAt: null
      })
      .where(
        and(
          eq(schema.applicationConsent.submissionId, input.submissionId),
          eq(schema.applicationConsent.confirmationTokenHash, input.tokenHash),
          sql`${schema.applicationConsent.confirmedAt} IS NULL`,
          sql`${schema.applicationConsent.confirmationExpiresAt} > timezone('utc'::text, now())`
        )
      )
      .returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('confirmGuardianConsentRecord error:', error);
    throw new Error('Failed to confirm guardian consent');
  }
}

export async function updateApplicationConsent(
  submissionId: string,
  values: Partial<typeof schema.applicationConsent.$inferInsert>,
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient
      .update(schema.applicationConsent)
      .set(values)
      .where(eq(schema.applicationConsent.submissionId, submissionId))
      .returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('updateApplicationConsent error:', error);
    throw new Error('Failed to update guardian consent');
  }
}

export async function updateApplicationSubmission(
  organizationId: string,
  formId: string,
  submissionId: string,
  values: {
    status?: ApplicationSubmissionStatus;
    internalNotes?: string;
    guardianPermissionSlipCompleted?: boolean;
  },
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient
      .update(schema.applicationSubmission)
      .set(values)
      .where(
        and(
          eq(schema.applicationSubmission.id, submissionId),
          eq(schema.applicationSubmission.formId, formId),
          eq(schema.applicationSubmission.organizationId, organizationId)
        )
      )
      .returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('updateApplicationSubmission error:', error);
    throw new Error('Failed to update application');
  }
}
