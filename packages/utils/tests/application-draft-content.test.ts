import { describe, expect, it } from 'vitest';

import { applicationDraftHasContent } from '../src/functions/application-answers';

describe('application draft content', () => {
  it('treats an empty visit as nothing to store', () => {
    expect(applicationDraftHasContent({})).toBe(false);
    expect(
      applicationDraftHasContent(
        { name: { text: '   ' }, choice: { choices: [] }, file: { documentIds: [] }, agree: { checked: false } },
        { guardianName: '', relationship: '', email: '', phone: '', accepted: false }
      )
    ).toBe(false);
  });

  it('stores a draft once a fellow or mentor has entered something', () => {
    expect(applicationDraftHasContent({ name: { text: 'Avery' } })).toBe(true);
    expect(applicationDraftHasContent({ born: { date: '2008-04-02' } })).toBe(true);
    expect(applicationDraftHasContent({ certify: { checked: true } })).toBe(true);
    expect(applicationDraftHasContent({ hear: { choices: ['School'] } })).toBe(true);
    expect(applicationDraftHasContent({ proof: { documentIds: ['doc-1'] } })).toBe(true);
    expect(applicationDraftHasContent({}, { email: 'guardian@example.com' })).toBe(true);
  });
});
