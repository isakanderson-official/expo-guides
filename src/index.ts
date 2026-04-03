// Components
export { GuideProvider } from './components/GuideProvider';
export { GuideContext } from './components/GuideProvider';
export { GuideModal } from './components/GuideModal';

// Hooks
export { useGuides } from './hooks/useGuides';
export { useNavigationTracker } from './hooks/useNavigationTracker';

// Engine (exposed for advanced usage / custom implementations)
export { evaluateAudience } from './engine/audience';
export { selectGuide, selectGuideForEvent } from './engine/targeting';
export { mergeTheme, defaultTheme } from './engine/theme';

// Types
export type {
  Guide,
  GuideStep,
  GuideButton,
  ButtonAction,
  GuideTrigger,
  GuideFrequency,
  GuideLayout,
  AudienceRule,
  AudienceFilter,
  AudienceOperator,
  GuideEvent,
  GuideEventType,
  GuideProviderConfig,
  GuideTheme,
  GuideState,
} from './types';
