import * as schema from '@db/schema';

import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';

import { type DbOrTxClient, db } from '@db/drizzle';
import type { ApplicationAudience, ApplicationFormStatus } from '@cio/utils/constants/application';

export type ApplicationFormRow = typeof schema.applicationForm.$inferSelect;
export type ApplicationQuestionRow = typeof schema.applicationQuestion.$inferSelect;

export async function getOrganizationForApplications(siteName: string, dbClient: DbOrTxClient = db) {
  try {
    const rows = await dbClient
      .select({
        id: schema.organization.id,
        name: schema.organization.name,
        siteName: schema.organization.siteName,
        theme: schema.organization.theme,
        avatarUrl: schema.organization.avatarUrl,
        customDomain: schema.organization.customDomain,
        isCustomDomainVerified: schema.organization.isCustomDomainVerified
      })
      .from(schema.organization)
      .where(eq(schema.organization.siteName, siteName))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('getOrganizationForApplications error:', error);
    throw new Error('Failed to load organization');
  }
}

export async function getOrganizationForApplicationsById(organizationId: string, dbClient: DbOrTxClient = db) {
  try {
    const rows = await dbClient
      .select({
        id: schema.organization.id,
        name: schema.organization.name,
        siteName: schema.organization.siteName,
        theme: schema.organization.theme,
        avatarUrl: schema.organization.avatarUrl,
        customDomain: schema.organization.customDomain,
        isCustomDomainVerified: schema.organization.isCustomDomainVerified
      })
      .from(schema.organization)
      .where(eq(schema.organization.id, organizationId))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('getOrganizationForApplicationsById error:', error);
    throw new Error('Failed to load organization');
  }
}

export async function listApplicationForms(organizationId: string, dbClient: DbOrTxClient = db) {
  try {
    return await dbClient
      .select()
      .from(schema.applicationForm)
      .where(eq(schema.applicationForm.organizationId, organizationId))
      .orderBy(asc(schema.applicationForm.audience), desc(schema.applicationForm.updatedAt));
  } catch (error) {
    console.error('listApplicationForms error:', error);
    throw new Error('Failed to list application forms');
  }
}

export async function getApplicationForm(organizationId: string, formId: string, dbClient: DbOrTxClient = db) {
  try {
    const rows = await dbClient
      .select()
      .from(schema.applicationForm)
      .where(and(eq(schema.applicationForm.id, formId), eq(schema.applicationForm.organizationId, organizationId)))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('getApplicationForm error:', error);
    throw new Error('Failed to load application form');
  }
}

/**
 * Published form for the audience, otherwise the most recently updated draft.
 */
export async function getAudienceApplicationForm(
  organizationId: string,
  audience: ApplicationAudience,
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient
      .select()
      .from(schema.applicationForm)
      .where(
        and(eq(schema.applicationForm.organizationId, organizationId), eq(schema.applicationForm.audience, audience))
      )
      .orderBy(
        sql`case when ${schema.applicationForm.status} = 'published' then 0 else 1 end`,
        desc(schema.applicationForm.updatedAt)
      )
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('getAudienceApplicationForm error:', error);
    throw new Error('Failed to load application form');
  }
}

export async function insertApplicationForm(
  values: {
    organizationId: string;
    audience: ApplicationAudience;
    title: string;
    description: string;
    opensAt: string;
    closesAt: string;
    status: ApplicationFormStatus;
    consentStatement: string;
    timezone: string;
  },
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient.insert(schema.applicationForm).values(values).returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('insertApplicationForm error:', error);
    throw new Error('Failed to create application form');
  }
}

export async function updateApplicationForm(
  organizationId: string,
  formId: string,
  values: {
    title: string;
    description: string;
    opensAt: string;
    closesAt: string;
    status: ApplicationFormStatus;
    consentStatement: string;
    timezone: string;
    updatedAt: string;
    sections?: { key: string; title: string }[];
  },
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient
      .update(schema.applicationForm)
      .set(values)
      .where(and(eq(schema.applicationForm.id, formId), eq(schema.applicationForm.organizationId, organizationId)))
      .returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('updateApplicationForm error:', error);
    throw new Error('Failed to update application form');
  }
}

export async function listApplicationQuestions(formId: string, dbClient: DbOrTxClient = db) {
  try {
    return await dbClient
      .select()
      .from(schema.applicationQuestion)
      .where(eq(schema.applicationQuestion.formId, formId))
      .orderBy(asc(schema.applicationQuestion.position), asc(schema.applicationQuestion.id));
  } catch (error) {
    console.error('listApplicationQuestions error:', error);
    throw new Error('Failed to load application questions');
  }
}

export async function questionIdsWithAnswers(questionIds: string[], dbClient: DbOrTxClient = db) {
  try {
    if (questionIds.length === 0) return [];

    const rows = await dbClient
      .select({ questionId: schema.applicationAnswer.questionId })
      .from(schema.applicationAnswer)
      .where(inArray(schema.applicationAnswer.questionId, questionIds));

    return rows.flatMap((row) => (row.questionId ? [row.questionId] : []));
  } catch (error) {
    console.error('questionIdsWithAnswers error:', error);
    throw new Error('Failed to check application answers');
  }
}

export async function insertApplicationQuestion(
  values: typeof schema.applicationQuestion.$inferInsert,
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient.insert(schema.applicationQuestion).values(values).returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('insertApplicationQuestion error:', error);
    throw new Error('Failed to add application question');
  }
}

export async function updateApplicationQuestion(
  formId: string,
  questionId: string,
  values: Partial<typeof schema.applicationQuestion.$inferInsert>,
  dbClient: DbOrTxClient = db
) {
  try {
    const rows = await dbClient
      .update(schema.applicationQuestion)
      .set(values)
      .where(and(eq(schema.applicationQuestion.id, questionId), eq(schema.applicationQuestion.formId, formId)))
      .returning();

    return rows[0] ?? null;
  } catch (error) {
    console.error('updateApplicationQuestion error:', error);
    throw new Error('Failed to update application question');
  }
}

export async function deleteApplicationQuestions(formId: string, questionIds: string[], dbClient: DbOrTxClient = db) {
  try {
    if (questionIds.length === 0) return;

    await dbClient
      .delete(schema.applicationQuestion)
      .where(and(eq(schema.applicationQuestion.formId, formId), inArray(schema.applicationQuestion.id, questionIds)));
  } catch (error) {
    console.error('deleteApplicationQuestions error:', error);
    throw new Error('Failed to delete application questions');
  }
}
