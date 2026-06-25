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
import { Ionicons } from '@expo/vector-icons';
import { useAppState } from '../context/AppContext';
import { FormInput } from '../components/FormInput';
import { AppDocumentPicker } from '../components/DocumentPicker';
import { validateProfile, ProfileData, AcademicRecord } from '../utils/validator';
import { generateStrongPassword } from '../utils/passwordGenerator';

type TabType = 'personal' | 'contact' | 'academic' | 'documents';

export const ProfileScreen: React.FC = () => {
  const { profile, saveProfile, credentials, saveCredentials } = useAppState();
  const [activeTab, setActiveTab] = useState<TabType>('personal');
  const [errors, setErrors] = useState<Record<string, string>>({});
  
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

  // Documents
  const [photo, setPhoto] = useState<any>(undefined);
  const [signature, setSignature] = useState<any>(undefined);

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
    };
  };

  const handleSaveProfile = async () => {
    const data = getProfileObject();
    const validationErrors = validateProfile(data);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      // Determine which tab has the error
      if (validationErrors.fullName || validationErrors.fatherName || validationErrors.motherName || validationErrors.dob || validationErrors.gender || validationErrors.category) {
        setActiveTab('personal');
      } else if (validationErrors.email || validationErrors.phone || validationErrors.address) {
        setActiveTab('contact');
      } else if (Object.keys(validationErrors).some(k => k.startsWith('tenth') || k.startsWith('twelfth') || k.startsWith('graduation'))) {
        setActiveTab('academic');
      } else if (validationErrors.photo || validationErrors.signature) {
        setActiveTab('documents');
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

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>
        <View style={styles.tabBar}>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'personal' && styles.activeTab]}
            onPress={() => setActiveTab('personal')}
          >
            <Ionicons name="person-outline" size={20} color={activeTab === 'personal' ? '#3182ce' : '#718096'} />
            <Text style={[styles.tabText, activeTab === 'personal' && styles.activeTabText]}>Personal</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'contact' && styles.activeTab]}
            onPress={() => setActiveTab('contact')}
          >
            <Ionicons name="call-outline" size={20} color={activeTab === 'contact' ? '#3182ce' : '#718096'} />
            <Text style={[styles.tabText, activeTab === 'contact' && styles.activeTabText]}>Contact</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'academic' && styles.activeTab]}
            onPress={() => setActiveTab('academic')}
          >
            <Ionicons name="school-outline" size={20} color={activeTab === 'academic' ? '#3182ce' : '#718096'} />
            <Text style={[styles.tabText, activeTab === 'academic' && styles.activeTabText]}>Academic</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'documents' && styles.activeTab]}
            onPress={() => setActiveTab('documents')}
          >
            <Ionicons name="document-attach-outline" size={20} color={activeTab === 'documents' ? '#3182ce' : '#718096'} />
            <Text style={[styles.tabText, activeTab === 'documents' && styles.activeTabText]}>Docs</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {activeTab === 'personal' && (
            <View style={styles.formSection}>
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

          {activeTab === 'contact' && (
            <View style={styles.formSection}>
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

          {activeTab === 'academic' && (
            <View style={styles.formSection}>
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

              <Text style={styles.sectionHeader}>Higher Secondary (12th) Records (Optional)</Text>
              
              <FormInput 
                label="12th Board Name" 
                value={twelfthBoard}
                onChangeText={setTwelfthBoard}
                placeholder="e.g. CBSE, GSEB, Bihar Board"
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
                    onPress={() => setTwelfthScoreType('Percentage')}
                  >
                    <Text style={[styles.radioBtnText, twelfthScoreType === 'Percentage' && styles.radioBtnTextActive]}>Percentage</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.radioBtn, twelfthScoreType === 'CGPA' && styles.radioBtnActive]}
                    onPress={() => setTwelfthScoreType('CGPA')}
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
                placeholder="e.g. B.Tech Computer Science, B.Sc Physics"
                error={errors['graduation.rollNo']}
              />

              <FormInput 
                label="University / Institute" 
                value={gradUniv}
                onChangeText={setGradUniv}
                placeholder="e.g. Delhi University, VTU"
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
                    onPress={() => setGradScoreType('Percentage')}
                  >
                    <Text style={[styles.radioBtnText, gradScoreType === 'Percentage' && styles.radioBtnTextActive]}>Percentage</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.radioBtn, gradScoreType === 'CGPA' && styles.radioBtnActive]}
                    onPress={() => setGradScoreType('CGPA')}
                  >
                    <Text style={[styles.radioBtnText, gradScoreType === 'CGPA' && styles.radioBtnTextActive]}>CGPA</Text>
                  </TouchableOpacity>
                </View>
              </View>

            </View>
          )}

          {activeTab === 'documents' && (
            <View style={styles.formSection}>
              <Text style={styles.sectionHeader}>Document File References</Text>
              
              <AppDocumentPicker 
                label="Passport Size Photograph" 
                type="photo"
                value={photo}
                onFileSelected={setPhoto}
                error={errors.photo}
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
                  secureTextEntry={false} // visible for verification
                />
                
                <TouchableOpacity 
                  style={styles.generateBtn}
                  onPress={handleGeneratePassword}
                >
                  <Ionicons name="key-outline" size={16} color="#3182ce" style={{ marginRight: 6 }} />
                  <Text style={styles.generateBtnText}>Generate SSC Compliant Password</Text>
                </TouchableOpacity>
              </View>

            </View>
          )}

          <TouchableOpacity 
            style={styles.saveButton}
            onPress={handleSaveProfile}
          >
            <Ionicons name="lock-closed" size={18} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.saveButtonText}>Validate & Lock Profile Securely</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7fafc',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    height: 50,
  },
  tab: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#3182ce',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#718096',
    marginLeft: 6,
  },
  activeTabText: {
    color: '#3182ce',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  formSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2d3748',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f7',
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
    fontWeight: '600',
    color: '#2d3748',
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
    height: 40,
    backgroundColor: '#f7fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  radioBtnActive: {
    backgroundColor: '#ebf8ff',
    borderColor: '#3182ce',
  },
  radioBtnText: {
    fontSize: 13,
    color: '#4a5568',
    fontWeight: '500',
  },
  radioBtnTextActive: {
    color: '#2b6cb0',
    fontWeight: '600',
  },
  fieldError: {
    color: '#e53e3e',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  helperText: {
    fontSize: 12,
    color: '#718096',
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
    color: '#3182ce',
    fontSize: 12,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#3182ce',
    borderRadius: 8,
    height: 50,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#3182ce',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
});
