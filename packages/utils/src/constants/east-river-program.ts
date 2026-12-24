export const EAST_RIVER_PROGRAM = {
  name: 'East River Youth Entrepreneurial Fellowship',
  length: '11-month',
  // Start and end dates are pending ERFSC confirmation.
  dates: ''
} as const;

export const EAST_RIVER_SITE_NAME = 'east-river';
export const EAST_RIVER_LEGACY_SITE_NAME = 'sankofa-futures';

export function canonicalEastRiverSiteName(siteName: string): string {
  return siteName === EAST_RIVER_LEGACY_SITE_NAME ? EAST_RIVER_SITE_NAME : siteName;
}

export function isEastRiverSite(siteName: string | null | undefined): boolean {
  return siteName === EAST_RIVER_SITE_NAME || siteName === EAST_RIVER_LEGACY_SITE_NAME;
}

/**
 * Old admin links and the local `?org=` param. Returns a Location value, or null.
 * A hostname change is absolute so the subdomain moves with the path.
 */
export function eastRiverLegacyLocation(url: URL): string | null {
  const next = new URL(url);
  let changed = false;

  const prefix = `/org/${EAST_RIVER_LEGACY_SITE_NAME}`;
  if (next.pathname === prefix || next.pathname.startsWith(`${prefix}/`)) {
    next.pathname = `/org/${EAST_RIVER_SITE_NAME}${next.pathname.slice(prefix.length)}`;
    changed = true;
  }

  if (next.searchParams.get('org') === EAST_RIVER_LEGACY_SITE_NAME) {
    next.searchParams.set('org', EAST_RIVER_SITE_NAME);
    changed = true;
  }

  const labels = next.hostname.split('.');
  if (labels[0] === EAST_RIVER_LEGACY_SITE_NAME && labels.length > 1) {
    labels[0] = EAST_RIVER_SITE_NAME;
    next.hostname = labels.join('.');
    changed = true;
  }

  if (!changed) return null;
  if (next.origin !== url.origin) return next.toString();

  return `${next.pathname}${next.search}${next.hash}`;
}

type EastRiverProgramCopy = {
  name: string;
  length: string;
  dates?: string;
};

function meetingSentence(dates: string | undefined): string {
  const confirmed = dates?.trim();
  if (!confirmed) return 'We meet one Saturday a month in Ward 7.';

  return `We meet one Saturday a month in Ward 7, ${confirmed}.`;
}

export function eastRiverHeroSubheading(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `The ${program.name} is an ${program.length} fellowship for young people in Ward 7. Fellows build a venture that serves their community, learn the money skills that give it staying power, and work toward a $10,000 investment portfolio. They earn industry certifications along the way. ${meetingSentence(program.dates)}`;
}

export function eastRiverPathDescription(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `An ${program.length} path from an idea to a business with staying power. ${meetingSentence(program.dates)}`;
}

export function eastRiverCalloutHeading(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `Why the ${program.name}`;
}

export function eastRiverCalloutBody(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `The ${program.name} is for young people in Ward 7. Fellows build businesses that serve their community and learn the money skills that make them last. They earn industry certifications along the way.`;
}

export function eastRiverLeaveWith(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `After the ${program.length} fellowship, every fellow walks out with four things.`;
}

export function eastRiverPortfolioCard(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `An investment portfolio you work toward across the ${program.length} fellowship.`;
}

export function eastRiverApplyBlurb(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `For ages 16 to 24. An ${program.length} fellowship, one Saturday a month in Ward 7.`;
}

export const EAST_RIVER_MARQUEE_ITEMS = [
  'Build a real venture',
  'Ages 16 to 24',
  'Ward 7',
  '11 months',
  '$10,000 portfolio goal',
  'One Saturday a month',
  'Real mentors',
  'Pitch day'
] as const;

export function eastRiverImpactStats(): {
  label: string;
  value: string;
  countTo?: number;
  prefix?: string;
}[] {
  return [
    { label: 'Portfolio goal', value: '$10,000', countTo: 10000, prefix: '$' },
    { label: 'Months', value: '11', countTo: 11 },
    { label: 'Ages', value: '16 to 24' },
    { label: 'Where', value: 'Ward 7' }
  ];
}

export function eastRiverPathMilestones(): { title: string; description: string }[] {
  return [
    {
      title: 'Launch',
      description:
        'Fellows begin the fellowship in Ward 7 and start building a venture that serves their community. The cohort meets one Saturday a month.'
    },
    {
      title: 'Build',
      description: 'Fellows develop the venture and learn the money skills that give it staying power.'
    },
    {
      title: 'Invest & Certify',
      description: 'Fellows work toward a $10,000 investment portfolio and earn industry certifications along the way.'
    },
    {
      title: 'Pitch Day',
      description: 'Fellows share the venture they built for their community in Ward 7.'
    }
  ];
}

export function eastRiverDossierStats(
  program: EastRiverProgramCopy = EAST_RIVER_PROGRAM
): { label: string; value: string }[] {
  const stats = [
    { label: 'Portfolio goal', value: '$10,000' },
    { label: 'Length', value: program.length },
    { label: 'Sessions', value: 'One Saturday a month' },
    { label: 'Where', value: 'Ward 7' }
  ];
  const confirmed = program.dates?.trim();
  if (confirmed) stats.push({ label: 'When', value: confirmed });

  return stats;
}

export function eastRiverApplicationReceivedSubject(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `We received your ${program.name} application`;
}

export function eastRiverApplicationAlertSubject(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `New ${program.name} application`;
}

export function eastRiverDataUseNotice(): string {
  return 'The documents you upload are used only to verify this application. They are deleted automatically 90 days after you submit. Everything else you enter is kept so WDCEP can review your application.';
}

export function eastRiverApplicationTimeline(): string {
  return 'Applications close on January 19, 2027 at 11:59 PM Eastern Time.';
}

export function eastRiverAgeIneligibleMessage(): string {
  return 'Thanks for your interest. This fellowship is for young people ages 16 to 24, so this application cannot be submitted. Leave your name and email if you would like East River to keep a record of your interest.';
}

export function eastRiverWardOutsideMessage(): string {
  return 'Thanks for your interest. That address is outside Ward 7, the area this program serves, so this application cannot be submitted. Leave your name and email if you would like East River to keep a record of your interest.';
}

export function eastRiverWardEligibleMessage(): string {
  return 'This address is in Ward 7. You can continue the application.';
}

export function eastRiverAddressUnavailableMessage(): string {
  return "We couldn't verify your address right now. Please check it and try again.";
}

export function eastRiverGuardianConsent(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `I am this applicant's parent or guardian. I consent to them applying to the ${program.name} and to East River contacting me about this application. The information I provided is accurate.`;
}

export function eastRiverFellowFormDescription(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `Cohort 2 application to the ${program.name} for young people ages 16 to 24 who live in Ward 7 and can commit to the full ${program.length} fellowship.`;
}

export function eastRiverMentorFormDescription(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `A starter mentor application for the ${program.name}.`;
}

export function eastRiverCommitmentQuestion(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `Are you able to commit to the full ${program.length} fellowship if selected?`;
}

export function eastRiverCommitmentFitQuestion(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `What makes you a strong fit for the full ${program.length} fellowship focused on learning, growth, and follow through?`;
}

export function eastRiverParticipationObstacleQuestion(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `Is there anything that could make it difficult to fully participate for the full ${program.length} fellowship?`;
}

export const EAST_RIVER_FELLOW_FORM_TITLE = `${EAST_RIVER_PROGRAM.name} Application, Cohort 2`;
export const EAST_RIVER_MENTOR_FORM_TITLE = `${EAST_RIVER_PROGRAM.name} Mentor Application`;
