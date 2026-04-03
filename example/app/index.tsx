import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Link } from 'expo-router';
// In a real app you'd import from 'expo-guides'
import { useGuides } from '../../src';

export default function HomeScreen() {
  const { show, trackEvent, resetAll } = useGuides();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Home Screen</Text>
      <Text style={styles.subtitle}>expo-guides example app</Text>

      <View style={styles.buttons}>
        <Link href="/settings" asChild>
          <TouchableOpacity style={styles.button}>
            <Text style={styles.buttonText}>Go to Settings</Text>
          </TouchableOpacity>
        </Link>

        <TouchableOpacity
          style={styles.button}
          onPress={() => show('manual-help')}
        >
          <Text style={styles.buttonText}>Show Help Guide (manual)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={() => trackEvent('feature_limit_reached')}
        >
          <Text style={styles.buttonText}>Trigger "feature_limit_reached"</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.resetButton]}
          onPress={resetAll}
        >
          <Text style={[styles.buttonText, styles.resetText]}>Reset All Guides</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F9FAFB',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 32,
  },
  buttons: {
    width: '100%',
    gap: 12,
  },
  button: {
    backgroundColor: '#7C3AED',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  resetButton: {
    backgroundColor: '#FEE2E2',
    marginTop: 12,
  },
  resetText: {
    color: '#DC2626',
  },
});
