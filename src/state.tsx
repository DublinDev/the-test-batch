import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_SWITCHES } from '../shared/switches';
import type { Basket, SandboxState, User } from '../shared/types';
import { api } from './api';

export interface Toast {
  id: number;
  message: string;
}

interface AppState {
  /** False until the first round of API calls has finished. */
  ready: boolean;
  /** True once the sandbox's switches are known. Pages whose behaviour depends on a switch wait for this. */
  switchesReady: boolean;
  sandbox: SandboxState;
  user: User | null;
  basket: Basket;
  toasts: Toast[];
  setSandbox: (sandbox: SandboxState) => void;
  setUser: (user: User | null) => void;
  setBasket: (basket: Basket) => void;
  refresh: () => Promise<void>;
  showToast: (message: string) => void;
  dismissToast: (id: number) => void;
}

const EMPTY_BASKET: Basket = { items: [], itemCount: 0, totalCents: 0 };
const EMPTY_SANDBOX: SandboxState = { id: null, switches: DEFAULT_SWITCHES, attempt: 0, expiresAt: null };
export const TOAST_LIFETIME_MS = 4000;

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [switchesReady, setSwitchesReady] = useState(false);
  const [sandbox, setSandbox] = useState<SandboxState>(EMPTY_SANDBOX);
  const [user, setUser] = useState<User | null>(null);
  const [basket, setBasket] = useState<Basket>(EMPTY_BASKET);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextToastId = useRef(1);

  const refresh = useCallback(async () => {
    // Each call is allowed to fail on its own, because the failure switch can break any of them.
    const sandboxCall = api<SandboxState>('/api/sandbox')
      .then(setSandbox, () => setSandbox(EMPTY_SANDBOX))
      .finally(() => setSwitchesReady(true));
    const [meResult, basketResult] = await Promise.allSettled([api<{ user: User | null }>('/api/auth/me'), api<Basket>('/api/basket')]);
    await sandboxCall;
    setUser(meResult.status === 'fulfilled' ? meResult.value.user : null);
    setBasket(basketResult.status === 'fulfilled' ? basketResult.value : EMPTY_BASKET);
    setReady(true);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const dismissToast = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const showToast = useCallback(
    (message: string) => {
      const id = nextToastId.current++;
      setToasts((list) => [...list, { id, message }]);
      window.setTimeout(() => dismissToast(id), TOAST_LIFETIME_MS);
    },
    [dismissToast],
  );

  const value = useMemo(
    () => ({ ready, switchesReady, sandbox, user, basket, toasts, setSandbox, setUser, setBasket, refresh, showToast, dismissToast }),
    [ready, switchesReady, sandbox, user, basket, toasts, refresh, showToast, dismissToast],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const state = useContext(AppContext);
  if (!state) throw new Error('useApp must be used inside AppProvider.');
  return state;
}

// One random suffix per page load, used only when the "random-ids" switch is on.
const loadSuffix = Math.random().toString(36).slice(2, 8);

/**
 * Stable ids and test ids for elements. With the "random-ids" switch on, ids change on every
 * page load and data-testid attributes disappear, which is what many real sites look like.
 *
 * Labels go through here too. With the "missing-labels" switch on, a label is no longer linked
 * to its field and an icon-only button has no name, while the page looks exactly the same.
 */
export function useMarkup() {
  const { switches } = useApp().sandbox;
  const randomIds = switches['random-ids'];
  const missingLabels = switches['missing-labels'];
  return useMemo(
    () => ({
      id: (name: string) => (randomIds ? `${name}-${loadSuffix}` : name),
      testId: (name: string): { 'data-testid'?: string } => (randomIds ? {} : { 'data-testid': name }),
      /** Spread onto a <label> to link it to the field with this id. */
      labelFor: (fieldId: string): { htmlFor?: string } => (missingLabels ? {} : { htmlFor: fieldId }),
      /** Spread onto a control that has no visible text, to give it a name. */
      ariaLabel: (name: string): { 'aria-label'?: string } => (missingLabels ? {} : { 'aria-label': name }),
    }),
    [randomIds, missingLabels],
  );
}
