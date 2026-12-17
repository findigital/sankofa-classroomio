import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { eastRiverLegacyLocation } from '../src/constants/east-river-program';

describe('East River site name', () => {
  it('redirects the old admin path and keeps the rest of the URL', () => {
    const applications = eastRiverLegacyLocation(
      new URL('https://app.example.com/org/sankofa-futures/applications?status=new')
    );
    const root = eastRiverLegacyLocation(new URL('https://app.example.com/org/sankofa-futures'));

    expect(applications).toBe('/org/east-river/applications?status=new');
    expect(root).toBe('/org/east-river');
  });

  it('leaves a different organization path alone', () => {
    const location = eastRiverLegacyLocation(new URL('https://app.example.com/org/udemy-test/courses'));

    expect(location).toBeNull();
  });

  it('rewrites the local org query and a sankofa-futures subdomain', () => {
    const query = eastRiverLegacyLocation(new URL('http://localhost:5173/apply?org=sankofa-futures&step=1'));
    const subdomain = eastRiverLegacyLocation(new URL('https://sankofa-futures.classroomio.com/mentor?ref=email'));

    expect(query).toBe('/apply?org=east-river&step=1');
    expect(subdomain).toBe('https://east-river.classroomio.com/mentor?ref=email');
  });

  it('renames only sankofa-futures when east-river is not already taken', () => {
    const migration = readFileSync(
      new URL('../../db/src/migrations/0061_east_river_site_name.sql', import.meta.url),
      'utf8'
    );

    expect(migration).toContain(`"siteName" = 'east-river'`);
    expect(migration).toContain(`"siteName" = 'sankofa-futures'`);
    expect(migration).toContain('NOT EXISTS');
  });
});
