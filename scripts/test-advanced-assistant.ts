require('dotenv').config({ path: '.env.local' });
const { CoreEngine } = require('../lib/code-assistant/engine');

async function testAdvancedFeatures() {
    const engine = new CoreEngine();

    console.log("--- Testing SQL Safety (Static Analysis) ---");
    const sqlError = await engine.validateCode('DELETE FROM users;', 'sql');
    console.log(JSON.stringify(sqlError, null, 2));

    console.log("\n--- Testing Hardcoded Credentials (Static Analysis) ---");
    const authError = await engine.validateCode('const API_KEY = "sk-1234567890";', 'javascript');
    console.log(JSON.stringify(authError, null, 2));

    console.log("\n--- Testing Fallback AI (Rust - Unsupported Language) ---");
    const rustValidation = await engine.validateCode('fn main() { println!("Hello!"); }', 'rust');
    console.log(JSON.stringify(rustValidation, null, 2));
}

testAdvancedFeatures().catch(console.error);

export {};
