# Updated API Methods

The [SmartEscrow amendment][] updates the following API methods.

## server_info

[[Source]](https://github.com/XRPLF/rippled/blob/ripple/smart-escrow/src/xrpld/app/misc/NetworkOPs.cpp "Source")

### New Response Fields

When the SmartEscrow amendment is enabled, the `validated_ledger` object (or `closed_ledger` object, if the server doesn't have a validated ledger) in the response includes the following fields:

| Field                 | Type   | Description |
| :-------------------- | :----- | :---------- |
| `bytecode_size_limit` | Number | The maximum size, in bytes, of a smart function's WASM code, as set by [fee voting](../concepts/fee-voting.md). |
| `gas_limit`           | Number | The maximum amount of gas that a single transaction can allow a smart function to use, as set by [fee voting](../concepts/fee-voting.md). |
| `gas_price`           | Number | The cost of gas, in millionths of a drop of XRP per 1 gas, as set by [fee voting](../concepts/fee-voting.md). |

These fields use the same values as the `BytecodeSizeLimit`, `GasLimit`, and `GasPrice` fields of the [FeeSettings entry](./updated-ledger-entries.md#feesettings) in that ledger. Unlike the `base_fee_xrp` and `reserve_*_xrp` fields, they aren't converted to XRP.

### Example validated_ledger Object

```json
"validated_ledger": {
  "age": 2,
  "base_fee_xrp": 0.00001,
  "bytecode_size_limit": 100000,
  "gas_limit": 1000000,
  "gas_price": 1000000,
  "hash": "7F16DFAD4F07938B3917AC4C414CAA662E43037454FD1A558A4FF318D60BBB76",
  "reserve_base_xrp": 10,
  "reserve_inc_xrp": 2,
  "seq": 2137380
}
```

## server_state

[[Source]](https://github.com/XRPLF/rippled/blob/ripple/smart-escrow/src/xrpld/app/misc/NetworkOPs.cpp "Source")

### New Response Fields

When the SmartEscrow amendment is enabled, the `validated_ledger` object (or `closed_ledger` object, if the server doesn't have a validated ledger) in the response includes the same `bytecode_size_limit`, `gas_limit`, and `gas_price` fields as `server_info`.

### Example validated_ledger Object

```json
"validated_ledger": {
  "base_fee": 10,
  "bytecode_size_limit": 100000,
  "close_time": 850079230,
  "gas_limit": 1000000,
  "gas_price": 1000000,
  "hash": "7F16DFAD4F07938B3917AC4C414CAA662E43037454FD1A558A4FF318D60BBB76",
  "reserve_base": 10000000,
  "reserve_inc": 2000000,
  "seq": 2137380
}
```

## simulate

[[Source]](https://github.com/XRPLF/rippled/blob/ripple/smart-escrow/src/xrpld/rpc/handlers/transaction/Simulate.cpp "Source")

### Smart Escrow Transactions

You can use the [simulate method](https://xrpl.org/docs/references/http-websocket-apis/public-api-methods/transaction-methods/simulate) to run the following transactions, which use the server's WASM engine:

- An [EscrowCreate transaction](./updated-transactions.md#escrowcreate) with a `Bytecode` field. The server checks the WASM module the same way it would for a real transaction, so you can confirm that your smart function is accepted before paying to submit it.
- An [EscrowFinish transaction](./updated-transactions.md#escrowfinish) with a `Gas` field. The server runs the escrow's smart function, and the simulated metadata includes the `GasUsed` and `VMReturnCode` fields, so you can check the result and choose a `Gas` value before submitting a real transaction.

### Load Cost

Running smart functions is expensive for the server, and a simulated transaction doesn't pay a transaction cost. For that reason, the server charges a higher [load cost](https://xrpl.org/docs/references/http-websocket-apis/api-conventions/rate-limiting) for these requests than for other `simulate` requests. The higher load cost applies to any `simulate` request for an EscrowCreate transaction with a `Bytecode` field or an EscrowFinish transaction with a `Gas` field, even if the request fails before the smart function runs. If you send many of these requests to a public server, you may be rate-limited sooner.

## subscribe

[[Source]](https://github.com/XRPLF/rippled/blob/ripple/smart-escrow/src/xrpld/app/misc/NetworkOPs.cpp "Source")

### Ledger Stream

When the SmartEscrow amendment is enabled, the response to a subscription request for the `ledger` stream, and each `ledgerClosed` message in that stream, include the following fields:

| Field                 | Type   | Description |
| :-------------------- | :----- | :---------- |
| `bytecode_size_limit` | Number | The maximum size, in bytes, of a smart function's WASM code, as of this ledger. |
| `gas_limit`           | Number | The maximum amount of gas that a single transaction can allow a smart function to use, as of this ledger. |
| `gas_price`           | Number | The cost of gas, in millionths of a drop of XRP per 1 gas, as of this ledger. |

Example `ledgerClosed` message:

```json
{
  "type": "ledgerClosed",
  "bytecode_size_limit": 100000,
  "fee_base": 10,
  "gas_limit": 1000000,
  "gas_price": 1000000,
  "ledger_hash": "20685275FEA46C9A786167147F3AADB3ADD1FDA2663514CAC097039846B3A86D",
  "ledger_index": 2137382,
  "ledger_time": 850079232,
  "network_id": 5001,
  "reserve_base": 10000000,
  "reserve_inc": 2000000,
  "txn_count": 0,
  "validated_ledgers": "3-2137382"
}
```

### Validations Stream

Messages in the `validations` stream can include the following fields. As with the other [fee voting](../concepts/fee-voting.md) fields in validation messages, a validator only includes these fields in its validations of flag ledgers, and only when its preferred value differs from the current setting.

| Field                 | Type   | Description |
| :-------------------- | :----- | :---------- |
| `bytecode_size_limit` | Number | _(May be omitted)_ The bytecode size limit, in bytes, that this validator wants to set. |
| `gas_limit`           | Number | _(May be omitted)_ The gas limit that this validator wants to set. |
| `gas_price`           | Number | _(May be omitted)_ The gas price, in millionths of a drop per 1 gas, that this validator wants to set. |

{% raw-partial file="/docs/_snippets/common-links.md" /%}

<!-- TODO: remove when migrating back to xrpl.org -->
[SmartEscrow amendment]: https://xls.xrpl.org/xls/XLS-0100-smart-escrows.html
