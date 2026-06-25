import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useAppState } from '../context/AppContext';
import { 
  generateOtrAutoFillScript, 
  generateLoginFillScript, 
  captchaDetectionScript 
} from '../utils/injectScripts';

interface ApplyWebViewScreenProps {
  examCode?: string;
  onBack: () => void;
}

export const ApplyWebViewScreen: React.FC<ApplyWebViewScreenProps> = ({ examCode, onBack }) => {
  const { profile, credentials } = useAppState();
  const webViewRef = useRef<WebView>(null);
  
  const [url, setUrl] = useState('https://ssc.gov.in');
  const [canGoBack, setCanGoBack] = useState(false);
  const [loading, setLoading] = useState(true);
  const [captchaDetected, setCaptchaDetected] = useState(false);
  const [captchaFocused, setCaptchaFocused] = useState(false);

  const handleNavigationStateChange = (navState: any) => {
    setUrl(navState.url);
    setCanGoBack(navState.canGoBack);
    setLoading(navState.loading);

    // Intercept PDF downloads in URL
    if (navState.url.toLowerCase().endsWith('.pdf') || navState.url.toLowerCase().includes('download')) {
      // Trigger download if detected as PDF URL
      downloadFile(navState.url);
    }
  };

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      switch (data.type) {
        case 'CAPTCHA_DETECTED':
          setCaptchaDetected(data.hasInput);
          break;
        case 'CAPTCHA_FOCUS':
          setCaptchaFocused(data.focused);
          // Auto reset focus status after 5s
          setTimeout(() => setCaptchaFocused(false), 5000);
          break;
        case 'AUTOFILL_COMPLETED':
          Alert.alert(
            'Autofill Status',
            'Pre-filling of candidate OTR details finished. Please review all fields on the page.'
          );
          break;
        case 'LOGIN_FIELDS_FILLED':
          if (data.success) {
            setCaptchaFocused(true); // draw attention to captcha
          } else {
            Alert.alert('Autofill Error', 'Unable to find login fields on this page.');
          }
          break;
        case 'ERROR':
          console.error(data.message);
          break;
        default:
          break;
      }
    } catch (e) {
      // Ignore non-JSON messages
    }
  };

  const triggerLoginFill = () => {
    if (!credentials || !credentials.registrationNumber) {
      Alert.alert('No Credentials Found', 'Please set your SSC registration number and password in your OTR profile first.');
      return;
    }
    const script = generateLoginFillScript(credentials.registrationNumber, credentials.registrationPassword || '');
    webViewRef.current?.injectJavaScript(script);
  };

  const triggerOtrFill = () => {
    if (!profile) {
      Alert.alert('No Profile Found', 'Please set up and save your OTR profile details first.');
      return;
    }
    const script = generateOtrAutoFillScript(profile);
    webViewRef.current?.injectJavaScript(script);
  };

  const downloadFile = async (downloadUrl: string) => {
    try {
      Alert.alert('Download Started', 'Downloading acknowledgment PDF document...');
      const fileName = `SSC_Acknowledgment_${Date.now()}.pdf`;
      const localUri = `${FileSystem.documentDirectory}${fileName}`;
      
      const downloadResult = await FileSystem.downloadAsync(downloadUrl, localUri);
      
      if (downloadResult.status === 200) {
        Alert.alert(
          'Download Success',
          `Document saved to local storage.\nPath: ${fileName}`,
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Open & Share', 
              onPress: async () => {
                const canShare = await Sharing.isAvailableAsync();
                if (canShare) {
                  await Sharing.shareAsync(localUri);
                } else {
                  Alert.alert('Unable to Share', 'Sharing is not supported on this device.');
                }
              }
            }
          ]
        );
      } else {
        Alert.alert('Download Failed', 'SSC server returned a failed download response.');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Download Error', 'Could not save the PDF file.');
    }
  };

  // Support direct WebView download listener prop
  const handleFileDownload = (event: any) => {
    const { downloadUrl } = event.nativeEvent;
    if (downloadUrl) {
      downloadFile(downloadUrl);
    }
  };

  const cleanUrlDisplay = (fullUrl: string) => {
    try {
      const match = fullUrl.match(/^https?:\/\/(?:www\.)?([^\/]+)/);
      return match ? match[1] : 'ssc.gov.in';
    } catch (e) {
      return 'ssc.gov.in';
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Navigation Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#2d3748" />
        </TouchableOpacity>
        
        <View style={styles.urlContainer}>
          <Ionicons name="lock-closed" size={12} color="#48bb78" style={{ marginRight: 4 }} />
          <Text style={styles.urlText} numberOfLines={1}>
            {cleanUrlDisplay(url)}
          </Text>
        </View>

        <TouchableOpacity 
          style={styles.iconBtn} 
          onPress={() => webViewRef.current?.reload()}
        >
          <Ionicons name="reload" size={20} color="#2d3748" />
        </TouchableOpacity>
      </View>

      {/* Info/Warning Banner */}
      {captchaDetected && (
        <View style={[styles.banner, captchaFocused ? styles.bannerAlert : null]}>
          <Ionicons 
            name={captchaFocused ? "alert-circle" : "warning"} 
            size={18} 
            color={captchaFocused ? "#e53e3e" : "#d69e2e"} 
          />
          <Text style={[styles.bannerText, captchaFocused ? styles.bannerTextAlert : null]}>
            {captchaFocused 
              ? '⚠️ Action Required: Solve the Captcha inside the browser to continue!'
              : 'Captcha detected. Please fill the Captcha code in the input box manually.'}
          </Text>
        </View>
      )}

      {/* Floating Action Button Bar */}
      <View style={styles.floatingBar}>
        {credentials?.registrationNumber && (
          <TouchableOpacity style={[styles.actionBtn, styles.loginFillBtn]} onPress={triggerLoginFill}>
            <Ionicons name="key-outline" size={16} color="#fff" style={{ marginRight: 6 }} />
            <Text style={styles.actionBtnText}>Fill Login</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.actionBtn, styles.otrFillBtn]} onPress={triggerOtrFill}>
          <Ionicons name="clipboard-outline" size={16} color="#fff" style={{ marginRight: 6 }} />
          <Text style={styles.actionBtnText}>Auto-Fill OTR Form</Text>
        </TouchableOpacity>
      </View>

      {/* Core WebView Web Browser */}
      <View style={{ flex: 1 }}>
        <WebView
          ref={webViewRef}
          source={{ uri: 'https://ssc.gov.in' }}
          onNavigationStateChange={handleNavigationStateChange}
          injectedJavaScript={captchaDetectionScript}
          onMessage={handleMessage}
          onFileDownload={handleFileDownload}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          renderLoading={() => (
            <View style={styles.centerLoading}>
              <ActivityIndicator size="large" color="#3182ce" />
              <Text style={styles.loadingText}>Connecting to SSC portal...</Text>
            </View>
          )}
        />
      </View>

      {/* Bottom Browser Navigation */}
      {canGoBack && (
        <View style={styles.bottomBar}>
          <TouchableOpacity 
            style={styles.bottomBtn}
            onPress={() => webViewRef.current?.goBack()}
          >
            <Ionicons name="chevron-back" size={24} color="#3182ce" />
            <Text style={styles.bottomBtnText}>Back</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  topBar: {
    height: 56,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    backgroundColor: '#fff',
  },
  iconBtn: {
    padding: 8,
  },
  urlContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f7fafc',
    height: 36,
    borderRadius: 18,
    marginHorizontal: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#edf2f7',
  },
  urlText: {
    fontSize: 13,
    color: '#4a5568',
    fontWeight: '500',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fffaf0',
    borderBottomWidth: 1,
    borderBottomColor: '#feebc8',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  bannerAlert: {
    backgroundColor: '#fff5f5',
    borderBottomColor: '#fed7d7',
  },
  bannerText: {
    fontSize: 12,
    color: '#dd6b20',
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  bannerTextAlert: {
    color: '#e53e3e',
  },
  floatingBar: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: '#edf2f7',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    justifyContent: 'center',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    borderRadius: 8,
    paddingHorizontal: 14,
    marginHorizontal: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  loginFillBtn: {
    backgroundColor: '#4a5568',
  },
  otrFillBtn: {
    backgroundColor: '#3182ce',
    flex: 1,
  },
  actionBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  centerLoading: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    fontSize: 14,
    color: '#718096',
    fontWeight: '500',
    marginTop: 12,
  },
  bottomBar: {
    height: 48,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  bottomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bottomBtnText: {
    fontSize: 14,
    color: '#3182ce',
    fontWeight: '600',
  },
});
