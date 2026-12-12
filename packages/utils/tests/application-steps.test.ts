import { describe, expect, it } from 'vitest';

import {
  applicationWizardSteps,
  firstIncompleteWizardStep,
  groupBySections,
  normalizeApplicationSections
} from '../src/functions/application-steps';

const fellowSections = [
  { key: 'eligibility', title: 'Eligibility' },
  { key: 'contact', title: 'Contact' },
  { key: 'education', title: 'Background and education' },
  { key: 'idea', title: 'Your idea' },
  { key: 'commitment', title: 'Commitment' },
  { key: 'references', title: 'References' },
  { key: 'documents', title: 'Documents' },
  { key: 'review', title: 'Review' }
];

function question(id: string, position: number, section: string) {
  return { id, position, config: { section } };
}

describe('application wizard steps', () => {
  const questions = [
    question('dob', 1, 'eligibility'),
    question('ward', 2, 'eligibility'),
    question('address', 3, 'eligibility'),
    question('name', 7, 'contact'),
    question('school', 8, 'education'),
    question('idea', 13, 'idea'),
    question('commit', 6, 'commitment'),
    question('reference', 22, 'references'),
    question('id-file', 41, 'documents'),
    question('certify', 45, 'review')
  ];

  it('keeps eligibility first, hides review questions on their own screen, and adds guardian after contact', () => {
    const steps = applicationWizardSteps({
      sections: fellowSections,
      questions,
      includeGuardian: true,
      guardianTitle: 'Parent or guardian',
      reviewTitle: 'Review',
      ungroupedTitle: 'Application'
    });

    expect(steps.map((step) => step.title)).toEqual([
      'Eligibility',
      'Contact',
      'Parent or guardian',
      'Background and education',
      'Your idea',
      'Commitment',
      'References',
      'Documents',
      'Review'
    ]);
    expect(steps[0]?.questionIds).toEqual(['dob', 'ward', 'address']);
    expect(steps.at(-1)).toMatchObject({ kind: 'review', questionIds: ['certify'] });
  });

  it('omits guardian at 18 or older and still resumes on the first unfinished screen', () => {
    const steps = applicationWizardSteps({
      sections: fellowSections,
      questions,
      includeGuardian: false,
      guardianTitle: 'Parent or guardian',
      reviewTitle: 'Review',
      ungroupedTitle: 'Application'
    });

    expect(steps.some((step) => step.kind === 'guardian')).toBe(false);
    const index = firstIncompleteWizardStep(steps, (step) => step.key === 'eligibility' || step.key === 'contact');

    expect(steps[index]?.key).toBe('education');
  });

  it('puts a mentor background check on the references screen and groups admin answers by section title', () => {
    const steps = applicationWizardSteps({
      sections: [
        { key: 'contact', title: 'Contact' },
        { key: 'expertise', title: 'Organization and expertise' },
        { key: 'availability', title: 'Availability' },
        { key: 'references', title: 'References and background check' }
      ],
      questions: [
        question('name', 1, 'contact'),
        question('org', 4, 'expertise'),
        question('days', 6, 'availability'),
        question('refs', 8, 'references'),
        question('check', 9, 'references')
      ],
      includeGuardian: false,
      guardianTitle: 'Parent or guardian',
      reviewTitle: 'Review',
      ungroupedTitle: 'Application'
    });

    expect(steps.map((step) => step.key)).toEqual(['contact', 'expertise', 'availability', 'references', 'review']);
    expect(steps[3]?.questionIds).toEqual(['refs', 'check']);

    const groups = groupBySections(
      [{ key: 'contact', title: 'Contact' }],
      [
        { sectionKey: 'contact', label: 'Name' },
        { sectionKey: '', label: 'Extra' }
      ],
      'Other answers'
    );

    expect(groups.map((group) => group.title)).toEqual(['Contact', 'Other answers']);
    expect(normalizeApplicationSections([{ key: ' contact ', title: ' Contact ' }])).toEqual([
      { key: 'contact', title: 'Contact' }
    ]);
  });
});
