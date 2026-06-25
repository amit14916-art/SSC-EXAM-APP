import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Alert, 
  KeyboardAvoidingView, 
  Platform 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppState } from '../context/AppContext';
import { FormInput } from '../components/FormInput';
import { AppDocumentPicker } from '../components/DocumentPicker';
import { validateProfile, ProfileData, AcademicRecord } from '../utils/validator';
import { generateStrongPassword } from '../utils/passwordGenerator';

type StepType = 1 | 2 | 3 | 4;

export const ProfileScreen: React.FC = () => {
  const { profile, saveProfile, credentials, saveCredentials } = useAppState();
  const [currentStep, setCurrentStep] = useState<StepType>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateStep = (step: StepType): boolean => {
    const data = getProfileObject();
    const validationErrors = validateProfile(data);
    const stepErrors: Record<string, string> = {};

    if (step === 1) {
      if (validationErrors.fullName) stepErrors.fullName = validationErrors.fullName;
      if (validationErrors.fatherName) stepErrors.fatherName = validationErrors.fatherName;
      if (validationErrors.motherName) stepErrors.motherName = validationErrors.motherName;
      if (validationErrors.dob) stepErrors.dob = validationErrors.dob;
      if (validationErrors.gender) stepErrors.gender = validationErrors.gender;
      if (validationErrors.category) stepErrors.category = validationErrors.category;
    } else if (step === 2) {
      if (validationErrors.email) stepErrors.email = validationErrors.email;
      if (validationErrors.phone) stepErrors.phone = validationErrors.phone;
      if (validationErrors.address) stepErrors.address = validationErrors.address;
    } else if (step === 3) {
      Object.keys(validationErrors).forEach(k => {
        if (k.startsWith('tenth') || k.startsWith('twelfth') || k.startsWith('graduation')) {
          stepErrors[k] = validationErrors[k];
        }
      });
    } else if (step === 4) {
      if (validationErrors.photo) stepErrors.photo = validationErrors.photo;
      if (validationErrors.signature) stepErrors.signature = validationErrors.signature;
      if (validationErrors.aadhaarNumber) stepErrors.aadhaarNumber = validationErrors.aadhaarNumber;
    }

    setErrors(stepErrors);
    
    if (Object.keys(stepErrors).length > 0) {
      Alert.alert('Validation Error', 'Please correct the fields highlighted in red before proceeding.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => (prev + 1) as StepType);
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => (prev - 1) as StepType);
  };
  
  // Local Form state
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Transgender' | ''>('');
  const [category, setCategory] = useState<'UR' | 'OBC' | 'SC' | 'ST' | 'EWS' | ''>('');
  const [minorityStatus, setMinorityStatus] = useState(false);
  
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  // Academics
  const [tenthRoll, setTenthRoll] = useState('');
  const [tenthBoard, setTenthBoard] = useState('');
  const [tenthYear, setTenthYear] = useState('');
  const [tenthScoreType, setTenthScoreType] = useState<'Percentage' | 'CGPA'>('Percentage');
  const [tenthScore, setTenthScore] = useState('');

  const [twelfthRoll, setTwelfthRoll] = useState('');
  const [twelfthBoard, setTwelfthBoard] = useState('');
  const [twelfthYear, setTwelfthYear] = useState('');
  const [twelfthScoreType, setTwelfthScoreType] = useState<'Percentage' | 'CGPA'>('Percentage');
  const [twelfthScore, setTwelfthScore] = useState('');

  const [gradDegree, setGradDegree] = useState('');
  const [gradUniv, setGradUniv] = useState('');
  const [gradYear, setGradYear] = useState('');
  const [gradScoreType, setGradScoreType] = useState<'Percentage' | 'CGPA'>('Percentage');
  const [gradScore, setGradScore] = useState('');

  // Documents & Identity
  const [photo, setPhoto] = useState<any>(undefined);
  const [signature, setSignature] = useState<any>(undefined);
  const [aadhaarNumber, setAadhaarNumber] = useState('');

  // Credentials
  const [regNo, setRegNo] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Load existing profile values into local form state
  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setFatherName(profile.fatherName || '');
      setMotherName(profile.motherName || '');
      setDob(profile.dob || '');
      setGender(profile.gender || '');
      setCategory(profile.category || '');
      setMinorityStatus(profile.minorityStatus || false);
      setEmail(profile.email || '');
      setPhone(profile.phone || '');
      setAddress(profile.address || '');
      
      if (profile.tenth) {
        setTenthRoll(profile.tenth.rollNo || '');
        setTenthBoard(profile.tenth.boardOrUniversity || '');
        setTenthYear(profile.tenth.passingYear || '');
        setTenthScoreType(profile.tenth.scoreType || 'Percentage');
        setTenthScore(profile.tenth.score || '');
      }

      if (profile.twelfth) {
        setTwelfthRoll(profile.twelfth.rollNo || '');
        setTwelfthBoard(profile.twelfth.boardOrUniversity || '');
        setTwelfthYear(profile.twelfth.passingYear || '');
        setTwelfthScoreType(profile.twelfth.scoreType || 'Percentage');
        setTwelfthScore(profile.twelfth.score || '');
      }

      if (profile.graduation) {
        setGradDegree(profile.graduation.rollNo || ''); // leveraging rollNo field for degree code/roll
        setGradUniv(profile.graduation.boardOrUniversity || '');
        setGradYear(profile.graduation.passingYear || '');
        setGradScoreType(profile.graduation.scoreType || 'Percentage');
        setGradScore(profile.graduation.score || '');
      }

      setPhoto(profile.photo);
      setSignature(profile.signature);
      setAadhaarNumber(profile.aadhaarNumber || '');
    }

    if (credentials) {
      setRegNo(credentials.registrationNumber || '');
      setRegPassword(credentials.registrationPassword || '');
    }
  }, [profile, credentials]);

  const handleGeneratePassword = () => {
    const pw = generateStrongPassword(12);
    setRegPassword(pw);
    Alert.alert('Strong Password Generated', `Generated: ${pw}\n\nThis meets all SSC complexity constraints. You can copy this and use it during OTR registration.`, [
      { text: 'OK' }
    ]);
  };

  const getProfileObject = (): ProfileData => {
    return {
      fullName,
      fatherName,
      motherName,
      dob,
      gender,
      category,
      minorityStatus,
      email,
      phone,
      address,
      tenth: {
        rollNo: tenthRoll,
        boardOrUniversity: tenthBoard,
        passingYear: tenthYear,
        scoreType: tenthScoreType,
        score: tenthScore,
      },
      twelfth: twelfthRoll ? {
        rollNo: twelfthRoll,
        boardOrUniversity: twelfthBoard,
        passingYear: twelfthYear,
        scoreType: twelfthScoreType,
        score: twelfthScore,
      } : undefined,
      graduation: gradUniv ? {
        rollNo: gradDegree, // degree / roll
        boardOrUniversity: gradUniv,
        passingYear: gradYear,
        scoreType: gradScoreType,
        score: gradScore,
      } : undefined,
      photo,
      signature,
      aadhaarNumber,
    };
  };

  const handleSaveProfile = async () => {
    const data = getProfileObject();
    const validationErrors = validateProfile(data);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      // Determine which step has the error
      if (validationErrors.fullName || validationErrors.fatherName || validationErrors.motherName || validationErrors.dob || validationErrors.gender || validationErrors.category) {
        setCurrentStep(1);
      } else if (validationErrors.email || validationErrors.phone || validationErrors.address) {
        setCurrentStep(2);
      } else if (Object.keys(validationErrors).some(k => k.startsWith('tenth') || k.startsWith('twelfth') || k.startsWith('graduation'))) {
        setCurrentStep(3);
      } else if (validationErrors.photo || validationErrors.signature || validationErrors.aadhaarNumber) {
        setCurrentStep(4);
      }
      Alert.alert('Validation Error', 'Please check the form for fields that do not match SSC registration constraints.');
      return;
    }

    try {
      setErrors({});
      await saveProfile(data);
      await saveCredentials({
        registrationNumber: regNo,
        registrationPassword: regPassword
      });
      Alert.alert('Profile Saved', 'Your OTR profile details have been saved and locked securely.');
    } catch (e) {
      Alert.alert('Error', 'Failed to save profile locally.');
    }
  };

  const renderProgressBar = () => {
    const steps = [
      { id: 1, label: 'Personal' },
      { id: 2, label: 'Contact' },
      { id: 3, label: 'Academic' },
      { id: 4, label: 'Identity & Docs' },
    ];

    return (
      <View style={styles.wizardHeader}>
        {steps.map((s, idx) => {
          const isActive = currentStep === s.id;
          const isCompleted = currentStep > s.id;
          return (
            <React.Fragment key={s.id}>
              <View style={styles.stepWrapper}>
                <View style={[
                  styles.stepCircle,
                  isActive && styles.stepCircleActive,
                  isCompleted && styles.stepCircleCompleted
                ]}>
                  {isCompleted ? (
                    <Ionicons name="checkmark" size={16} color="#fff" />
                  ) : (
                    <Text style={[
                      styles.stepNumber,
                      isActive && styles.stepNumberActive
                    ]}>{s.id}</Text>
                  )}
                </View>
                <Text style={[
                  styles.stepLabel,
                  isActive && styles.stepLabelActive
                ]} numberOfLines={1}>
                  {s.label}
                </Text>
              </View>
              {idx < steps.length - 1 && (
                <View style={[
                  styles.stepConnector,
                  currentStep > s.id && styles.stepConnectorCompleted
                ]} />
              )}
            </React.Fragment>
          );
        })}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
        <View style={styles.container}>
          {renderProgressBar()}

          <ScrollView contentContainerStyle={styles.scrollContent}>
            {currentStep === 1 && (
              <View style={styles.cardContainer}>
                <Text style={styles.sectionHeader}>Personal Details (As in 10th Certificate)</Text>
                
                <FormInput 
                  label="Full Candidate Name" 
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="e.g. HARISH KUMAR"
                  error={errors.fullName}
                  required
                  autoCapitalize="characters"
                />

                <FormInput 
                  label="Father's Name" 
                  value={fatherName}
                  onChangeText={setFatherName}
                  placeholder="e.g. RAMESH CHANDRA"
                  error={errors.fatherName}
                  required
                  autoCapitalize="characters"
                />

                <FormInput 
                  label="Mother's Name" 
                  value={motherName}
                  onChangeText={setMotherName}
                  placeholder="e.g. SUNEETA DEVI"
                  error={errors.motherName}
                  required
                  autoCapitalize="characters"
                />

                <FormInput 
                  label="Date of Birth" 
                  value={dob}
                  onChangeText={setDob}
                  placeholder="YYYY-MM-DD"
                  error={errors.dob}
                  required
                />

                <View style={styles.dropdownContainer}>
                  <Text style={styles.dropdownLabel}>Gender *</Text>
                  <View style={styles.row}>
                    {['Male', 'Female', 'Transgender'].map((g) => (
                      <TouchableOpacity 
                        key={g}
                        style={[styles.radioBtn, gender === g && styles.radioBtnActive]}
                        onPress={() => setGender(g as any)}
                      >
                        <Text style={[styles.radioBtnText, gender === g && styles.radioBtnTextActive]}>{g}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {errors.gender ? <Text style={styles.fieldError}>{errors.gender}</Text> : null}
                </View>

                <View style={styles.dropdownContainer}>
                  <Text style={styles.dropdownLabel}>Category *</Text>
                  <View style={styles.rowWrap}>
                    {['UR', 'OBC', 'SC', 'ST', 'EWS'].map((c) => (
                      <TouchableOpacity 
                        key={c}
                        style={[styles.radioBtn, category === c && styles.radioBtnActive, { marginBottom: 8 }]}
                        onPress={() => setCategory(c as any)}
                      >
                        <Text style={[styles.radioBtnText, category === c && styles.radioBtnTextActive]}>{c}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {errors.category ? <Text style={styles.fieldError}>{errors.category}</Text> : null}
                </View>

                <View style={styles.dropdownContainer}>
                  <Text style={styles.dropdownLabel}>Minority Status</Text>
                  <View style={styles.row}>
                    <TouchableOpacity 
                      style={[styles.radioBtn, minorityStatus === true && styles.radioBtnActive]}
                      onPress={() => setMinorityStatus(true)}
                    >
                      <Text style={[styles.radioBtnText, minorityStatus === true && styles.radioBtnTextActive]}>Yes</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.radioBtn, minorityStatus === false && styles.radioBtnActive]}
                      onPress={() => setMinorityStatus(false)}
                    >
                      <Text style={[styles.radioBtnText, minorityStatus === false && styles.radioBtnTextActive]}>No</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {currentStep === 2 && (
              <View style={styles.cardContainer}>
                <Text style={styles.sectionHeader}>Contact Information</Text>
                
                <FormInput 
                  label="Email Address" 
                  value={email}
                  onChangeText={setEmail}
                  placeholder="e.g. candidate@domain.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  error={errors.email}
                  required
                />

                <FormInput 
                  label="Mobile Number" 
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="10-digit mobile number"
                  keyboardType="phone-pad"
                  maxLength={10}
                  error={errors.phone}
                  required
                />

                <FormInput 
                  label="Permanent Address" 
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Enter complete postal address with PIN code"
                  multiline
                  numberOfLines={3}
                  style={{ height: 80, textAlignVertical: 'top', paddingTop: 8 }}
                  error={errors.address}
                  required
                />
              </View>
            )}

            {currentStep === 3 && (
              <View style={styles.cardContainer}>
                <Text style={styles.sectionHeader}>Matriculation (10th) Records *</Text>
                
                <FormInput 
                  label="10th Board Name" 
                  value={tenthBoard}
                  onChangeText={setTenthBoard}
                  placeholder="e.g. CBSE, ICSE, UP Board"
                  error={errors['tenth.boardOrUniversity']}
                  required
                />
                <View style={styles.row}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <FormInput 
                      label="Roll Number" 
                      value={tenthRoll}
                      onChangeText={setTenthRoll}
                      placeholder="10th Roll No"
                      error={errors['tenth.rollNo']}
                      required
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <FormInput 
                      label="Passing Year" 
                      value={tenthYear}
                      onChangeText={setTenthYear}
                      placeholder="e.g. 2018"
                      keyboardType="numeric"
                      maxLength={4}
                      error={errors['tenth.passingYear']}
                      required
                    />
                  </View>
                </View>

                <View style={styles.dropdownContainer}>
                  <Text style={styles.dropdownLabel}>Score Type</Text>
                  <View style={styles.row}>
                    <TouchableOpacity 
                      style={[styles.radioBtn, tenthScoreType === 'Percentage' && styles.radioBtnActive]}
                      onPress={() => setTenthScoreType('Percentage')}
                    >
                      <Text style={[styles.radioBtnText, tenthScoreType === 'Percentage' && styles.radioBtnTextActive]}>Percentage</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.radioBtn, tenthScoreType === 'CGPA' && styles.radioBtnActive]}
                      onPress={() => setTenthScoreType('CGPA')}
                    >
                      <Text style={[styles.radioBtnText, tenthScoreType === 'CGPA' && styles.radioBtnTextActive]}>CGPA</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <FormInput 
                  label={tenthScoreType === 'Percentage' ? "Percentage (%)" : "CGPA (Out of 10)"}
                  value={tenthScore}
                  onChangeText={setTenthScore}
                  placeholder={tenthScoreType === 'Percentage' ? "e.g. 84.5" : "e.g. 8.8"}
                  keyboardType="numeric"
                  error={errors['tenth.score']}
                  required
                />

                <View style={styles.separator} />

                <Text style={styles.sectionHeader}>12th Records (Optional)</Text>
                
                <FormInput 
                  label="12th Board Name" 
                  value={twelfthBoard}
                  onChangeText={setTwelfthBoard}
                  placeholder="e.g. CBSE, UP Board"
                  error={errors['twelfth.boardOrUniversity']}
                />
                <View style={styles.row}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <FormInput 
                      label="Roll Number" 
                      value={twelfthRoll}
                      onChangeText={setTwelfthRoll}
                      placeholder="12th Roll No"
                      error={errors['twelfth.rollNo']}
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <FormInput 
                      label="Passing Year" 
                      value={twelfthYear}
                      onChangeText={setTwelfthYear}
                      placeholder="e.g. 2020"
                      keyboardType="numeric"
                      maxLength={4}
                      error={errors['twelfth.passingYear']}
                    />
                  </View>
                </View>

                <View style={styles.dropdownContainer}>
                  <Text style={styles.dropdownLabel}>Score Type</Text>
                  <View style={styles.row}>
                    <TouchableOpacity 
                      style={[styles.radioBtn, twelfthScoreType === 'Percentage' && styles.radioBtnActive]}
                      onPress={() => twelfthScoreType !== 'Percentage' && setTwelfthScoreType('Percentage')}
                    >
                      <Text style={[styles.radioBtnText, twelfthScoreType === 'Percentage' && styles.radioBtnTextActive]}>Percentage</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.radioBtn, twelfthScoreType === 'CGPA' && styles.radioBtnActive]}
                      onPress={() => twelfthScoreType !== 'CGPA' && setTwelfthScoreType('CGPA')}
                    >
                      <Text style={[styles.radioBtnText, twelfthScoreType === 'CGPA' && styles.radioBtnTextActive]}>CGPA</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <FormInput 
                  label={twelfthScoreType === 'Percentage' ? "Percentage (%)" : "CGPA"}
                  value={twelfthScore}
                  onChangeText={setTwelfthScore}
                  placeholder="e.g. 78.2"
                  keyboardType="numeric"
                  error={errors['twelfth.score']}
                />

                <View style={styles.separator} />

                <Text style={styles.sectionHeader}>Graduation Records (Optional)</Text>
                
                <FormInput 
                  label="Degree Name & Discipline" 
                  value={gradDegree}
                  onChangeText={setGradDegree}
                  placeholder="e.g. B.Tech Computer Science"
                  error={errors['graduation.rollNo']}
                />

                <FormInput 
                  label="University / Institute" 
                  value={gradUniv}
                  onChangeText={setGradUniv}
                  placeholder="e.g. Delhi University"
                  error={errors['graduation.boardOrUniversity']}
                />

                <View style={styles.row}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <FormInput 
                      label="Graduation Passing Year" 
                      value={gradYear}
                      onChangeText={setGradYear}
                      placeholder="e.g. 2023"
                      keyboardType="numeric"
                      maxLength={4}
                      error={errors['graduation.passingYear']}
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <FormInput 
                      label={gradScoreType === 'Percentage' ? "Percentage (%)" : "CGPA"}
                      value={gradScore}
                      onChangeText={setGradScore}
                      placeholder="e.g. 72.4"
                      keyboardType="numeric"
                      error={errors['graduation.score']}
                    />
                  </View>
                </View>

                <View style={styles.dropdownContainer}>
                  <Text style={styles.dropdownLabel}>Score Type</Text>
                  <View style={styles.row}>
                    <TouchableOpacity 
                      style={[styles.radioBtn, gradScoreType === 'Percentage' && styles.radioBtnActive]}
                      onPress={() => gradScoreType !== 'Percentage' && setGradScoreType('Percentage')}
                    >
                      <Text style={[styles.radioBtnText, gradScoreType === 'Percentage' && styles.radioBtnTextActive]}>Percentage</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.radioBtn, gradScoreType === 'CGPA' && styles.radioBtnActive]}
                      onPress={() => gradScoreType !== 'CGPA' && setGradScoreType('CGPA')}
                    >
                      <Text style={[styles.radioBtnText, gradScoreType === 'CGPA' && styles.radioBtnTextActive]}>CGPA</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {currentStep === 4 && (
              <View style={styles.cardContainer}>
                <Text style={styles.sectionHeader}>Identity & Document References</Text>
                
                <FormInput 
                  label="Aadhaar Card Number" 
                  value={aadhaarNumber}
                  onChangeText={setAadhaarNumber}
                  placeholder="12-digit Aadhaar Number"
                  keyboardType="numeric"
                  maxLength={12}
                  secureTextEntry={true}
                  error={errors.aadhaarNumber}
                  required
                />

                <AppDocumentPicker 
                  label="Signature Scanned Copy" 
                  type="signature"
                  value={signature}
                  onFileSelected={setSignature}
                  error={errors.signature}
                />

                <View style={styles.separator} />

                <Text style={styles.sectionHeader}>SSC Portal Auto-Fill Credentials</Text>
                <Text style={styles.helperText}>
                  Optionally store your registration number and password. These will only be saved locally and used to auto-fill the login fields on ssc.gov.in.
                </Text>

                <FormInput 
                  label="Registration Number" 
                  value={regNo}
                  onChangeText={setRegNo}
                  placeholder="Registration Number / OTR ID"
                  autoCapitalize="none"
                />

                <View style={{ width: '100%' }}>
                  <FormInput 
                    label="SSC Portal Password" 
                    value={regPassword}
                    onChangeText={setRegPassword}
                    placeholder="Password"
                    autoCapitalize="none"
                    secureTextEntry={false}
                  />
                  
                  <TouchableOpacity 
                    style={styles.generateBtn}
                    onPress={handleGeneratePassword}
                  >
                    <Ionicons name="key-outline" size={16} color="#4f46e5" style={{ marginRight: 6 }} />
                    <Text style={styles.generateBtnText}>Generate SSC Compliant Password</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>

          <View style={styles.footerContainer}>
            <View style={styles.buttonRow}>
              {currentStep > 1 && (
                <TouchableOpacity 
                  style={[styles.navButton, styles.backButton]}
                  onPress={handleBack}
                >
                  <Ionicons name="arrow-back" size={18} color="#4f46e5" style={{ marginRight: 6 }} />
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>
              )}
              
              {currentStep < 4 ? (
                <TouchableOpacity 
                  style={[styles.navButton, styles.nextButton]}
                  onPress={handleNext}
                >
                  <Text style={styles.nextButtonText}>Next</Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 6 }} />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity 
                  style={[styles.navButton, styles.saveButton]}
                  onPress={handleSaveProfile}
                >
                  <Ionicons name="lock-closed" size={18} color="#fff" style={{ marginRight: 6 }} />
                  <Text style={styles.saveButtonText}>Validate & Lock</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#eef2ff',
  },
  container: {
    flex: 1,
    backgroundColor: '#eef2ff',
  },
  wizardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  stepWrapper: {
    alignItems: 'center',
    zIndex: 2,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  stepCircleActive: {
    backgroundColor: '#4f46e5',
    borderColor: '#c7d2fe',
    borderWidth: 2,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  stepCircleCompleted: {
    backgroundColor: '#10b981',
    borderColor: '#a7f3d0',
    borderWidth: 1,
  },
  stepNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
  },
  stepNumberActive: {
    color: '#fff',
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
  },
  stepLabelActive: {
    color: '#4f46e5',
  },
  stepConnector: {
    flex: 1,
    height: 3,
    backgroundColor: '#e2e8f0',
    marginTop: -16,
    marginHorizontal: -8,
    zIndex: 1,
  },
  stepConnectorCompleted: {
    backgroundColor: '#10b981',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  cardContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 8,
  },
  separator: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 20,
  },
  dropdownContainer: {
    marginBottom: 16,
  },
  dropdownLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  radioBtn: {
    flex: 1,
    height: 42,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  radioBtnActive: {
    backgroundColor: '#e0e7ff',
    borderColor: '#4f46e5',
  },
  radioBtnText: {
    fontSize: 13,
    color: '#4a5568',
    fontWeight: '600',
  },
  radioBtnTextActive: {
    color: '#4f46e5',
    fontWeight: '700',
  },
  fieldError: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
  },
  helperText: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 12,
    lineHeight: 18,
  },
  generateBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 4,
  },
  generateBtnText: {
    color: '#4f46e5',
    fontSize: 12,
    fontWeight: '700',
  },
  footerContainer: {
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navButton: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    borderColor: '#4f46e5',
    borderWidth: 2,
    marginRight: 8,
    backgroundColor: '#fff',
  },
  backButtonText: {
    color: '#4f46e5',
    fontSize: 15,
    fontWeight: '700',
  },
  nextButton: {
    backgroundColor: '#4f46e5',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  saveButton: {
    backgroundColor: '#10b981',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
});
