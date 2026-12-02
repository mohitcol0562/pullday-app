import { MAX_FREEZES } from '../constants/freeze';
import { ApiClient } from './ApiClient';
import { MOCK_CARDS, getMockCard } from './mock/cards';
import {
  ServerState as DiskState,
  getKnownAccounts,
  loadUserState,
  saveUserState,
} from './mock/serverStore';
import {
  AnswerResult,
  Card,
  ChallengeAnswer,
  DailyChallenge,
  PurchaseResult,
  Rarity,
  SessionResult,
  StreakStatus,
  User,
} from './types';

const CHALLENGE_SIZE = 8;

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(key: string, days: number): string {
  const date = new Date(`${key}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return dateKey(date);
}

function msUntilNextUtcMidnight(): number {
  const now = new Date();
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );
  return next.getTime() - now.getTime();
}

// In-memory mirror of the per-user disk state (ServerState), with array
// fields rehydrated into Sets for the same ergonomics the original
// single-account implementation had.
interface ActiveState {
  ownedCardIds: Set<string>;
  currentStreak: number;
  lastCompletedDay: string | null;
  broken: boolean;
  freezesAvailable: number;
  todayChallenge: DailyChallenge | null;
  usedIdempotencyKeys: Set<string>;
}

function freshActiveState(): ActiveState {
  return {
    ownedCardIds: new Set(),
    currentStreak: 0,
    lastCompletedDay: null,
    broken: false,
    freezesAvailable: 0,
    todayChallenge: null,
    usedIdempotencyKeys: new Set(),
  };
}

function fromDiskState(disk: DiskState): ActiveState {
  return {
    ownedCardIds: new Set(disk.ownedCardIds),
    currentStreak: disk.currentStreak,
    lastCompletedDay: disk.lastCompletedDay,
    broken: disk.broken,
    freezesAvailable: disk.freezesAvailable,
    todayChallenge: disk.todayChallenge,
    usedIdempotencyKeys: new Set(disk.usedIdempotencyKeys),
  };
}

function toDiskState(state: ActiveState): DiskState {
  return {
    ownedCardIds: Array.from(state.ownedCardIds),
    currentStreak: state.currentStreak,
    lastCompletedDay: state.lastCompletedDay,
    broken: state.broken,
    freezesAvailable: state.freezesAvailable,
    todayChallenge: state.todayChallenge,
    usedIdempotencyKeys: Array.from(state.usedIdempotencyKeys),
  };
}

export class MockApiClient implements ApiClient {
  private activeEmail: string | null = null;
  private loadedEmail: string | null = null;
  private state: ActiveState = freshActiveState();

  // Loads the active user's state from AsyncStorage into memory, once per
  // active-user switch. All public methods that touch user state call this
  // first so data never bleeds between accounts.
  private async ensureLoaded(): Promise<void> {
    if (!this.activeEmail || this.loadedEmail === this.activeEmail) {
      return;
    }
    const disk = await loadUserState(this.activeEmail);
    this.state = disk ? fromDiskState(disk) : freshActiveState();
    this.loadedEmail = this.activeEmail;
  }

  private async persist(): Promise<void> {
    if (!this.activeEmail) {
      return;
    }
    await saveUserState(this.activeEmail, toDiskState(this.state));
  }

  private buildStreakStatus(): StreakStatus {
    return {
      currentStreak: this.state.currentStreak,
      status: this.state.broken ? 'broken' : 'active',
      lastCompletedDay: this.state.lastCompletedDay,
      secondsUntilNextDay: Math.round(msUntilNextUtcMidnight() / 1000),
      freezesAvailable: this.state.freezesAvailable,
    };
  }

  // On a fully missed day, hold the streak/collection and flag it as
  // broken rather than resetting anything here — the user resolves it via
  // restartStreak() or useFreeze() (the win-back flow).
  private runStreakCheck(): void {
    const today = dateKey(new Date());
    const yesterday = addDays(today, -1);
    const { lastCompletedDay } = this.state;

    if (lastCompletedDay === today || lastCompletedDay === yesterday) {
      return;
    }
    if (lastCompletedDay === null) {
      return;
    }
    if (!this.state.broken) {
      this.state.broken = true;
    }
  }

  setActiveUser(email: string): void {
    const normalized = email.trim().toLowerCase();
    this.activeEmail = normalized;
    this.loadedEmail = null;
  }

  clearActiveUser(): void {
    this.activeEmail = null;
    this.loadedEmail = null;
    this.state = freshActiveState();
  }

  async login(email: string, password: string): Promise<SessionResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const accounts = await getKnownAccounts();
    const account = accounts.find(a => a.email === normalizedEmail);
    if (!account || account.password !== password) {
      throw new Error('Invalid email or password');
    }

    this.setActiveUser(normalizedEmail);
    await this.ensureLoaded();

    const user: User = {
      id: `user-${normalizedEmail}`,
      email: normalizedEmail,
      displayName: account.displayName,
    };
    return { token: `mock-session-token-${normalizedEmail}`, user };
  }

  async getMe(): Promise<User> {
    await this.ensureLoaded();
    const email = this.activeEmail ?? 'unknown@pullday.test';
    const accounts = await getKnownAccounts();
    const account = accounts.find(a => a.email === email);
    return {
      id: `user-${email}`,
      email,
      displayName: account?.displayName ?? 'Pullday Tester',
    };
  }

  async getServerTime(): Promise<string> {
    // No real backend yet — the device clock stands in for "server now".
    // The real streak engine (M9) must never make this swap-in-place; it
    // computes day boundaries from its own clock, not a client-supplied one.
    return new Date().toISOString();
  }

  async getTodayChallenge(): Promise<DailyChallenge> {
    await this.ensureLoaded();
    this.runStreakCheck();
    const today = dateKey(new Date());

    if (this.state.todayChallenge?.challengeDay === today) {
      await this.persist();
      return this.state.todayChallenge;
    }

    const unowned = MOCK_CARDS.filter(card => !this.state.ownedCardIds.has(card.id));
    const pool = unowned.length >= CHALLENGE_SIZE ? unowned : MOCK_CARDS;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const cardIds = shuffled.slice(0, CHALLENGE_SIZE).map(card => card.id);

    const challenge: DailyChallenge = {
      challengeDay: today,
      cardIds,
      answers: [],
      completed: false,
      rewardCardId: null,
    };
    this.state.todayChallenge = challenge;
    await this.persist();
    return challenge;
  }

  async submitAnswer(cardId: string, guess: Rarity): Promise<AnswerResult> {
    const challenge = await this.getTodayChallenge();

    const existing = challenge.answers.find(answer => answer.cardId === cardId);
    if (existing) {
      return { correct: existing.correct, challenge };
    }

    const card = getMockCard(cardId);
    if (!card) {
      throw new Error(`Unknown card: ${cardId}`);
    }

    const correct = card.rarity === guess;
    const answer: ChallengeAnswer = { cardId, guess, correct };
    challenge.answers.push(answer);

    if (challenge.answers.length === CHALLENGE_SIZE && !challenge.completed) {
      const unowned = MOCK_CARDS.filter(c => !this.state.ownedCardIds.has(c.id));
      const reward = unowned.length > 0 ? unowned[Math.floor(Math.random() * unowned.length)] : null;

      if (reward) {
        this.state.ownedCardIds.add(reward.id);
        challenge.rewardCardId = reward.id;
      }
      challenge.completed = true;

      const today = dateKey(new Date());
      this.state.currentStreak += 1;
      this.state.lastCompletedDay = today;
      this.state.broken = false;
    }

    await this.persist();
    return { correct, challenge };
  }

  async getCollection(): Promise<string[]> {
    await this.ensureLoaded();
    return Array.from(this.state.ownedCardIds);
  }

  async getCards(): Promise<Card[]> {
    return MOCK_CARDS;
  }

  async getCard(cardId: string): Promise<Card> {
    const card = getMockCard(cardId);
    if (!card) {
      throw new Error(`Unknown card: ${cardId}`);
    }
    return card;
  }

  async getStreak(): Promise<StreakStatus> {
    await this.ensureLoaded();
    this.runStreakCheck();
    await this.persist();
    return this.buildStreakStatus();
  }

  async purchaseFreeze(idempotencyKey: string): Promise<PurchaseResult> {
    await this.ensureLoaded();
    if (!this.state.usedIdempotencyKeys.has(idempotencyKey)) {
      this.state.usedIdempotencyKeys.add(idempotencyKey);
      if (this.state.freezesAvailable < MAX_FREEZES) {
        this.state.freezesAvailable += 1;
      }
    }
    await this.persist();
    return { status: 'succeeded', freezesAvailable: this.state.freezesAvailable };
  }

  // Win-back option 1: give up the held streak/collection and start over.
  async restartStreak(): Promise<StreakStatus> {
    await this.ensureLoaded();
    this.state.currentStreak = 0;
    this.state.ownedCardIds = new Set();
    this.state.broken = false;
    this.state.lastCompletedDay = null;
    this.state.todayChallenge = null;
    await this.persist();
    return this.buildStreakStatus();
  }

  // Win-back option 2: spend a held freeze to cover the missed day — the
  // streak and collection are preserved and today's challenge re-opens.
  async useFreeze(): Promise<StreakStatus> {
    await this.ensureLoaded();
    if (this.state.freezesAvailable <= 0) {
      throw new Error('No freeze available');
    }
    const today = dateKey(new Date());
    const yesterday = addDays(today, -1);
    this.state.freezesAvailable -= 1;
    this.state.lastCompletedDay = yesterday;
    this.state.broken = false;
    this.state.todayChallenge = null;
    await this.persist();
    return this.buildStreakStatus();
  }
}
