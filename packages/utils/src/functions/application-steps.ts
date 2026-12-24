export type ApplicationSection = {
  key: string;
  title: string;
};

export type ApplicationWizardQuestion = {
  id: string;
  position: number;
  config?: { section?: string };
};

export type ApplicationWizardStep = {
  key: string;
  title: string;
  kind: 'questions' | 'guardian' | 'review';
  questionIds: string[];
};

const REVIEW_SECTION_KEY = 'review';
const GUARDIAN_AFTER_SECTION = 'contact';

export function normalizeApplicationSections(value: unknown): ApplicationSection[] {
  if (!Array.isArray(value)) return [];

  const sections: ApplicationSection[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue;

    const record = entry as { key?: unknown; title?: unknown };
    const key = typeof record.key === 'string' ? record.key.trim() : '';
    const title = typeof record.title === 'string' ? record.title.trim() : '';
    if (!key || !title) continue;

    sections.push({ key, title });
  }

  return sections;
}

/**
 * Ordered screens for a public application. Guardian is inserted after Contact
 * when the applicant is under 18. Questions tagged `review` stay on the review screen.
 */
export function applicationWizardSteps(input: {
  sections: unknown;
  questions: ApplicationWizardQuestion[];
  includeGuardian: boolean;
  guardianTitle: string;
  reviewTitle: string;
  ungroupedTitle: string;
}): ApplicationWizardStep[] {
  const sections = normalizeApplicationSections(input.sections);
  const known = new Set(sections.map((section) => section.key));
  const grouped = new Map<string, string[]>();
  const loose: string[] = [];
  const reviewIds: string[] = [];
  const ordered = [...input.questions].sort((left, right) => left.position - right.position);

  for (const question of ordered) {
    const key = question.config?.section?.trim() ?? '';
    if (key === REVIEW_SECTION_KEY) {
      reviewIds.push(question.id);
      continue;
    }

    if (!key || !known.has(key)) {
      loose.push(question.id);
      continue;
    }

    const ids = grouped.get(key) ?? [];
    ids.push(question.id);
    grouped.set(key, ids);
  }

  const steps: ApplicationWizardStep[] = [];
  for (const section of sections) {
    if (section.key === REVIEW_SECTION_KEY) continue;

    const questionIds = grouped.get(section.key) ?? [];
    if (questionIds.length === 0) continue;

    steps.push({ key: section.key, title: section.title, kind: 'questions', questionIds });
  }

  if (loose.length > 0) {
    steps.push({
      key: 'application',
      title: input.ungroupedTitle,
      kind: 'questions',
      questionIds: loose
    });
  }

  if (input.includeGuardian) {
    const contactIndex = steps.findIndex((step) => step.key === GUARDIAN_AFTER_SECTION);
    const insertAt = contactIndex >= 0 ? contactIndex + 1 : Math.min(1, steps.length);
    steps.splice(insertAt, 0, {
      key: 'guardian',
      title: input.guardianTitle,
      kind: 'guardian',
      questionIds: []
    });
  }

  const reviewSection = sections.find((section) => section.key === REVIEW_SECTION_KEY);
  steps.push({
    key: REVIEW_SECTION_KEY,
    title: reviewSection?.title || input.reviewTitle,
    kind: 'review',
    questionIds: reviewIds
  });

  return steps;
}

/**
 * Index of the first screen that is not finished. Review is that screen when every earlier one is finished.
 */
export function firstIncompleteWizardStep(
  steps: ApplicationWizardStep[],
  complete: (step: ApplicationWizardStep) => boolean
): number {
  const incomplete = steps.findIndex((step) => step.kind !== 'review' && !complete(step));
  if (incomplete >= 0) return incomplete;

  const review = steps.findIndex((step) => step.kind === 'review');

  return review >= 0 ? review : 0;
}

export function groupBySections<T extends { sectionKey?: string }>(
  sections: unknown,
  items: T[],
  untitled: string
): { key: string; title: string; items: T[] }[] {
  const buckets = normalizeApplicationSections(sections).map((section) => ({
    key: section.key,
    title: section.title,
    items: [] as T[]
  }));
  const extra: T[] = [];

  for (const item of items) {
    const bucket = buckets.find((section) => section.key === item.sectionKey);
    if (bucket) bucket.items.push(item);
    else extra.push(item);
  }

  const groups = buckets.filter((section) => section.items.length > 0);
  if (extra.length > 0) groups.push({ key: 'application', title: untitled, items: extra });

  return groups;
}
