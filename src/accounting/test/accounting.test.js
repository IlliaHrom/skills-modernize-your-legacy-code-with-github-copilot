const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const test = require("node:test");

const appPath = path.join(__dirname, "..", "index.js");

function runApp(input) {
  const result = spawnSync(process.execPath, [appPath], {
    encoding: "utf8",
    input,
    timeout: 5_000,
  });

  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

function countMatches(output, pattern) {
  return output.match(pattern)?.length ?? 0;
}

test("TC-001: starts with the menu and initial balance", () => {
  const output = runApp("1\n4\n");

  assert.match(output, /Account Management System/);
  assert.match(output, /1\. View Balance/);
  assert.match(output, /4\. Exit/);
  assert.match(output, /Current balance: 001000\.00/);
});

test("TC-002: viewing the balance does not change it", () => {
  const output = runApp("1\n1\n4\n");

  assert.equal(countMatches(output, /Current balance: 001000\.00/g), 2);
});

test("TC-003: invalid menu choice reports an error and continues", () => {
  const output = runApp("5\n1\n4\n");

  assert.match(output, /Invalid choice, please select 1-4\./);
  assert.match(output, /Current balance: 001000\.00/);
  assert.equal(countMatches(output, /Account Management System/g), 3);
});

test("TC-004: choice 4 exits the application", () => {
  const output = runApp("4\n");

  assert.match(output, /Exiting the program\. Goodbye!/);
  assert.equal(countMatches(output, /Account Management System/g), 1);
});

test("TC-005: credit adds the entered amount", () => {
  const output = runApp("2\n100.25\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 001100\.25/);
  assert.match(output, /Current balance: 001100\.25/);
});

test("TC-006: credit preserves one-cent precision", () => {
  const output = runApp("2\n0.01\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 001000\.01/);
  assert.match(output, /Current balance: 001000\.01/);
});

test("TC-007: debit subtracts an amount smaller than the balance", () => {
  const output = runApp("3\n50.25\n1\n4\n");

  assert.match(output, /Amount debited\. New balance: 000949\.75/);
  assert.match(output, /Current balance: 000949\.75/);
});

test("TC-008: debit equal to the balance is accepted", () => {
  const output = runApp("3\n1000.00\n1\n4\n");

  assert.match(output, /Amount debited\. New balance: 000000\.00/);
  assert.match(output, /Current balance: 000000\.00/);
});

test("TC-009: debit greater than the balance is rejected without changing it", () => {
  const output = runApp("3\n1000.01\n1\n4\n");

  assert.match(output, /Insufficient funds for this debit\./);
  assert.match(output, /Current balance: 001000\.00/);
});

test("TC-010: zero-value credit and debit leave the balance unchanged", () => {
  const output = runApp("2\n0.00\n3\n0.00\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 001000\.00/);
  assert.match(output, /Amount debited\. New balance: 001000\.00/);
  assert.match(output, /Current balance: 001000\.00/);
});

test("TC-011 characterization: current app rejects negative amounts", () => {
  const creditOutput = runApp("2\n-10.00\n1\n4\n");
  const debitOutput = runApp("3\n-10.00\n1\n4\n");

  assert.match(creditOutput, /Invalid amount\./);
  assert.match(creditOutput, /Current balance: 001000\.00/);
  assert.match(debitOutput, /Invalid amount\./);
  assert.match(debitOutput, /Current balance: 001000\.00/);
});

test("TC-012: consecutive operations use the latest in-memory balance", () => {
  const output = runApp("2\n100.00\n3\n25.00\n1\n4\n");

  assert.match(output, /Current balance: 001075\.00/);
});

test("TC-013: a new process starts with the initial balance", () => {
  runApp("2\n100.00\n4\n");
  const output = runApp("1\n4\n");

  assert.match(output, /Current balance: 001000\.00/);
});

test("TC-014 characterization: app guards the supported balance maximum", () => {
  const output = runApp("2\n998999.99\n2\n0.01\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 999999\.99/);
  assert.match(output, /Credit would exceed the maximum supported balance\./);
  assert.match(output, /Current balance: 999999\.99/);
});

test("TC-015: the application exposes only the account-management menu", () => {
  const output = runApp("4\n");

  assert.match(output, /1\. View Balance/);
  assert.match(output, /2\. Credit Account/);
  assert.match(output, /3\. Debit Account/);
  assert.match(output, /4\. Exit/);
  assert.doesNotMatch(output, /student|tuition|fees|refunds/i);
});
