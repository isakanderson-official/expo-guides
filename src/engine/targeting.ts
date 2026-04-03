import { Guide, GuideState } from '../types';
import { evaluateAudience } from './audience';

/**
 * Check if a guide's date range is currently valid.
 */
function isWithinDateRange(guide: Guide): boolean {
  const now = Date.now();

  if (guide.startDate && new Date(guide.startDate).getTime() > now) {
    return false;
  }

  if (guide.endDate && new Date(guide.endDate).getTime() < now) {
    return false;
  }

  return true;
}

/**
 * Check if a guide should be shown based on its frequency setting
 * and the user's history.
 */
function passesFrequencyCheck(guide: Guide, state: GuideState): boolean {
  switch (guide.frequency) {
    case 'once':
      return !state.dismissedGuideIds.has(guide.id) && !state.shownThisSession.has(guide.id);

    case 'once_per_session':
      return !state.shownThisSession.has(guide.id);

    case 'every_time':
      return true;

    case 'until_dismissed':
      return !state.dismissedGuideIds.has(guide.id);

    default:
      return false;
  }
}

/**
 * Check if a guide's trigger conditions are met.
 */
function passesTriggerCheck(guide: Guide, state: GuideState): boolean {
  switch (guide.trigger.type) {
    case 'screen':
      return state.currentScreen === guide.trigger.name;

    case 'manual':
      // Manual guides are never auto-triggered — they're shown via useGuides().show()
      return false;

    case 'delay':
      // Delay triggers are handled separately by a timer in the provider
      return false;

    case 'event':
      // Event triggers are handled via the trackEvent() function
      return false;

    default:
      return false;
  }
}

/**
 * Given the current state, find the highest-priority guide that should be shown.
 * Returns null if no guide should be shown.
 */
export function selectGuide(
  state: GuideState,
  userProperties: Record<string, unknown>
): Guide | null {
  // Don't select a new guide if one is already active
  if (state.activeGuide) {
    return null;
  }

  const candidates = state.guides
    .filter((guide) => {
      // Must be enabled
      if (guide.enabled === false) return false;

      // Must be within date range
      if (!isWithinDateRange(guide)) return false;

      // Must pass frequency check
      if (!passesFrequencyCheck(guide, state)) return false;

      // Must pass audience check (if audience is defined)
      if (guide.audience && !evaluateAudience(guide.audience, userProperties)) {
        return false;
      }

      // Must pass trigger check
      if (!passesTriggerCheck(guide, state)) return false;

      return true;
    })
    // Sort by priority (higher first), then by definition order
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

  return candidates.length > 0 ? candidates[0] : null;
}

/**
 * Check if a specific guide should be shown in response to a tracked event.
 */
export function selectGuideForEvent(
  state: GuideState,
  userProperties: Record<string, unknown>,
  eventName: string,
  eventProperties?: Record<string, unknown>
): Guide | null {
  if (state.activeGuide) {
    return null;
  }

  const candidates = state.guides
    .filter((guide) => {
      if (guide.enabled === false) return false;
      if (!isWithinDateRange(guide)) return false;
      if (!passesFrequencyCheck(guide, state)) return false;

      if (guide.audience && !evaluateAudience(guide.audience, userProperties)) {
        return false;
      }

      // Must be an event trigger matching this event
      if (guide.trigger.type !== 'event') return false;
      if (guide.trigger.name !== eventName) return false;

      // If the trigger specifies properties, they must all match
      if (guide.trigger.properties && eventProperties) {
        for (const [key, value] of Object.entries(guide.trigger.properties)) {
          if (eventProperties[key] !== value) return false;
        }
      }

      return true;
    })
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

  return candidates.length > 0 ? candidates[0] : null;
}
