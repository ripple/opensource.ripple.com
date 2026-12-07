# Smart Escrow Examples (JavaScript)

This directory contains an example that creates a smart escrow on the WASM Devnet and finishes it with a notary account.

## Setup

Build the notary smart function, then install the JavaScript dependencies:

```sh
cd ../notary
cargo build --target wasm32v1-none --release
cd ../js
npm i
```

## Create and Finish a Smart Escrow

```sh
node createSmartEscrow.js
```

The script funds three new accounts, creates a smart escrow that only the notary can release, attempts to finish it from a non-notary account, and then finishes it from the notary account.

```sh
Loaded smart function: 1904 bytes

=== Funding new wallets ===

Escrow owner address: rsaKvWqK7PzmbSHHfXw7yH1Azy1CLxGJmr
Destination address: rBeqBn5EAZp6UPc2qudpZTvmXQNYSSxP8T
Notary address: rErcZvFXqvoqTbGHzcLdEDMpT14mWSN57y

=== Preparing EscrowCreate transaction ===

{
  "TransactionType": "EscrowCreate",
  "Account": "rsaKvWqK7PzmbSHHfXw7yH1Azy1CLxGJmr",
  "Destination": "rBeqBn5EAZp6UPc2qudpZTvmXQNYSSxP8T",
  "Amount": "10000000",
  "CancelAfter": 849992770,
  "Bytecode": "0061736D01000000010C0260037F7F7F...",
  "Data": "99AF738FC81917DC01DE99A693CB5EA337F7563D"
}

=== Submitting EscrowCreate transaction ===

Smart escrow created successfully!
Transaction cost: 9640 drops
Escrow sequence number: 2108383

=== Finishing escrow from the destination account (not the notary) ===

{
  "TransactionType": "EscrowFinish",
  "Account": "rBeqBn5EAZp6UPc2qudpZTvmXQNYSSxP8T",
  "Owner": "rsaKvWqK7PzmbSHHfXw7yH1Azy1CLxGJmr",
  "OfferSequence": 2108383,
  "Gas": 30000
}

Result: tecBYTECODE_REJECTED
Smart function return value (VMReturnCode): 0
Gas used (GasUsed): 20177
Transaction cost: 30013 drops
The smart function rejected the transaction, as expected.

=== Finishing escrow from the notary account ===

{
  "TransactionType": "EscrowFinish",
  "Account": "rErcZvFXqvoqTbGHzcLdEDMpT14mWSN57y",
  "Owner": "rsaKvWqK7PzmbSHHfXw7yH1Azy1CLxGJmr",
  "OfferSequence": 2108383,
  "Gas": 30000
}

Result: tesSUCCESS
Smart function return value (VMReturnCode): 1
Gas used (GasUsed): 20177
Transaction cost: 30013 drops
Escrow finished successfully! The funds were delivered to the destination.

Destination balance: 1009.969987 XRP
```
