---
seo:
    description: Get a machine-readable summary of the server's status, including smart escrow limits.
labels:
  - Core Server
---
# server_state
<!-- {% source-link path="src/xrpld/app/misc/NetworkOPs.cpp" /%} -->
[[Source]](https://github.com/XRPLF/rippled/blob/ripple/smart-escrow/src/xrpld/app/misc/NetworkOPs.cpp "Source")

The `server_state` command asks the server for various machine-readable information about the `rippled` server's current state. For the full reference, see [server_state method](https://xrpl.org/docs/references/http-websocket-apis/public-api-methods/server-info-methods/server_state).

<!-- {% amendment-disclaimer name="SmartEscrow" mode="updated" /%} -->

## Response Format

When the SmartEscrow amendment is enabled, the `validated_ledger` object (or `closed_ledger` object, if the server doesn't have a validated ledger) in the response includes the following additional fields:

| Field                 | Type   | Description |
|:----------------------|:-------|:------------|
| `bytecode_size_limit` | Number | The maximum size, in bytes, of a smart function's WASM code, as set by [fee voting](../concepts/fee-voting.md). |
| `gas_limit`           | Number | The maximum amount of gas that a single transaction can allow a smart function to use, as set by [fee voting](../concepts/fee-voting.md). |
| `gas_price`           | Number | The cost of gas, in millionths of a drop of XRP per 1 gas, as set by [fee voting](../concepts/fee-voting.md). |

These fields use the same values as the `BytecodeSizeLimit`, `GasLimit`, and `GasPrice` fields of the [FeeSettings entry](./feesettings.md) in that ledger.

Example `validated_ledger` object:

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

## See Also

- [server_info method](./server_info.md)
- [Fee Voting](../concepts/fee-voting.md)
- [FeeSettings entry](./feesettings.md)

{% raw-partial file="/docs/_snippets/common-links.md" /%}
