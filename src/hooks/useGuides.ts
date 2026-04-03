import { useContext } from 'react';
import { GuideContext, GuideContextValue } from '../components/GuideProvider';

/**
 * Hook to access guide controls from any component within a GuideProvider.
 *
 * @example
 * ```tsx
 * const { show, dismiss, trackEvent } = useGuides();
 *
 * // Manually show a guide
 * show('welcome-guide');
 *
 * // Track an event that may trigger a guide
 * trackEvent('purchase_completed', { amount: 99.99 });
 * ```
 */
export function useGuides(): GuideContextValue {
  const context = useContext(GuideContext);
  if (!context) {
    throw new Error(
      'useGuides() must be used within a <GuideProvider>. ' +
        'Wrap your app root with <GuideProvider> to use expo-guides.'
    );
  }
  return context;
}
