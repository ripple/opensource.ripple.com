# Smart Escrow Examples (JavaScript)

This directory contains an example that creates a smart escrow on the WASM Devnet and finishes it with a notary account.

## Build the Smart Function

Install [Rust](https://rust-lang.org/tools/install/) and add the WebAssembly target:

```sh
rustup target add wasm32v1-none
```

Then build the notary smart function:

```sh
cd ../notary
cargo build --target wasm32v1-none --release
```

## Setup

From the `js` folder, install the JavaScript dependencies:

```sh
npm i
```

---

## Create and Finish a Smart Escrow

```sh
node createSmartEscrow.js
```

The script should output the funded addresses, the EscrowCreate transaction, and the result, `VMReturnCode`, `GasUsed`, and cost of each EscrowFinish transaction:

```sh
Loaded smart function: 1900 bytes

=== Funding new wallets ===

Escrow owner address: rfuqpPcXb6iKBZ8YsftwVtG6kJH7LVBreg
Destination address: rGxRCZFbTcUnjeXcE52rLnTt5cGLcgsMkq
Notary address: rLJG3g67RtTr8mV7Y4h76vTZsZw9G8urvW

=== Preparing EscrowCreate transaction ===

{
  "TransactionType": "EscrowCreate",
  "Account": "rfuqpPcXb6iKBZ8YsftwVtG6kJH7LVBreg",
  "Destination": "rGxRCZFbTcUnjeXcE52rLnTt5cGLcgsMkq",
  "Amount": "10000000",
  "CancelAfter": 850086601,
  "Bytecode": "0061736D01000000010C0260037F7F7F...",
  "Data": "D3AE17DC8C93208A6A0AFECC804D37F3E6B51D5D"
}

=== Submitting EscrowCreate transaction ===

Smart escrow created successfully!
Transaction cost: 9620 drops
Escrow sequence number: 2139635

=== Finishing escrow from the destination account (not the notary) ===

{
  "TransactionType": "EscrowFinish",
  "Account": "rGxRCZFbTcUnjeXcE52rLnTt5cGLcgsMkq",
  "Owner": "rfuqpPcXb6iKBZ8YsftwVtG6kJH7LVBreg",
  "OfferSequence": 2139635,
  "Gas": 30000
}

Result: tecBYTECODE_REJECTED
Smart function return value (VMReturnCode): 0
Gas used (GasUsed): 20148
Transaction cost: 30013 drops
The smart function rejected the transaction, as expected.

=== Finishing escrow from the notary account ===

{
  "TransactionType": "EscrowFinish",
  "Account": "rLJG3g67RtTr8mV7Y4h76vTZsZw9G8urvW",
  "Owner": "rfuqpPcXb6iKBZ8YsftwVtG6kJH7LVBreg",
  "OfferSequence": 2139635,
  "Gas": 30000
}

Result: tesSUCCESS
Smart function return value (VMReturnCode): 1
Gas used (GasUsed): 20148
Transaction cost: 30013 drops
Escrow finished successfully! The funds were delivered to the destination.

Destination balance: 1009.969987 XRP
```
