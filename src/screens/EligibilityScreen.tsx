import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppState } from '../context/AppContext';
import { checkEligibility } from '../utils/eligibilityEngine';
import { EligibilityCard } from '../components/EligibilityCard';

interface EligibilityScreenProps {
  onApply: (examCode: string) => void;
  onNavigateToProfile: () => void;
}

export const EligibilityScreen: React.FC<EligibilityScreenProps> = ({ onApply, onNavigateToProfile }) => {
  const { profile, isRegistered } = useAppState();

  const eligibilityResults = useMemo(() => {
    if (!profile || !isRegistered) return [];
    return checkEligibility(profile);
  }, [profile, isRegistered]);

  const countEligible = useMemo(() => {
    return eligibilityResults.filter(r => r.isEligible).length;
  }, [eligibilityResults]);

  if (!isRegistered || !profile) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
        <View style={styles.emptyContainer}>
          <Ionicons name="document-text-outline" size={64} color="#a0aec0" />
          <Text style={styles.emptyTitle}>OTR Profile Required</Text>
          <Text style={styles.emptyText}>
            You must create and validate your OTR registration profile first to calculate your eligibility for SSC exams.
          </Text>
          <TouchableOpacity 
            style={styles.setupBtn}
            onPress={onNavigateToProfile}
          >
            <Text style={styles.setupBtnText}>Set Up OTR Profile</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>Candidate Profile Overview</Text>
            <TouchableOpacity onPress={onNavigateToProfile}>
              <Text style={styles.editLink}>Edit Profile</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.grid}>
            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Name</Text>
              <Text style={styles.gridValue} numberOfLines={1}>{profile.fullName || '-'}</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Category</Text>
              <Text style={styles.gridValue}>{profile.category || '-'}</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Date of Birth</Text>
              <Text style={styles.gridValue}>{profile.dob || '-'}</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Qualifications</Text>
              <Text style={styles.gridValue} numberOfLines={1}>
                {profile.graduation ? 'Graduation' : profile.twelfth ? '12th Class' : '10th Class'}
              </Text>
            </View>
          </View>

          <View style={styles.statusBanner}>
            <Ionicons name="information-circle" size={18} color="#2b6cb0" />
            <Text style={styles.bannerText}>
              You are currently eligible for <Text style={{ fontWeight: '700' }}>{countEligible} out of 4</Text> core SSC exam sectors.
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Sector Eligibility Details</Text>
        
        {eligibilityResults.map((result) => (
          <EligibilityCard 
            key={result.examCode}
            result={result}
            onApplyPress={onApply}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7fafc',
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#f7fafc',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: '#f7fafc',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2d3748',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#718096',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  setupBtn: {
    backgroundColor: '#3182ce',
    borderRadius: 8,
    height: 48,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#3182ce',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  setupBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f7',
    paddingBottom: 8,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2d3748',
  },
  editLink: {
    fontSize: 13,
    color: '#3182ce',
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  gridItem: {
    width: '50%',
    marginBottom: 12,
  },
  gridLabel: {
    fontSize: 11,
    color: '#718096',
    textTransform: 'uppercase',
    fontWeight: '600',
    marginBottom: 2,
  },
  gridValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2d3748',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ebf8ff',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#bee3f8',
  },
  bannerText: {
    fontSize: 13,
    color: '#2b6cb0',
    marginLeft: 8,
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2d3748',
    marginBottom: 12,
  },
});
