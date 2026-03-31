const { analyzeStaticRules } = require('./lib/code-assistant/static-analyzer');

async function testStatic() {
    console.log("--- Testing SQL Safety ---");
    const sqlError = await analyzeStaticRules('DELETE FROM users;', 'sql');
    console.log(JSON.stringify(sqlError, null, 2));

    console.log("\n--- Testing Hardcoded Credentials ---");
    const authError = await analyzeStaticRules('const API_KEY = "sk-1234567890";', 'javascript');
    console.log(JSON.stringify(authError, null, 2));

    console.log("\n--- Testing Python os.system ---");
    const pyError = await analyzeStaticRules('import os\nos.system("ls")', 'python');
    console.log(JSON.stringify(pyError, null, 2));
}

testStatic().catch(console.error);
