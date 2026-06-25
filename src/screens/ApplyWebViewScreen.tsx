import React, { useRef, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Animated, TextInput, Modal, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Camera } from 'expo-camera';
import { useAppState } from '../context/AppContext';
import { 
  generateOtrAutoFillScript, 
  generateLoginFillScript, 
  generateCaptchaDetectionScript 
} from '../utils/injectScripts';

interface ApplyWebViewScreenProps {
  examCode?: string;
  onBack: () => void;
}

export const ApplyWebViewScreen: React.FC<ApplyWebViewScreenProps> = ({ examCode, onBack }) => {
  const { profile, credentials, saveCredentials } = useAppState();
  const webViewRef = useRef<WebView>(null);
  
  const [url, setUrl] = useState('https://ssc.gov.in/login');
  const [canGoBack, setCanGoBack] = useState(false);
  const [loading, setLoading] = useState(true);
  const [captchaDetected, setCaptchaDetected] = useState(false);
  const [captchaFocused, setCaptchaFocused] = useState(false);
  const [livenessMessage, setLivenessMessage] = useState<string | null>(null);
  const [livenessSuccess, setLivenessSuccess] = useState(false);
  const [botStatus, setBotStatus] = useState<string>('Bot: Standing by...');

  const [otpModalVisible, setOtpModalVisible] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  
  const [showPayment, setShowPayment] = useState(false);
  const [isPaymentProcessing, setIsPaymentProcessing] = useState(false);
  const [isPaymentSuccess, setIsPaymentSuccess] = useState(false);
  const [sscFeeDetected, setSscFeeDetected] = useState(false);

  const [signatureBase64, setSignatureBase64] = useState<string | null>(null);
  const [isPayloadReady, setIsPayloadReady] = useState(false);

  // Pre-load signature file as base64 on mount / profile change
  useEffect(() => {
    (async () => {
      if (profile?.signature?.uri) {
        try {
          const base64 = await FileSystem.readAsStringAsync(profile.signature.uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          setSignatureBase64(`data:image/jpeg;base64,${base64}`);
        } catch (e) {
          console.error("Failed to pre-load signature base64:", e);
        }
      }
      setIsPayloadReady(true);
    })();
  }, [profile]);

  const handleProcessPayment = (provider: string) => {
    setIsPaymentProcessing(true);
    setIsPaymentSuccess(false);
    
    // Simulate Razorpay UPI Intent payment success
    setTimeout(() => {
      setIsPaymentSuccess(true);
      setTimeout(() => {
        webViewRef.current?.injectJavaScript('window.resumeFinalSubmission();');
        setShowPayment(false);
        setIsPaymentProcessing(false);
        setIsPaymentSuccess(false);
      }, 1500);
    }, 1500);
  };

  const pulseAnim = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  const getStatusColor = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes('fail') || s.includes('error')) return '#e53e3e'; // red
    if (s.includes('wait') || s.includes('solve')) return '#dd6b20'; // orange
    if (s.includes('success') || s.includes('complete')) return '#38a169'; // green
    if (s.includes('inject') || s.includes('fill') || s.includes('navigating')) return '#3182ce'; // blue
    return '#718096'; // grey
  };

  // Request Camera permissions on mount
  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Camera Permission Denied',
          'Sarkari Swarm requires Camera permissions to complete SSC Live Photo Capture. Please enable it in system settings.'
        );
      }
    })();
  }, []);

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
        case 'LIVENESS_CHECK_REQUIRED':
          setLivenessMessage(data.message);
          setLivenessSuccess(false);
          break;
        case 'LIVENESS_CHECK_SUCCESS':
          setLivenessMessage(data.message);
          setLivenessSuccess(true);
          // Automatically clear the success banner after 8 seconds
          setTimeout(() => {
            setLivenessMessage(null);
          }, 8000);
          break;
        case 'LOGIN_FIELDS_FILLED':
          if (data.success) {
            setCaptchaFocused(true); // draw attention to captcha
          } else {
            Alert.alert('Autofill Error', 'Unable to find login fields on this page.');
          }
          break;
        case 'BOT_TELEMETRY':
          setBotStatus(data.status);
          break;
        case 'OTP_REQUIRED':
          setOtpModalVisible(true);
          break;
        case 'REGISTRATION_SUCCESS':
          if (data.registrationNumber) {
            saveCredentials({
              registrationNumber: data.registrationNumber,
              registrationPassword: data.password,
            });
            Alert.alert(
              'OTR Registration Complete',
              `Your OTR Registration was successful!\nRegistration No: ${data.registrationNumber}\nPassword: ${data.password}\n\nThese credentials have been saved securely.`
            );
          }
          break;
        case 'READY_TO_SUBMIT':
          setShowPayment(true);
          break;
        case 'SSC_FEE_PAGE_DETECTED':
          setSscFeeDetected(true);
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

  const triggerOtrFill = async () => {
    if (!profile) {
      Alert.alert('No Profile Found', 'Please set up and save your OTR profile details first.');
      return;
    }

    let signatureBase64 = undefined;
    if (profile.signature && profile.signature.uri) {
      try {
        const base64 = await FileSystem.readAsStringAsync(profile.signature.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        signatureBase64 = `data:image/jpeg;base64,${base64}`;
      } catch (e) {
        console.error('Failed to read signature file:', e);
      }
    }

    const script = generateOtrAutoFillScript(profile, signatureBase64);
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

  if (!isPayloadReady) {
    return (
      <View style={styles.centerLoading}>
        <ActivityIndicator size="large" color="#3182ce" />
        <Text style={styles.loadingText}>Preparing automation engine...</Text>
      </View>
    );
  }

  const userPayload = {
    hasCredentials: !!credentials?.registrationNumber,
    registrationNumber: credentials?.registrationNumber || '',
    password: credentials?.registrationPassword || '',
    profileData: profile ? {
      ...profile,
      signatureBase64: signatureBase64 || '',
    } : null,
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

      {/* Liveness Check Status Banner */}
      {livenessMessage && (
        <View style={[styles.banner, livenessSuccess ? styles.bannerSuccess : styles.bannerLiveness]}>
          <Ionicons 
            name={livenessSuccess ? "checkmark-circle" : "videocam"} 
            size={18} 
            color={livenessSuccess ? "#38a169" : "#3182ce"} 
          />
          <Text style={[styles.bannerText, livenessSuccess ? styles.bannerTextSuccess : styles.bannerTextLiveness]}>
            {livenessMessage}
          </Text>
        </View>
      )}

      {/* SSC Portal Manual Payment Notice */}
      {sscFeeDetected && (
        <View style={[styles.banner, styles.bannerFeeWarning]}>
          <Ionicons name="information-circle" size={18} color="#e53e3e" />
          <Text style={[styles.bannerText, styles.bannerTextFeeWarning]}>
            Platform Automation Complete! Please complete the SSC portal fee below manually.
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
          source={{ uri: 'https://ssc.gov.in/login' }}
          onNavigationStateChange={handleNavigationStateChange}
          injectedJavaScript={generateCaptchaDetectionScript(userPayload)}
          onMessage={handleMessage}
          onFileDownload={handleFileDownload}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          androidLayerType="hardware"
          mediaCapturePermissionGrantType="grant"
          renderLoading={() => (
            <View style={styles.centerLoading}>
              <ActivityIndicator size="large" color="#3182ce" />
              <Text style={styles.loadingText}>Connecting to SSC portal...</Text>
            </View>
          )}
        />

        {/* Real-time Bot Telemetry Overlay */}
        <View style={styles.telemetryOverlay}>
          <Animated.View style={[styles.pulseDot, { opacity: pulseAnim, backgroundColor: getStatusColor(botStatus) }]} />
          <Ionicons name="hardware-chip-outline" size={16} color="#3182ce" style={{ marginRight: 6 }} />
          <Text style={styles.telemetryText} numberOfLines={1}>
            {botStatus}
          </Text>
        </View>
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

      {/* OTP Entry Dialog */}
      <Modal
        visible={otpModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setOtpModalVisible(false)}
      >
        <View style={styles.dialogContainer}>
          <View style={styles.dialogCard}>
            <Ionicons name="shield-checkmark" size={40} color="#3182ce" style={{ alignSelf: 'center', marginBottom: 12 }} />
            <Text style={styles.dialogTitle}>OTP Verification Handoff</Text>
            <Text style={styles.dialogDescription}>
              Please enter the OTP or Temporary Password received on your Email/Mobile to proceed.
            </Text>
            <TextInput
              style={styles.dialogInput}
              placeholder="Enter OTP / Temporary Password"
              value={otpValue}
              onChangeText={setOtpValue}
              keyboardType="default"
              autoFocus={true}
            />
            <View style={styles.dialogButtons}>
              <TouchableOpacity 
                style={[styles.dialogBtn, styles.dialogBtnCancel]} 
                onPress={() => {
                  setOtpModalVisible(false);
                  setOtpValue('');
                }}
              >
                <Text style={styles.dialogBtnTextCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.dialogBtn, styles.dialogBtnSubmit]} 
                onPress={() => {
                  if (!otpValue.trim()) {
                    Alert.alert('Error', 'Please enter a valid OTP.');
                    return;
                  }
                  webViewRef.current?.injectJavaScript(`window.injectOTP("${otpValue.trim()}");`);
                  setOtpModalVisible(false);
                  setOtpValue('');
                }}
              >
                <Text style={styles.dialogBtnTextSubmit}>Submit OTP</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Razorpay Platform Fee Bottom Sheet */}
      <Modal
        visible={showPayment}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPayment(false)}
      >
        <View style={styles.bottomSheetContainer}>
          <TouchableOpacity 
            style={styles.bottomSheetBackdrop} 
            activeOpacity={1} 
            onPress={() => setShowPayment(false)}
          />
          <View style={styles.bottomSheetCard}>
            <View style={styles.bottomSheetHeader}>
              <Text style={styles.razorpayLogo}>Razorpay</Text>
              <View style={styles.secureBadge}>
                <Ionicons name="shield-checkmark-outline" size={12} color="#38a169" />
                <Text style={styles.secureText}>100% SECURE</Text>
              </View>
            </View>
            
            <View style={styles.paymentInfo}>
              <Text style={styles.paymentDescription}>Sarkari Swarm Platform Fee</Text>
              <Text style={styles.paymentAmount}>₹49.00</Text>
              <Text style={styles.paymentNotice}>Form is 99% complete. Pay platform fee to auto-submit.</Text>
            </View>

            {isPaymentProcessing ? (
              <View style={styles.processingContainer}>
                {isPaymentSuccess ? (
                  <View style={{ alignItems: 'center' }}>
                    <Ionicons name="checkmark-circle" size={48} color="#38a169" />
                    <Text style={styles.processingText}>Payment Successful!</Text>
                  </View>
                ) : (
                  <View style={{ alignItems: 'center' }}>
                    <ActivityIndicator size="large" color="#3182ce" />
                    <Text style={styles.processingText}>Processing payment via UPI...</Text>
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.upiContainer}>
                <Text style={styles.upiHeader}>Select UPI Intent Option</Text>
                
                <TouchableOpacity style={styles.upiOption} onPress={() => handleProcessPayment('Google Pay')}>
                  <Ionicons name="phone-portrait-outline" size={20} color="#718096" />
                  <Text style={styles.upiOptionText}>Google Pay</Text>
                  <Text style={styles.upiIntentBadge}>Recommended</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.upiOption} onPress={() => handleProcessPayment('PhonePe')}>
                  <Ionicons name="phone-portrait-outline" size={20} color="#718096" />
                  <Text style={styles.upiOptionText}>PhonePe</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.upiOption} onPress={() => handleProcessPayment('Paytm')}>
                  <Ionicons name="phone-portrait-outline" size={20} color="#718096" />
                  <Text style={styles.upiOptionText}>Paytm</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.upiOption} onPress={() => handleProcessPayment('BHIM UPI')}>
                  <Ionicons name="qr-code-outline" size={20} color="#718096" />
                  <Text style={styles.upiOptionText}>BHIM UPI</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.actionBtn, { backgroundColor: '#3182ce', marginTop: 16, height: 48, marginHorizontal: 0 }]}
                  onPress={() => handleProcessPayment('Default UPI')}
                >
                  <Text style={[styles.actionBtnText, { fontSize: 15 }]}>Pay ₹49.00 via UPI</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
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
  bannerLiveness: {
    backgroundColor: '#ebf8ff',
    borderBottomColor: '#bee3f8',
  },
  bannerSuccess: {
    backgroundColor: '#f0fff4',
    borderBottomColor: '#c6f6d5',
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
  bannerTextLiveness: {
    color: '#2b6cb0',
  },
  bannerTextSuccess: {
    color: '#22543d',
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
  telemetryOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
    shadowColor: '#2b6cb0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(49, 130, 206, 0.15)',
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  telemetryText: {
    fontSize: 12,
    color: '#2d3748',
    fontWeight: '600',
    flex: 1,
  },
  bannerFeeWarning: {
    backgroundColor: '#fff5f5',
    borderBottomColor: '#feb2b2',
  },
  bannerTextFeeWarning: {
    color: '#c53030',
  },
  dialogContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dialogCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  dialogTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2d3748',
    textAlign: 'center',
    marginBottom: 8,
  },
  dialogDescription: {
    fontSize: 13,
    color: '#718096',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 18,
  },
  dialogInput: {
    borderWidth: 1,
    borderColor: '#cbd5e0',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#2d3748',
    marginBottom: 20,
    backgroundColor: '#f8fafc',
  },
  dialogButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dialogBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dialogBtnCancel: {
    backgroundColor: '#edf2f7',
    marginRight: 8,
  },
  dialogBtnSubmit: {
    backgroundColor: '#3182ce',
    marginLeft: 8,
  },
  dialogBtnTextCancel: {
    color: '#4a5568',
    fontWeight: '600',
  },
  dialogBtnTextSubmit: {
    color: '#ffffff',
    fontWeight: '600',
  },
  bottomSheetContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  bottomSheetBackdrop: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  bottomSheetCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 16,
  },
  bottomSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f7',
    paddingBottom: 12,
  },
  razorpayLogo: {
    fontSize: 18,
    fontWeight: '800',
    color: '#02042a',
    letterSpacing: 0.5,
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fff4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  secureText: {
    fontSize: 10,
    color: '#38a169',
    fontWeight: '700',
    marginLeft: 4,
  },
  paymentInfo: {
    alignItems: 'center',
    marginBottom: 24,
  },
  paymentDescription: {
    fontSize: 14,
    color: '#718096',
    marginBottom: 4,
  },
  paymentAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#2d3748',
    marginBottom: 8,
  },
  paymentNotice: {
    fontSize: 12,
    color: '#3182ce',
    fontWeight: '600',
    textAlign: 'center',
  },
  upiContainer: {
    width: '100%',
  },
  upiHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4a5568',
    marginBottom: 12,
  },
  upiOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f7fafc',
  },
  upiOptionText: {
    fontSize: 14,
    color: '#2d3748',
    fontWeight: '600',
    marginLeft: 12,
    flex: 1,
  },
  upiIntentBadge: {
    fontSize: 10,
    color: '#3182ce',
    backgroundColor: '#ebf8ff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    fontWeight: '700',
  },
  processingContainer: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  processingText: {
    fontSize: 14,
    color: '#4a5568',
    fontWeight: '600',
    marginTop: 16,
  },
});
