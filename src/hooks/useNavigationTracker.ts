import { useEffect, useRef } from 'react';
import { useGuides } from './useGuides';

/**
 * Hook that automatically tracks the current screen name from a React Navigation
 * or Expo Router navigation ref.
 *
 * @example With Expo Router (in your root layout):
 * ```tsx
 * import { useNavigationContainerRef } from 'expo-router';
 * import { useNavigationTracker } from 'expo-guides';
 *
 * export default function RootLayout() {
 *   const navigationRef = useNavigationContainerRef();
 *   useNavigationTracker(navigationRef);
 *   return <Stack />;
 * }
 * ```
 *
 * @example With React Navigation:
 * ```tsx
 * import { useNavigationContainerRef } from '@react-navigation/native';
 * import { useNavigationTracker } from 'expo-guides';
 *
 * function App() {
 *   const navigationRef = useNavigationContainerRef();
 *   useNavigationTracker(navigationRef);
 *   return (
 *     <NavigationContainer ref={navigationRef}>
 *       ...
 *     </NavigationContainer>
 *   );
 * }
 * ```
 */
export function useNavigationTracker(navigationRef: any): void {
  const { setCurrentScreen } = useGuides();
  const currentRouteRef = useRef<string | null>(null);

  useEffect(() => {
    if (!navigationRef?.current) return;

    const unsubscribe = navigationRef.current.addListener?.('state', () => {
      const currentRoute = getActiveRouteName(navigationRef.current?.getRootState?.());
      if (currentRoute && currentRoute !== currentRouteRef.current) {
        currentRouteRef.current = currentRoute;
        setCurrentScreen(currentRoute);
      }
    });

    // Also set the initial screen
    const initialRoute = getActiveRouteName(navigationRef.current?.getRootState?.());
    if (initialRoute) {
      currentRouteRef.current = initialRoute;
      setCurrentScreen(initialRoute);
    }

    return () => {
      unsubscribe?.();
    };
  }, [navigationRef, setCurrentScreen]);
}

/**
 * Recursively get the active route name from a navigation state.
 */
function getActiveRouteName(state: any): string | null {
  if (!state) return null;

  const route = state.routes?.[state.index ?? 0];
  if (!route) return null;

  // If the route has nested state, recurse
  if (route.state) {
    return getActiveRouteName(route.state);
  }

  return route.name ?? null;
}
