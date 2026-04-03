import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import { Linking } from 'react-native';
import {
  Guide,
  GuideButton,
  GuideEvent,
  GuideProviderConfig,
  GuideState,
  GuideTheme,
} from '../types';
import { selectGuide, selectGuideForEvent } from '../engine/targeting';
import { loadDismissedGuides, saveDismissedGuides } from '../engine/storage';
import { mergeTheme } from '../engine/theme';
import { GuideModal } from './GuideModal';

// ─── Context ────────────────────────────────────────────────────────────────

export interface GuideContextValue {
  /** Show a specific guide by ID (for manual triggers) */
  show: (guideId: string) => void;
  /** Dismiss the currently active guide */
  dismiss: () => void;
  /** Track an event that may trigger a guide */
  trackEvent: (name: string, properties?: Record<string, unknown>) => void;
  /** Update the current screen name (called automatically if using navigation integration) */
  setCurrentScreen: (name: string) => void;
  /** Whether a guide is currently visible */
  isVisible: boolean;
  /** The currently active guide, if any */
  activeGuide: Guide | null;
  /** Reset all dismissed guides (useful for testing) */
  resetAll: () => void;
}

export const GuideContext = createContext<GuideContextValue | null>(null);

// ─── Reducer ────────────────────────────────────────────────────────────────

type Action =
  | { type: 'SET_GUIDES'; guides: Guide[] }
  | { type: 'SET_SCREEN'; screen: string }
  | { type: 'SHOW_GUIDE'; guide: Guide }
  | { type: 'NEXT_STEP' }
  | { type: 'PREV_STEP' }
  | { type: 'DISMISS' }
  | { type: 'LOAD_DISMISSED'; ids: Set<string> }
  | { type: 'RESET_ALL' }
  | { type: 'SET_LOADING'; loading: boolean };

function reducer(state: GuideState, action: Action): GuideState {
  switch (action.type) {
    case 'SET_GUIDES':
      return { ...state, guides: action.guides, loading: false };

    case 'SET_SCREEN':
      return { ...state, currentScreen: action.screen };

    case 'SHOW_GUIDE':
      return {
        ...state,
        activeGuide: action.guide,
        activeStepIndex: 0,
        shownThisSession: new Set([...state.shownThisSession, action.guide.id]),
      };

    case 'NEXT_STEP':
      return {
        ...state,
        activeStepIndex: Math.min(
          state.activeStepIndex + 1,
          (state.activeGuide?.steps.length ?? 1) - 1
        ),
      };

    case 'PREV_STEP':
      return {
        ...state,
        activeStepIndex: Math.max(state.activeStepIndex - 1, 0),
      };

    case 'DISMISS':
      return {
        ...state,
        activeGuide: null,
        activeStepIndex: 0,
        dismissedGuideIds: state.activeGuide
          ? new Set([...state.dismissedGuideIds, state.activeGuide.id])
          : state.dismissedGuideIds,
      };

    case 'LOAD_DISMISSED':
      return { ...state, dismissedGuideIds: action.ids };

    case 'RESET_ALL':
      return {
        ...state,
        dismissedGuideIds: new Set(),
        shownThisSession: new Set(),
        activeGuide: null,
        activeStepIndex: 0,
      };

    case 'SET_LOADING':
      return { ...state, loading: action.loading };

    default:
      return state;
  }
}

const initialState: GuideState = {
  dismissedGuideIds: new Set(),
  shownThisSession: new Set(),
  activeGuide: null,
  activeStepIndex: 0,
  currentScreen: null,
  guides: [],
  loading: false,
};

// ─── Provider ───────────────────────────────────────────────────────────────

export function GuideProvider({
  children,
  guides: staticGuides,
  fetchUrl,
  pollInterval,
  userId,
  userProperties = {},
  onEvent,
  theme: themeOverrides,
}: GuideProviderConfig & { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const theme = useMemo(() => mergeTheme(themeOverrides), [themeOverrides]);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const userPropertiesRef = useRef(userProperties);
  userPropertiesRef.current = userProperties;

  // ─── Load dismissed guides from storage ─────────────────────────────
  useEffect(() => {
    loadDismissedGuides().then((ids) => {
      dispatch({ type: 'LOAD_DISMISSED', ids });
    });
  }, []);

  // ─── Persist dismissed guides ───────────────────────────────────────
  useEffect(() => {
    saveDismissedGuides(state.dismissedGuideIds);
  }, [state.dismissedGuideIds]);

  // ─── Load guides (static + remote) ─────────────────────────────────
  const fetchGuides = useCallback(async () => {
    let remoteGuides: Guide[] = [];

    if (fetchUrl) {
      dispatch({ type: 'SET_LOADING', loading: true });
      try {
        const response = await fetch(fetchUrl, {
          headers: userId ? { 'x-user-id': userId } : undefined,
        });
        if (response.ok) {
          const data = await response.json();
          remoteGuides = Array.isArray(data) ? data : data.guides ?? [];
        }
      } catch {
        // Network error — fall back to static guides only
      }
    }

    const merged = [...(staticGuides ?? []), ...remoteGuides];
    // Deduplicate by ID, preferring remote over static
    const byId = new Map<string, Guide>();
    for (const guide of merged) {
      byId.set(guide.id, guide);
    }
    dispatch({ type: 'SET_GUIDES', guides: [...byId.values()] });
  }, [fetchUrl, staticGuides, userId]);

  useEffect(() => {
    fetchGuides();
  }, [fetchGuides]);

  // ─── Poll for remote guide updates ──────────────────────────────────
  useEffect(() => {
    if (!fetchUrl || !pollInterval) return;
    const interval = setInterval(fetchGuides, pollInterval);
    return () => clearInterval(interval);
  }, [fetchUrl, pollInterval, fetchGuides]);

  // ─── Auto-evaluate when screen changes ──────────────────────────────
  useEffect(() => {
    if (!state.currentScreen || state.activeGuide) return;

    const guide = selectGuide(state, userPropertiesRef.current);
    if (guide) {
      dispatch({ type: 'SHOW_GUIDE', guide });
      emitEvent({ type: 'guide_shown', guideId: guide.id, stepIndex: 0, timestamp: Date.now() });
    }
  }, [state.currentScreen, state.guides, state.activeGuide]);

  // ─── Event emitter helper ───────────────────────────────────────────
  const emitEvent = useCallback((event: GuideEvent) => {
    onEventRef.current?.(event);
  }, []);

  // ─── Context methods ────────────────────────────────────────────────
  const show = useCallback(
    (guideId: string) => {
      const guide = state.guides.find((g) => g.id === guideId);
      if (guide && !state.activeGuide) {
        dispatch({ type: 'SHOW_GUIDE', guide });
        emitEvent({ type: 'guide_shown', guideId: guide.id, stepIndex: 0, timestamp: Date.now() });
      }
    },
    [state.guides, state.activeGuide, emitEvent]
  );

  const dismiss = useCallback(() => {
    if (state.activeGuide) {
      emitEvent({
        type: 'guide_dismissed',
        guideId: state.activeGuide.id,
        stepIndex: state.activeStepIndex,
        timestamp: Date.now(),
      });
      dispatch({ type: 'DISMISS' });
    }
  }, [state.activeGuide, state.activeStepIndex, emitEvent]);

  const trackEvent = useCallback(
    (name: string, properties?: Record<string, unknown>) => {
      const guide = selectGuideForEvent(state, userPropertiesRef.current, name, properties);
      if (guide) {
        dispatch({ type: 'SHOW_GUIDE', guide });
        emitEvent({ type: 'guide_shown', guideId: guide.id, stepIndex: 0, timestamp: Date.now() });
      }
    },
    [state, emitEvent]
  );

  const setCurrentScreen = useCallback((name: string) => {
    dispatch({ type: 'SET_SCREEN', screen: name });
  }, []);

  const resetAll = useCallback(async () => {
    dispatch({ type: 'RESET_ALL' });
    const { clearDismissedGuides } = await import('../engine/storage');
    await clearDismissedGuides();
  }, []);

  // ─── Button handler ─────────────────────────────────────────────────
  const handleButtonPress = useCallback(
    (button: GuideButton) => {
      if (!state.activeGuide) return;

      emitEvent({
        type: 'button_tapped',
        guideId: state.activeGuide.id,
        stepIndex: state.activeStepIndex,
        buttonLabel: button.label,
        buttonAction: button.action,
        timestamp: Date.now(),
      });

      switch (button.action.type) {
        case 'dismiss':
          dismiss();
          break;

        case 'next_step':
          if (state.activeStepIndex < state.activeGuide.steps.length - 1) {
            dispatch({ type: 'NEXT_STEP' });
            emitEvent({
              type: 'step_shown',
              guideId: state.activeGuide.id,
              stepIndex: state.activeStepIndex + 1,
              timestamp: Date.now(),
            });
          } else {
            // Last step — completing the guide
            emitEvent({
              type: 'guide_completed',
              guideId: state.activeGuide.id,
              timestamp: Date.now(),
            });
            dismiss();
          }
          break;

        case 'previous_step':
          dispatch({ type: 'PREV_STEP' });
          break;

        case 'url':
          Linking.openURL(button.action.href).catch(() => {});
          break;

        case 'navigate':
          // Navigation is handled by the consumer via onEvent callback
          dismiss();
          break;

        case 'custom':
          // Custom actions are handled by the consumer via onEvent callback
          break;
      }
    },
    [state.activeGuide, state.activeStepIndex, dismiss, emitEvent]
  );

  // ─── Render ─────────────────────────────────────────────────────────
  const contextValue = useMemo<GuideContextValue>(
    () => ({
      show,
      dismiss,
      trackEvent,
      setCurrentScreen,
      isVisible: state.activeGuide !== null,
      activeGuide: state.activeGuide,
      resetAll,
    }),
    [show, dismiss, trackEvent, setCurrentScreen, state.activeGuide, resetAll]
  );

  const currentStep = state.activeGuide?.steps[state.activeStepIndex] ?? null;

  return (
    <GuideContext.Provider value={contextValue}>
      {children}
      <GuideModal
        visible={state.activeGuide !== null}
        step={currentStep}
        stepIndex={state.activeStepIndex}
        totalSteps={state.activeGuide?.steps.length ?? 0}
        theme={theme}
        onButtonPress={handleButtonPress}
        onBackdropPress={dismiss}
      />
    </GuideContext.Provider>
  );
}
