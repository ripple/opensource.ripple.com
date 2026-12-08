---
seo:
    description: Learn how to write, test, and deploy smart functions for the XRP Ledger's WebAssembly engine.
labels:
  - Programmability
  - Escrow
---
# Smart Function Development

A _smart function_ is WebAssembly (WASM) code that runs in the XRP Ledger's [programmability layer](./programmability.md) to extend a built-in feature, such as a [smart escrow](./escrow.md#smart-escrows). This page covers the general requirements, workflow, and best practices for developing smart functions in any language.

For Rust-specific setup instructions, API documentation, and a step-by-step guide to writing your first smart function, see the **[XRPL WebAssembly Standard Library Documentation](https://ripple.github.io/xrpl-wasm-stdlib/xrpl_common_stdlib/guide/index.html)**.

<!-- {% amendment-disclaimer name="SmartEscrow" /%} -->


## Tools

Any language that compiles to WASM can, in theory, be used to write smart functions, but Rust is recommended. It has strong support for WASM, compiles to small binaries without a garbage collector, and has an official library for XRPL smart functions.

The following tools are available for developing smart escrows:

| Tool | Description |
|:-----|:------------|
| [`xrpl-common-stdlib`](https://crates.io/crates/xrpl-common-stdlib) | Rust crate with the smart function entry point macro (`#[smart_escrow]`), type-safe wrappers for all host functions, field access for transactions and ledger entries, and XRPL data types. |
| [`xrpl-escrow-stdlib`](https://crates.io/crates/xrpl-escrow-stdlib) | Rust crate with the `EscrowFinishContext` and `FinishResult` types, escrow field access, and `Data` field storage helpers. |
| [`xrpl-stdlib-test-utils`](https://github.com/ripple/xrpl-wasm-stdlib/tree/main/xrpl-stdlib-test-utils) | Rust crate that simulates the host functions, so you can unit test smart function logic with `cargo test` without running a server. |
| [Smart Escrow Test UI](https://ripple.github.io/xrpl-wasm-stdlib/ui/) | Web interface for uploading compiled smart functions and testing them on a network. |
| [xrpl.js](https://www.npmjs.com/package/xrpl) (`smart-escrow-experimental` tag) | JavaScript client library with support for the smart escrow transaction fields. |

The source code for these Rust crates is in the [xrpl-wasm-stdlib repository](https://github.com/ripple/xrpl-wasm-stdlib). The older `xrpl-wasm-stdlib` crate is deprecated; use `xrpl-common-stdlib` and `xrpl-escrow-stdlib` instead.

### Test network

Before the SmartEscrow amendment is enabled on Mainnet, you can test smart escrows on the WASM Devnet:

| Service | URL |
|:--------|:----|
| JSON-RPC | `https://wasm-devnet.dev.ripplex.io:51234` |
| WebSocket | `wss://wasm-devnet.dev.ripplex.io:51233` |
| Faucet | `https://wasm-devnet-faucet.dev.ripplex.io/accounts` |
| Explorer | [custom.xrpl.org/wasm-devnet.dev.ripplex.io](https://custom.xrpl.org/wasm-devnet.dev.ripplex.io) |

The WASM Devnet runs pre-release software that may differ from the final version of the amendment, and it may be reset without notice.


## Smart function requirements

A smart function is a compiled WASM module. For a smart escrow, the module must meet the following requirements:

- It must export a function named `escrow_finish` that takes no parameters and returns a 32-bit signed integer (`i32`). In Rust, the `#[smart_escrow]` macro generates this export for you.
- It can only import the host functions that the XRP Ledger provides. For the complete list, see [XLS-102: WASM VM](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html#5-extension-host-functions).
- It must export its linear memory if it calls any host functions, so that host functions can read and write buffers in it.
- It can only use WebAssembly 1.0 (MVP) features, which is what the `wasm32v1-none` Rust target produces. Later WASM features, such as bulk memory operations, sign-extension instructions, multiple return values, reference types, mutable global imports and exports, and tail calls, are disabled.
- It can't use WASM floating point instructions. To work with decimal numbers, use the [float host functions](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html#58-floats) or integer-based fixed-point math.
- It can't have a start function.
- Its memory can't exceed 128 pages (8 MiB), and its tables can't exceed 1,024 elements.
- It can't have more than 256 imports or 256 exports.
- Its size must not exceed the network's bytecode size limit, which is 100,000 bytes by default.

The [EscrowCreate transaction][] checks most of these requirements and fails with `temINVALID_BYTECODE` or another error if the module doesn't meet them. For the full list, see [EscrowCreate Error Cases](../references/escrowcreate.md#error-cases). Some problems, such as a module that calls host functions but doesn't export its memory, can only be detected when the smart function runs; in that case, EscrowFinish transactions fail with `tecFAILED_PROCESSING` until the escrow expires.

### Return values

The value returned by `escrow_finish` determines whether the escrow finishes:

| Return Value | Result |
|:-------------|:-------|
| Positive (`1` or greater) | The escrow can finish, as long as its other release conditions are met. |
| `0` or negative | The EscrowFinish transaction fails with `tecBYTECODE_REJECTED`. The escrow stays in the ledger. |

The return value is recorded in the `VMReturnCode` field of the transaction metadata, so you can use different values to indicate _why_ the smart function rejected a transaction. For example, the Rust library's error types return negative error codes from failed host function calls, which makes it easier to debug a rejected transaction.

### Host function conventions

Because WASM only supports 32-bit and 64-bit integer and float types, host functions pass data through buffers in the smart function's linear memory, using pointers and lengths. Most host functions return a 32-bit integer: a non-negative value is a success result, such as the number of bytes written, and a negative value is an error code. The Rust library wraps these conventions in type-safe functions that return `Result` types.


## Development workflow

A typical workflow for developing a smart escrow is as follows:

1. **Write the smart function.** Start from the [sample code](#sample-code) that is closest to your use case. For a complete walkthrough, see [Create a Smart Escrow](../tutorials/create-a-smart-escrow.md).
2. **Unit test the logic.** Use `xrpl-stdlib-test-utils` to simulate the transaction, escrow, and ledger entries your smart function reads, and test both the success and rejection paths.
3. **Build a release binary.** Compile to the `wasm32v1-none` target with a release profile optimized for size. Each byte of bytecode increases the EscrowCreate transaction cost and the escrow's reserve requirement, so smaller binaries are cheaper to deploy. The WASM engine also charges gas to compile the code each time it runs, so smaller binaries use less gas, too.
4. **Test on a network.** Create escrows with your smart function on the WASM Devnet or a local server, and finish them with EscrowFinish transactions. Check the `GasUsed` and `VMReturnCode` fields in the transaction metadata.
5. **Choose a gas allowance.** Use the `GasUsed` values from your tests, including the most expensive code paths, to choose a `Gas` value for EscrowFinish transactions. You pay for the full allowance, so leave a reasonable margin without setting it much higher than necessary.
6. **Deploy.** Send an EscrowCreate transaction with the hex-encoded binary in the `Bytecode` field, along with a `CancelAfter` time and any other release conditions.


## Best practices

### Keep smart functions small and simple

Bytecode size directly affects the cost of creating a smart escrow and the gas used to compile the code on every run, and every instruction that runs costs gas. To keep costs down:

- Enable size optimizations, link-time optimization, and symbol stripping in your release build.
- Avoid formatting strings or including large constant tables.
- Don't include code paths that your smart function doesn't need.

### Minimize host function calls

Host function calls are the most expensive operations a smart function can perform. Loading a ledger entry, in particular, costs much more gas than reading a field from it.

- Load each ledger entry once and reuse the result, instead of loading it again every time you need a field.
- Calculate ledger entry IDs once and store them in local variables.
- If you need to check a ledger entry's existence, the result of loading it is enough; you don't have to read any fields.
- A smart function can hold at most 256 loaded ledger entries at a time.

### Use fixed-size buffers

Smart functions have no garbage collector, and the Rust library is designed to work without heap allocation. Use fixed-size arrays on the stack for buffers, and reuse them where possible.

### Handle every error

Host function calls can fail. For example, a ledger entry might not exist, or a field might be missing. Check every result and decide explicitly whether to reject the transaction. If a smart function panics or traps, the transaction fails with `tecFAILED_PROCESSING` instead of `tecBYTECODE_REJECTED`, and any changes to the `Data` field are discarded.

### Only rely on ledger-derived values

Every server must reach the same result, so smart functions can't access clocks, randomness, or external data. For time-based logic, use the parent ledger close time or ledger index from the host functions. For external data, such as prices, read it from ledger entries such as [price oracles](https://xrpl.org/docs/concepts/decentralized-storage/price-oracles).

### Design your `Data` format carefully

The `Data` field is the only way for a smart escrow to keep state between runs, and it's limited to 1 KB.

- Use a compact binary encoding that you control.
- Consider including a version number, since the smart function can't be updated after the escrow is created.
- Don't store the opaque 12-byte float format from the float host functions. Store a mantissa and exponent as integers instead, and convert them back when you need them.
- Remember that changes to `Data` are saved when the smart function _rejects_ a transaction, but discarded if it fails with an error.

### Plan for failure

A smart escrow's code can't be changed or fixed after creation. Before deploying a smart escrow with significant funds:

- Set a `CancelAfter` time that gives enough time to finish the escrow under normal conditions, but not so much that the funds stay locked for too long if something goes wrong.
- Test every path that can release funds, including paths where an attacker controls the transaction fields or creates ledger entries the smart function reads.
- Remember that anyone can send an EscrowFinish transaction. If only certain accounts should be able to release funds, your smart function must check the sender.


## Debugging

The following tools can help you find out why a smart function doesn't behave as expected:

- **Transaction metadata:** The `VMReturnCode` field shows the value your smart function returned, and the `GasUsed` field shows how much gas it used.
- **Result codes:** `tecBYTECODE_REJECTED` means your function returned `0` or a negative value; `tecOUT_OF_GAS` means it needed more gas than the transaction allowed; `tecFAILED_PROCESSING` means it trapped or couldn't be instantiated.
- **Trace host functions:** The `trace` family of host functions write messages to the server's debug log. Traces only appear on a server you run yourself with trace logging enabled, and each trace call costs gas, so remove them from production builds.
- **Simulation:** The [simulate method](../references/simulate.md) can run EscrowCreate and EscrowFinish transactions with smart functions, so you can check the result and gas usage before submitting. Servers charge a higher load cost for these requests, so you may hit rate limits sooner on public servers.


## Sample code

The [xrpl-wasm-stdlib repository](https://github.com/ripple/xrpl-wasm-stdlib/tree/main/examples/smart-escrows) contains the following smart escrow examples in Rust:

| Example | Release Condition |
|:--------|:------------------|
| [hello_world](https://github.com/ripple/xrpl-wasm-stdlib/tree/main/examples/smart-escrows/hello_world) | Always releases. Demonstrates the basic structure of a smart escrow and trace logging. |
| [notary](https://github.com/ripple/xrpl-wasm-stdlib/tree/main/examples/smart-escrows/notary) | Releases only if a specific notary account sends the EscrowFinish transaction. |
| [kyc](https://github.com/ripple/xrpl-wasm-stdlib/tree/main/examples/smart-escrows/kyc) | Releases only if the destination holds a specific credential. |
| [oracle](https://github.com/ripple/xrpl-wasm-stdlib/tree/main/examples/smart-escrows/oracle) | Releases only if a price oracle reports a price above a threshold. |
| [nft_owner](https://github.com/ripple/xrpl-wasm-stdlib/tree/main/examples/smart-escrows/nft_owner) | Releases only if the destination owns a specific NFT. |
| [ledger_sqn](https://github.com/ripple/xrpl-wasm-stdlib/tree/main/examples/smart-escrows/ledger_sqn) | Releases only after the ledger index reaches a specific value. |
| [freelancer_escrow](https://github.com/ripple/xrpl-wasm-stdlib/tree/main/examples/smart-escrows/freelancer_escrow) | Releases after multiple parties approve, tracking approvals in the `Data` field. |
| [atomic_swap](https://github.com/ripple/xrpl-wasm-stdlib/tree/main/examples/smart-escrows/atomic_swap) | Two escrows that each release only if the other escrow is in the expected state. |


## See Also

- **Concepts:**
    - [Programmability](./programmability.md)
    - [Escrow](./escrow.md)
    - [Fee Voting](./fee-voting.md)
- **Tutorials:**
    - [Create a Smart Escrow](../tutorials/create-a-smart-escrow.md)
- **References:**
    - [EscrowCreate transaction][]
    - [EscrowFinish transaction][]
    - [Escrow entry][]
- **External:**
    - [XRPL WebAssembly Standard Library Documentation](https://ripple.github.io/xrpl-wasm-stdlib/xrpl_common_stdlib/guide/index.html)
    - [XLS-102: WASM VM](https://xls.xrpl.org/xls/XLS-0102-wasm-vm.html)

{% raw-partial file="/docs/_snippets/common-links.md" /%}

<!-- TODO: remove when migrating back to xrpl.org -->
[Escrow entry]: ../references/escrow-entry.md
[EscrowCreate transaction]: ../references/escrowcreate.md
[EscrowFinish transaction]: ../references/escrowfinish.md
