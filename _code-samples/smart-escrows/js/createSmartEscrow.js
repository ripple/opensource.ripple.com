// IMPORTANT: This example creates a smart escrow whose funds can only be released
// by a notary account. The notary's address is stored in the escrow's Data field,
// and the notary smart function compares it to the sender of each EscrowFinish.
// Build the smart function in ../notary before running this script.

import fs from 'fs'
import xrpl from 'xrpl'

// Load the compiled smart function ----------------------
const wasmPath = '../notary/target/wasm32v1-none/release/notary.wasm'
if (!fs.existsSync(wasmPath)) {
  console.error(`Error: ${wasmPath} not found. Build the smart function first:`)
  console.error('  cd ../notary && cargo build --target wasm32v1-none --release')
  process.exit(1)
}
const bytecode = fs.readFileSync(wasmPath).toString('hex').toUpperCase()
console.log(`Loaded smart function: ${bytecode.length / 2} bytes`)

// Connect to the network ----------------------
const client = new xrpl.Client('wss://wasm-devnet.dev.ripplex.io:51233')
await client.connect()

// Fund the escrow owner, destination, and notary accounts ----------------------
console.log(`\n=== Funding new wallets ===\n`)
// The WASM Devnet faucet only handles one request at a time, so fund the wallets in sequence.
const faucet = { faucetHost: 'wasm-devnet-faucet.dev.ripplex.io', faucetPath: '/accounts' }
const { wallet: owner } = await client.fundWallet(null, faucet)
const { wallet: destination } = await client.fundWallet(null, faucet)
const { wallet: notary } = await client.fundWallet(null, faucet)
console.log(`Escrow owner address: ${owner.address}`)
console.log(`Destination address: ${destination.address}`)
console.log(`Notary address: ${notary.address}`)

// Prepare EscrowCreate transaction ----------------------
console.log(`\n=== Preparing EscrowCreate transaction ===\n`)

// Smart escrows must expire. This one expires in 10 minutes.
const cancelAfter = xrpl.isoTimeToRippleTime(new Date(Date.now() + 10 * 60 * 1000))

// Store the notary's 20-byte AccountID in the Data field, as hexadecimal.
const notaryAccountID = Buffer.from(xrpl.decodeAccountID(notary.address)).toString('hex').toUpperCase()

const escrowCreateTx = {
  TransactionType: 'EscrowCreate',
  Account: owner.address,
  Destination: destination.address,
  Amount: xrpl.xrpToDrops(10),
  CancelAfter: cancelAfter,
  Bytecode: bytecode,
  Data: notaryAccountID
}

// Validate the transaction structure before submitting
xrpl.validate(escrowCreateTx)
console.log(JSON.stringify({ ...escrowCreateTx, Bytecode: `${bytecode.slice(0, 32)}...` }, null, 2))

// Submit, sign, and wait for validation ----------------------
console.log(`\n=== Submitting EscrowCreate transaction ===\n`)
const createResponse = await client.submitAndWait(escrowCreateTx, {
  wallet: owner,
  autofill: true
})
if (createResponse.result.meta.TransactionResult !== 'tesSUCCESS') {
  const resultCode = createResponse.result.meta.TransactionResult
  console.error('Error: Unable to create escrow:', resultCode)
  await client.disconnect()
  process.exit(1)
}
const offerSequence = createResponse.result.tx_json.Sequence
console.log('Smart escrow created successfully!')
console.log(`Transaction cost: ${createResponse.result.tx_json.Fee} drops`)
console.log(`Escrow sequence number: ${offerSequence}`)

// Prepare EscrowFinish transaction from a non-notary account ----------------------
console.log(`\n=== Finishing escrow from the destination account (not the notary) ===\n`)
const gasAllowance = 30000
const rejectedFinishTx = {
  TransactionType: 'EscrowFinish',
  Account: destination.address,
  Owner: owner.address,
  OfferSequence: offerSequence,
  Gas: gasAllowance
}
xrpl.validate(rejectedFinishTx)
console.log(JSON.stringify(rejectedFinishTx, null, 2))

const rejectedResponse = await client.submitAndWait(rejectedFinishTx, {
  wallet: destination,
  autofill: true
})
const rejectedMeta = rejectedResponse.result.meta
console.log(`\nResult: ${rejectedMeta.TransactionResult}`)
console.log(`Smart function return value (VMReturnCode): ${rejectedMeta.VMReturnCode}`)
console.log(`Gas used (GasUsed): ${rejectedMeta.GasUsed}`)
console.log(`Transaction cost: ${rejectedResponse.result.tx_json.Fee} drops`)
if (rejectedMeta.TransactionResult !== 'tecBYTECODE_REJECTED') {
  console.error('Error: Expected the smart function to reject this transaction.')
  await client.disconnect()
  process.exit(1)
}
console.log('The smart function rejected the transaction, as expected.')

// Prepare EscrowFinish transaction from the notary ----------------------
console.log(`\n=== Finishing escrow from the notary account ===\n`)
const notaryFinishTx = {
  TransactionType: 'EscrowFinish',
  Account: notary.address,
  Owner: owner.address,
  OfferSequence: offerSequence,
  Gas: gasAllowance
}
xrpl.validate(notaryFinishTx)
console.log(JSON.stringify(notaryFinishTx, null, 2))

const finishResponse = await client.submitAndWait(notaryFinishTx, {
  wallet: notary,
  autofill: true
})
const finishMeta = finishResponse.result.meta
console.log(`\nResult: ${finishMeta.TransactionResult}`)
console.log(`Smart function return value (VMReturnCode): ${finishMeta.VMReturnCode}`)
console.log(`Gas used (GasUsed): ${finishMeta.GasUsed}`)
console.log(`Transaction cost: ${finishResponse.result.tx_json.Fee} drops`)
if (finishMeta.TransactionResult !== 'tesSUCCESS') {
  console.error('Error: Unable to finish escrow:', finishMeta.TransactionResult)
  await client.disconnect()
  process.exit(1)
}
console.log('Escrow finished successfully! The funds were delivered to the destination.')

// Check the destination's balance ----------------------
const destinationBalance = await client.getXrpBalance(destination.address)
console.log(`\nDestination balance: ${destinationBalance} XRP`)

await client.disconnect()
