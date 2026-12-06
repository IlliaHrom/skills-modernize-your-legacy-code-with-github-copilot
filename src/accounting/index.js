const readline = require("node:readline");

const INITIAL_BALANCE_CENTS = 100_000;
const MAX_BALANCE_CENTS = 99_999_999;
const AMOUNT_PATTERN = /^(\d{1,6})(?:\.(\d{1,2}))?$/;

function formatBalance(balanceCents) {
  const wholeUnits = String(Math.floor(balanceCents / 100)).padStart(6, "0");
  const fractionalUnits = String(balanceCents % 100).padStart(2, "0");
  return `${wholeUnits}.${fractionalUnits}`;
}

function parseAmount(input) {
  const match = AMOUNT_PATTERN.exec(input.trim());
  if (!match) {
    return null;
  }

  const wholeUnits = Number(match[1]);
  const fractionalUnits = Number((match[2] ?? "").padEnd(2, "0"));
  return wholeUnits * 100 + fractionalUnits;
}

function displayMenu() {
  console.log("--------------------------------");
  console.log("Account Management System");
  console.log("1. View Balance");
  console.log("2. Credit Account");
  console.log("3. Debit Account");
  console.log("4. Exit");
  console.log("--------------------------------");
}

async function run() {
  const terminal = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });
  const lines = terminal[Symbol.asyncIterator]();
  let balanceCents = INITIAL_BALANCE_CENTS;

  async function ask(prompt) {
    console.log(prompt);
    const result = await lines.next();
    return result.done ? null : result.value.trim();
  }

  try {
    while (true) {
      displayMenu();
      const choice = await ask("Enter your choice (1-4): ");

      if (choice === null) {
        break;
      }

      switch (choice) {
        case "1":
          console.log(`Current balance: ${formatBalance(balanceCents)}`);
          break;
        case "2":
        case "3": {
          const amountInput = await ask(
            choice === "2" ? "Enter credit amount: " : "Enter debit amount: ",
          );
          if (amountInput === null) {
            console.log("Exiting the program. Goodbye!");
            return;
          }

          const amountCents = parseAmount(amountInput);
          if (amountCents === null) {
            console.log(
              "Invalid amount. Enter a non-negative amount with up to two decimal places.",
            );
            break;
          }

          if (choice === "2") {
            const updatedBalance = balanceCents + amountCents;
            if (updatedBalance > MAX_BALANCE_CENTS) {
              console.log("Credit would exceed the maximum supported balance.");
              break;
            }

            balanceCents = updatedBalance;
            console.log(
              `Amount credited. New balance: ${formatBalance(balanceCents)}`,
            );
          } else if (balanceCents >= amountCents) {
            balanceCents -= amountCents;
            console.log(
              `Amount debited. New balance: ${formatBalance(balanceCents)}`,
            );
          } else {
            console.log("Insufficient funds for this debit.");
          }
          break;
        }
        case "4":
          console.log("Exiting the program. Goodbye!");
          return;
        default:
          console.log("Invalid choice, please select 1-4.");
      }
    }

    console.log("Exiting the program. Goodbye!");
  } finally {
    terminal.close();
  }
}

run().catch((error) => {
  console.error("The accounting application failed:", error);
  process.exitCode = 1;
});
