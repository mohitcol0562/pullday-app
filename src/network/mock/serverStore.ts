import AsyncStorage from '@react-native-async-storage/async-storage';

import { MOCK_CARDS } from './cards';

const STATE_KEY_PREFIX = 'pullday-server-state:';
const ACCOUNTS_KEY = 'pullday-known-accounts';

export const DEFAULT_PASSWORD = 'pullday123';

export interface ServerState {
  ownedCardIds: string[];
  currentStreak: number;
  lastCompletedDay: string | null;
  broken: boolean;
  freezesAvailable: number;
  todayChallenge: import('../types').DailyChallenge | null;
  usedIdempotencyKeys: string[];
}

export interface KnownAccount {
  email: string;
  password: string;
  displayName: string;
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(key: string, days: number): string {
  const date = new Date(`${key}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return dateKey(date);
}

function ownedIdsForCount(count: number): string[] {
  return MOCK_CARDS.slice(0, count).map(card => card.id);
}

interface SeedAccountDef {
  email: string;
  displayName: string;
  buildState: () => ServerState;
}

// Each seed account demonstrates a distinct app state for QA/demo purposes.
// `buildState` is a factory (not a static object) so relative dates
// (today/yesterday) resolve at seed time, not at module-load time.
const SEED_ACCOUNT_DEFS: SeedAccountDef[] = [
  {
    email: 'new@pullday.test',
    displayName: 'New Tester',
    buildState: () => ({
      ownedCardIds: [],
      currentStreak: 0,
      lastCompletedDay: null,
      broken: false,
      freezesAvailable: 0,
      todayChallenge: null,
      usedIdempotencyKeys: [],
    }),
  },
  {
    email: 'today@pullday.test',
    displayName: 'Today Tester',
    buildState: () => {
      const today = dateKey(new Date());
      return {
        ownedCardIds: ownedIdsForCount(12),
        currentStreak: 12,
        lastCompletedDay: addDays(today, -1),
        broken: false,
        freezesAvailable: 0,
        todayChallenge: null,
        usedIdempotencyKeys: [],
      };
    },
  },
  {
    email: 'done@pullday.test',
    displayName: 'Done Tester',
    buildState: () => {
      const today = dateKey(new Date());
      return {
        ownedCardIds: ownedIdsForCount(30),
        currentStreak: 30,
        lastCompletedDay: today,
        broken: false,
        freezesAvailable: 0,
        todayChallenge: {
          challengeDay: today,
          cardIds: ownedIdsForCount(8),
          answers: ownedIdsForCount(8).map(cardId => ({
            cardId,
            guess: 'common' as const,
            correct: true,
          })),
          completed: true,
          rewardCardId: null,
        },
        usedIdempotencyKeys: [],
      };
    },
  },
  {
    email: 'freeze@pullday.test',
    displayName: 'Freeze Tester',
    buildState: () => {
      const today = dateKey(new Date());
      return {
        ownedCardIds: ownedIdsForCount(7),
        currentStreak: 7,
        lastCompletedDay: addDays(today, -2),
        broken: false,
        freezesAvailable: 1,
        todayChallenge: null,
        usedIdempotencyKeys: [],
      };
    },
  },
  {
    email: 'broken@pullday.test',
    displayName: 'Broken Tester',
    buildState: () => {
      const today = dateKey(new Date());
      return {
        ownedCardIds: ownedIdsForCount(40),
        currentStreak: 40,
        lastCompletedDay: addDays(today, -2),
        broken: false,
        freezesAvailable: 0,
        todayChallenge: null,
        usedIdempotencyKeys: [],
      };
    },
  },
  {
    email: 'collector@pullday.test',
    displayName: 'Collector Tester',
    buildState: () => {
      const today = dateKey(new Date());
      return {
        ownedCardIds: ownedIdsForCount(300),
        currentStreak: 50,
        lastCompletedDay: addDays(today, -1),
        broken: false,
        freezesAvailable: 0,
        todayChallenge: null,
        usedIdempotencyKeys: [],
      };
    },
  },
];

function stateKey(email: string): string {
  return `${STATE_KEY_PREFIX}${email.trim().toLowerCase()}`;
}

export async function loadUserState(email: string): Promise<ServerState | null> {
  const raw = await AsyncStorage.getItem(stateKey(email));
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as ServerState;
  } catch {
    return null;
  }
}

export async function saveUserState(email: string, state: ServerState): Promise<void> {
  await AsyncStorage.setItem(stateKey(email), JSON.stringify(state));
}

export async function getKnownAccounts(): Promise<KnownAccount[]> {
  const raw = await AsyncStorage.getItem(ACCOUNTS_KEY);
  if (!raw) {
    return [];
  }
  try {
    return JSON.parse(raw) as KnownAccount[];
  } catch {
    return [];
  }
}

export async function registerKnownAccount(account: KnownAccount): Promise<void> {
  const accounts = await getKnownAccounts();
  const email = account.email.trim().toLowerCase();
  if (accounts.some(existing => existing.email === email)) {
    return;
  }
  accounts.push({ ...account, email });
  await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

// Seeds the demo accounts on first launch only — if a seed account's state
// already exists in AsyncStorage (e.g. progress made by the user), it is
// left untouched so real progress is never overwritten.
export async function seedTestAccounts(): Promise<void> {
  const knownAccounts = await getKnownAccounts();
  const knownEmails = new Set(knownAccounts.map(account => account.email));
  const accountsToAdd: KnownAccount[] = [];

  for (const def of SEED_ACCOUNT_DEFS) {
    const existing = await loadUserState(def.email);
    if (!existing) {
      await saveUserState(def.email, def.buildState());
    }
    if (!knownEmails.has(def.email)) {
      accountsToAdd.push({
        email: def.email,
        password: DEFAULT_PASSWORD,
        displayName: def.displayName,
      });
    }
  }

  if (accountsToAdd.length > 0) {
    const merged = [...knownAccounts, ...accountsToAdd];
    await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(merged));
  }
}
