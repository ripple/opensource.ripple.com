---
seo:
    description: Extend the XRP Ledger's built-in features with custom code that runs in a WebAssembly engine.
labels:
  - Programmability
  - Escrow
---
# Programmability

A programmability layer, powered by a WebAssembly (WASM) engine, allows users to extend the core functionality of the ledger with custom code. Currently, the only extensible functionality suite is Smart Escrows. Further amendments are expected to fall into two categories:

- **Smart Features** are core transaction types and ledger entries with specific, limited extensibility in the form of custom functions that run at specific times.
    - **Smart Escrows** ([XLS-100](https://xls.xrpl.org/xls/XLS-0100-smart-escrows.html)) are the first smart feature to be proposed.
    - Further smart features, such as "Smart MPTs", are under consideration, pending more detailed analysis.
- **Smart Contracts** are more full-fledged systems that can encompass an entire suite of functionality to be built and deployed on the blockchain. The draft proposal for smart contracts is [XLS-101](https://xls.xrpl.org/xls/XLS-0101-smart-contracts.html).

[The XLS-102 standard](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html) specifies the WASM engine to power both smart features and smart contracts.

<!-- {% amendment-disclaimer name="SmartEscrow" /%} -->


## How smart features work

A smart feature attaches a small piece of compiled WASM code, called a _smart function_, to a ledger entry. The code is stored in the ledger entry's `Bytecode` field when the entry is created and can't be changed afterward. When a specific transaction acts on that ledger entry, the server runs the smart function as part of processing the transaction, and the function's result helps decide the outcome of the transaction.

For example, a [smart escrow](./escrow.md#smart-escrows) stores a smart function in its `Escrow` entry. When someone sends an [EscrowFinish transaction][] for that escrow, the server processes the transaction as follows:

1. The server performs all of the transaction's usual checks, such as confirming that the escrow's `FinishAfter` time has passed and that any crypto-condition is fulfilled.
2. The server starts a new, isolated instance of the WASM engine and loads the escrow's smart function.
3. The smart function runs. It uses _host functions_ to read data from the transaction and the ledger.
4. The smart function returns a 32-bit integer. If the value is positive, the server finishes the escrow. Otherwise, the transaction fails and the escrow stays in the ledger.

Every server in the network runs the smart function independently and must reach exactly the same result, so smart functions are _deterministic_: given the same transaction and ledger state, they always produce the same output and use the same amount of gas.

### Host functions

A host function is a function that the server provides to smart functions as a WASM import. Host functions are the only way a smart function can interact with the XRP Ledger. They're similar to precompiles on EVM-based chains. The WASM engine provides host functions in the following categories:

| Category | Capabilities |
|:---------|:-------------|
| [General ledger data](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html#51-general-ledger-data) | Get the ledger index, parent ledger close time and hash, and current base fee; check if an amendment is enabled. |
| [Current ledger entry](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html#52-current-ledger-object-data) | Read fields from the ledger entry that the smart function is attached to, such as the `Escrow` entry. |
| [Current transaction](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html#53-current-transaction-data) | Read fields from the transaction that triggered the smart function, such as the `EscrowFinish` transaction. |
| [Any ledger entry](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html#54-any-ledger-object-data) | Load any other ledger entry by its ID, then read its fields. |
| [Ledger entry IDs](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html#55-ledger-entry-ids) | Calculate the ID of a ledger entry, such as an `AccountRoot`, `Credential`, or `Oracle`, from its identifying fields. |
| [NFTs](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html#56-nfts) | Look up an NFT held by an account and read the properties encoded in an NFT ID. |
| [Utilities](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html#57-utils) | Verify signatures and calculate hashes. |
| [Floats](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html#58-floats) | Do math with the XRP Ledger's decimal number format, such as for token amounts. |
| [Trace](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html#59-trace) | Write debugging messages to the server's log. |
| [Updating fields](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html#510-updating-fields) | Write to the `Data` field of the ledger entry that the smart function is attached to. |

Each host function call has a fixed gas cost, listed in the XLS-102 specification. Once a host function is available on the network, its name, parameters, and behavior never change, so smart functions that are already in the ledger keep working. New host functions can be added by future amendments.

### Capabilities and limitations

Smart functions are intentionally limited so that they can't harm the network or other users. A smart function **can**:

- Read any field of the transaction that triggered it.
- Read any field of the ledger entry it is attached to.
- Read other ledger entries in the current ledger, if it can calculate or is given their IDs.
- Store up to 1 KB of its own data in the `Data` field of the ledger entry it's attached to.

A smart function **can't**:

- Send transactions, move funds, or change any ledger entry except its own `Data` field.
- Read historical ledger data. It can only access the state of the ledger that the transaction is being applied to.
- Iterate through directories or search the ledger. It can only load ledger entries whose IDs it already knows.
- Access the network, the file system, a clock, or a source of randomness. Use ledger-derived values, such as the parent ledger close time, instead.
- Use native WASM floating point instructions. Use the float host functions instead.
- Keep state in memory between runs. Each run starts in a new instance of the WASM engine, so any state that needs to persist must be saved in the `Data` field.


## Gas costs

Since every server in the network must run a smart function to reach the same conclusion about a transaction's outcome, smart functions must not be able to use unbounded compute time or memory. To ensure this is handled fairly and deterministically, the WASM engine measures the work a smart function does in units called _gas_. Gas accumulates from:

- Compiling the smart function's code, in proportion to the code's size. Only the parts of the code that actually run are compiled.
- Running individual WASM instructions.
- Memory operations, such as growing the smart function's memory.
- Calling host functions. Each host function has a fixed gas cost.

A transaction that runs a smart function must specify a maximum amount of gas that the smart function can use, called the _gas allowance_. For example, the [EscrowFinish transaction][] has a `Gas` field for this purpose. The gas allowance is converted to XRP and added to the transaction's minimum [transaction cost][]. Like all transaction costs, this XRP is destroyed.

You pay for the full gas allowance whether or not the smart function uses all of it. Gas isn't refundable. If the smart function needs more gas than the allowance, the WASM engine stops it immediately and the transaction fails with `tecOUT_OF_GAS`; the sender still pays the transaction cost. After a smart function runs, the transaction metadata includes a `GasUsed` field showing how much gas it actually used, which can help you choose an appropriate allowance for future transactions.

The conversion between units of gas and XRP is set by the network's `GasPrice`, in millionths of a drop of XRP per unit of gas. A consensus of validators can change this value through [fee voting](./fee-voting.md). With the default `GasPrice` of `1000000`, 1 gas costs 1 drop of XRP. The exact formula for the extra transaction cost is:

```
floor(gas_allowance × GasPrice ÷ 1,000,000) + 1
```

Uploading a smart function also has a cost. A transaction that creates a ledger entry with a smart function, such as an [EscrowCreate transaction][], has a higher transaction cost based on the size of the bytecode, and the ledger entry counts as more items toward the owner's [reserve requirement][reserves].


## Limits

The following table summarizes the limits on smart functions. Validators can adjust some of these limits through [fee voting](./fee-voting.md), up to the maximum values that the protocol allows.

| Limit | Default Value | Adjustable? | Description |
|:------|:--------------|:------------|:------------|
| Bytecode size | 100,000 bytes | Yes, up to 200,000 bytes | The maximum size of a smart function's compiled WASM code. |
| Gas per transaction | 1,000,000 gas | Yes, up to 2,000,000 gas | The maximum gas allowance a transaction can specify. |
| Gas price | 1 drop per gas | Yes, minimum 0.000001 drop per gas | The cost of each unit of gas. |
| `Data` field size | 1 KB | No | The maximum size of the data a smart function can store in its ledger entry. |
| Ledger data per host function call | 1 KB | No | The maximum amount of data that a single host function call can read from or write to the ledger. |
| Memory | 8 MiB | No | The maximum size of the smart function's linear memory (128 WASM pages of 64 KiB each). |
| Data returned to the smart function | 1 MB per run | No | The maximum total amount of data that host functions can write into the smart function's memory in a single run. |
| Loaded ledger entries | 256 at a time | No | The maximum number of other ledger entries a smart function can hold loaded at the same time. Loading an entry into a slot that's already in use replaces the entry in that slot. |


## Safety mechanisms

The programmability layer includes several safeguards in case a smart function, or the WASM engine itself, doesn't behave as expected:

- **Sandboxing:** Smart functions run in an isolated WASM engine with no access to the server's system resources. They can only interact with the ledger through host functions, which can't write to any ledger data except the smart function's own `Data` field.
- **Deterministic configuration:** All servers use the same WASM engine ([Wasmi](https://github.com/wasmi-labs/wasmi)), the same version, and the same configuration, so they all calculate the same results and gas costs.
- **Mandatory expiration:** Every smart escrow must have an expiration time (`CancelAfter`). If its smart function never returns success, whether intentionally or because of a bug, the escrow eventually expires and the funds can be returned to the sender.
- **Emergency shutoff:** Validators can disable smart functions without an amendment by voting the gas limit or bytecode size limit to `0`. For details, see [Fee Voting](./fee-voting.md).


## Comparison with other platforms

Smart features are intentionally more limited than general-purpose smart contracts. The following table compares smart escrows with smart contracts on Ethereum Virtual Machine (EVM) chains.

| Characteristic | Smart Escrows | EVM Smart Contracts |
|:---------------|:--------------|:--------------------|
| Scope | Adds custom logic to one built-in feature. | Implements arbitrary application logic. |
| Ledger access | Read-only, except for the smart function's own `Data` field. | Read and write the contract's own storage; call other contracts. |
| Moving funds | Only through the built-in escrow logic, after the smart function returns success. | Contracts can hold and send funds directly. |
| Languages | Any language that compiles to WASM; Rust is recommended. | Usually Solidity or Vyper. |
| Unused gas | Not refunded. | Refunded. |

Compared to other WASM-based programmability on XRP Ledger–derived chains, such as Xahau's Hooks, the host functions are similar in purpose, but smart features attach code to specific ledger entries instead of to accounts, and can't emit transactions.


## Developing smart functions

Code in many programming languages can be compiled to WASM that runs in the XRP Ledger's WASM engine, but Rust is recommended as the language of choice for smart function and smart contract development. The XRPL WebAssembly Standard Library (`xrpl-wasm-stdlib`) provides Rust crates with higher-level abstractions over the host functions.

For an overview of the development workflow, best practices, and sample code, see [Smart Function Development](./smart-function-development.md).


## See Also

- **Concepts:**
    - [Escrow](./escrow.md)
    - [Smart Function Development](./smart-function-development.md)
    - [Fee Voting](./fee-voting.md)
- **Tutorials:**
    - [Create a Smart Escrow](../tutorials/create-a-smart-escrow.md)
- **References:**
    - [Escrow entry][]
    - [EscrowCreate transaction][]
    - [EscrowFinish transaction][]
    - [FeeSettings entry][]
- **Specifications:**
    - [XLS-100: Smart Escrows](https://xls.xrpl.org/xls/XLS-0100-smart-escrows.html)
    - [XLS-102: WASM VM](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html)

{% raw-partial file="/docs/_snippets/common-links.md" /%}

<!-- TODO: remove when migrating back to xrpl.org -->
[Escrow entry]: ../references/escrow-entry.md
[EscrowCreate transaction]: ../references/escrowcreate.md
[EscrowFinish transaction]: ../references/escrowfinish.md
[FeeSettings entry]: ../references/feesettings.md
