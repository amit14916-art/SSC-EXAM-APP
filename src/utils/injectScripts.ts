import { ProfileData } from './validator';

/**
 * Generates the JavaScript string to be injected into the WebView to automatically
 * fill the SSC OTR (One Time Registration) or application form elements.
 */
export const generateOtrAutoFillScript = (profile: ProfileData): string => {
  const data = {
    fullName: profile.fullName,
    fatherName: profile.fatherName,
    motherName: profile.motherName,
    dob: profile.dob, // YYYY-MM-DD
    gender: profile.gender,
    category: profile.category,
    email: profile.email,
    phone: profile.phone,
    address: profile.address,
    // 10th
    tenthBoard: profile.tenth.boardOrUniversity,
    tenthRoll: profile.tenth.rollNo,
    tenthYear: profile.tenth.passingYear,
  };

  return `
    (function() {
      // Helper function to set values on HTML inputs and trigger React/Angular/Vue change detection
      function setElementValue(selector, value) {
        if (!value) return false;
        const el = document.querySelector(selector);
        if (el) {
          el.value = value;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          el.dispatchEvent(new Event('blur', { bubbles: true }));
          return true;
        }
        return false;
      }

      function setSelectValue(selector, textMatch) {
        if (!textMatch) return false;
        const el = document.querySelector(selector);
        if (el && el.options) {
          const lowerText = textMatch.toLowerCase();
          for (let i = 0; i < el.options.length; i++) {
            const opt = el.options[i];
            if (opt.text.toLowerCase().includes(lowerText) || opt.value.toLowerCase().includes(lowerText)) {
              el.selectedIndex = i;
              el.dispatchEvent(new Event('change', { bubbles: true }));
              return true;
            }
          }
        }
        return false;
      }

      function selectRadio(name, valueMatch) {
        if (!valueMatch) return false;
        const radios = document.querySelectorAll('input[type="radio"][name="' + name + '"]');
        const lowerVal = valueMatch.toLowerCase();
        for (let r of radios) {
          const label = r.nextElementSibling?.textContent?.toLowerCase() || '';
          if (r.value.toLowerCase() === lowerVal || label.includes(lowerVal)) {
            r.checked = true;
            r.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
          }
        }
        return false;
      }

      let fillStatus = {};

      try {
        // Attempt to auto-fill common SSC registration/OTR fields:
        // Personal Details
        fillStatus.name = setElementValue('#candidateName, input[name*="candidateName"], input[placeholder*="Candidate Name"]', ${JSON.stringify(data.fullName)});
        fillStatus.father = setElementValue('#fatherName, input[name*="fatherName"], input[placeholder*="FatherName"]', ${JSON.stringify(data.fatherName)});
        fillStatus.mother = setElementValue('#motherName, input[name*="motherName"], input[placeholder*="MotherName"]', ${JSON.stringify(data.motherName)});
        
        // DOB (may require setting value and triggering change)
        fillStatus.dob = setElementValue('#dob, input[name*="dob"], input[type="date"]', ${JSON.stringify(data.dob)});

        // Gender & Category radios / selects
        fillStatus.gender = selectRadio('gender', ${JSON.stringify(data.gender)}) || setSelectValue('#genderSelect, select[name*="gender"]', ${JSON.stringify(data.gender)});
        fillStatus.category = selectRadio('category', ${JSON.stringify(data.category)}) || setSelectValue('#categorySelect, select[name*="category"]', ${JSON.stringify(data.category)});

        // Contact Info
        fillStatus.email = setElementValue('#emailId, input[name*="email"], input[type="email"]', ${JSON.stringify(data.email)});
        fillStatus.phone = setElementValue('#mobileNumber, input[name*="mobile"], input[name*="phone"]', ${JSON.stringify(data.phone)});
        fillStatus.address = setElementValue('#permanentAddress, textarea[name*="address"]', ${JSON.stringify(data.address)});

        // Matriculation (10th) Details
        fillStatus.board = setSelectValue('#boardSelect, select[name*="board"]', ${JSON.stringify(data.tenthBoard)});
        fillStatus.rollNo = setElementValue('#rollNo, input[name*="roll"], input[placeholder*="Roll"]', ${JSON.stringify(data.tenthRoll)});
        fillStatus.passingYear = setSelectValue('#passingYearSelect, select[name*="year"]', ${JSON.stringify(data.tenthYear)});

        // Post status back to react-native
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'AUTOFILL_COMPLETED',
          status: fillStatus
        }));
      } catch (err) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'ERROR',
          message: 'Autofill error: ' + err.message
        }));
      }
    })();
  `;
};

/**
 * Script to fill login credentials on the SSC login portal
 */
export const generateLoginFillScript = (regNo: string, password: string): string => {
  return `
    (function() {
      function setElementValue(selector, value) {
        if (!value) return false;
        const el = document.querySelector(selector);
        if (el) {
          el.value = value;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }
        return false;
      }

      try {
        const regFilled = setElementValue('#username, input[name*="username"], input[name*="regNo"], input[placeholder*="Registration"]', ${JSON.stringify(regNo)});
        const passFilled = setElementValue('#password, input[type="password"]', ${JSON.stringify(password)});

        // Find and highlight captcha to draw attention
        const captchaImg = document.querySelector('img[src*="captcha"], #captchaImg, img[alt*="captcha"]');
        if (captchaImg) {
          captchaImg.style.border = '3px solid #ff4757';
          captchaImg.style.boxShadow = '0 0 10px rgba(255, 71, 87, 0.5)';
        }

        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'LOGIN_FIELDS_FILLED',
          success: regFilled && passFilled,
          hasCaptcha: !!captchaImg
        }));
      } catch (e) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'ERROR',
          message: 'Login fill error: ' + e.message
        }));
      }
    })();
  `;
};

/**
 * Script that runs continuously to listen for DOM changes, check for Captcha inputs, 
 * and notify the App component so that it can overlay instructions or native helper text.
 */
export const captchaDetectionScript = `
  (function() {
    function checkCaptcha() {
      const captchaInput = document.querySelector('input[name*="captcha"], #captcha, input[placeholder*="captcha"], input[placeholder*="Captcha"]');
      const captchaImg = document.querySelector('img[src*="captcha"], #captchaImg, img[alt*="captcha"]');
      
      if (captchaInput) {
        // Listen to focus on captcha input
        if (!captchaInput.dataset.listenerAdded) {
          captchaInput.dataset.listenerAdded = 'true';
          captchaInput.addEventListener('focus', function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'CAPTCHA_FOCUS',
              focused: true
            }));
          });
        }
        
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'CAPTCHA_DETECTED',
          hasInput: true,
          hasImg: !!captchaImg
        }));
      }
    }

    // Run immediately and setup observer
    checkCaptcha();
    const observer = new MutationObserver(checkCaptcha);
    observer.observe(document.body, { childList: true, subtree: true });
  })();
`;
