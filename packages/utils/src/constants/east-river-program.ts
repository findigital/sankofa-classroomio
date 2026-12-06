export const EAST_RIVER_PROGRAM = {
  length: '18-month',
  dates: 'July 2026 through December 2027'
} as const;

export function eastRiverHeroSubheading(program: { length: string; dates: string } = EAST_RIVER_PROGRAM): string {
  return `An ${program.length} fellowship for young people in Ward 7. Fellows build a venture that serves their community, learn the money skills that give it staying power, and work toward a $10,000 investment portfolio. They earn industry certifications along the way. We meet one Saturday a month at The Manifest Station, ${program.dates}.`;
}
