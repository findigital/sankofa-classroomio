import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  EAST_RIVER_FELLOW_FORM_TITLE,
  EAST_RIVER_MENTOR_FORM_TITLE,
  EAST_RIVER_PROGRAM,
  eastRiverApplicationReceivedSubject,
  eastRiverCommitmentFitQuestion,
  eastRiverCommitmentQuestion,
  eastRiverDossierStats,
  eastRiverFellowFormDescription,
  eastRiverGuardianConsent,
  eastRiverHeroSubheading,
  eastRiverParticipationObstacleQuestion,
  eastRiverPathDescription
} from '../src/constants/east-river-program';

const migrationPaths = [
  new URL('../../db/src/migrations/0055_application_forms.sql', import.meta.url),
  new URL('../../db/src/migrations/0056_east_river_program_copy.sql', import.meta.url)
];

describe('East River program copy', () => {
  it('builds the hero from the shared length and leaves dates empty', () => {
    const hero = eastRiverHeroSubheading();

    expect(EAST_RIVER_PROGRAM.name).toBe('East River Entrepreneur Fellowship');
    expect(EAST_RIVER_PROGRAM.length).toBe('11-month');
    expect(EAST_RIVER_PROGRAM.dates).toBe('');
    expect(hero).toBe(
      'The East River Entrepreneur Fellowship is an 11-month fellowship for young people in Ward 7. Fellows build a venture that serves their community, learn the money skills that give it staying power, and work toward a $10,000 investment portfolio. They earn industry certifications along the way. We meet one Saturday a month at The Manifest Station.'
    );
    expect(hero).not.toMatch(/18-month|July 2026|December 2027/);
    expect(eastRiverPathDescription()).toBe(
      'An 11-month path from an idea to a business with staying power. We meet one Saturday a month at The Manifest Station.'
    );
    expect(eastRiverDossierStats().map((stat) => stat.label)).toEqual([
      'Portfolio goal',
      'Length',
      'Sessions',
      'Where'
    ]);
    expect(eastRiverApplicationReceivedSubject()).toBe(
      'We received your East River Entrepreneur Fellowship application'
    );
    expect(eastRiverGuardianConsent()).toContain('applying to the East River Entrepreneur Fellowship');
    expect(EAST_RIVER_FELLOW_FORM_TITLE).toBe('East River Entrepreneur Fellowship Application, Cohort 2');
    expect(EAST_RIVER_MENTOR_FORM_TITLE).toBe('East River Entrepreneur Fellowship Mentor Application');
    expect(eastRiverCommitmentQuestion()).toBe('Are you able to commit to the full 11-month fellowship if selected?');
    expect(eastRiverFellowFormDescription()).toContain('commit to the full 11-month fellowship');
    expect(eastRiverFellowFormDescription()).not.toMatch(/two years/);
  });

  it('keeps the seeded landing and forms on the same name and length', () => {
    const hero = eastRiverHeroSubheading();
    const followUp = readFileSync(migrationPaths[1], 'utf8');

    expect(followUp).toContain(hero);
    expect(followUp).toContain(eastRiverPathDescription());
    expect(followUp).toContain(EAST_RIVER_FELLOW_FORM_TITLE);
    expect(followUp).toContain(EAST_RIVER_MENTOR_FORM_TITLE);
    expect(followUp).toContain('"label":"Length","value":"11-month"');
    expect(followUp).toContain(eastRiverCommitmentQuestion());
    expect(followUp).toContain(eastRiverCommitmentFitQuestion());
    expect(followUp).toContain(eastRiverParticipationObstacleQuestion());
    expect(followUp).toContain(eastRiverFellowFormDescription());
    expect(followUp).not.toMatch(/18-month|July 2026|Jul 2026|Six quarters|18 modules|"Quarters"|two years|two year/);

    for (const migrationPath of migrationPaths) {
      const migration = readFileSync(migrationPath, 'utf8');
      expect(migration).toContain(hero);
      expect(migration).toContain(eastRiverCommitmentQuestion());
      expect(migration).not.toMatch(/18-month|July 2026 through December 2027|Jul 2026 to Dec 2027|two years|two year/);
    }
  });
});
