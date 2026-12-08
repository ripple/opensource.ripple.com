---
seo:
    description: Transaction result codes added or changed by the SmartEscrow amendment.
labels:
  - Escrow
  - Transaction Sending
---
# Transaction Results
<!-- {% source-link path="src/libxrpl/protocol/TER.cpp" /%} -->
[[Source]](https://github.com/XRPLF/rippled/blob/ripple/smart-escrow/src/libxrpl/protocol/TER.cpp "Source")

The SmartEscrow amendment adds the following [transaction result codes][] and changes the meaning of one existing code. For the complete list of result codes, see [Transaction Results](https://xrpl.org/docs/references/protocol/transactions/transaction-results).

<!-- {% amendment-disclaimer name="SmartEscrow" /%} -->

## tec Codes

These codes indicate that the transaction failed, but it was applied to a ledger to destroy the transaction cost. Even though the transaction failed, the sender pays the full transaction cost, including the full gas allowance.

| Code                   | Value | Description |
|:-----------------------|:------|:------------|
| `tecBYTECODE_REJECTED` | 202   | The escrow's smart function returned `0` or a negative value, so the escrow didn't finish. The `VMReturnCode` field of the transaction metadata contains the value the smart function returned. Changes the smart function made to the escrow's `Data` field are saved. |
| `tecFAILED_PROCESSING` | 105   | _(Updated)_ This existing code is also used when an escrow's smart function encounters an error while running. For example, the code trapped (such as from a Rust panic or an out-of-bounds memory access), called a host function without exporting its memory, or couldn't be instantiated. Changes to the escrow's `Data` field are discarded. |
| `tecOUT_OF_GAS`        | 201   | The escrow's smart function used all of the gas allowed by the transaction's `Gas` field before it finished running. Changes to the escrow's `Data` field are discarded. |

## tef Codes

These codes indicate that the transaction failed and was not applied to a ledger, but could have succeeded in a different ledger state. The sender doesn't pay a transaction cost.

| Code                       | Description |
|:---------------------------|:------------|
| `tefBYTECODE_NOT_INCLUDED` | The escrow has a smart function, but the EscrowFinish transaction didn't include a `Gas` field. |
| `tefNO_BYTECODE`           | The EscrowFinish transaction included a `Gas` field, but the escrow doesn't have a smart function. |

## tem Codes

These codes indicate that the transaction was malformed and can't succeed. The sender doesn't pay a transaction cost.

| Code                  | Description |
|:----------------------|:------------|
| `temINVALID_BYTECODE` | The `Bytecode` field of an EscrowCreate transaction isn't a valid smart function. For example, the WASM module couldn't be compiled, imports something other than the XRP Ledger's host functions, doesn't export an `escrow_finish` function with the correct signature, or exceeds the WASM engine's memory or table limits. |
| `temTEMP_DISABLED`    | The transaction needs a feature that [fee voting](../concepts/fee-voting.md) has temporarily disabled. An EscrowCreate transaction with a `Bytecode` field returns this code if the network's `BytecodeSizeLimit` or `GasLimit` is `0`. An EscrowFinish transaction with a `Gas` field returns this code if the network's `GasLimit` is `0`. |

## See Also

- [EscrowCreate transaction](./escrowcreate.md#error-cases)
- [EscrowFinish transaction](./escrowfinish.md#error-cases)
- [Smart Function Development](../concepts/smart-function-development.md)

{% raw-partial file="/docs/_snippets/common-links.md" /%}
