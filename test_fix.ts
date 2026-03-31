
import { runInSandbox } from './lib/code-assistant/sandbox';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load env vars
dotenv.config({ path: '.env.local' });

async function testPythonInput() {
    const code = `
name = input("Enter your name: ")
print(f"Hello, {name}!")
`;
    console.log("Testing Python code with input()...");
    try {
        const result = await runInSandbox(code, 'python');
        console.log("Result:");
        console.log(JSON.stringify(result, null, 2));
    } catch (error) {
        console.error("Test failed:", error);
    }
}

testPythonInput();
