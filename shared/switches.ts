/**
 * Bug and chaos switches. Everything is off by default and stored per sandbox,
 * so one visitor (or one test) can never break the site for another.
 *
 * Set them on the /control page, or with PUT /api/sandbox/switches.
 */

export interface Switches {
  /** Latency: delay added to every API call, in milliseconds. */
  'api-delay': number;
  /** Failures: percentage of API calls that return a 500. Seeded, so a fresh sandbox always fails the same calls. */
  'api-failure-rate': number;
  /** Failures: every API call returns a 500 until the sandbox's attempt number reaches this value. A test fails this many times, then passes on retry. */
  'api-fails-first-attempts': number;
  /** Ordering: search responses come back out of order and the page shows whichever arrived last. */
  'search-out-of-order': boolean;
  /** Markup: ids and data-testid attributes are randomised on every page load. */
  'random-ids': boolean;
  /** Layout: a newsletter popup appears at a random moment and covers the page. */
  'newsletter-popup': boolean;
  /** Layout: a banner loads late and pushes the page content down. */
  'late-banner': boolean;
  /** Functional bug: the basket total is calculated with floating point maths and can be a cent short. */
  'basket-total-rounding': boolean;
  /** Functional bug: the sort dropdown on the listing changes nothing. */
  'sort-does-not-sort': boolean;
  /** Functional bug: search ignores the first letter you type. */
  'search-drops-first-letter': boolean;
  /** Functional bug: the "Place order" button stays live while the order is sent, and a second click makes a second order. */
  'double-submit-order': boolean;
  /** Visual bug: the "Add to basket" buttons sit a few pixels away from where they should be. */
  'shifted-button': boolean;
  /** Accessibility bug: labels are no longer linked to their fields and icon-only buttons lose their names. Nothing looks different. */
  'missing-labels': boolean;
}

export type SwitchId = keyof Switches;

export const DEFAULT_SWITCHES: Switches = {
  'api-delay': 0,
  'api-failure-rate': 0,
  'api-fails-first-attempts': 0,
  'search-out-of-order': false,
  'random-ids': false,
  'newsletter-popup': false,
  'late-banner': false,
  'basket-total-rounding': false,
  'sort-does-not-sort': false,
  'search-drops-first-letter': false,
  'double-submit-order': false,
  'shifted-button': false,
  'missing-labels': false,
};

export type SwitchGroup = 'Latency' | 'Failures' | 'Ordering' | 'Markup' | 'Layout' | 'Functional bugs' | 'Visual bugs' | 'Accessibility bugs';

/** The order the groups appear in on the control page. */
export const SWITCH_GROUPS: SwitchGroup[] = ['Latency', 'Failures', 'Ordering', 'Markup', 'Layout', 'Functional bugs', 'Visual bugs', 'Accessibility bugs'];

export interface SwitchDefinition {
  id: SwitchId;
  group: SwitchGroup;
  label: string;
  description: string;
  /** Toggles are on/off. Choices pick one number from a list. */
  kind: 'toggle' | 'choice';
  choices?: { value: number; label: string }[];
}

export const SWITCH_DEFINITIONS: SwitchDefinition[] = [
  {
    id: 'api-delay',
    group: 'Latency',
    label: 'API delay',
    description: 'Adds a fixed delay to every API call, so loading states stay on screen long enough to test.',
    kind: 'choice',
    choices: [
      { value: 0, label: 'None' },
      { value: 500, label: '0.5 seconds' },
      { value: 2000, label: '2 seconds' },
      { value: 5000, label: '5 seconds' },
    ],
  },
  {
    id: 'api-failure-rate',
    group: 'Failures',
    label: 'API failure rate',
    description: 'A share of API calls return a 500 error. The pattern is seeded, so a fresh sandbox always fails the same calls.',
    kind: 'choice',
    choices: [
      { value: 0, label: 'Never' },
      { value: 20, label: '20% of calls' },
      { value: 50, label: '50% of calls' },
      { value: 100, label: 'Every call' },
    ],
  },
  {
    id: 'api-fails-first-attempts',
    group: 'Failures',
    label: 'API fails on the first attempts',
    description:
      'Every API call returns a 500 error until the sandbox reaches this attempt number. A test passes its retry number when it creates its sandbox, so it fails this many times and then passes. A sandbox made in the browser is always attempt 0.',
    kind: 'choice',
    choices: [
      { value: 0, label: 'Never' },
      { value: 1, label: 'First attempt' },
      { value: 2, label: 'First 2 attempts' },
      { value: 3, label: 'First 3 attempts' },
    ],
  },
  {
    id: 'search-out-of-order',
    group: 'Ordering',
    label: 'Search responses out of order',
    description: 'Shorter searches take longer to answer, and the listing shows whichever response arrived last.',
    kind: 'toggle',
  },
  {
    id: 'random-ids',
    group: 'Markup',
    label: 'Random ids, no test ids',
    description: 'Element ids change on every page load and data-testid attributes are removed.',
    kind: 'toggle',
  },
  {
    id: 'newsletter-popup',
    group: 'Layout',
    label: 'Newsletter popup',
    description: 'A newsletter popup appears between 1 and 6 seconds after each page opens and covers the content.',
    kind: 'toggle',
  },
  {
    id: 'late-banner',
    group: 'Layout',
    label: 'Late banner',
    description: 'A delivery banner appears about a second after the page loads and pushes everything down.',
    kind: 'toggle',
  },
  {
    id: 'basket-total-rounding',
    group: 'Functional bugs',
    label: 'Basket total rounding',
    description: 'The basket total is worked out with floating point maths. Three Cinnamon Knots come to €10.19 instead of €10.20.',
    kind: 'toggle',
  },
  {
    id: 'sort-does-not-sort',
    group: 'Functional bugs',
    label: 'Sort does not sort',
    description: 'The sort dropdown on the bakes page changes, but the order of the bakes does not.',
    kind: 'toggle',
  },
  {
    id: 'search-drops-first-letter',
    group: 'Functional bugs',
    label: 'Search drops the first letter',
    description: 'Search ignores the first character, so "rye" searches for "ye".',
    kind: 'toggle',
  },
  {
    id: 'double-submit-order',
    group: 'Functional bugs',
    label: 'Double submit creates two orders',
    description: 'The "Place order" button is not disabled while the order is sent, and the server accepts the same payment twice.',
    kind: 'toggle',
  },
  {
    id: 'shifted-button',
    group: 'Visual bugs',
    label: 'Shifted button',
    description: 'Every "Add to basket" button sits 3 pixels lower and 2 pixels further right than it should. Nothing else moves.',
    kind: 'toggle',
  },
  {
    id: 'missing-labels',
    group: 'Accessibility bugs',
    label: 'Missing labels',
    description: 'Labels are no longer linked to their fields, and icon-only buttons lose their names. The pages look exactly the same.',
    kind: 'toggle',
  },
];

/** Returns a clean Switches object, ignoring unknown keys and wrong types. Throws on an invalid value. */
export function mergeSwitches(current: Switches, patch: unknown): Switches {
  if (typeof patch !== 'object' || patch === null || Array.isArray(patch)) {
    throw new Error('Switches must be sent as a JSON object.');
  }
  const next: Switches = { ...current };
  for (const [key, value] of Object.entries(patch as Record<string, unknown>)) {
    const def = SWITCH_DEFINITIONS.find((d) => d.id === key);
    if (!def) throw new Error(`Unknown switch "${key}".`);
    if (def.kind === 'toggle') {
      if (typeof value !== 'boolean') throw new Error(`Switch "${key}" must be true or false.`);
      (next as unknown as Record<string, unknown>)[key] = value;
    } else {
      if (typeof value !== 'number' || !def.choices!.some((c) => c.value === value)) {
        throw new Error(`Switch "${key}" must be one of: ${def.choices!.map((c) => c.value).join(', ')}.`);
      }
      (next as unknown as Record<string, unknown>)[key] = value;
    }
  }
  return next;
}
