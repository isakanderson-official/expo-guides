import { Stack, useNavigationContainerRef } from 'expo-router';
import { GuideProvider, useNavigationTracker, Guide } from '../../src';
import guides from '../guides.json';

function NavigationTracker() {
  const navigationRef = useNavigationContainerRef();
  useNavigationTracker(navigationRef);
  return null;
}

export default function RootLayout() {
  return (
    <GuideProvider
      guides={guides as Guide[]}
      userId="demo-user-123"
      userProperties={{ plan: 'free', signupDate: '2025-06-01' }}
      onEvent={(event) => {
        console.log('[expo-guides]', event.type, event.guideId, event);
      }}
      theme={{
        primaryButtonBackgroundColor: '#7C3AED',
        modalBorderRadius: 20,
      }}
    >
      <NavigationTracker />
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Home' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
    </GuideProvider>
  );
}
