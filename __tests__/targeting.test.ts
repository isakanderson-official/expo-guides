import { selectGuide, selectGuideForEvent } from '../src/engine/targeting';
import { Guide, GuideState } from '../src/types';

function makeGuide(overrides: Partial<Guide> = {}): Guide {
  return {
    id: 'test-guide',
    steps: [{ title: 'Hello', buttons: [{ label: 'OK', action: { type: 'dismiss' } }] }],
    trigger: { type: 'screen', name: 'HomeScreen' },
    frequency: 'once',
    ...overrides,
  };
}

function makeState(overrides: Partial<GuideState> = {}): GuideState {
  return {
    dismissedGuideIds: new Set(),
    shownThisSession: new Set(),
    activeGuide: null,
    activeStepIndex: 0,
    currentScreen: 'HomeScreen',
    guides: [],
    loading: false,
    ...overrides,
  };
}

describe('selectGuide', () => {
  it('selects a guide when screen matches', () => {
    const guide = makeGuide();
    const state = makeState({ guides: [guide] });
    expect(selectGuide(state, {})).toEqual(guide);
  });

  it('returns null when no screen matches', () => {
    const guide = makeGuide({ trigger: { type: 'screen', name: 'SettingsScreen' } });
    const state = makeState({ guides: [guide], currentScreen: 'HomeScreen' });
    expect(selectGuide(state, {})).toBeNull();
  });

  it('returns null when a guide is already active', () => {
    const guide = makeGuide();
    const state = makeState({ guides: [guide], activeGuide: guide });
    expect(selectGuide(state, {})).toBeNull();
  });

  it('skips disabled guides', () => {
    const guide = makeGuide({ enabled: false });
    const state = makeState({ guides: [guide] });
    expect(selectGuide(state, {})).toBeNull();
  });

  // ─── Frequency ──────────────────────────────────────────────────

  it('frequency "once" — skips dismissed guides', () => {
    const guide = makeGuide({ frequency: 'once' });
    const state = makeState({
      guides: [guide],
      dismissedGuideIds: new Set(['test-guide']),
    });
    expect(selectGuide(state, {})).toBeNull();
  });

  it('frequency "once" — skips guides shown this session', () => {
    const guide = makeGuide({ frequency: 'once' });
    const state = makeState({
      guides: [guide],
      shownThisSession: new Set(['test-guide']),
    });
    expect(selectGuide(state, {})).toBeNull();
  });

  it('frequency "once_per_session" — skips if shown this session', () => {
    const guide = makeGuide({ frequency: 'once_per_session' });
    const state = makeState({
      guides: [guide],
      shownThisSession: new Set(['test-guide']),
    });
    expect(selectGuide(state, {})).toBeNull();
  });

  it('frequency "once_per_session" — shows if not shown this session', () => {
    const guide = makeGuide({ frequency: 'once_per_session' });
    const state = makeState({ guides: [guide] });
    expect(selectGuide(state, {})).toEqual(guide);
  });

  it('frequency "until_dismissed" — shows if not dismissed', () => {
    const guide = makeGuide({ frequency: 'until_dismissed' });
    const state = makeState({ guides: [guide] });
    expect(selectGuide(state, {})).toEqual(guide);
  });

  it('frequency "until_dismissed" — skips if dismissed', () => {
    const guide = makeGuide({ frequency: 'until_dismissed' });
    const state = makeState({
      guides: [guide],
      dismissedGuideIds: new Set(['test-guide']),
    });
    expect(selectGuide(state, {})).toBeNull();
  });

  it('frequency "every_time" — always shows', () => {
    const guide = makeGuide({ frequency: 'every_time' });
    const state = makeState({
      guides: [guide],
      shownThisSession: new Set(['test-guide']),
      dismissedGuideIds: new Set(['test-guide']),
    });
    expect(selectGuide(state, {})).toEqual(guide);
  });

  // ─── Priority ───────────────────────────────────────────────────

  it('selects the highest priority guide', () => {
    const low = makeGuide({ id: 'low', priority: 1, frequency: 'every_time' });
    const high = makeGuide({ id: 'high', priority: 10, frequency: 'every_time' });
    const state = makeState({ guides: [low, high] });
    expect(selectGuide(state, {})).toEqual(high);
  });

  // ─── Date range ─────────────────────────────────────────────────

  it('skips guides before their start date', () => {
    const future = new Date(Date.now() + 86400000).toISOString();
    const guide = makeGuide({ startDate: future });
    const state = makeState({ guides: [guide] });
    expect(selectGuide(state, {})).toBeNull();
  });

  it('skips guides after their end date', () => {
    const past = new Date(Date.now() - 86400000).toISOString();
    const guide = makeGuide({ endDate: past });
    const state = makeState({ guides: [guide] });
    expect(selectGuide(state, {})).toBeNull();
  });

  it('shows guides within their date range', () => {
    const past = new Date(Date.now() - 86400000).toISOString();
    const future = new Date(Date.now() + 86400000).toISOString();
    const guide = makeGuide({ startDate: past, endDate: future });
    const state = makeState({ guides: [guide] });
    expect(selectGuide(state, {})).toEqual(guide);
  });

  // ─── Audience ───────────────────────────────────────────────────

  it('skips guides where audience does not match', () => {
    const guide = makeGuide({
      audience: { property: 'plan', operator: 'eq', value: 'enterprise' },
    });
    const state = makeState({ guides: [guide] });
    expect(selectGuide(state, { plan: 'free' })).toBeNull();
  });

  it('shows guides where audience matches', () => {
    const guide = makeGuide({
      audience: { property: 'plan', operator: 'eq', value: 'pro' },
    });
    const state = makeState({ guides: [guide] });
    expect(selectGuide(state, { plan: 'pro' })).toEqual(guide);
  });

  // ─── Manual trigger ─────────────────────────────────────────────

  it('does not auto-select manual trigger guides', () => {
    const guide = makeGuide({ trigger: { type: 'manual' } });
    const state = makeState({ guides: [guide] });
    expect(selectGuide(state, {})).toBeNull();
  });
});

describe('selectGuideForEvent', () => {
  it('selects a guide matching an event name', () => {
    const guide = makeGuide({
      trigger: { type: 'event', name: 'purchase_completed' },
    });
    const state = makeState({ guides: [guide] });
    expect(selectGuideForEvent(state, {}, 'purchase_completed')).toEqual(guide);
  });

  it('returns null for non-matching event', () => {
    const guide = makeGuide({
      trigger: { type: 'event', name: 'purchase_completed' },
    });
    const state = makeState({ guides: [guide] });
    expect(selectGuideForEvent(state, {}, 'signup_completed')).toBeNull();
  });

  it('matches event properties', () => {
    const guide = makeGuide({
      trigger: { type: 'event', name: 'purchase_completed', properties: { tier: 'premium' } },
    });
    const state = makeState({ guides: [guide] });

    expect(selectGuideForEvent(state, {}, 'purchase_completed', { tier: 'premium' })).toEqual(guide);
    expect(selectGuideForEvent(state, {}, 'purchase_completed', { tier: 'basic' })).toBeNull();
  });

  it('returns null if a guide is already active', () => {
    const guide = makeGuide({
      trigger: { type: 'event', name: 'purchase_completed' },
    });
    const state = makeState({ guides: [guide], activeGuide: guide });
    expect(selectGuideForEvent(state, {}, 'purchase_completed')).toBeNull();
  });
});
