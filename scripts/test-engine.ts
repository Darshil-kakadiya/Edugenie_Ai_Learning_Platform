import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { CoreEngine } from '../lib/code-assistant/engine';

async function runTests() {
    const engine = new CoreEngine();
    const results = [];

    console.log('🚀 Starting Core Engine Verification...\n');

    // 1. JavaScript Test
    console.log('Testing JavaScript...');
    const jsResult = await engine.validateCode('console.log("JS Test Success");', 'javascript');
    console.log('JS Result:', jsResult.isCorrect ? '✅ SUCCESS' : '❌ FAILED');
    console.log('JS Output:', jsResult.output);
    results.push({ name: 'JavaScript', result: jsResult });

    // 2. Python Test
    console.log('\nTesting Python...');
    const pyResult = await engine.validateCode('print("Python Test Success")', 'python');
    console.log('Python Result:', pyResult.isCorrect ? '✅ SUCCESS' : '❌ FAILED');
    console.log('Python Output:', pyResult.output);
    results.push({ name: 'Python', result: pyResult });

    // 3. Static Analysis Test (Infinite Loop)
    console.log('\nTesting Static Analysis (Infinite Loop)...');
    const loopCode = 'while(true) { console.log("looping"); }';
    const loopResult = await engine.validateCode(loopCode, 'javascript');
    console.log('Loop Result Suggestions:', loopResult.suggestions);
    results.push({ name: 'Infinite Loop Detection', result: loopResult });

    // 4. Static Analysis Test (Division by Zero)
    console.log('\nTesting Static Analysis (Division by Zero)...');
    const divZeroCode = 'const x = 10 / 0;';
    const divResult = await engine.validateCode(divZeroCode, 'javascript');
    console.log('Div Zero Result:', divResult.isCorrect ? '✅ SUCCESS' : '❌ CRITICAL ERROR DETECTED');
    console.log('Div Zero Error:', divResult.error);
    results.push({ name: 'Division by Zero Detection', result: divResult });

    // 5. AI Simulation Fallback (C++)
    console.log('\nTesting AI Simulation Fallback (C++)...');
    const cppCode = '#include <iostream>\nint main() { std::cout << "C++ Success" << std::endl; return 0; }';
    const cppResult = await engine.validateCode(cppCode, 'cpp');
    console.log('C++ Result (Simulated):', cppResult.isCorrect ? '✅ SUCCESS' : '❌ FAILED');
    console.log('C++ Output:', cppResult.output);
    results.push({ name: 'AI Simulation fallback', result: cppResult });

    console.log('\n--- Verification Summary ---');
    results.forEach(r => {
        let status = '✅';
        if (r.name === 'Infinite Loop Detection' || r.name === 'Division by Zero Detection') {
            status = !r.result.isCorrect ? '✅' : '❌';
        } else {
            status = r.result.isCorrect ? '✅' : '❌';
        }
        console.log(`${status} ${r.name}`);
    });
}

runTests().catch(err => {
    console.error('❌ Test Execution Failed:', err);
    process.exit(1);
});
