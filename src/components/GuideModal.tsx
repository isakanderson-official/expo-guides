import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  ScrollView,
} from 'react-native';
import { GuideStep, GuideButton, GuideTheme } from '../types';

interface GuideModalProps {
  visible: boolean;
  step: GuideStep | null;
  stepIndex: number;
  totalSteps: number;
  theme: GuideTheme;
  onButtonPress: (button: GuideButton) => void;
  onBackdropPress: () => void;
}

export function GuideModal({
  visible,
  step,
  stepIndex,
  totalSteps,
  theme,
  onButtonPress,
  onBackdropPress,
}: GuideModalProps) {
  if (!step) return null;

  const styles = createStyles(theme);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onBackdropPress}
    >
      <TouchableOpacity
        style={styles.backdrop}
        activeOpacity={1}
        onPress={onBackdropPress}
      >
        <TouchableOpacity activeOpacity={1} style={styles.modalContainer}>
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            style={styles.scrollView}
          >
            {step.imageUrl && (
              <Image
                source={{ uri: step.imageUrl }}
                style={styles.image}
                resizeMode="cover"
              />
            )}

            {step.title && <Text style={styles.title}>{step.title}</Text>}

            {step.body && <Text style={styles.body}>{step.body}</Text>}

            {totalSteps > 1 && (
              <View style={styles.stepIndicator}>
                {Array.from({ length: totalSteps }).map((_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.dot,
                      i === stepIndex ? styles.dotActive : styles.dotInactive,
                    ]}
                  />
                ))}
              </View>
            )}
          </ScrollView>

          <View style={styles.buttonContainer}>
            {step.buttons.map((button, idx) => {
              const buttonStyle = button.style ?? (idx === 0 ? 'primary' : 'secondary');
              return (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.button,
                    buttonStyle === 'primary' && styles.buttonPrimary,
                    buttonStyle === 'secondary' && styles.buttonSecondary,
                    buttonStyle === 'link' && styles.buttonLink,
                  ]}
                  onPress={() => onButtonPress(button)}
                >
                  <Text
                    style={[
                      styles.buttonText,
                      buttonStyle === 'primary' && styles.buttonTextPrimary,
                      buttonStyle === 'secondary' && styles.buttonTextSecondary,
                      buttonStyle === 'link' && styles.buttonTextLink,
                    ]}
                  >
                    {button.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

function createStyles(theme: GuideTheme) {
  const screenWidth = Dimensions.get('window').width;

  return StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: `${theme.backdropColor}${Math.round(theme.backdropOpacity * 255)
        .toString(16)
        .padStart(2, '0')}`,
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContainer: {
      backgroundColor: theme.modalBackgroundColor,
      borderRadius: theme.modalBorderRadius,
      width: Math.min(theme.modalMaxWidth, screenWidth - 48),
      maxHeight: '80%',
      overflow: 'hidden',
    },
    scrollView: {
      padding: theme.modalPadding,
    },
    image: {
      width: '100%',
      height: 160,
      borderRadius: 8,
      marginBottom: 16,
    },
    title: {
      fontSize: theme.titleFontSize,
      fontWeight: '700',
      color: theme.titleColor,
      marginBottom: 8,
    },
    body: {
      fontSize: theme.bodyFontSize,
      color: theme.bodyColor,
      lineHeight: theme.bodyFontSize * 1.5,
    },
    stepIndicator: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: 16,
      gap: 6,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    dotActive: {
      backgroundColor: theme.primaryButtonBackgroundColor,
    },
    dotInactive: {
      backgroundColor: '#D1D5DB',
    },
    buttonContainer: {
      padding: theme.modalPadding,
      paddingTop: 0,
      gap: 8,
    },
    button: {
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 10,
      alignItems: 'center',
    },
    buttonPrimary: {
      backgroundColor: theme.primaryButtonBackgroundColor,
    },
    buttonSecondary: {
      backgroundColor: theme.secondaryButtonBackgroundColor,
    },
    buttonLink: {
      backgroundColor: 'transparent',
    },
    buttonText: {
      fontSize: 16,
      fontWeight: '600',
    },
    buttonTextPrimary: {
      color: theme.primaryButtonTextColor,
    },
    buttonTextSecondary: {
      color: theme.secondaryButtonTextColor,
    },
    buttonTextLink: {
      color: theme.linkButtonTextColor,
    },
  });
}
