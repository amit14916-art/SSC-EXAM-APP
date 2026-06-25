/**
 * Input validators and OTR constraint verifications
 */

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePhone = (phone: string): boolean => {
  const phoneRegex = /^[0-9]{10}$/;
  return phoneRegex.test(phone);
};

export const calculateAge = (dobString: string, referenceDateStr: string = '2026-01-01'): number => {
  const dob = new Date(dobString);
  const ref = new Date(referenceDateStr);
  if (isNaN(dob.getTime())) return 0;
  
  let age = ref.getFullYear() - dob.getFullYear();
  const m = ref.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < dob.getDate())) {
    age--;
  }
  return age;
};

export interface AcademicRecord {
  rollNo: string;
  boardOrUniversity: string;
  passingYear: string;
  scoreType: 'Percentage' | 'CGPA';
  score: string;
}

export interface DocumentInfo {
  uri: string;
  sizeBytes: number; // Size in bytes
  name: string;
}

export interface ProfileData {
  // Personal details
  fullName: string;
  fatherName: string;
  motherName: string;
  dob: string; // YYYY-MM-DD
  gender: 'Male' | 'Female' | 'Transgender' | '';
  category: 'UR' | 'OBC' | 'SC' | 'ST' | 'EWS' | '';
  minorityStatus: boolean;
  
  // Contact details
  email: string;
  phone: string;
  address: string;
  
  // Academics
  tenth: AcademicRecord;
  twelfth?: AcademicRecord;
  graduation?: AcademicRecord;
  
  // Documents
  photo?: DocumentInfo;
  signature?: DocumentInfo;
  aadhaarNumber?: string;
}

export const validateProfile = (profile: ProfileData): Record<string, string> => {
  const errors: Record<string, string> = {};

  if (!profile.fullName.trim()) errors.fullName = 'Full Name is required';
  if (!profile.fatherName.trim()) errors.fatherName = "Father's Name is required";
  if (!profile.motherName.trim()) errors.motherName = "Mother's Name is required";
  
  if (!profile.dob) {
    errors.dob = 'Date of Birth is required';
  } else {
    const age = calculateAge(profile.dob);
    if (age < 15) {
      errors.dob = 'Candidate must be at least 15 years old';
    }
  }

  if (!profile.gender) errors.gender = 'Gender is required';
  if (!profile.category) errors.category = 'Category is required';

  // Identity Aadhaar Validation
  if (!profile.aadhaarNumber) {
    errors.aadhaarNumber = 'Aadhaar Number is required';
  } else if (!/^\d{12}$/.test(profile.aadhaarNumber)) {
    errors.aadhaarNumber = 'Aadhaar Number must be exactly 12 digits';
  }

  // Contact
  if (!validateEmail(profile.email)) errors.email = 'Enter a valid email address';
  if (!validatePhone(profile.phone)) errors.phone = 'Enter a valid 10-digit mobile number';
  if (!profile.address.trim()) errors.address = 'Address is required';

  // 10th Class (Mandatory)
  if (!profile.tenth.rollNo.trim()) errors['tenth.rollNo'] = 'Roll number is required';
  if (!profile.tenth.boardOrUniversity.trim()) errors['tenth.boardOrUniversity'] = 'Board name is required';
  if (!profile.tenth.passingYear) {
    errors['tenth.passingYear'] = 'Passing year is required';
  } else {
    const year = parseInt(profile.tenth.passingYear);
    const dobYear = new Date(profile.dob).getFullYear();
    if (year <= dobYear + 12) {
      errors['tenth.passingYear'] = 'Passing year must be at least 12 years after DOB year';
    }
  }
  
  const tenthScore = parseFloat(profile.tenth.score);
  if (isNaN(tenthScore) || tenthScore <= 0) {
    errors['tenth.score'] = 'Enter a valid score';
  } else if (profile.tenth.scoreType === 'Percentage' && tenthScore > 100) {
    errors['tenth.score'] = 'Percentage cannot exceed 100%';
  } else if (profile.tenth.scoreType === 'CGPA' && tenthScore > 10) {
    errors['tenth.score'] = 'CGPA cannot exceed 10';
  }

  // 12th Class (Optional but verified if entered)
  if (profile.twelfth && (profile.twelfth.rollNo || profile.twelfth.boardOrUniversity || profile.twelfth.passingYear || profile.twelfth.score)) {
    if (!profile.twelfth.rollNo.trim()) errors['twelfth.rollNo'] = 'Roll number is required';
    if (!profile.twelfth.boardOrUniversity.trim()) errors['twelfth.boardOrUniversity'] = 'Board name is required';
    
    if (profile.twelfth.passingYear && profile.tenth.passingYear) {
      const twelfthYear = parseInt(profile.twelfth.passingYear);
      const tenthYear = parseInt(profile.tenth.passingYear);
      if (twelfthYear < tenthYear + 2) {
        errors['twelfth.passingYear'] = '12th passing year must be at least 2 years after 10th passing year';
      }
    }
    
    const twelfthScore = parseFloat(profile.twelfth.score || '0');
    if (isNaN(twelfthScore) || twelfthScore <= 0) {
      errors['twelfth.score'] = 'Enter a valid score';
    } else if (profile.twelfth.scoreType === 'Percentage' && twelfthScore > 100) {
      errors['twelfth.score'] = 'Percentage cannot exceed 100%';
    } else if (profile.twelfth.scoreType === 'CGPA' && twelfthScore > 10) {
      errors['twelfth.score'] = 'CGPA cannot exceed 10';
    }
  }

  // Graduation (Optional but verified if entered)
  if (profile.graduation && (profile.graduation.rollNo || profile.graduation.boardOrUniversity || profile.graduation.passingYear || profile.graduation.score)) {
    if (!profile.graduation.rollNo.trim()) errors['graduation.rollNo'] = 'Roll number is required';
    if (!profile.graduation.boardOrUniversity.trim()) errors['graduation.boardOrUniversity'] = 'University name is required';
    
    if (profile.graduation.passingYear) {
      const gradYear = parseInt(profile.graduation.passingYear);
      const prevYear = profile.twelfth?.passingYear ? parseInt(profile.twelfth.passingYear) : parseInt(profile.tenth.passingYear);
      const requiredDiff = profile.twelfth?.passingYear ? 3 : 5; // 3 years after 12th or 5 years after 10th
      if (gradYear < prevYear + requiredDiff) {
        errors['graduation.passingYear'] = `Graduation passing year must be at least ${requiredDiff} years after previous qualification`;
      }
    }
    
    const gradScore = parseFloat(profile.graduation.score || '0');
    if (isNaN(gradScore) || gradScore <= 0) {
      errors['graduation.score'] = 'Enter a valid score';
    } else if (profile.graduation.scoreType === 'Percentage' && gradScore > 100) {
      errors['graduation.score'] = 'Percentage cannot exceed 100%';
    } else if (profile.graduation.scoreType === 'CGPA' && gradScore > 10) {
      errors['graduation.score'] = 'CGPA cannot exceed 10';
    }
  }

  // Document validations
  if (profile.photo) {
    const photoSizeKB = profile.photo.sizeBytes / 1024;
    if (photoSizeKB < 20 || photoSizeKB > 50) {
      errors.photo = `Photo size must be between 20KB and 50KB (current: ${photoSizeKB.toFixed(1)}KB)`;
    }
  }

  if (profile.signature) {
    const sigSizeKB = profile.signature.sizeBytes / 1024;
    if (sigSizeKB < 10 || sigSizeKB > 20) {
      errors.signature = `Signature size must be between 10KB and 20KB (current: ${sigSizeKB.toFixed(1)}KB)`;
    }
  }

  return errors;
};
