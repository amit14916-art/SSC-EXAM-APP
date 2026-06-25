import { ProfileData } from './validator';

/**
 * Generates the JavaScript string to be injected into the WebView to automatically
 * fill the SSC OTR (One Time Registration) or application form elements.
 */
export const generateOtrAutoFillScript = (profile: ProfileData, signatureBase64?: string): string => {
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
    // Aadhaar
    aadhaarNumber: profile.aadhaarNumber || '',
  };

  return `
    (function() {
      // Strict virtual DOM bypass setter
      function setNativeValue(element, value) {
        const valueSetter = Object.getOwnPropertyDescriptor(element, 'value')?.set;
        const prototype = Object.getPrototypeOf(element);
        const prototypeValueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
        
        if (valueSetter && valueSetter !== prototypeValueSetter) {
          prototypeValueSetter.call(element, value);
        } else if (valueSetter) {
          valueSetter.call(element, value);
        } else {
          element.value = value;
        }
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      }

      // Helper function to set values on HTML inputs and trigger React/Angular/Vue change detection
      function setElementValue(selector, value) {
        if (!value) return false;
        const el = document.querySelector(selector);
        if (el) {
          setNativeValue(el, value);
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

      // Inject Base64 signature file via DataTransfer API
      function injectSignatureFile(base64Data) {
        if (!base64Data) return false;
        const fileInput = document.querySelector('input[type="file"][name*="signature"], input[type="file"]#signature, input[type="file"]');
        if (!fileInput) return false;

        try {
          const byteString = atob(base64Data.split(',')[1]);
          const mimeString = base64Data.split(',')[0].split(':')[1].split(';')[0];
          const ab = new ArrayBuffer(byteString.length);
          const ia = new Uint8Array(ab);
          for (let i = 0; i < byteString.length; i++) {
            ia[i] = byteString.charCodeAt(i);
          }
          const blob = new Blob([ab], { type: mimeString });
          const file = new File([blob], 'signature.jpg', { type: mimeString });

          const dataTransfer = new DataTransfer();
          dataTransfer.items.add(file);
          fileInput.files = dataTransfer.files;

          fileInput.dispatchEvent(new Event('change', { bubbles: true }));
          fileInput.dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        } catch (e) {
          console.error("Signature upload failed:", e);
          return false;
        }
      }

      function fillForm() {
        let fillStatus = {};
        try {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'BOT_TELEMETRY',
            status: 'Bot: Injecting candidate registration details...'
          }));

          // Attempt to auto-fill common SSC registration/OTR fields:
          // Personal Details
          fillStatus.name = setElementValue('#candidateName, input[name*="candidateName"], input[placeholder*="Candidate Name"]', ${JSON.stringify(data.fullName)});
          fillStatus.father = setElementValue('#fatherName, input[name*="fatherName"], input[placeholder*="FatherName"]', ${JSON.stringify(data.fatherName)});
          fillStatus.mother = setElementValue('#motherName, input[name*="motherName"], input[placeholder*="MotherName"]', ${JSON.stringify(data.motherName)});
          
          // DOB (may require setting value and triggering change)
          fillStatus.dob = setElementValue('#dob, input[name*="dob"], input[type="date"]', ${JSON.stringify(data.dob)});

          // Aadhaar Number
          fillStatus.aadhaarNumber = setElementValue('#aadhaarCardNo, #aadhaarNumber, input[name*="aadhaar"], input[placeholder*="Aadhaar"]', ${JSON.stringify(data.aadhaarNumber)});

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

          // Inject Signature File if base64 signature is present
          const sigBase64 = ${signatureBase64 ? JSON.stringify(signatureBase64) : 'null'};
          if (sigBase64) {
            fillStatus.signature = injectSignatureFile(sigBase64);
          }

          // Post status back to react-native
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'AUTOFILL_COMPLETED',
            status: fillStatus
          }));

          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'BOT_TELEMETRY',
            status: 'Bot: OTR Auto-fill completed!'
          }));
        } catch (err) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'ERROR',
            message: 'Autofill error: ' + err.message
          }));
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'BOT_TELEMETRY',
            status: 'Bot: OTR Auto-fill failed: ' + err.message
          }));
        }
      }

      function isPhotoCaptured() {
        const successSelectors = '#captureSuccess, .capture-success, [id*="success"], [class*="success"], [class*="captured"]';
        if (document.querySelector(successSelectors)) return true;
        
        const elements = document.querySelectorAll('*');
        for (let i = 0; i < elements.length; i++) {
          const el = elements[i];
          if (el.children.length === 0) {
            const text = (el.textContent || '').toLowerCase();
            if (text.includes('photo captured') || text.includes('success') || text.includes('captured successfully') || text.includes('live photo uploaded')) {
              return true;
            }
          }
        }
        return false;
      }

      try {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'BOT_TELEMETRY',
          status: 'Bot: Initializing OTR auto-fill...'
        }));

        const cameraSelectors = '#liveCapture, .live-capture, .camera-frame, #webcam, #camera-container, #cameraWrapper, video, [id*="camera"], [class*="camera"]';
        const cameraElement = document.querySelector(cameraSelectors);

        if (cameraElement && !isPhotoCaptured()) {
          // Send pause signal and instructions to React Native
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'LIVENESS_CHECK_REQUIRED',
            message: 'Liveness Check: Please face the camera and follow instructions.'
          }));
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'BOT_TELEMETRY',
            status: 'Bot: Live Photo capture detected. Pausing for user liveness check...'
          }));

          // Observe for photo capture success
          const observer = new MutationObserver(function(mutations, obs) {
            if (isPhotoCaptured()) {
              obs.disconnect();
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'LIVENESS_CHECK_SUCCESS',
                message: 'Liveness photo captured successfully. Resuming auto-fill.'
              }));
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'BOT_TELEMETRY',
                status: 'Bot: Live Photo success. Resuming auto-fill...'
              }));
              fillForm();
            }
          });
          observer.observe(document.body, { childList: true, subtree: true });
        } else {
          fillForm();
        }
      } catch (err) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'ERROR',
          message: 'Handoff initialization error: ' + err.message
        }));
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'BOT_TELEMETRY',
          status: 'Bot: Handoff initialization failed: ' + err.message
        }));
        // Fallback to fill form anyway
        fillForm();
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
      // Strict virtual DOM bypass setter
      function setNativeValue(element, value) {
        const valueSetter = Object.getOwnPropertyDescriptor(element, 'value')?.set;
        const prototype = Object.getPrototypeOf(element);
        const prototypeValueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
        
        if (valueSetter && valueSetter !== prototypeValueSetter) {
          prototypeValueSetter.call(element, value);
        } else if (valueSetter) {
          valueSetter.call(element, value);
        } else {
          element.value = value;
        }
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      }

      function setElementValue(selector, value) {
        if (!value) return false;
        const el = document.querySelector(selector);
        if (el) {
          setNativeValue(el, value);
          return true;
        }
        return false;
      }

      try {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'BOT_TELEMETRY',
          status: 'Bot: Injecting candidate login credentials...'
        }));

        const regFilled = setElementValue('#username, input[name*="username"], input[name*="regNo"], input[placeholder*="Registration"]', ${JSON.stringify(regNo)});
        const passFilled = setElementValue('#password, input[type="password"]', ${JSON.stringify(password)});

        // Find and highlight captcha to draw attention
        const captchaImg = document.querySelector('img[src*="captcha"], #captchaImg, img[alt*="captcha"]');
        if (captchaImg) {
          captchaImg.style.border = '3px solid #ff4757';
          captchaImg.style.boxShadow = '0 0 10px rgba(255, 71, 87, 0.5)';
        }

        if (regFilled && passFilled) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'BOT_TELEMETRY',
            status: 'Bot: Found Login fields, credentials injected.'
          }));
        } else {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'BOT_TELEMETRY',
            status: 'Bot: Login fields not found or credentials injection failed.'
          }));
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
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'BOT_TELEMETRY',
          status: 'Bot: Login injection error: ' + e.message
        }));
      }
    })();
  `;
};

/**
 * Script that runs continuously to listen for DOM changes, check for Captcha inputs,
 * handle routing, OTP prompts, password change, declaration page check, and payment handoff.
 */
export const generateCaptchaDetectionScript = (payload: any): string => {
  return `
    (function() {
      window.SARKARI_SWARM_PAYLOAD = ${JSON.stringify(payload)};

      let lastStatus = '';
      function postTelemetry(status) {
        if (status !== lastStatus) {
          lastStatus = status;
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'BOT_TELEMETRY',
            status: status
          }));
        }
      }

      postTelemetry('Bot: Initializing Swarm automation payload...');

      // Strict virtual DOM bypass setter
      function setNativeValue(element, value) {
        const valueSetter = Object.getOwnPropertyDescriptor(element, 'value')?.set;
        const prototype = Object.getPrototypeOf(element);
        const prototypeValueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
        
        if (valueSetter && valueSetter !== prototypeValueSetter) {
          prototypeValueSetter.call(element, value);
        } else if (valueSetter) {
          valueSetter.call(element, value);
        } else {
          element.value = value;
        }
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      }

      function setElementValue(selector, value) {
        if (!value) return false;
        const el = document.querySelector(selector);
        if (el) {
          setNativeValue(el, value);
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

      // Inject Base64 signature file via DataTransfer API
      function injectSignatureFile(base64Data) {
        if (!base64Data) return false;
        const fileInput = document.querySelector('input[type="file"][name*="signature"], input[type="file"]#signature, input[type="file"]');
        if (!fileInput) return false;

        try {
          const byteString = atob(base64Data.split(',')[1]);
          const mimeString = base64Data.split(',')[0].split(':')[1].split(';')[0];
          const ab = new ArrayBuffer(byteString.length);
          const ia = new Uint8Array(ab);
          for (let i = 0; i < byteString.length; i++) {
            ia[i] = byteString.charCodeAt(i);
          }
          const blob = new Blob([ab], { type: mimeString });
          const file = new File([blob], 'signature.jpg', { type: mimeString });

          const dataTransfer = new DataTransfer();
          dataTransfer.items.add(file);
          fileInput.files = dataTransfer.files;

          fileInput.dispatchEvent(new Event('change', { bubbles: true }));
          fileInput.dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        } catch (e) {
          console.error("Signature upload failed:", e);
          return false;
        }
      }

      // Auto-fill OTR details directly on register page
      function fillOtrFormDirectly(profileData) {
        if (!profileData) return;
        
        let fillStatus = {};
        try {
          const tenthBoard = profileData.tenth?.boardOrUniversity || '';
          const tenthRoll = profileData.tenth?.rollNo || '';
          const tenthYear = profileData.tenth?.passingYear || '';

          // Personal Details
          fillStatus.name = setElementValue('#candidateName, input[name*="candidateName"], input[placeholder*="Candidate Name"]', profileData.fullName);
          fillStatus.father = setElementValue('#fatherName, input[name*="fatherName"], input[placeholder*="FatherName"]', profileData.fatherName);
          fillStatus.mother = setElementValue('#motherName, input[name*="motherName"], input[placeholder*="MotherName"]', profileData.motherName);
          fillStatus.dob = setElementValue('#dob, input[name*="dob"], input[type="date"]', profileData.dob);
          fillStatus.aadhaarNumber = setElementValue('#aadhaarCardNo, #aadhaarNumber, input[name*="aadhaar"], input[placeholder*="Aadhaar"]', profileData.aadhaarNumber);

          // Gender & Category
          fillStatus.gender = selectRadio('gender', profileData.gender) || setSelectValue('#genderSelect, select[name*="gender"]', profileData.gender);
          fillStatus.category = selectRadio('category', profileData.category) || setSelectValue('#categorySelect, select[name*="category"]', profileData.category);

          // Contact Details
          fillStatus.email = setElementValue('#emailId, input[name*="email"], input[type="email"]', profileData.email);
          fillStatus.phone = setElementValue('#mobileNumber, input[name*="mobile"], input[name*="phone"]', profileData.phone);
          fillStatus.address = setElementValue('#permanentAddress, textarea[name*="address"]', profileData.address);

          // Matriculation
          fillStatus.board = setSelectValue('#boardSelect, select[name*="board"]', tenthBoard);
          fillStatus.rollNo = setElementValue('#rollNo, input[name*="roll"], input[placeholder*="Roll"]', tenthRoll);
          fillStatus.passingYear = setSelectValue('#passingYearSelect, select[name*="year"]', tenthYear);

          // Signature upload
          if (profileData.signatureBase64) {
            fillStatus.signature = injectSignatureFile(profileData.signatureBase64);
          }

          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'AUTOFILL_COMPLETED',
            status: fillStatus
          }));
        } catch (e) {
          console.error("OTR auto-fill failed:", e);
        }
      }

      // Function to generate strong alphanumeric password
      function generateStrongPassword() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        const specials = '@#$!%*?&';
        let pass = 'Swarm@2026';
        pass += chars[Math.floor(Math.random() * chars.length)];
        pass += specials[Math.floor(Math.random() * specials.length)];
        return pass + Math.floor(Math.random() * 100);
      }

      // Function to extract registration number from text
      function extractRegNo() {
        const bodyText = document.body.innerText;
        const matches = bodyText.match(/Registration Number\\s*:\\s*(\\d+)/i) || 
                        bodyText.match(/Reg(?:istration)?\\s*(?:No|Number)?\\s*[:-]?\\s*(\\d{11,12})/i) ||
                        bodyText.match(/\\b(1\\d{10})\\b/);
        return matches ? matches[1] : '';
      }

      // Global method for OTP injection
      window.injectOTP = function(otp) {
        window.lastInjectedOTP = otp;
        const otpInput = document.querySelector('input[name*="otp"], #otp, #emailOtp, #mobileOtp, input[placeholder*="OTP"], input[placeholder*="One Time"]');
        if (otpInput) {
          setNativeValue(otpInput, otp);
          postTelemetry('Bot: OTP injected, verifying...');
          
          const verifyBtn = document.querySelector('button[id*="verify"], button[class*="verify"], input[type="submit"], button[type="submit"]');
          if (verifyBtn) {
            verifyBtn.click();
          }
        }
      };

      // Global method to resume final form submission
      window.resumeFinalSubmission = function() {
        const agreeCheckbox = document.querySelector('input[type="checkbox"][id*="agree"], input[type="checkbox"][name*="agree"], input[type="checkbox"]');
        if (agreeCheckbox && !agreeCheckbox.checked) {
          agreeCheckbox.checked = true;
          agreeCheckbox.dispatchEvent(new Event('change', { bubbles: true }));
        }
        
        const submitBtn = document.querySelector('button[id*="submit"], button[name*="submit"], input[type="submit"], button.btn-primary');
        if (submitBtn) {
          postTelemetry('Bot: Final submission authorized. Submitting...');
          submitBtn.click();
        }
      };

      let otpRequested = false;

      function checkStateAndCaptcha() {
        const payload = window.SARKARI_SWARM_PAYLOAD;
        if (!payload) return;

        const href = window.location.href;

        // 1. SSC Portal Fee Page Check
        const isFeePage = href.includes('/payment') || href.includes('/fee') || document.body.innerText.includes('Fee Payment') || document.body.innerText.includes('Application Fee');
        if (isFeePage) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'SSC_FEE_PAGE_DETECTED'
          }));
          postTelemetry('Bot: Platform Automation Complete! Please complete the SSC portal fee below manually.');
          return;
        }

        // 2. Declaration/Preview Page Pause
        const agreeCheckbox = document.querySelector('input[type="checkbox"][id*="agree"], input[type="checkbox"][name*="agree"]');
        const submitBtn = document.querySelector('button[id*="submit"], button[name*="submit"], input[type="submit"]');
        const isDeclarationPage = agreeCheckbox && submitBtn && (document.body.innerText.includes('Declaration') || document.body.innerText.includes('Preview'));
        
        if (isDeclarationPage) {
          if (!window.paymentInitiated) {
            window.paymentInitiated = true;
            postTelemetry('Bot: Form is 99% complete. Pausing for Platform Fee...');
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'READY_TO_SUBMIT'
            }));
          }
          return;
        }

        // 3. OTP verification step detection
        const otpInput = document.querySelector('input[name*="otp"], #otp, #emailOtp, #mobileOtp, input[placeholder*="OTP"]');
        if (otpInput && !otpRequested) {
          otpRequested = true;
          postTelemetry('Bot: OTP step detected. Pausing for Native OTP verification dialog...');
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'OTP_REQUIRED'
          }));
        }

        // 4. Change Password step detection
        const oldPassInput = document.querySelector('input[name*="oldPassword"], input[placeholder*="Old Password"]');
        const newPassInput = document.querySelector('input[name*="newPassword"], input[name*="passwordNew"], input[placeholder*="New Password"]');
        const confirmPassInput = document.querySelector('input[name*="confirmPassword"], input[placeholder*="Confirm"]');
        
        if (newPassInput && confirmPassInput) {
          if (!window.passwordResetInitiated) {
            window.passwordResetInitiated = true;
            const regNo = extractRegNo();
            const strongPassword = generateStrongPassword();
            
            postTelemetry('Bot: Change Password step detected. Auto-generating secure password...');
            
            if (oldPassInput) {
              setNativeValue(oldPassInput, window.lastInjectedOTP || '');
            }
            
            setNativeValue(newPassInput, strongPassword);
            setNativeValue(confirmPassInput, strongPassword);
            
            postTelemetry('Bot: Password generated. Submitting and saving to SecureStore...');
            
            // Submit change password
            const submitPassBtn = document.querySelector('button[type="submit"], button[id*="submit"], input[type="submit"]');
            if (submitPassBtn) {
              submitPassBtn.click();
            }

            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'REGISTRATION_SUCCESS',
              registrationNumber: regNo,
              password: strongPassword
            }));
          }
          return;
        }

        // 5. OTR Registration page detection
        const isRegisterPage = href.includes('/register') || href.includes('/otr') || document.body.innerText.includes('One Time Registration') || document.body.innerText.includes('Basic Details');
        if (isRegisterPage) {
          // Check if inputs are rendered in DOM
          const testInput = document.querySelector('input[name*="candidateName"], input[placeholder*="Candidate Name"], #candidateName');
          if (testInput) {
            if (!window.otrAutofilled) {
              window.otrAutofilled = true;
              postTelemetry('Bot: OTR registration page loaded, auto-filling registration details...');
              fillOtrFormDirectly(payload.profileData);
            }
          } else {
            postTelemetry('Bot: Registration page detected. Waiting for form elements to load...');
          }
          return;
        }

        // 6. If we do not have credentials and are on the login page, autonomously route to Register Now
        if (!payload.hasCredentials && (href.includes('/login') || href.includes('/signin'))) {
          postTelemetry('Bot: Credentials missing. Searching for Register Now link...');
          
          const specificSelectors = [
            'a[href*="/register"]',
            'a[href*="register"]',
            'a[href*="/otr"]',
            'a[href*="otr"]',
            'button[id*="register"]',
            'button[class*="register"]'
          ];
          
          for (let i = 0; i < specificSelectors.length; i++) {
            const el = document.querySelector(specificSelectors[i]);
            if (el) {
              postTelemetry('Bot: Navigating to Register page...');
              el.click();
              return;
            }
          }
          
          const elements = document.querySelectorAll('a, button, span, div');
          for (let i = 0; i < elements.length; i++) {
            const el = elements[i];
            if (el.tagName === 'A' || el.tagName === 'BUTTON' || el.onclick || el.getAttribute('role') === 'button') {
              const text = (el.textContent || '').trim().toLowerCase();
              if (text.includes('register') || text.includes('new user') || text.includes('sign up')) {
                postTelemetry('Bot: Navigating to Register page...');
                el.click();
                return;
              }
            }
          }
          postTelemetry('Bot: Standby (Login page, no Register link found)');
          return;
        }

        // 7. Check if we are on the generic homepage
        const isHomepage = href === 'https://ssc.gov.in/' || href === 'http://ssc.gov.in/' || href === 'https://ssc.gov.in' || href === 'http://ssc.gov.in' || (href.includes('ssc.gov.in') && !href.includes('/login') && !href.includes('/otr') && !href.includes('/candidate') && !href.includes('/portal') && window.location.pathname === '/');
        if (isHomepage) {
          postTelemetry('Bot: Generic homepage detected, searching for Login/Apply button...');
          
          const specificSelectors = [
            'a[href*="/login"]',
            'a[href*="login"]',
            'button[id*="login"]',
            'button[class*="login"]',
            'a[href*="/otr"]',
            'a[href*="otr"]',
            'a[href*="/apply"]',
            'a[href*="apply"]'
          ];
          
          for (let i = 0; i < specificSelectors.length; i++) {
            const el = document.querySelector(specificSelectors[i]);
            if (el) {
              postTelemetry('Bot: Navigating to Login...');
              el.click();
              return;
            }
          }
          
          const elements = document.querySelectorAll('a, button, span, div');
          for (let i = 0; i < elements.length; i++) {
            const el = elements[i];
            if (el.tagName === 'A' || el.tagName === 'BUTTON' || el.onclick || el.getAttribute('role') === 'button') {
              const text = (el.textContent || '').trim().toLowerCase();
              if (text === 'login' || text === 'apply' || text.includes('login') || text.includes('apply') || text.includes('candidate login')) {
                postTelemetry('Bot: Navigating to Login...');
                el.click();
                return;
              }
            }
          }
          postTelemetry('Bot: Standing by on homepage (no Login link)...');
          return;
        }

        // 8. Check if we are on candidate login page / input fields are present
        const regInput = document.querySelector('#username, input[name*="username"], input[name*="regNo"], input[placeholder*="Registration"]');
        const passInput = document.querySelector('#password, input[type="password"]');
        const captchaInput = document.querySelector('input[name*="captcha"], #captcha, input[placeholder*="captcha"], input[placeholder*="Captcha"]');
        const captchaImg = document.querySelector('img[src*="captcha"], #captchaImg, img[alt*="captcha"]');

        if (regInput && passInput) {
          if (captchaInput) {
            if (!captchaInput.dataset.listenerAdded) {
              captchaInput.dataset.listenerAdded = 'true';
              captchaInput.addEventListener('focus', function() {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'CAPTCHA_FOCUS',
                  focused: true
                }));
                postTelemetry('Bot: Waiting for Captcha entry...');
              });
              captchaInput.addEventListener('blur', function() {
                postTelemetry('Bot: Found Login fields, ready to inject credentials...');
              });
            }
            
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'CAPTCHA_DETECTED',
              hasInput: true,
              hasImg: !!captchaImg
            }));
          }

          const isFocused = document.activeElement === captchaInput;
          if (isFocused) {
            postTelemetry('Bot: Waiting for Captcha entry...');
          } else {
            postTelemetry('Bot: Found Login fields, ready to inject credentials...');
          }
        } else {
          const hrefLower = href.toLowerCase();
          if (hrefLower.includes('/login') || hrefLower.includes('/signin')) {
            postTelemetry('Bot: Standing by on login page...');
          } else if (hrefLower.includes('/otr') || hrefLower.includes('/registration')) {
            postTelemetry('Bot: Standing by on OTR Registration page...');
          } else if (hrefLower.includes('/candidate') || hrefLower.includes('/dashboard')) {
            postTelemetry('Bot: Login successful! In candidate dashboard.');
          } else {
            postTelemetry('Bot: Active (Page: ' + window.location.pathname + ')');
          }
        }
      }

      // Run immediately and setup observer / polling loop
      checkStateAndCaptcha();
      const observer = new MutationObserver(checkStateAndCaptcha);
      observer.observe(document.body, { childList: true, subtree: true });
      
      // Polling fallback to handle asynchronous DOM updates
      setInterval(checkStateAndCaptcha, 400);
    })();
  `;
};
