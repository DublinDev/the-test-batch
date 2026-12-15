/**
 * The public site has an /about-me page for the person who runs it. Their text is personal, so it is not in this
 * repository: it lives in profile.private.ts, which Git ignores. A copy of the site without that file
 * simply has no /about-me page and no links to it.
 */

/** "2023-11", or just "2025" when the month is not given. */
type YearMonth = string;

export interface Job {
  company: string;
  role: string;
  start: YearMonth;
  /** null means it is the current job. */
  end: YearMonth | null;
  summary?: string;
  skills: string[];
}

export interface Project {
  name: string;
  context: string;
  description: string;
  skills: string[];
  link?: { label: string; href: string };
}

export interface Profile {
  name: string;
  role: string;
  intro: string;
  links: { label: string; href: string }[];
  about: string[];
  /** Newest first. */
  jobs: Job[];
  projects: Project[];
  credentials: string[];
  skills: { area: string; items: string[] }[];
  personal: string[];
}

// A glob gives an empty result when the file is missing, where an import would fail the build.
const found = import.meta.glob<{ profile: Profile }>('./profile.private.ts', { eager: true });
export const profile: Profile | undefined = found['./profile.private.ts']?.profile;

const month = new Intl.DateTimeFormat('en-IE', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const formatDate = (value: YearMonth) => (value.includes('-') ? month.format(new Date(`${value}-01T00:00:00Z`)) : value);

/** "Nov 2023 to Dec 2024", "2025 to present", or "2025" when it began and ended in the same year. */
export function formatPeriod({ start, end }: Pick<Job, 'start' | 'end'>): string {
  if (end === null) return `${formatDate(start)} to present`;
  return start === end ? formatDate(start) : `${formatDate(start)} to ${formatDate(end)}`;
}
