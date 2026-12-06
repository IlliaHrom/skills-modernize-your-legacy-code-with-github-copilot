# COBOL Account Management

This directory documents the COBOL account-management example in `src/cobol/`.
The program provides a menu to view an account balance, credit the account, or
debit it. Although it can serve as a starting point for student-account work,
the current code does not model student records or enforce student-specific
policies.

## COBOL files

### `main.cob` — `MainProgram`

Runs the interactive menu and dispatches each selection to `Operations`:

- `1` requests the current balance (`TOTAL `).
- `2` starts a credit (`CREDIT`).
- `3` starts a debit (`DEBIT `).
- `4` exits the menu loop.

Other entries display an invalid-choice message. The program displays a goodbye
message when the user exits.

### `operations.cob` — `Operations`

Implements the account actions and interacts with `DataProgram`:

- **View balance:** reads the stored balance and displays it.
- **Credit:** accepts an amount, reads the balance, adds the amount, writes the
  result, and displays the new balance.
- **Debit:** accepts an amount, reads the balance, and subtracts and saves the
  amount only if the balance is sufficient. Otherwise it reports insufficient
  funds and leaves the balance unchanged.

### `data.cob` — `DataProgram`

Provides the balance storage interface. A `READ` operation copies its stored
balance to the caller; a `WRITE` operation copies the caller's balance into
storage. The initial stored balance is `1000.00`. This storage is held in
working storage, so it is in memory for the program run and is not persisted
between runs.

## Account rules and limitations

- The account starts with a balance of `1000.00`.
- The balance and operation amounts use `PIC 9(6)V99`: up to six whole-number
  digits and two implied decimal places.
- A debit is allowed only when the current balance is at least the requested
  amount; the code prevents the balance from going below zero through a debit.
- Credits add the entered amount to the balance.
- The code does not validate that entered amounts are positive or within
  business limits. In particular, negative inputs can reverse the intended
  effect of a credit or debit.
- No student identity, tuition, fees, payment deadlines, holds, refunds, or
  other student-account rules are implemented. Those policies would need to be
  defined before adding corresponding behavior.

## Application sequence

```mermaid
sequenceDiagram
    actor User
    participant Main as MainProgram
    participant Ops as Operations
    participant Data as DataProgram

    loop Until the user exits
        Main->>User: Display menu and request choice
        User->>Main: Enter choice
        alt View balance (1)
            Main->>Ops: TOTAL
            Ops->>Data: READ balance
            Data-->>Ops: Current balance
            Ops-->>User: Display current balance
        else Credit account (2)
            Main->>Ops: CREDIT
            Ops->>User: Request credit amount
            User->>Ops: Enter amount
            Ops->>Data: READ balance
            Data-->>Ops: Current balance
            Ops->>Ops: Add amount to balance
            Ops->>Data: WRITE updated balance
            Data-->>Ops: Write complete
            Ops-->>User: Display new balance
        else Debit account (3)
            Main->>Ops: DEBIT
            Ops->>User: Request debit amount
            User->>Ops: Enter amount
            Ops->>Data: READ balance
            Data-->>Ops: Current balance
            alt Balance is sufficient
                Ops->>Ops: Subtract amount from balance
                Ops->>Data: WRITE updated balance
                Data-->>Ops: Write complete
                Ops-->>User: Display new balance
            else Insufficient funds
                Ops-->>User: Display insufficient-funds message
            end
        else Invalid choice
            Main-->>User: Display invalid-choice message
        else Exit (4)
            Main->>Main: End menu loop
            Main-->>User: Display goodbye message
        end
    end
```
