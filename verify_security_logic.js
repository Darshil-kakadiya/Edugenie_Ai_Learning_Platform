/**
 * Logic copied from lib/pii-scrubber.ts for verification.
 */
const PII_PATTERNS = {
  email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  phone: /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g,
  idNumber: /\b\d{3}-\d{2}-\d{4}\b|\b[A-Z0-9]{8,12}\b/g,
  password: /\b(password|pwd|secret|key|token|auth_token)\s*[:=]\s*\S+/gi,
  creditCard: /\b(?:\d[ -]*?){13,16}\b/g,
};

function scrubPII(text, mask = '[MASKED]') {
  if (!text) return '';
  let sanitized = text;
  sanitized = sanitized.replace(PII_PATTERNS.email, mask);
  sanitized = sanitized.replace(PII_PATTERNS.phone, mask);
  sanitized = sanitized.replace(PII_PATTERNS.idNumber, (match) => {
    if (match.length < 8 || /^[0-9a-fA-F]{3,6}$/.test(match)) return match;
    return mask;
  });
  sanitized = sanitized.replace(PII_PATTERNS.password, (match) => {
    const parts = match.split(/[:=]/);
    if (parts.length > 1) return `${parts[0]}: ${mask}`;
    return mask;
  });
  sanitized = sanitized.replace(PII_PATTERNS.creditCard, mask);
  return sanitized;
}

function verifyScrubbing() {
    console.log("--- Verifying Security Hardening Logic ---");
    const testCases = [
        {
            name: "User message with Email",
            message: "Hi, my email is test@example.com, can you help me?",
            expectedContains: "[MASKED]"
        },
        {
            name: "User message with Phone",
            message: "Call me at +1 123-456-7890 if you find the answer.",
            expectedContains: "[MASKED]"
        },
        {
            name: "Complex context with IDs & Passwords",
            message: "The student ID is 123-45-6789 and the secret key is password: mypassword123.",
            expectedContains: "[MASKED]"
        }
    ];

    testCases.forEach(tc => {
        const scrubbed = scrubPII(tc.message);
        console.log(`[TEST] ${tc.name}`);
        console.log(`Original: ${tc.message}`);
        console.log(`Scrubbed: ${scrubbed}`);
        const success = scrubbed.includes(tc.expectedContains);
        console.log(`Result:   ${success ? '✅ PASSED' : '❌ FAILED'}`);
        console.log('---');
    });
}

verifyScrubbing();
