# Updated Transactions

The [SmartEscrow amendment][] updates the following transactions to support [smart escrows](../concepts/smart-escrows.md).

<!-- {% amendment-disclaimer name="SmartEscrow" mode="updated" /%} -->

## EscrowCreate

### New Fields

| Field Name | JSON Type | [Internal Type][] | Required? | Description |
| :--------- | :-------- | :---------------- | :-------- | :---------- |
| `Bytecode` | String    | Blob              | No        | Compiled WebAssembly (WASM) code with a [smart function](../concepts/smart-escrows.md) that must return a positive value for the escrow to finish. The module must export a function named `escrow_finish` that takes no parameters and returns a 32-bit signed integer. The size can't exceed the `BytecodeSizeLimit` set by [fee voting](../concepts/fee-voting.md). If you include this field, you must also include `CancelAfter`. |
| `Data`     | String    | Blob              | No        | Arbitrary data that this escrow's smart function can read and overwrite. The maximum size is 1 KiB. You can only include this field if you also include `Bytecode`. |

A smart function is a new kind of release condition, alongside `FinishAfter` and `Condition`. An escrow must have at least one of `FinishAfter`, `Condition`, or `Bytecode`, and an escrow with `Bytecode` must also have a `CancelAfter` time. You can combine `Bytecode` with `FinishAfter`, `Condition`, or both. If an escrow has multiple release conditions, the escrow can only finish if _all_ of them are met.

### Example Smart Escrow JSON

```json
{
  "TransactionType": "EscrowCreate",
  "Account": "rsaKvWqK7PzmbSHHfXw7yH1Azy1CLxGJmr",
  "Destination": "rBeqBn5EAZp6UPc2qudpZTvmXQNYSSxP8T",
  "Amount": "10000000",
  "CancelAfter": 849992770,
  "Bytecode": "0061736D01000000010C0260037F7F7F...",
  "Data": "99AF738FC81917DC01DE99A693CB5EA337F7563D",
  "Fee": "9640",
  "Flags": 0,
  "Sequence": 2108383
}
```

### Transaction Cost and Reserve

If the transaction has a `Bytecode` field, it has a special transaction cost of ten times the base fee plus an additional five drops per byte. The exact formula is:

```text
(base_fee × 10) + (bytecode_size × 5)
```

- `base_fee` is the reference [transaction cost][], in drops of XRP.
- `bytecode_size` is the size of the `Bytecode` field, in bytes.

{% admonition type="info" name="Note" %}
The five drops per byte doesn't change even if fee voting changes the base fee.
{% /admonition %}

The resulting escrow also counts as one item toward the sender's [owner reserve][reserves] for every 500 bytes of bytecode, rounded up. For more information about escrow reserves, see [Reserve](./updated-ledger-entries.md#reserve).

### New Error Cases

| Error Code            | Description |
| :-------------------- | :---------- |
| `temBAD_EXPIRATION`   | The transaction includes `Bytecode` but not `CancelAfter`. |
| `temINVALID_BYTECODE` | The `Bytecode` field isn't a valid smart function. For example, the WASM module can't be compiled, imports something other than the XRP Ledger's host functions, doesn't export an `escrow_finish` function with the correct signature, or exceeds the WASM engine's memory or table limits. |
| `temMALFORMED`        | <li>The transaction specifies none of `FinishAfter`, `Condition`, or `Bytecode`.</li><li>The transaction includes `Data` but not `Bytecode`.</li><li>The `Data` field is larger than 1 KiB.</li><li>The `Bytecode` field is empty or larger than the network's current `BytecodeSizeLimit`, as set by [fee voting](../concepts/fee-voting.md).</li> |
| `temDISABLED`         | The transaction includes `Bytecode` or `Data`, but the SmartEscrow amendment isn't enabled. |
| `telFAILED_PROCESSING` | The server's WASM engine failed unexpectedly while checking the `Bytecode` field. This indicates a problem with the server, not the transaction. |
| `temTEMP_DISABLED`    | Creating smart escrows is temporarily disabled because [fee voting](../concepts/fee-voting.md) set the `BytecodeSizeLimit` or `GasLimit` to `0`. |

For more information about these result codes, see [Transaction Results](./transaction-results.md).

## EscrowFinish

### New Fields

| Field Name | JSON Type | [Internal Type][] | Required? | Description |
| :--------- | :-------- | :---------------- | :-------- | :---------- |
| `Gas`      | Number    | UInt32            | No        | The maximum amount of gas that this transaction can use to execute the escrow's smart function. Required if the escrow has a `Bytecode` field; must be omitted otherwise. Must be greater than `0` and no more than the network's `GasLimit`, as set by [fee voting](../concepts/fee-voting.md). The transaction cost increases in proportion to this value. For more information, see [Transaction Cost](#transaction-cost) on this page. |

If the escrow has a `Bytecode` field, its smart function must return a positive value for the escrow to finish. The smart function runs after the time, crypto-condition, destination, and deposit authorization checks pass. For token escrows, some checks on delivering the tokens happen after the smart function runs.

- If the smart function returns `0` or a negative value, the transaction fails with `tecBYTECODE_REJECTED` without moving funds, but any changes the smart function made to the escrow's `Data` field are saved.
- If the smart function runs out of gas or encounters an error, the transaction fails and changes to the `Data` field are discarded.

### Example Smart Escrow JSON

```json
{
  "TransactionType": "EscrowFinish",
  "Account": "rErcZvFXqvoqTbGHzcLdEDMpT14mWSN57y",
  "Owner": "rsaKvWqK7PzmbSHHfXw7yH1Azy1CLxGJmr",
  "OfferSequence": 2108383,
  "Gas": 30000,
  "Fee": "30013",
  "Flags": 0,
  "Sequence": 2108385
}
```

### Transaction Cost

If the transaction has a `Gas` field, the transaction cost also includes the full gas allowance converted to XRP at the network's current `GasPrice` setting, rounded down to a whole number of drops, plus one drop:

```text
floor(Gas × GasPrice ÷ 1,000,000) + 1
```

- `Gas` is the value of the transaction's `Gas` field.
- `GasPrice` is the network's current price per unit of gas, in millionths of a drop, as set by [fee voting](../concepts/fee-voting.md). The default is `1000000`, which means one unit of gas costs one drop of XRP.
- `floor` is the floor function, meaning to round down to the nearest integer.

You pay for the entire gas allowance, even if the smart function uses less gas than you specified. Unused gas isn't refunded, so set `Gas` close to the amount your smart function actually needs. For example, with the default settings, an EscrowFinish transaction with no fulfillment and a `Gas` value of `50000` costs at least 10 + 50,000 + 1 = 50,011 drops of XRP.

### New Metadata Fields

When the escrow to be finished has a smart function, the transaction's [metadata](https://xrpl.org/docs/references/protocol/transactions/metadata) can include the following fields:

| Field Name     | JSON Type | [Internal Type][] | Description |
| :------------- | :-------- | :---------------- | :---------- |
| `GasUsed`      | Number    | UInt32            | The amount of gas the smart function used. If the smart function ran out of gas, this is equal to the transaction's `Gas` value. Omitted if the transaction fails with `tecINTERNAL`. This field is informational only: the transaction cost is based on the `Gas` field, not the gas actually used. |
| `VMReturnCode` | Number    | Int32             | The value returned by the smart function. A positive value means the escrow can finish; `0` or a negative value means the smart function rejected the transaction. Omitted if the smart function didn't return a value, for example because it ran out of gas. |

You can use the `GasUsed` value from a test run to choose an appropriate `Gas` value for future transactions.

{% admonition type="info" name="Note" %}
On WASM Devnet, `GasUsed` can report a smaller value or `0` when the smart function runs out of gas.
{% /admonition %}

### New Error Cases

| Error Code                 | Description |
| :------------------------- | :---------- |
| `tecBYTECODE_REJECTED`     | The escrow's smart function returned `0` or a negative value. The `VMReturnCode` field of the transaction metadata contains the returned value. Changes the smart function made to the escrow's `Data` field are saved. |
| `tecFAILED_PROCESSING`     | The escrow's smart function encountered an error while running. For example, the code trapped (such as from a Rust panic or an out-of-bounds memory access), called a host function without exporting its memory, or couldn't be instantiated. Changes to the escrow's `Data` field are discarded. |
| `tecOUT_OF_GAS`            | The escrow's smart function used all of the gas specified in the `Gas` field before it finished running. Changes to the escrow's `Data` field are discarded. |
| `tefBYTECODE_NOT_INCLUDED` | The transaction didn't specify a `Gas` field, but the escrow has a smart function, which requires gas to run. |
| `tefNO_BYTECODE`           | The transaction specified a `Gas` field, but the escrow doesn't have a smart function. |
| `temDISABLED`              | The transaction includes `Gas`, but the SmartEscrow amendment isn't enabled. |
| `temBAD_LIMIT`             | The `Gas` field is `0` or larger than the network's current `GasLimit`, as set by [fee voting](../concepts/fee-voting.md). |
| `temTEMP_DISABLED`         | Running smart functions is temporarily disabled because [fee voting](../concepts/fee-voting.md) set the `GasLimit` to `0`. |

For more information about these result codes, see [Transaction Results](./transaction-results.md).

## SetFee

### New Fields

| Field Name          | JSON Type | [Internal Type][] | Required? | Description |
| :------------------ | :-------- | :---------------- | :-------- | :---------- |
| `BytecodeSizeLimit` | Number    | UInt32            | No        | The maximum size, in bytes, of a WebAssembly (WASM) smart function, such as the `Bytecode` field of a [smart escrow](../concepts/smart-escrows.md). Must be no more than `200000`. Required after the SmartEscrow amendment is enabled. |
| `GasLimit`          | Number    | UInt32            | No        | The maximum amount of gas that a single transaction can allow a [smart function](../concepts/programmability.md) to use. Must be no more than `2000000`. Required after the SmartEscrow amendment is enabled. |
| `GasPrice`          | Number    | UInt32            | No        | The cost of gas, in millionths of a drop of XRP per unit of gas. For example, a value of `1000000` (one million) means that one unit of gas costs one drop of XRP. Must be at least `1`. Required after the SmartEscrow amendment is enabled. |

After the SmartEscrow amendment is enabled, every SetFee pseudo-transaction must include these fields, even if only the base fee or reserves changed. Before the amendment, SetFee pseudo-transactions can't include them.

### New Error Cases

| Error Code     | Description |
| :------------- | :---------- |
| `temBAD_FEE`   | `BytecodeSizeLimit`, `GasLimit`, or `GasPrice` is out of range. |
| `temDISABLED`  | The pseudo-transaction includes `BytecodeSizeLimit`, `GasLimit`, or `GasPrice`, but the SmartEscrow amendment isn't enabled. |
| `temMALFORMED` | The SmartEscrow amendment is enabled and the pseudo-transaction is missing `BytecodeSizeLimit`, `GasLimit`, or `GasPrice`. |

{% raw-partial file="/docs/_snippets/common-links.md" /%}
