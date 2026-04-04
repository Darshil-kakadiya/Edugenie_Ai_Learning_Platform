import { scrubPII } from './lib/pii-scrubber';

function verifyScrubbing() {
    console.log("--- Verifying Security Hardening: PII Scrubber ---");
    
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
            name: "Complex context with IDs",
            message: "The student ID is 123-45-6789 and the secret key is key: password123.",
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
