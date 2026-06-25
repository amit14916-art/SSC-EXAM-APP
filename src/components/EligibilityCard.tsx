import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EligibilityResult } from '../utils/eligibilityEngine';

interface EligibilityCardProps {
  result: EligibilityResult;
  onApplyPress: (examCode: string) => void;
}

export const EligibilityCard: React.FC<EligibilityCardProps> = ({ result, onApplyPress }) => {
  const { examCode, examName, isEligible, reasons, ageCalculated, minAgeRequired, maxAgeAllowed } = result;

  return (
    <View style={[styles.card, isEligible ? styles.cardEligible : styles.cardIneligible]}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>{examName}</Text>
          <Text style={styles.codeText}>SSC-{examCode}</Text>
        </View>
        
        <View style={[styles.badge, isEligible ? styles.badgeEligible : styles.badgeIneligible]}>
          <Ionicons 
            name={isEligible ? "checkmark-circle" : "close-circle"} 
            size={16} 
            color={isEligible ? "#2f855a" : "#9b2c2c"} 
            style={styles.badgeIcon} 
          />
          <Text style={[styles.badgeText, isEligible ? styles.badgeTextEligible : styles.badgeTextIneligible]}>
            {isEligible ? 'Eligible' : 'Not Eligible'}
          </Text>
        </View>
      </View>

      <View style={styles.infoSection}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Age (as of 01-01-2026):</Text>
          <Text style={styles.infoValue}>{ageCalculated} years</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Allowed Age Limit:</Text>
          <Text style={styles.infoValue}>{minAgeRequired} - {maxAgeAllowed} years</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.reasonsContainer}>
        <Text style={styles.sectionTitle}>Verification Status:</Text>
        {reasons.map((reason, idx) => (
          <View key={idx} style={styles.reasonRow}>
            <Ionicons 
              name={isEligible ? "checkmark" : "chevron-forward"} 
              size={14} 
              color={isEligible ? "#38a169" : "#e53e3e"} 
              style={styles.reasonIcon} 
            />
            <Text style={styles.reasonText}>{reason}</Text>
          </View>
        ))}
      </View>

      {isEligible && (
        <TouchableOpacity 
          style={styles.applyBtn}
          onPress={() => onApplyPress(examCode)}
        >
          <Text style={styles.applyBtnText}>Apply & Auto-Fill Forms</Text>
          <Ionicons name="arrow-forward" size={16} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardEligible: {
    borderColor: '#c6f6d5',
  },
  cardIneligible: {
    borderColor: '#fed7d7',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleContainer: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a202c',
  },
  codeText: {
    fontSize: 11,
    color: '#718096',
    fontWeight: '600',
    marginTop: 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 9999,
  },
  badgeEligible: {
    backgroundColor: '#f0fff4',
  },
  badgeIneligible: {
    backgroundColor: '#fff5f5',
  },
  badgeIcon: {
    marginRight: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  badgeTextEligible: {
    color: '#2f855a',
  },
  badgeTextIneligible: {
    color: '#9b2c2c',
  },
  infoSection: {
    backgroundColor: '#f7fafc',
    borderRadius: 8,
    padding: 8,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  infoLabel: {
    fontSize: 12,
    color: '#718096',
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2d3748',
  },
  divider: {
    height: 1,
    backgroundColor: '#edf2f7',
    marginBottom: 12,
  },
  reasonsContainer: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4a5568',
    marginBottom: 6,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  reasonIcon: {
    marginTop: 2,
    marginRight: 6,
  },
  reasonText: {
    flex: 1,
    fontSize: 13,
    color: '#4a5568',
    lineHeight: 18,
  },
  applyBtn: {
    backgroundColor: '#3182ce',
    borderRadius: 8,
    height: 44,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#3182ce',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  applyBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 6,
  },
});
