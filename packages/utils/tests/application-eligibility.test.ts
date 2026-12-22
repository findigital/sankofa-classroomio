import { describe, expect, it } from 'vitest';

import { FELLOW_APPLICATION_CLOSES_AT, FELLOW_APPLICATION_OPENS_AT } from '../src/constants/application';
import {
  ageAt,
  applicationWindow,
  applicationsOpenLabel,
  dateTimeLocalToInstant,
  isApplicationDocumentKey,
  landingAccentFromOrgTheme,
  publicApplicationPhase,
  publicDocumentView,
  fellowshipAgeDecision,
  requiresGuardianContact,
  requiresGuardianConsent
} from '../src/functions/application-eligibility';
import {
  toggleApplicationChoice,
  validateApplicationAnswers,
  type ApplicationQuestionShape
} from '../src/functions/application-answers';

const opensAt = new Date(FELLOW_APPLICATION_OPENS_AT);
const closesAt = new Date(FELLOW_APPLICATION_CLOSES_AT);
const orgId = '2ef33d04-7131-47e4-a493-25729c2849aa';

describe('application window', () => {
  it('stays closed until the open instant and through the end of the close date in New York', () => {
    expect(applicationWindow(new Date('2026-12-18T04:59:59.999Z'), opensAt, closesAt)).toBe('before_open');
    expect(applicationWindow(opensAt, opensAt, closesAt)).toBe('open');
    expect(applicationWindow(new Date('2027-01-10T15:00:00.000Z'), opensAt, closesAt)).toBe('open');
    expect(applicationWindow(closesAt, opensAt, closesAt)).toBe('open');
    expect(applicationWindow(new Date(closesAt.getTime() + 1), opensAt, closesAt)).toBe('closed');
  });

  it('labels the open date as Dec 18 in America/New_York', () => {
    expect(applicationsOpenLabel(opensAt)).toBe('Applications open Dec 18');
  });

  it('announces a draft before it opens and refuses it while the window is open', () => {
    expect(
      publicApplicationPhase({
        hasForm: true,
        published: false,
        now: new Date('2026-12-06T15:00:00.000Z'),
        opensAt,
        closesAt
      })
    ).toBe('before_open');

    expect(
      publicApplicationPhase({
        hasForm: true,
        published: false,
        now: new Date('2026-12-20T15:00:00.000Z'),
        opensAt,
        closesAt
      })
    ).toBe('unpublished');

    expect(
      publicApplicationPhase({
        hasForm: true,
        published: true,
        now: new Date('2026-12-20T15:00:00.000Z'),
        opensAt,
        closesAt
      })
    ).toBe('open');

    expect(
      publicApplicationPhase({
        hasForm: true,
        published: true,
        now: new Date('2027-02-01T15:00:00.000Z'),
        opensAt,
        closesAt
      })
    ).toBe('closed');

    expect(
      publicApplicationPhase({
        hasForm: false,
        published: false,
        now: opensAt,
        opensAt,
        closesAt
      })
    ).toBe('missing');
  });

  it('reads a New York wall clock as the matching UTC instant', () => {
    expect(dateTimeLocalToInstant('2026-12-18T00:00', 'America/New_York')?.toISOString()).toBe(
      '2026-12-18T05:00:00.000Z'
    );
  });
});

describe('guardian consent age', () => {
  const submittedAt = new Date('2026-12-18T05:00:00.000Z');

  it('requires consent at 16 and 17 and skips it at 15 and 18', () => {
    expect(ageAt('2010-12-18', submittedAt)).toBe(16);
    expect(ageAt('2009-12-18', submittedAt)).toBe(17);
    expect(ageAt('2008-12-18', submittedAt)).toBe(18);
    expect(ageAt('2011-12-18', submittedAt)).toBe(15);
    expect(requiresGuardianConsent(16)).toBe(true);
    expect(requiresGuardianConsent(17)).toBe(true);
    expect(requiresGuardianConsent(15)).toBe(false);
    expect(requiresGuardianConsent(18)).toBe(false);
    expect(requiresGuardianConsent(null)).toBe(false);
  });

  it('uses the New York calendar date, not the UTC date', () => {
    const stillPreviousEvening = new Date('2026-12-18T04:00:00.000Z');

    expect(ageAt('2008-12-18', stillPreviousEvening)).toBe(17);
    expect(ageAt('2008-12-18', submittedAt)).toBe(18);
    expect(requiresGuardianConsent(ageAt('2008-12-18', stillPreviousEvening))).toBe(true);
    expect(requiresGuardianConsent(ageAt('2008-12-18', submittedAt))).toBe(false);
  });
});

describe('fellowship age gate', () => {
  const submittedAt = new Date('2026-12-18T16:00:00.000Z');

  it('accepts ages 16 through 24 and blocks everyone else', () => {
    expect(fellowshipAgeDecision(ageAt('2010-12-18', submittedAt))).toBe('eligible');
    expect(fellowshipAgeDecision(ageAt('2002-12-18', submittedAt))).toBe('eligible');
    expect(fellowshipAgeDecision(ageAt('2010-12-19', submittedAt))).toBe('too_young');
    expect(fellowshipAgeDecision(ageAt('2001-12-18', submittedAt))).toBe('too_old');
    expect(fellowshipAgeDecision(null)).toBe('unknown');
  });

  it('requires a guardian contact for anyone under 18 and does not treat that as permission to apply', () => {
    expect(requiresGuardianContact(16)).toBe(true);
    expect(requiresGuardianContact(17)).toBe(true);
    expect(requiresGuardianContact(15)).toBe(true);
    expect(requiresGuardianContact(18)).toBe(false);
    expect(requiresGuardianContact(null)).toBe(false);
  });
});

describe('private application documents', () => {
  it('accepts only keys stored under that organization application prefix', () => {
    expect(isApplicationDocumentKey(orgId, `${orgId}/applications/resume.pdf`)).toBe(true);
    expect(isApplicationDocumentKey(orgId, `${orgId}/lessons/resume.pdf`)).toBe(false);
    expect(isApplicationDocumentKey(orgId, `other-org/applications/resume.pdf`)).toBe(false);
    expect(isApplicationDocumentKey(orgId, `${orgId}/applications/../secrets.pdf`)).toBe(false);
  });

  it('drops the storage key from the applicant facing document', () => {
    const view = publicDocumentView({
      id: 'doc-1',
      questionId: 'question-1',
      fileName: 'photo-id.pdf',
      storageKey: `${orgId}/applications/secret.pdf`
    });

    expect(view).toEqual({ id: 'doc-1', questionId: 'question-1', fileName: 'photo-id.pdf' });
    expect(view).not.toHaveProperty('storageKey');
  });
});

describe('landing accent from org theme', () => {
  it('keeps the designed palette for the default theme and applies a chosen color', () => {
    expect(landingAccentFromOrgTheme('blue')).toBeUndefined();
    expect(landingAccentFromOrgTheme('')).toBeUndefined();
    expect(landingAccentFromOrgTheme('yellow')).toBe('#facc15');
    expect(landingAccentFromOrgTheme('#112233')).toBe('#112233');
  });
});

describe('application answers', () => {
  const questions: ApplicationQuestionShape[] = [
    {
      id: 'name',
      type: 'short_text',
      label: 'Name',
      required: true,
      options: [],
      config: { role: 'applicant_name' }
    },
    {
      id: 'dob',
      type: 'date',
      label: 'Date of birth',
      required: true,
      options: [],
      config: { role: 'date_of_birth' }
    },
    {
      id: 'industries',
      type: 'multi_choice',
      label: 'Industries',
      required: true,
      options: ['Health and Wellness', 'Other'],
      config: { maxSelections: 2 }
    },
    {
      id: 'photo',
      type: 'file',
      label: 'Photo ID',
      required: true,
      options: [],
      config: {}
    }
  ];

  it('rejects a missing file and too many industry choices', () => {
    const result = validateApplicationAnswers({
      questions,
      answers: {
        name: { text: 'Sample Fellow' },
        dob: { date: '2009-04-02' },
        industries: { choices: ['Health and Wellness', 'Other', 'Health and Wellness'] },
        photo: { documentIds: ['missing'] }
      },
      documentsByQuestion: { photo: ['uploaded'] }
    });

    expect(result.dateOfBirth).toBe('2009-04-02');
    expect(result.errors.map((error) => error.questionId).sort()).toEqual(['industries', 'photo']);
  });

  it('rejects three distinct industry choices when the limit is two', () => {
    const result = validateApplicationAnswers({
      questions: [
        {
          id: 'industries',
          type: 'multi_choice',
          label: 'Select up to 2 industries you are interested in',
          required: true,
          options: ['Health and Wellness', 'Other', 'Fashion, Beauty, and Personal Care'],
          config: { maxSelections: 2 }
        }
      ],
      answers: {
        industries: { choices: ['Health and Wellness', 'Other', 'Fashion, Beauty, and Personal Care'] }
      },
      documentsByQuestion: {}
    });

    expect(result.errors).toEqual([{ questionId: 'industries', message: 'Choose 2 or fewer.' }]);
  });

  it('blocks a third industry selection and keeps the first two', () => {
    const blocked = toggleApplicationChoice({
      current: ['Health and Wellness', 'Other'],
      option: 'Fashion, Beauty, and Personal Care',
      checked: true,
      maxSelections: 2
    });

    expect(blocked).toEqual({
      choices: ['Health and Wellness', 'Other'],
      error: 'Choose 2 or fewer.'
    });
  });

  it('still rejects three industry choices on submit when they are already stored', () => {
    const result = validateApplicationAnswers({
      questions: [
        {
          id: 'industries',
          type: 'multi_choice',
          label: 'Select up to 2 industries you are interested in',
          required: true,
          options: ['Health and Wellness', 'Other', 'Fashion, Beauty, and Personal Care'],
          config: { maxSelections: 2 }
        }
      ],
      answers: {
        industries: { choices: ['Health and Wellness', 'Other', 'Fashion, Beauty, and Personal Care'] }
      },
      documentsByQuestion: {}
    });

    expect(result.errors).toEqual([{ questionId: 'industries', message: 'Choose 2 or fewer.' }]);
  });

  it('requires the Other follow-up only when Other is selected', () => {
    const learnAbout: ApplicationQuestionShape[] = [
      {
        id: 'learn',
        type: 'multi_choice',
        label: 'How did you learn about the program?',
        required: true,
        options: ['School', 'Friend', 'Social media', 'Info session', 'Community group', 'Other'],
        config: {}
      },
      {
        id: 'learn-other',
        type: 'short_text',
        label: 'If you chose Other, tell us how you learned about the program',
        required: false,
        options: [],
        config: { showWhenQuestionId: 'learn', showWhenChoice: 'Other' }
      }
    ];

    const hidden = validateApplicationAnswers({
      questions: learnAbout,
      answers: { learn: { choices: ['School'] } },
      documentsByQuestion: {}
    });
    const missingOther = validateApplicationAnswers({
      questions: learnAbout,
      answers: { learn: { choices: ['Other'] } },
      documentsByQuestion: {}
    });
    const filledOther = validateApplicationAnswers({
      questions: learnAbout,
      answers: { learn: { choices: ['Other'] }, 'learn-other': { text: 'A flyer at the library' } },
      documentsByQuestion: {}
    });

    expect(hidden.errors).toEqual([]);
    expect(missingOther.errors).toEqual([{ questionId: 'learn-other', message: 'This question is required.' }]);
    expect(filledOther.errors).toEqual([]);
  });
});
