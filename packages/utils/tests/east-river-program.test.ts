import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  EAST_RIVER_FELLOW_FORM_TITLE,
  EAST_RIVER_MENTOR_FORM_TITLE,
  EAST_RIVER_PROGRAM,
  eastRiverApplicationReceivedSubject,
  eastRiverApplyBlurb,
  eastRiverCalloutBody,
  eastRiverCalloutHeading,
  eastRiverCommitmentFitQuestion,
  eastRiverCommitmentQuestion,
  eastRiverDataUseNotice,
  eastRiverDossierStats,
  eastRiverFellowFormDescription,
  eastRiverGuardianConsent,
  eastRiverMentorFormDescription,
  eastRiverHeroSubheading,
  eastRiverImpactStats,
  eastRiverParticipationObstacleQuestion,
  eastRiverPathDescription,
  eastRiverPathMilestones,
  EAST_RIVER_MARQUEE_ITEMS
} from '../src/constants/east-river-program';

const historicalMigrationPaths = [
  new URL('../../db/src/migrations/0055_application_forms.sql', import.meta.url),
  new URL('../../db/src/migrations/0056_east_river_program_copy.sql', import.meta.url)
];

const copyMigrationPath = new URL('../../db/src/migrations/0064_east_river_wdcep_copy.sql', import.meta.url);

describe('East River program copy', () => {
  it('builds the hero from the shared length and leaves dates empty', () => {
    const hero = eastRiverHeroSubheading();

    expect(EAST_RIVER_PROGRAM.name).toBe('East River Youth Entrepreneurial Fellowship');
    expect(EAST_RIVER_PROGRAM.length).toBe('11-month');
    expect(EAST_RIVER_PROGRAM.dates).toBe('');
    expect(hero).toBe(
      'The East River Youth Entrepreneurial Fellowship is an 11-month fellowship for young people in Ward 7. Fellows build a venture that serves their community, learn the money skills that give it staying power, and work toward a $10,000 investment portfolio. They earn industry certifications along the way. We meet one Saturday a month in Ward 7.'
    );
    expect(hero).not.toMatch(/18-month|July 2026|December 2027|Manifest Station/);
    expect(eastRiverPathDescription()).toBe(
      'An 11-month path from an idea to a business with staying power. We meet one Saturday a month in Ward 7.'
    );
    expect(eastRiverApplyBlurb()).toBe('For ages 16 to 24. An 11-month fellowship, one Saturday a month in Ward 7.');
    expect(eastRiverDossierStats()).toEqual([
      { label: 'Portfolio goal', value: '$10,000' },
      { label: 'Length', value: '11-month' },
      { label: 'Sessions', value: 'One Saturday a month' },
      { label: 'Where', value: 'Ward 7' }
    ]);
    expect(eastRiverApplicationReceivedSubject()).toBe(
      'We received your East River Youth Entrepreneurial Fellowship application'
    );
    expect(eastRiverGuardianConsent()).toContain('applying to the East River Youth Entrepreneurial Fellowship');
    expect(EAST_RIVER_FELLOW_FORM_TITLE).toBe('East River Youth Entrepreneurial Fellowship Application, Cohort 2');
    expect(EAST_RIVER_MENTOR_FORM_TITLE).toBe('East River Youth Entrepreneurial Fellowship Mentor Application');
    expect(eastRiverCommitmentQuestion()).toBe('Are you able to commit to the full 11-month fellowship if selected?');
    expect(eastRiverFellowFormDescription()).toBe(
      'Cohort 2 application to the East River Youth Entrepreneurial Fellowship for young people ages 16 to 24 who live in Ward 7 and can commit to the full 11-month fellowship.'
    );
    expect(eastRiverMentorFormDescription()).toBe(
      'A starter mentor application for the East River Youth Entrepreneurial Fellowship.'
    );
    expect(eastRiverCalloutHeading()).toBe('Why the East River Youth Entrepreneurial Fellowship');
    expect(eastRiverCalloutBody()).toContain('East River Youth Entrepreneurial Fellowship');
    expect(eastRiverDataUseNotice()).toContain('so WDCEP can review your application');
    expect(eastRiverDataUseNotice()).not.toContain('so East River can review');
    expect(EAST_RIVER_MARQUEE_ITEMS).toEqual([
      'Build a real venture',
      'Ages 16 to 24',
      'Ward 7',
      '11 months',
      '$10,000 portfolio goal',
      'One Saturday a month',
      'Real mentors',
      'Pitch day'
    ]);
    expect(eastRiverImpactStats().map((stat) => stat.value)).toEqual(['$10,000', '11', '16 to 24', 'Ward 7']);
    expect(eastRiverPathMilestones().map((item) => item.title)).toEqual([
      'Launch',
      'Build',
      'Invest & Certify',
      'Pitch Day'
    ]);
    const publicBits = [
      ...EAST_RIVER_MARQUEE_ITEMS,
      ...eastRiverImpactStats().flatMap((stat) => [stat.label, stat.value]),
      ...eastRiverPathMilestones().flatMap((item) => [item.title, item.description])
    ];
    expect(publicBits.join(' ')).not.toMatch(/[-–—]/);
    expect(eastRiverFellowFormDescription()).not.toMatch(/two years|Draft for review|admin review/);
    expect(eastRiverMentorFormDescription()).not.toMatch(/Draft for review|Marcus can edit/);
  });

  it('updates seeded landing and forms through the follow-up copy migration', () => {
    const followUp = readFileSync(copyMigrationPath, 'utf8');

    expect(followUp).toContain('East River Youth Entrepreneurial Fellowship');
    expect(followUp).toContain('in Ward 7');
    expect(followUp).toContain('so WDCEP can review');
    expect(followUp).toContain('Operated by the Washington DC Economic Partnership');
    expect(followUp).toContain('Apply now');
    expect(followUp).toContain('Applications open Dec 7');
    expect(followUp).toContain('"maxSelections": 2');
    expect(followUp).toContain("'in Ward 7'");
    expect(followUp).toContain("'Ward 7'");

    for (const migrationPath of historicalMigrationPaths) {
      const migration = readFileSync(migrationPath, 'utf8');
      expect(migration).toContain(eastRiverCommitmentQuestion());
      expect(migration).not.toMatch(
        /18-month|July 2026 through December 2027|Jul 2026 to Dec 2027|two years|two year|Draft for review|Marcus can edit it before it opens|Admin review: this option list is incomplete|Some option lists are incomplete and marked for admin review|did not include a list of ways people hear about the program|did not include learning style options/
      );
    }

    const publicNotes = readFileSync(
      new URL('../../db/src/migrations/0057_east_river_public_form_notes.sql', import.meta.url),
      'utf8'
    );
    expect(publicNotes).toContain('Draft for review. ');
    expect(publicNotes).toContain(' Some option lists are incomplete and marked for admin review.');
    expect(publicNotes).toContain(' Marcus can edit it before it opens.');
    expect(publicNotes).toContain('Admin review: this option list is incomplete.');
    expect(publicNotes).toContain(
      'Admin review: the source form did not include a list of ways people hear about the program.'
    );
    expect(publicNotes).toContain('Admin review: the source form did not include learning style options.');
  });
});
