// ─── Guide Definition Schema ────────────────────────────────────────────────

export type GuideLayout = 'modal';

export type ButtonAction =
  | { type: 'dismiss' }
  | { type: 'next_step' }
  | { type: 'previous_step' }
  | { type: 'navigate'; screen: string }
  | { type: 'url'; href: string }
  | { type: 'custom'; id: string };

export interface GuideButton {
  /** Button label text */
  label: string;
  /** What happens when the button is tapped */
  action: ButtonAction;
  /** Visual style */
  style?: 'primary' | 'secondary' | 'link';
}

export interface GuideStep {
  /** Layout style for this step */
  layout?: GuideLayout;
  /** Step title */
  title?: string;
  /** Body text (supports basic markdown: **bold**, *italic*, [links](url)) */
  body?: string;
  /** Optional image URL displayed above the title */
  imageUrl?: string;
  /** Buttons to render at the bottom of the step */
  buttons: GuideButton[];
}

// ─── Triggers ───────────────────────────────────────────────────────────────

export type GuideTrigger =
  | { type: 'screen'; name: string }
  | { type: 'event'; name: string; properties?: Record<string, unknown> }
  | { type: 'delay'; seconds: number }
  | { type: 'manual' };

// ─── Audience Rules ─────────────────────────────────────────────────────────

export type AudienceOperator = 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte' | 'contains' | 'not_contains' | 'in' | 'exists';

export interface AudienceRule {
  property: string;
  operator: AudienceOperator;
  value?: unknown;
}

export type AudienceFilter =
  | AudienceRule
  | { and: AudienceFilter[] }
  | { or: AudienceFilter[] };

// ─── Frequency ──────────────────────────────────────────────────────────────

export type GuideFrequency =
  | 'once'              // show once ever, then never again
  | 'once_per_session'  // show once each time the app opens
  | 'every_time'        // show every time trigger conditions are met
  | 'until_dismissed';  // keep showing until user explicitly dismisses

// ─── Guide ──────────────────────────────────────────────────────────────────

export interface Guide {
  /** Unique identifier */
  id: string;
  /** Human-readable name (for debugging / admin UI) */
  name?: string;
  /** Ordered steps to display */
  steps: GuideStep[];
  /** When to trigger this guide */
  trigger: GuideTrigger;
  /** Who should see this guide (optional — all users if omitted) */
  audience?: AudienceFilter;
  /** How often to show */
  frequency: GuideFrequency;
  /** Higher priority guides are shown first when multiple match (default 0) */
  priority?: number;
  /** ISO date string — don't show before this date */
  startDate?: string;
  /** ISO date string — don't show after this date */
  endDate?: string;
  /** Whether the guide is enabled */
  enabled?: boolean;
}

// ─── Provider Config ────────────────────────────────────────────────────────

export interface GuideProviderConfig {
  /** Static guide definitions */
  guides?: Guide[];
  /** Remote URL to fetch guides from (merged with static guides) */
  fetchUrl?: string;
  /** Polling interval in ms for remote guides (default: no polling) */
  pollInterval?: number;
  /** Current user identifier */
  userId?: string;
  /** User properties for audience targeting */
  userProperties?: Record<string, unknown>;
  /** Called when a guide event occurs (shown, dismissed, button tapped, etc.) */
  onEvent?: (event: GuideEvent) => void;
  /** Custom styles to override default modal appearance */
  theme?: Partial<GuideTheme>;
}

// ─── Events ─────────────────────────────────────────────────────────────────

export type GuideEventType =
  | 'guide_shown'
  | 'guide_dismissed'
  | 'guide_completed'
  | 'step_shown'
  | 'button_tapped';

export interface GuideEvent {
  type: GuideEventType;
  guideId: string;
  stepIndex?: number;
  buttonLabel?: string;
  buttonAction?: ButtonAction;
  timestamp: number;
}

// ─── Theming ────────────────────────────────────────────────────────────────

export interface GuideTheme {
  backdropColor: string;
  backdropOpacity: number;
  modalBackgroundColor: string;
  modalBorderRadius: number;
  modalMaxWidth: number;
  modalPadding: number;
  titleColor: string;
  titleFontSize: number;
  bodyColor: string;
  bodyFontSize: number;
  primaryButtonBackgroundColor: string;
  primaryButtonTextColor: string;
  secondaryButtonBackgroundColor: string;
  secondaryButtonTextColor: string;
  linkButtonTextColor: string;
}

// ─── Internal State ─────────────────────────────────────────────────────────

export interface GuideState {
  /** Guides that have been dismissed (persisted) */
  dismissedGuideIds: Set<string>;
  /** Guides shown this session */
  shownThisSession: Set<string>;
  /** Currently active guide, if any */
  activeGuide: Guide | null;
  /** Current step index within the active guide */
  activeStepIndex: number;
  /** Current screen name from navigation */
  currentScreen: string | null;
  /** All loaded guide definitions */
  guides: Guide[];
  /** Whether guides are currently being fetched */
  loading: boolean;
}
