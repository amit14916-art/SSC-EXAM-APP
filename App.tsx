import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Platform, StatusBar as RNStatusBar, Alert } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AppProvider, useAppState } from './src/context/AppContext';
import { LoginScreen } from './src/screens/LoginScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { EligibilityScreen } from './src/screens/EligibilityScreen';
import { ApplyWebViewScreen } from './src/screens/ApplyWebViewScreen';

type ScreenType = 'eligibility' | 'profile' | 'settings';

function MainAppShell() {
  const { passcode, clearAllData } = useAppState();
  const [unlocked, setUnlocked] = useState(false);
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('eligibility');
  const [activeWebViewExam, setActiveWebViewExam] = useState<string | null>(null);

  // Auth/Passcode Check
  if (passcode && !unlocked) {
    return <LoginScreen onUnlock={() => setUnlocked(true)} />;
  }

  // Passcode Setup (First Run)
  if (!passcode && !unlocked) {
    return <LoginScreen onUnlock={() => setUnlocked(true)} />;
  }

  // WebView Overlay
  if (activeWebViewExam) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <ApplyWebViewScreen 
          examCode={activeWebViewExam} 
          onBack={() => setActiveWebViewExam(null)} 
        />
      </SafeAreaView>
    );
  }

  const renderScreen = () => {
    switch (currentScreen) {
      case 'eligibility':
        return (
          <EligibilityScreen 
            onApply={(examCode) => setActiveWebViewExam(examCode)} 
            onNavigateToProfile={() => setCurrentScreen('profile')} 
          />
        );
      case 'profile':
        return <ProfileScreen />;
      case 'settings':
        return (
          <View style={styles.settingsContainer}>
            <View style={styles.settingsHeader}>
              <Ionicons name="settings-sharp" size={48} color="#4a5568" />
              <Text style={styles.settingsTitle}>Sarkari Swarm Settings</Text>
              <Text style={styles.settingsSubtitle}>Institutional SSC Exam Sync Client</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionHeader}>Security Enclave Options</Text>
              
              <TouchableOpacity 
                style={styles.settingItem}
                onPress={() => {
                  setUnlocked(false);
                  AlertInfo('App Locked', 'Your session has been terminated and locked.');
                }}
              >
                <View style={styles.settingTextContainer}>
                  <Text style={styles.settingName}>Lock Application</Text>
                  <Text style={styles.settingDesc}>Terminate active session and lock OTR credentials</Text>
                </View>
                <Ionicons name="lock-closed" size={20} color="#718096" />
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.settingItem, { borderBottomWidth: 0 }]}
                onPress={() => {
                  React.startTransition ? React.startTransition(() => {
                    // Alert logic
                  }) : null;
                  
                  // Alert confirm reset
                  AlertConfirmReset();
                }}
              >
                <View style={styles.settingTextContainer}>
                  <Text style={[styles.settingName, styles.dangerText]}>Clear Secure Enclave Storage</Text>
                  <Text style={styles.settingDesc}>Irreversibly delete profile details and portal passcode</Text>
                </View>
                <Ionicons name="trash-outline" size={20} color="#e53e3e" />
              </TouchableOpacity>
            </View>

            <View style={styles.aboutCard}>
              <Text style={styles.aboutTitle}>Sarkari Swarm v1.0.0</Text>
              <Text style={styles.aboutText}>
                An advanced helper tool designed to securely automate form entry on the official Staff Selection Commission website. All candidate credentials and document pointers remain fully offline, encrypted on-device.
              </Text>
            </View>
          </View>
        );
    }
  };

  const AlertInfo = (title: string, desc: string) => {
    Alert.alert(title, desc);
  };

  const AlertConfirmReset = () => {
    Alert.alert(
      'Reset Enclave Data',
      'Are you sure you want to clear your OTR profile and credentials? This action is irreversible.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reset Everything', 
          style: 'destructive',
          onPress: () => {
            clearAllData().then(() => {
              setUnlocked(false);
              Alert.alert('Reset Success', 'Secure enclave storage has been cleared.');
            });
          }
        }
      ]
    );
  };

  const getScreenTitle = () => {
    switch (currentScreen) {
      case 'eligibility': return 'Eligibility Dashboard';
      case 'profile': return 'One-Time Identity Profile';
      case 'settings': return 'System Settings';
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      
      {/* Header Bar */}
      <View style={styles.headerBar}>
        <View>
          <Text style={styles.headerSubtitle}>Sarkari Swarm</Text>
          <Text style={styles.headerTitle}>{getScreenTitle()}</Text>
        </View>
        <Ionicons name="shield-checkmark" size={26} color="#3182ce" />
      </View>

      {/* Screen Area */}
      <View style={styles.screenContent}>
        {renderScreen()}
      </View>

      {/* Bottom Tab Bar Navigation */}
      <View style={styles.tabBar}>
        <TouchableOpacity 
          style={[styles.tabButton, currentScreen === 'eligibility' && styles.tabButtonActive]}
          onPress={() => setCurrentScreen('eligibility')}
        >
          <Ionicons 
            name={currentScreen === 'eligibility' ? "ribbon" : "ribbon-outline"} 
            size={22} 
            color={currentScreen === 'eligibility' ? "#3182ce" : "#718096"} 
          />
          <Text style={[styles.tabLabel, currentScreen === 'eligibility' && styles.tabLabelActive]}>Eligibility</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.tabButton, currentScreen === 'profile' && styles.tabButtonActive]}
          onPress={() => setCurrentScreen('profile')}
        >
          <Ionicons 
            name={currentScreen === 'profile' ? "person" : "person-outline"} 
            size={22} 
            color={currentScreen === 'profile' ? "#3182ce" : "#718096"} 
          />
          <Text style={[styles.tabLabel, currentScreen === 'profile' && styles.tabLabelActive]}>OTR Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.tabButton, currentScreen === 'settings' && styles.tabButtonActive]}
          onPress={() => setCurrentScreen('settings')}
        >
          <Ionicons 
            name={currentScreen === 'settings' ? "settings" : "settings-outline"} 
            size={22} 
            color={currentScreen === 'settings' ? "#3182ce" : "#718096"} 
          />
          <Text style={[styles.tabLabel, currentScreen === 'settings' && styles.tabLabelActive]}>Settings</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <MainAppShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0,
  },
  headerBar: {
    height: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  headerSubtitle: {
    fontSize: 10,
    color: '#718096',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1a202c',
  },
  screenContent: {
    flex: 1,
    backgroundColor: '#f7fafc',
  },
  tabBar: {
    height: 60,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: Platform.OS === 'ios' ? 8 : 0,
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    flex: 1,
  },
  tabButtonActive: {
    borderTopWidth: 2,
    borderTopColor: '#3182ce',
    marginTop: -2,
  },
  tabLabel: {
    fontSize: 11,
    color: '#718096',
    fontWeight: '500',
    marginTop: 4,
  },
  tabLabelActive: {
    color: '#3182ce',
    fontWeight: '700',
  },
  settingsContainer: {
    flex: 1,
    padding: 16,
  },
  settingsHeader: {
    alignItems: 'center',
    marginVertical: 24,
  },
  settingsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2d3748',
    marginTop: 12,
  },
  settingsSubtitle: {
    fontSize: 12,
    color: '#718096',
    marginTop: 2,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: '#718096',
    textTransform: 'uppercase',
    marginVertical: 12,
    letterSpacing: 0.5,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f7',
  },
  settingTextContainer: {
    flex: 1,
    marginRight: 16,
  },
  settingName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2d3748',
  },
  settingDesc: {
    fontSize: 11,
    color: '#718096',
    marginTop: 2,
  },
  dangerText: {
    color: '#e53e3e',
  },
  aboutCard: {
    backgroundColor: '#f7fafc',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
  },
  aboutTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4a5568',
    marginBottom: 6,
  },
  aboutText: {
    fontSize: 12,
    color: '#718096',
    lineHeight: 18,
  },
});
