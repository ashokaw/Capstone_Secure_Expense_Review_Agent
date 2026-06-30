// Test Runner for the Secure Expense Agent project.
// Runs all unit tests and outputs status with ANSI colors.

console.log("\x1b[35m%s\x1b[0m", "==================================================");
console.log("\x1b[35m%s\x1b[0m", "   SECURE EXPENSE AGENT - TEST RUNNER & SUITE     ");
console.log("\x1b[35m%s\x1b[0m", "==================================================");

let total = 0;
let passed = 0;
let failed = 0;

function runTest(name, testFn) {
  total++;
  try {
    testFn();
    console.log(`\x1b[32m[ PASS ]\x1b[0m ${name}`);
    passed++;
  } catch (err) {
    console.error(`\x1b[31m[ FAIL ]\x1b[0m ${name}`);
    console.error(`         Reason: ${err.message}`);
    failed++;
  }
}

// Load test suites
const agentTests = require('./agent.test.js');
const securityTests = require('./security.test.js');

// Register and run tests
agentTests(runTest);
securityTests(runTest);

console.log("\x1b[35m%s\x1b[0m", "--------------------------------------------------");
console.log(`Summary: ${passed}/${total} passed (${failed} failed)`);
console.log("\x1b[35m%s\x1b[0m", "==================================================");

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
