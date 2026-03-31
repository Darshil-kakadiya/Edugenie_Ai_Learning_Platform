/**
 * PII Scrubber Utility
 * 
 * This utility detects and masks sensitive personally identifiable information (PII)
 * before document content is stored in the database or sent to embedding models.
 */

export const PII_PATTERNS = {
  email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  phone: /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g,
  // Approximate patterns for ID numbers (covers common SSN, Passport, etc. formats)
  idNumber: /\b\d{3}-\d{2}-\d{4}\b|\b[A-Z0-9]{8,12}\b/g,
  // Simple pattern for potential passwords/secrets (e.g. password: xxxxx)
  password: /\b(password|pwd|secret|key|token|auth_token)\s*[:=]\s*\S+/gi,
  // Credit card patterns (LUHN check not included for speed, basic format only)
  creditCard: /\b(?:\d[ -]*?){13,16}\b/g,
};

/**
 * Scrubs PII from a given text string.
 * @param text The raw text to sanitize
 * @param mask The character to use for masking (default: [MASKED])
 * @returns Cleaned text
 */
export function scrubPII(text: string, mask: string = '[MASKED]'): string {
  if (!text) return '';

  let sanitized = text;

  // Scrub each pattern
  sanitized = sanitized.replace(PII_PATTERNS.email, mask);
  sanitized = sanitized.replace(PII_PATTERNS.phone, mask);
  
  // For ID numbers and passwords, we use a slightly more nuanced approach to avoid over-masking common words
  sanitized = sanitized.replace(PII_PATTERNS.idNumber, (match) => {
    // Basic heuristic: if it looks like a common word or hex color, don't mask
    if (match.length < 8 || /^[0-9a-fA-F]{3,6}$/.test(match)) return match;
    return mask;
  });

  sanitized = sanitized.replace(PII_PATTERNS.password, (match) => {
    const parts = match.split(/[:=]/);
    if (parts.length > 1) {
      return `${parts[0]}: ${mask}`;
    }
    return mask;
  });

  sanitized = sanitized.replace(PII_PATTERNS.creditCard, mask);

  return sanitized;
}

/**
 * Helper to check if a string contains any PII without modifying it.
 */
export function containsPII(text: string): boolean {
  return Object.values(PII_PATTERNS).some(pattern => pattern.test(text));
}
