/**
 * Strong password generator meeting SSC complexity rules:
 * - At least 1 uppercase letter
 * - At least 1 lowercase letter
 * - At least 1 numeric digit
 * - At least 1 special character (@, #, $, %, &, *, !, ?, etc.)
 * - Min length 8, max length 15
 */

export const generateStrongPassword = (length: number = 12): string => {
  // Ensure length constraints
  const finalLength = Math.max(8, Math.min(15, length));
  
  const uppercaseChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercaseChars = 'abcdefghijklmnopqrstuvwxyz';
  const numberChars = '0123456789';
  const specialChars = '@#$*!?%';
  
  const allChars = uppercaseChars + lowercaseChars + numberChars + specialChars;
  
  // Guarantee at least one character from each set
  let password = '';
  password += uppercaseChars.charAt(Math.floor(Math.random() * uppercaseChars.length));
  password += lowercaseChars.charAt(Math.floor(Math.random() * lowercaseChars.length));
  password += numberChars.charAt(Math.floor(Math.random() * numberChars.length));
  password += specialChars.charAt(Math.floor(Math.random() * specialChars.length));
  
  // Fill the rest of the password
  for (let i = 4; i < finalLength; i++) {
    password += allChars.charAt(Math.floor(Math.random() * allChars.length));
  }
  
  // Shuffle the password characters to avoid predictable patterns
  return password.split('').sort(() => 0.5 - Math.random()).join('');
};
