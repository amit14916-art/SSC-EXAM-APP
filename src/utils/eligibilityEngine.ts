import { calculateAge, ProfileData } from './validator';

export interface EligibilityResult {
  examCode: 'CGL' | 'CHSL' | 'MTS' | 'GD';
  examName: string;
  isEligible: boolean;
  reasons: string[];
  ageCalculated: number;
  maxAgeAllowed: number;
  minAgeRequired: number;
}

export const checkEligibility = (profile: ProfileData, referenceDateStr: string = '2026-01-01'): EligibilityResult[] => {
  const results: EligibilityResult[] = [];
  const age = calculateAge(profile.dob, referenceDateStr);

  // Helper to determine category age relaxation
  const getAgeRelaxation = (category: string): number => {
    switch (category) {
      case 'OBC': return 3;
      case 'SC':
      case 'ST': return 5;
      default: return 0;
    }
  };

  const relaxation = getAgeRelaxation(profile.category);

  // 1. CGL (Combined Graduate Level)
  // Qualification: Graduation
  // Age Limits: 18 - 32 years (Relaxation applicable)
  const cglMinAge = 18;
  const cglMaxAge = 32 + relaxation;
  const hasGraduation = !!(
    profile.graduation && 
    profile.graduation.rollNo && 
    profile.graduation.passingYear && 
    profile.graduation.boardOrUniversity
  );
  
  const cglReasons: string[] = [];
  if (!hasGraduation) {
    cglReasons.push('Requires Graduation degree (missing or incomplete record).');
  }
  if (age < cglMinAge) {
    cglReasons.push(`Age is ${age}, but minimum required is ${cglMinAge} years.`);
  }
  if (age > cglMaxAge) {
    cglReasons.push(`Age is ${age}, which exceeds maximum allowed age of ${cglMaxAge} years (including category relaxation).`);
  }
  if (cglReasons.length === 0) {
    cglReasons.push('Meets both age and educational qualification criteria.');
  }

  results.push({
    examCode: 'CGL',
    examName: 'Combined Graduate Level (CGL)',
    isEligible: hasGraduation && age >= cglMinAge && age <= cglMaxAge,
    reasons: cglReasons,
    ageCalculated: age,
    minAgeRequired: cglMinAge,
    maxAgeAllowed: cglMaxAge,
  });

  // 2. CHSL (Combined Higher Secondary Level)
  // Qualification: 12th Pass
  // Age Limits: 18 - 27 years (Relaxation applicable)
  const chslMinAge = 18;
  const chslMaxAge = 27 + relaxation;
  const has12th = !!(
    profile.twelfth && 
    profile.twelfth.rollNo && 
    profile.twelfth.passingYear && 
    profile.twelfth.boardOrUniversity
  );

  const chslReasons: string[] = [];
  if (!has12th && !hasGraduation) {
    chslReasons.push('Requires 12th standard (Higher Secondary) or higher qualification.');
  }
  if (age < chslMinAge) {
    chslReasons.push(`Age is ${age}, but minimum required is ${chslMinAge} years.`);
  }
  if (age > chslMaxAge) {
    chslReasons.push(`Age is ${age}, which exceeds maximum allowed age of ${chslMaxAge} years (including category relaxation).`);
  }
  if (chslReasons.length === 0) {
    chslReasons.push('Meets both age and educational qualification criteria.');
  }

  results.push({
    examCode: 'CHSL',
    examName: 'Combined Higher Secondary Level (CHSL)',
    isEligible: (has12th || hasGraduation) && age >= chslMinAge && age <= chslMaxAge,
    reasons: chslReasons,
    ageCalculated: age,
    minAgeRequired: chslMinAge,
    maxAgeAllowed: chslMaxAge,
  });

  // 3. MTS (Multi Tasking Staff)
  // Qualification: 10th Pass
  // Age Limits: 18 - 27 years (Max limit ranges 25-27, we use 27 as absolute ceiling, plus relaxation)
  const mtsMinAge = 18;
  const mtsMaxAge = 27 + relaxation;
  const has10th = !!(
    profile.tenth.rollNo && 
    profile.tenth.passingYear && 
    profile.tenth.boardOrUniversity
  );

  const mtsReasons: string[] = [];
  if (!has10th) {
    mtsReasons.push('Requires 10th standard (Matriculation) qualification.');
  }
  if (age < mtsMinAge) {
    mtsReasons.push(`Age is ${age}, but minimum required is ${mtsMinAge} years.`);
  }
  if (age > mtsMaxAge) {
    mtsReasons.push(`Age is ${age}, which exceeds maximum allowed age of ${mtsMaxAge} years (including category relaxation).`);
  }
  if (mtsReasons.length === 0) {
    mtsReasons.push('Meets both age and educational qualification criteria.');
  }

  results.push({
    examCode: 'MTS',
    examName: 'Multi Tasking Staff (MTS)',
    isEligible: has10th && age >= mtsMinAge && age <= mtsMaxAge,
    reasons: mtsReasons,
    ageCalculated: age,
    minAgeRequired: mtsMinAge,
    maxAgeAllowed: mtsMaxAge,
  });

  // 4. GD (General Duty Constable)
  // Qualification: 10th Pass
  // Age Limits: 18 - 23 years (Relaxation applicable)
  const gdMinAge = 18;
  const gdMaxAge = 23 + relaxation;

  const gdReasons: string[] = [];
  if (!has10th) {
    gdReasons.push('Requires 10th standard (Matriculation) qualification.');
  }
  if (age < gdMinAge) {
    gdReasons.push(`Age is ${age}, but minimum required is ${gdMinAge} years.`);
  }
  if (age > gdMaxAge) {
    gdReasons.push(`Age is ${age}, which exceeds maximum allowed age of ${gdMaxAge} years (including category relaxation).`);
  }
  if (gdReasons.length === 0) {
    gdReasons.push('Meets both age and educational qualification criteria.');
  }

  results.push({
    examCode: 'GD',
    examName: 'General Duty Constable (GD)',
    isEligible: has10th && age >= gdMinAge && age <= gdMaxAge,
    reasons: gdReasons,
    ageCalculated: age,
    minAgeRequired: gdMinAge,
    maxAgeAllowed: gdMaxAge,
  });

  return results;
};
