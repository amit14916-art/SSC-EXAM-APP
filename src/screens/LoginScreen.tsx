import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppState } from '../context/AppContext';

interface LoginScreenProps {
  onUnlock: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onUnlock }) => {
  const { passcode, setPasscode, isLoading } = useAppState();
  const [inputPasscode, setInputPasscode] = useState('');
  const [setupStep, setSetupStep] = useState<'create' | 'confirm' | 'login'>('login');
  const [tempPasscode, setTempPasscode] = useState('');

  useEffect(() => {
    if (!isLoading) {
      if (!passcode) {
        setSetupStep('create');
      } else {
        setSetupStep('login');
      }
    }
  }, [passcode, isLoading]);

  const handleKeyPress = (num: string) => {
    if (inputPasscode.length < 4) {
      setInputPasscode(prev => prev + num);
    }
  };

  const handleBackspace = () => {
    setInputPasscode(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setInputPasscode('');
  };

  useEffect(() => {
    if (inputPasscode.length === 4) {
      // Process complete passcode input
      setTimeout(() => {
        handlePasscodeSubmit();
      }, 200);
    }
  }, [inputPasscode]);

  const handlePasscodeSubmit = async () => {
    if (setupStep === 'create') {
      setTempPasscode(inputPasscode);
      setInputPasscode('');
      setSetupStep('confirm');
    } else if (setupStep === 'confirm') {
      if (inputPasscode === tempPasscode) {
        try {
          await setPasscode(inputPasscode);
          Alert.alert('Passcode Set', 'Your app lock passcode has been configured successfully.');
          onUnlock();
        } catch (error) {
          Alert.alert('Error', 'Failed to save passcode securely.');
        }
      } else {
        Alert.alert('Mismatch', 'Passcodes do not match. Please try again.');
        setInputPasscode('');
        setSetupStep('create');
      }
    } else {
      // Login mode
      if (inputPasscode === passcode) {
        onUnlock();
      } else {
        Alert.alert('Invalid Passcode', 'The passcode you entered is incorrect.');
        setInputPasscode('');
      }
    }
  };

  const renderDots = () => {
    return (
      <View style={styles.dotsContainer}>
        {[0, 1, 2, 3].map((index) => (
          <View
            key={index}
            style={[
              styles.dot,
              inputPasscode.length > index ? styles.dotFilled : null
            ]}
          />
        ))}
      </View>
    );
  };

  const renderKey = (val: string, index: number) => {
    return (
      <TouchableOpacity
        key={index}
        style={styles.key}
        onPress={() => handleKeyPress(val)}
      >
        <Text style={styles.keyText}>{val}</Text>
      </TouchableOpacity>
    );
  };

  const getTitle = () => {
    if (setupStep === 'create') return 'Create App Passcode';
    if (setupStep === 'confirm') return 'Confirm App Passcode';
    return 'Enter App Passcode';
  };

  const getSubtitle = () => {
    if (setupStep === 'create') return 'Set a 4-digit code to secure your OTR profile details';
    if (setupStep === 'confirm') return 'Re-enter your 4-digit code to verify';
    return 'Unlock Sarkari Swarm to access your registration dashboard';
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Initializing secure enclave...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <Ionicons name="shield-checkmark" size={60} color="#3182ce" />
        </View>
        <Text style={styles.title}>{getTitle()}</Text>
        <Text style={styles.subtitle}>{getSubtitle()}</Text>
      </View>

      {renderDots()}

      <View style={styles.keypad}>
        <View style={styles.row}>
          {['1', '2', '3'].map((val, idx) => renderKey(val, idx))}
        </View>
        <View style={styles.row}>
          {['4', '5', '6'].map((val, idx) => renderKey(val, idx))}
        </View>
        <View style={styles.row}>
          {['7', '8', '9'].map((val, idx) => renderKey(val, idx))}
        </View>
        <View style={styles.row}>
          <TouchableOpacity style={styles.key} onPress={handleClear}>
            <Text style={styles.controlText}>Clear</Text>
          </TouchableOpacity>
          {renderKey('0', 9)}
          <TouchableOpacity style={styles.key} onPress={handleBackspace}>
            <Ionicons name="backspace-outline" size={24} color="#4a5568" />
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.footerNote}>
        🔒 Sarkari Swarm uses on-device encryption to safeguard your data.
      </Text>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    fontSize: 16,
    color: '#718096',
    fontWeight: '500',
  },
  header: {
    alignItems: 'center',
    marginTop: 40,
    paddingHorizontal: 24,
  },
  logoContainer: {
    marginBottom: 20,
    backgroundColor: '#ebf8ff',
    padding: 16,
    borderRadius: 30,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a202c',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#718096',
    textAlign: 'center',
    lineHeight: 20,
  },
  dotsContainer: {
    flexDirection: 'row',
    marginVertical: 30,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#cbd5e0',
    marginHorizontal: 12,
    backgroundColor: 'transparent',
  },
  dotFilled: {
    backgroundColor: '#3182ce',
    borderColor: '#3182ce',
  },
  keypad: {
    width: '80%',
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  key: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#f7fafc',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#edf2f7',
  },
  keyText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2d3748',
  },
  controlText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#718096',
  },
  footerNote: {
    fontSize: 12,
    color: '#a0aec0',
    textAlign: 'center',
    paddingHorizontal: 24,
  },
});
