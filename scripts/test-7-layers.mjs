import { SecurityManager, SECURITY_DOCS } from '../lib/security-layers';
import { llmOrchestrator } from '../lib/llm-orchestrator';

async function verifySecurityHardening() {
    console.log("--- 🛡️ VERIFYING 7-LAYER SECURITY & SELF-HEALING ---");
    
    // 1. Test Layer 3 & 4 (Sanitization & PII)
    console.log("\nTesting L3 & L4: Input Sanitization & PII Scrubber...");
    const rawInput = "Hello! My email is test@example.com and <script>alert('xss')</script>";
    const cleanInput = await SecurityManager.sanitizeInput(rawInput);
    console.log("Cleaned Output:", cleanInput);
    if (cleanInput.includes('[MASKED]') && !cleanInput.includes('<script>')) {
        console.log("✅ L3/L4 SUCCESS!");
    } else {
        console.log("❌ L3/L4 FAILED!");
    }

    // 2. Test Layer 7 (Self-Healing Log Integration)
    console.log("\nTesting L7: Self-Healing Log Integration...");
    SecurityManager.logSelfHealing('TestProvider', 'TestModel', '429 Rate Limit');
    console.log("✅ L7 Logged (Visual Check Required in Terminal Above)");

    // 3. Overall Doc Check
    console.log("\nReviewing 7 Layers Documentation...");
    SECURITY_DOCS.layers.forEach(layer => {
        console.log(`[Layer ${layer.id}] ${layer.name}: ${layer.desc}`);
    });
    
    console.log("\n--- VERIFICATION COMPLETE ---");
}

verifySecurityHardening();
