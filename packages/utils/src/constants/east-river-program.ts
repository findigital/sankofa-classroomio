export const EAST_RIVER_PROGRAM = {
  name: 'East River Entrepreneur Fellowship',
  length: '11-month',
  // Start and end dates are pending ERFSC confirmation.
  dates: ''
} as const;

type EastRiverProgramCopy = {
  name: string;
  length: string;
  dates?: string;
};

function meetingSentence(dates: string | undefined): string {
  const confirmed = dates?.trim();
  if (!confirmed) return 'We meet one Saturday a month at The Manifest Station.';

  return `We meet one Saturday a month at The Manifest Station, ${confirmed}.`;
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
  return `For ages 16 to 24. An ${program.length} fellowship, one Saturday a month at The Manifest Station.`;
}

export function eastRiverDossierStats(
  program: EastRiverProgramCopy = EAST_RIVER_PROGRAM
): { label: string; value: string }[] {
  const stats = [
    { label: 'Portfolio goal', value: '$10,000' },
    { label: 'Length', value: program.length },
    { label: 'Sessions', value: 'One Saturday a month' },
    { label: 'Where', value: 'The Manifest Station' }
  ];
  const confirmed = program.dates?.trim();
  if (confirmed) stats.push({ label: 'When', value: confirmed });

  return stats;
}

export function eastRiverApplicationReceivedSubject(program: EastRiverProgramCopy = EAST_RIVER_PROGRAM): string {
  return `We received your ${program.name} application`;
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
