# Create a Smart Escrow

This tutorial shows you how to create a [smart escrow](../concepts/smart-escrows.md) whose funds only a designated notary account can release. You build a smart function in Rust, attach it to an escrow on the WASM Devnet, and then finish the escrow with EscrowFinish transactions: first from an account that isn't the notary, which the smart function rejects, and then from the notary, which succeeds.

<!-- {% amendment-disclaimer name="SmartEscrow" /%} -->


## Goals

By the end of this tutorial, you will be able to:

- Write and compile a smart function for a smart escrow.
- Create a smart escrow with the `Bytecode` and `Data` fields.
- Finish a smart escrow with a gas allowance.
- Read the `GasUsed` and `VMReturnCode` fields from the transaction metadata.


## Prerequisites

To complete this tutorial, you should:

- Have a basic understanding of the XRP Ledger and [escrows](https://xrpl.org/docs/concepts/payment-types/escrow).
- Have [Rust](https://rust-lang.org/tools/install/) installed, with the `wasm32v1-none` target. After installing Rust, add the target with:

    ```sh
    rustup target add wasm32v1-none
    ```

- Have [Node.js](https://nodejs.org/) installed. This page uses the smart escrow version of the [xrpl.js library](https://www.npmjs.com/package/xrpl), `5.4.0-smartescrow.0`.


## Source Code

You can find the complete source code for this tutorial's examples in the [code samples section of this website's repository](https://github.com/ripple/opensource.ripple.com/tree/main/_code-samples/smart-escrows/). The samples are organized as follows:

- `notary/`: The Rust smart function.
- `js/`: The JavaScript script that creates and finishes the smart escrow.


## Steps

### 1. Install dependencies

{% tabs %}
{% tab label="JavaScript" %}
From the `js` folder of the code samples, use `npm` to install dependencies:

```bash
npm install
```
{% /tab %}
{% /tabs %}

Cargo downloads the Rust dependencies when you build the smart function in the next step.


### 2. Build the smart function

The smart function compares the account that sent the EscrowFinish transaction to a notary account. Instead of hard-coding the notary's address, it reads the notary's 20-byte AccountID from the escrow's `Data` field. This way, you can reuse the same compiled smart function for escrows with different notaries.

The smart function uses the following crates from the [XRPL WebAssembly Standard Library](https://ripple.github.io/xrpl-wasm-stdlib/xrpl_common_stdlib/guide/index.html):

- `xrpl-escrow-stdlib`: Provides the `EscrowFinishContext` and `FinishResult` types, and access to the escrow's fields.
- `xrpl-common-stdlib`: Provides the `#[smart_escrow]` macro, access to the transaction's fields, and the `AccountID` type.

{% tabs %}
{% tab label="Rust" %}
{% code-snippet file="/_code-samples/smart-escrows/notary/src/lib.rs" language="rust" /%}
{% /tab %}
{% /tabs %}

The `#[smart_escrow]` macro generates the `escrow_finish` function that the XRP Ledger calls. The function returns `FinishResult::succeed()` (`1`) to release the funds, or `FinishResult::reject()` (`0`) to keep them locked. If the `Data` field isn't exactly 20 bytes long, it returns `-100`. If a host function call fails, such as reading a `Data` field that doesn't exist, it returns that host function's error code, which is between `-1` and `-20`. These distinct values let you tell the rejection reasons apart in the transaction metadata.

{% tabs %}
{% tab label="Rust" %}
From the `notary` folder, build the smart function:

```sh
cargo build --target wasm32v1-none --release
```

Cargo saves the compiled smart function to `target/wasm32v1-none/release/notary.wasm`.
{% /tab %}
{% /tabs %}

The `Cargo.toml` file sets the release profile to optimize for size, which keeps the binary at about 2 KB. Smaller smart functions cost less to deploy.


### 3. Set up client and accounts

To get started, load the compiled smart function, connect to the WASM Devnet, and fund three accounts: the escrow owner, the destination, and the notary. This example imports:

{% tabs %}
{% tab label="JavaScript" %}
- `xrpl`: Used for XRPL client connection, transaction submission, and wallet handling.
- `fs`: Used to read the compiled smart function.

{% code-snippet file="/_code-samples/smart-escrows/js/createSmartEscrow.js" language="js" before="// Prepare EscrowCreate transaction" /%}
{% /tab %}
{% /tabs %}

The script converts the smart function to hexadecimal so it can be used in the `Bytecode` field. The WASM Devnet has its own faucet, so the script passes the faucet's host name and path to `fundWallet()`. That faucet handles one request at a time, so the script funds the wallets in sequence.


### 4. Prepare the EscrowCreate transaction

Create the [EscrowCreate transaction][] object with the following smart escrow fields:

- `Bytecode`: The compiled smart function, as hexadecimal.
- `Data`: The notary's AccountID, as hexadecimal. The smart function reads this value when the escrow is finished.
- `CancelAfter`: The time when the escrow expires. Smart escrows must have an expiration time, so that the owner can get the funds back if the smart function never returns success.

{% tabs %}
{% tab label="JavaScript" %}
{% code-snippet file="/_code-samples/smart-escrows/js/createSmartEscrow.js" language="js" from="// Prepare EscrowCreate transaction" before="// Submit, sign, and wait" /%}
{% /tab %}
{% /tabs %}


### 5. Submit the EscrowCreate transaction

Sign and submit the transaction, then save the transaction's `Sequence` number. You need it to identify the escrow when you finish it.

{% tabs %}
{% tab label="JavaScript" %}
{% code-snippet file="/_code-samples/smart-escrows/js/createSmartEscrow.js" language="js" from="// Submit, sign, and wait" before="// Prepare EscrowFinish transaction from a non-notary account" /%}
{% /tab %}
{% /tabs %}

An EscrowCreate transaction with a smart function has a higher [transaction cost][] than usual: ten times the base fee, plus five drops of XRP per byte of bytecode. For a 1,900-byte smart function with the default base fee, that's at least 100 + 9,500 = 9,600 drops. The script prints a slightly higher cost, because xrpl.js adds a small safety margin to the base fee when it autofills the `Fee` field. The escrow also counts as one item toward the owner's [reserve requirement][reserves] for every 500 bytes of bytecode.


### 6. Finish the escrow from a non-notary account

Send an [EscrowFinish transaction][] from the destination account, which isn't the notary. Because the escrow has a smart function, the transaction must include a `Gas` field with the maximum amount of gas the smart function can use. The transaction cost includes the full gas allowance, even if the smart function uses less. With the default gas price, each unit of gas costs one drop of XRP, so a `Gas` value of 30,000 adds 30,001 drops to the transaction cost.

{% tabs %}
{% tab label="JavaScript" %}
{% code-snippet file="/_code-samples/smart-escrows/js/createSmartEscrow.js" language="js" from="// Prepare EscrowFinish transaction from a non-notary account" before="// Prepare EscrowFinish transaction from the notary" /%}
{% /tab %}
{% /tabs %}

The smart function returns `0`, so the transaction fails with `tecBYTECODE_REJECTED` and the escrow stays in the ledger. The transaction metadata includes these fields:

- `VMReturnCode`: The value the smart function returned, in this case `0`.
- `GasUsed`: The amount of gas the smart function used, about 20,000.

The script uses a gas allowance of 30,000, which leaves a margin over the gas actually used. If the allowance is too low, the transaction fails with `tecOUT_OF_GAS` instead, and you still pay for the full allowance.


### 7. Finish the escrow from the notary account

Send the same EscrowFinish transaction from the notary account.

{% tabs %}
{% tab label="JavaScript" %}
{% code-snippet file="/_code-samples/smart-escrows/js/createSmartEscrow.js" language="js" from="// Prepare EscrowFinish transaction from the notary" /%}
{% /tab %}
{% /tabs %}

This time, the smart function returns `1`, so the transaction succeeds, the ledger deletes the escrow, and the destination receives the 10 XRP. The script then prints the destination's balance.


## See Also

**Concepts**:
  - [Smart Escrows](../concepts/smart-escrows.md)
  - [Programmability](../concepts/programmability.md)
  - [Smart Function Development](../concepts/smart-function-development.md)

**References**:
  - [EscrowCreate transaction][]
  - [EscrowFinish transaction][]
  - [Escrow entry][]
  - [Transaction Results](../references/transaction-results.md)

**External**:
  - [XRPL WebAssembly Standard Library Documentation](https://ripple.github.io/xrpl-wasm-stdlib/xrpl_common_stdlib/guide/index.html)
  - [Smart escrow examples in the xrpl-wasm-stdlib repository](https://github.com/ripple/xrpl-wasm-stdlib/tree/main/examples/smart-escrows)

{% raw-partial file="/docs/_snippets/common-links.md" /%}
