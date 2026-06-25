import React, { createContext, useContext, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { ProfileData } from '../utils/validator';

// Platform-aware storage wrapper
const getStorageItem = async (key: string): Promise<string | null> => {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
    return null;
  }
  return SecureStore.getItemAsync(key);
};

const setStorageItem = async (key: string, value: string): Promise<void> => {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
    return;
  }
  return SecureStore.setItemAsync(key, value);
};

const deleteStorageItem = async (key: string): Promise<void> => {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
    return;
  }
  return SecureStore.deleteItemAsync(key);
};

// Secure store keys
const STORAGE_KEYS = {
  PROFILE: 'sarkari_swarm_profile',
  CREDENTIALS: 'sarkari_swarm_credentials',
  PASSCODE: 'sarkari_swarm_passcode',
  HAS_REGISTERED: 'sarkari_swarm_has_registered',
};

export interface SSCWebCredentials {
  registrationNumber: string;
  registrationPassword?: string;
}

interface AppContextType {
  profile: ProfileData | null;
  credentials: SSCWebCredentials | null;
  passcode: string | null;
  isRegistered: boolean;
  isLoading: boolean;
  saveProfile: (profile: ProfileData) => Promise<void>;
  saveCredentials: (credentials: SSCWebCredentials) => Promise<void>;
  setPasscode: (passcode: string) => Promise<void>;
  clearAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const initialProfileTemplate: ProfileData = {
  fullName: '',
  fatherName: '',
  motherName: '',
  dob: '',
  gender: '',
  category: '',
  minorityStatus: false,
  email: '',
  phone: '',
  address: '',
  tenth: {
    rollNo: '',
    boardOrUniversity: '',
    passingYear: '',
    scoreType: 'Percentage',
    score: '',
  },
  aadhaarNumber: '',
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfileState] = useState<ProfileData | null>(null);
  const [credentials, setCredentialsState] = useState<SSCWebCredentials | null>(null);
  const [passcode, setPasscodeState] = useState<string | null>(null);
  const [isRegistered, setIsRegistered] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load state on mount
  useEffect(() => {
    async function loadSecureData() {
      try {
        const storedProfile = await getStorageItem(STORAGE_KEYS.PROFILE);
        const storedCredentials = await getStorageItem(STORAGE_KEYS.CREDENTIALS);
        const storedPasscode = await getStorageItem(STORAGE_KEYS.PASSCODE);
        const storedReg = await getStorageItem(STORAGE_KEYS.HAS_REGISTERED);

        if (storedProfile) {
          setProfileState(JSON.parse(storedProfile));
        } else {
          setProfileState(initialProfileTemplate);
        }

        if (storedCredentials) {
          setCredentialsState(JSON.parse(storedCredentials));
        }

        if (storedPasscode) {
          setPasscodeState(storedPasscode);
        }

        if (storedReg === 'true') {
          setIsRegistered(true);
        }
      } catch (error) {
        console.error('Failed to load secure store data:', error);
      } finally {
        setIsLoading(false);
      }
    }

    loadSecureData();
  }, []);

  const saveProfile = async (newProfile: ProfileData) => {
    try {
      await setStorageItem(STORAGE_KEYS.PROFILE, JSON.stringify(newProfile));
      setProfileState(newProfile);
      
      // Mark as registered since the profile is filled
      await setStorageItem(STORAGE_KEYS.HAS_REGISTERED, 'true');
      setIsRegistered(true);
    } catch (error) {
      console.error('Error saving profile:', error);
      throw error;
    }
  };

  const saveCredentials = async (newCredentials: SSCWebCredentials) => {
    try {
      await setStorageItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(newCredentials));
      setCredentialsState(newCredentials);
    } catch (error) {
      console.error('Error saving credentials:', error);
      throw error;
    }
  };

  const setPasscode = async (newPasscode: string) => {
    try {
      await setStorageItem(STORAGE_KEYS.PASSCODE, newPasscode);
      setPasscodeState(newPasscode);
    } catch (error) {
      console.error('Error saving passcode:', error);
      throw error;
    }
  };

  const clearAllData = async () => {
    try {
      await deleteStorageItem(STORAGE_KEYS.PROFILE);
      await deleteStorageItem(STORAGE_KEYS.CREDENTIALS);
      await deleteStorageItem(STORAGE_KEYS.PASSCODE);
      await deleteStorageItem(STORAGE_KEYS.HAS_REGISTERED);
      setProfileState(initialProfileTemplate);
      setCredentialsState(null);
      setPasscodeState(null);
      setIsRegistered(false);
    } catch (error) {
      console.error('Error clearing secure store data:', error);
      throw error;
    }
  };

  return (
    <AppContext.Provider
      value={{
        profile,
        credentials,
        passcode,
        isRegistered,
        isLoading,
        saveProfile,
        saveCredentials,
        setPasscode,
        clearAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppState = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppState must be used within an AppProvider');
  }
  return context;
};
