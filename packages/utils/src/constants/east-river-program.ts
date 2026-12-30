export const EAST_RIVER_PROGRAM = {
  name: 'East River Youth Entrepreneurial Fellowship',
  // Start and end dates are pending ERFSC confirmation.
  dates: ''
} as const;

export const EAST_RIVER_LOGO_ALT = EAST_RIVER_PROGRAM.name;

export const EAST_RIVER_WORDMARK = {
  src: '/landing/east-river/wordmark.png',
  srcWebp: '/landing/east-river/wordmark.webp',
  srcOnDark: '/landing/east-river/wordmark-on-dark.png',
  srcOnDarkWebp: '/landing/east-river/wordmark-on-dark.webp',
  width: 1225,
  height: 145
} as const;

export const EAST_RIVER_MARK = {
  src: '/landing/east-river/mark.png',
  srcWebp: '/landing/east-river/mark.webp',
  srcOnDark: '/landing/east-river/mark-on-dark.png',
  srcOnDarkWebp: '/landing/east-river/mark-on-dark.webp',
  width: 246,
  height: 96
} as const;

export const EAST_RIVER_FAVICON = {
  ico: '/landing/east-river/favicon.ico',
  appleTouch: '/landing/east-river/apple-touch-icon.png',
  icon192: '/landing/east-river/icon-192.png',
  icon512: '/landing/east-river/icon-512.png'
} as const;

export const EAST_RIVER_BRAND = {
  navy: '#0D2A68',
  blue: '#1766D9',
  red: '#FB182D',
  pink: '#FD87BC',
  green: '#21C02B',
  gold: '#FFB81F',
  cyan: '#A5EBF3',
  purple: '#5A01A7'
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
  dates?: string;
};

export function eastRiverHeroSubheading(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `The ${program.name} is a fellowship for young people in Ward 7. Fellows build a venture that serves their community, learn the money skills that give it staying power, and receive guaranteed monthly income. They earn industry certifications along the way.`;
}

export function eastRiverPathDescription(_program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return 'A path from an idea to a business with staying power.';
}

export function eastRiverCalloutHeading(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `Why the ${program.name}`;
}

export function eastRiverCalloutBody(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `The ${program.name} is for young people in Ward 7. Fellows build businesses that serve their community and learn the money skills that make them last. They earn industry certifications along the way.`;
}

export function eastRiverLeaveWith(_program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return 'Every fellow walks out with four things.';
}

export function eastRiverPortfolioCard(_program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return 'Fellows receive guaranteed monthly income.';
}

export function eastRiverApplyBlurb(_program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return 'For ages 16 to 24. A fellowship in Ward 7.';
}

export const EAST_RIVER_MARQUEE_ITEMS = [
  'Build a real venture',
  'Ages 16 to 24',
  'Ward 7',
  'Guaranteed monthly income',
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
    { label: 'Income', value: 'Guaranteed monthly income' },
    { label: 'Ages', value: '16 to 24' },
    { label: 'Where', value: 'Ward 7' },
    { label: 'Mentors', value: 'Real mentors' }
  ];
}

export function eastRiverPathMilestones(): { title: string; description: string }[] {
  return [
    {
      title: 'Launch',
      description: 'Fellows begin the fellowship in Ward 7 and start building a venture that serves their community.'
    },
    {
      title: 'Build',
      description: 'Fellows develop the venture and learn the money skills that give it staying power.'
    },
    {
      title: 'Invest & Certify',
      description: 'Fellows receive guaranteed monthly income and earn industry certifications along the way.'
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
    { label: 'Ages', value: '16 to 24' },
    { label: 'Where', value: 'Ward 7' },
    { label: 'Income', value: 'Guaranteed monthly income' }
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
  return `Cohort 2 application to the ${program.name} for young people ages 16 to 24 who live in Ward 7 and can commit to the fellowship.`;
}

export function eastRiverMentorFormDescription(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `A starter mentor application for the ${program.name}.`;
}

export function eastRiverCommitmentQuestion(_program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return 'Are you able to commit to the fellowship if selected?';
}

export function eastRiverCommitmentFitQuestion(_program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return 'What makes you a strong fit for the fellowship focused on learning, growth, and follow through?';
}

export function eastRiverParticipationObstacleQuestion(_program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return 'Is there anything that could make it difficult to fully participate in the fellowship?';
}

export function eastRiverSessionAttendanceQuestion(): string {
  return 'Are you able to attend fellowship sessions if selected?';
}

export function eastRiverMentorAvailabilityHelp(): string {
  return 'Include the days and times you can meet.';
}

export const EAST_RIVER_FELLOW_FORM_TITLE = `${EAST_RIVER_PROGRAM.name} Application, Cohort 2`;
export const EAST_RIVER_MENTOR_FORM_TITLE = `${EAST_RIVER_PROGRAM.name} Mentor Application`;
