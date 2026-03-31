require('dotenv').config({ path: '.env.local' });
const { CoreEngine } = require('../lib/code-assistant/engine');

async function test() {
    const engine = new CoreEngine();

    console.log("--- Testing JavaScript (Valid) ---");
    const jsValid = await engine.validateCode('console.log("Hello JS")', 'javascript');
    console.log(JSON.stringify(jsValid, null, 2));

    console.log("\n--- Testing JavaScript (Error) ---");
    const jsError = await engine.validateCode('console.log(x)', 'javascript');
    console.log(JSON.stringify(jsError, null, 2));

    console.log("\n--- Testing Python (Valid) ---");
    const pyValid = await engine.validateCode('print("Hello Python")', 'python');
    console.log(JSON.stringify(pyValid, null, 2));

    console.log("\n--- Testing Python (Error) ---");
    const pyError = await engine.validateCode('print(x)', 'python');
    console.log(JSON.stringify(pyError, null, 2));
}

test().catch(console.error);
