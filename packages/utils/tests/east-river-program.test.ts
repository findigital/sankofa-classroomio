import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { EAST_RIVER_PROGRAM, eastRiverHeroSubheading } from '../src/constants/east-river-program';

describe('East River program copy', () => {
  it('builds the hero from the shared length and dates', () => {
    const hero = eastRiverHeroSubheading();

    expect(EAST_RIVER_PROGRAM.length).toBe('18-month');
    expect(EAST_RIVER_PROGRAM.dates).toBe('July 2026 through December 2027');
    expect(hero).toBe(
      'An 18-month fellowship for young people in Ward 7. Fellows build a venture that serves their community, learn the money skills that give it staying power, and work toward a $10,000 investment portfolio. They earn industry certifications along the way. We meet one Saturday a month at The Manifest Station, July 2026 through December 2027.'
    );
  });

  it('keeps the seeded landing hero on the same length and dates', () => {
    const migration = readFileSync(
      new URL('../../db/src/migrations/0055_application_forms.sql', import.meta.url),
      'utf8'
    );
    const hero = eastRiverHeroSubheading();

    expect(migration.split(hero).length - 1).toBe(2);
    expect(migration).toContain('"When","value":"Jul 2026 to Dec 2027"');
    expect(migration).toContain('"Quarters","value":"6"');
    expect(migration).toContain('"Modules","value":"18"');
    expect(migration).toContain('Six quarters and 18 modules');
  });
});
