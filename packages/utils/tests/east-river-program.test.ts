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
  eastRiverMentorAvailabilityHelp,
  eastRiverMentorFormDescription,
  eastRiverHeroSubheading,
  eastRiverImpactStats,
  eastRiverLeaveWith,
  eastRiverParticipationObstacleQuestion,
  eastRiverPathDescription,
  eastRiverPathMilestones,
  eastRiverPortfolioCard,
  eastRiverSessionAttendanceQuestion,
  EAST_RIVER_MARQUEE_ITEMS
} from '../src/constants/east-river-program';

const historicalMigrationPaths = [
  new URL('../../db/src/migrations/0055_application_forms.sql', import.meta.url),
  new URL('../../db/src/migrations/0056_east_river_program_copy.sql', import.meta.url)
];

const copyMigrationPath = new URL('../../db/src/migrations/0064_east_river_wdcep_copy.sql', import.meta.url);
const cohort2DetailsMigrationPath = new URL(
  '../../db/src/migrations/0065_east_river_remove_cohort2_details.sql',
  import.meta.url
);

const removedDetailPattern =
  /11-month|11 month|11 months|eleven months|one Saturday a month|One Saturday a month|\$10,000|\$10k|10,000 portfolio|investment portfolio/i;

describe('East River program copy', () => {
  it('builds the hero from the shared program name and leaves dates empty', () => {
    const hero = eastRiverHeroSubheading();

    expect(EAST_RIVER_PROGRAM.name).toBe('East River Youth Entrepreneurial Fellowship');
    expect(EAST_RIVER_PROGRAM.dates).toBe('');
    expect(hero).toBe(
      'The East River Youth Entrepreneurial Fellowship is a fellowship for young people in Ward 7. Fellows build a venture that serves their community, learn the money skills that give it staying power, and receive guaranteed monthly income. They earn industry certifications along the way.'
    );
    expect(hero).not.toMatch(/18-month|July 2026|December 2027|Manifest Station/);
    expect(hero).not.toMatch(removedDetailPattern);
    expect(eastRiverPathDescription()).toBe('A path from an idea to a business with staying power.');
    expect(eastRiverApplyBlurb()).toBe('For ages 16 to 24. A fellowship in Ward 7.');
    expect(eastRiverLeaveWith()).toBe('Every fellow walks out with four things.');
    expect(eastRiverPortfolioCard()).toBe('Fellows receive guaranteed monthly income.');
    expect(eastRiverDossierStats()).toEqual([
      { label: 'Ages', value: '16 to 24' },
      { label: 'Where', value: 'Ward 7' },
      { label: 'Income', value: 'Guaranteed monthly income' }
    ]);
    expect(eastRiverApplicationReceivedSubject()).toBe(
      'We received your East River Youth Entrepreneurial Fellowship application'
    );
    expect(eastRiverGuardianConsent()).toContain('applying to the East River Youth Entrepreneurial Fellowship');
    expect(EAST_RIVER_FELLOW_FORM_TITLE).toBe('East River Youth Entrepreneurial Fellowship Application, Cohort 2');
    expect(EAST_RIVER_MENTOR_FORM_TITLE).toBe('East River Youth Entrepreneurial Fellowship Mentor Application');
    expect(eastRiverCommitmentQuestion()).toBe('Are you able to commit to the fellowship if selected?');
    expect(eastRiverCommitmentFitQuestion()).toBe(
      'What makes you a strong fit for the fellowship focused on learning, growth, and follow through?'
    );
    expect(eastRiverParticipationObstacleQuestion()).toBe(
      'Is there anything that could make it difficult to fully participate in the fellowship?'
    );
    expect(eastRiverSessionAttendanceQuestion()).toBe('Are you able to attend fellowship sessions if selected?');
    expect(eastRiverMentorAvailabilityHelp()).toBe('Include the days and times you can meet.');
    expect(eastRiverFellowFormDescription()).toBe(
      'Cohort 2 application to the East River Youth Entrepreneurial Fellowship for young people ages 16 to 24 who live in Ward 7 and can commit to the fellowship.'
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
      'Guaranteed monthly income',
      'Real mentors',
      'Pitch day'
    ]);
    expect(eastRiverImpactStats().map((stat) => stat.value)).toEqual([
      'Guaranteed monthly income',
      '16 to 24',
      'Ward 7',
      'Real mentors'
    ]);
    expect(eastRiverPathMilestones().map((item) => item.title)).toEqual([
      'Launch',
      'Build',
      'Invest & Certify',
      'Pitch Day'
    ]);
    const publicBits = [
      hero,
      eastRiverPathDescription(),
      eastRiverApplyBlurb(),
      eastRiverLeaveWith(),
      eastRiverPortfolioCard(),
      eastRiverFellowFormDescription(),
      eastRiverCommitmentQuestion(),
      eastRiverCommitmentFitQuestion(),
      eastRiverParticipationObstacleQuestion(),
      eastRiverSessionAttendanceQuestion(),
      eastRiverMentorAvailabilityHelp(),
      ...EAST_RIVER_MARQUEE_ITEMS,
      ...eastRiverImpactStats().flatMap((stat) => [stat.label, stat.value]),
      ...eastRiverDossierStats().flatMap((stat) => [stat.label, stat.value]),
      ...eastRiverPathMilestones().flatMap((item) => [item.title, item.description])
    ];
    expect(publicBits.join(' ')).not.toMatch(removedDetailPattern);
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
      expect(migration).toContain('Are you able to commit to the full 11-month fellowship if selected?');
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

  it('rewrites stored East River copy without touching submissions or drafts', () => {
    const migration = readFileSync(cohort2DetailsMigrationPath, 'utf8');

    expect(migration).toContain(eastRiverHeroSubheading());
    expect(migration).toContain(eastRiverPathDescription());
    expect(migration).toContain(eastRiverApplyBlurb());
    expect(migration).toContain(eastRiverLeaveWith());
    expect(migration).toContain(eastRiverPortfolioCard());
    expect(migration).toContain(eastRiverFellowFormDescription());
    expect(migration).toContain(eastRiverCommitmentQuestion());
    expect(migration).toContain(eastRiverCommitmentFitQuestion());
    expect(migration).toContain(eastRiverParticipationObstacleQuestion());
    expect(migration).toContain(eastRiverSessionAttendanceQuestion());
    expect(migration).toContain(eastRiverMentorAvailabilityHelp());
    expect(migration).toContain('Guaranteed monthly income');
    expect(migration).toContain('2ef33d04-7131-47e4-a493-25729c2849aa');
    expect(migration).toContain('c0e2f001-0000-4000-8000-000000000001');
    expect(migration).toContain('c0e2f001-0000-4000-8000-000000000002');
    expect(migration).not.toMatch(/application_submission|application_draft|application_document|application_answer/i);
    expect(migration).not.toMatch(/DELETE FROM/i);
  });
});
