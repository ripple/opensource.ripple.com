# Transaction Results

The [SmartEscrow amendment][] adds the following [transaction result codes][] and changes the meaning of one existing code. For more information about all result codes, see [Transaction Results][transaction result codes].

<!-- {% amendment-disclaimer name="SmartEscrow" mode="updated" /%} -->

## tec Codes

These codes indicate that the transaction failed, but it was applied to a ledger to destroy the transaction cost. Even though the transaction failed, the sender pays the full transaction cost, including the full gas allowance.

| Code                   | Value | Description |
| :--------------------- | :---- | :---------- |
| `tecBYTECODE_REJECTED` | 202   | The escrow's smart function returned `0` or a negative value, so the escrow didn't finish. The `VMReturnCode` field of the transaction metadata contains the value the smart function returned. Changes the smart function made to the escrow's `Data` field are saved. |
| `tecFAILED_PROCESSING` | 105   | _(Updated)_ This existing code is also used when an escrow's smart function encounters an error while running. For example, the code trapped (such as from a Rust panic or an out-of-bounds memory access), called a host function without exporting its memory, or couldn't be instantiated. Changes to the escrow's `Data` field are discarded. |
| `tecOUT_OF_GAS`        | 201   | The escrow's smart function used all of the gas allowed by the transaction's `Gas` field before it finished running. Changes to the escrow's `Data` field are discarded. |

## tef Codes

These codes indicate that the transaction failed and wasn't applied to a ledger, but could have succeeded in a different ledger state. The sender doesn't pay a transaction cost.

| Code                       | Description |
| :------------------------- | :---------- |
| `tefBYTECODE_NOT_INCLUDED` | The EscrowFinish transaction didn't specify a `Gas` field, but the escrow has a smart function, which requires gas to run. |
| `tefNO_BYTECODE`           | The EscrowFinish transaction specified a `Gas` field, but the escrow doesn't have a smart function. |

## tel Codes

These codes indicate that the server couldn't process the transaction locally. The server doesn't apply or relay the transaction, and the sender doesn't pay a transaction cost.

| Code                   | Description |
| :--------------------- | :---------- |
| `telFAILED_PROCESSING` | _(Updated)_ This existing code is also used when the server's WASM engine fails unexpectedly while checking the `Bytecode` field of an EscrowCreate transaction. This indicates a problem with the server, not the transaction. |

## tem Codes

These codes indicate that the transaction was malformed and can't succeed. The sender doesn't pay a transaction cost.

| Code                  | Description |
| :-------------------- | :---------- |
| `temINVALID_BYTECODE` | The `Bytecode` field of an EscrowCreate transaction isn't a valid smart function. For example, the WASM module can't be compiled, imports something other than the XRP Ledger's host functions, doesn't export an `escrow_finish` function with the correct signature, or exceeds the WASM engine's memory or table limits. |
| `temTEMP_DISABLED`    | The transaction needs a feature that [fee voting](../concepts/fee-voting.md) has temporarily disabled. An EscrowCreate transaction with a `Bytecode` field returns this code if the network's `BytecodeSizeLimit` or `GasLimit` is `0`. An EscrowFinish transaction with a `Gas` field returns this code if the network's `GasLimit` is `0`. |

## See Also

- [EscrowCreate transaction][]
- [EscrowFinish transaction][]
- [Smart Function Development](../concepts/smart-function-development.md)

{% raw-partial file="/docs/_snippets/common-links.md" /%}
