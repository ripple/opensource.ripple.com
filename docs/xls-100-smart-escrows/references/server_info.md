---
seo:
    description: Get a human-readable summary of the server's status, including smart escrow limits.
labels:
  - Core Server
---
# server_info
<!-- {% source-link path="src/xrpld/app/misc/NetworkOPs.cpp" /%} -->
[[Source]](https://github.com/XRPLF/rippled/blob/ripple/smart-escrow/src/xrpld/app/misc/NetworkOPs.cpp "Source")

The `server_info` command asks the server for a human-readable version of various information about the `rippled` server being queried. For the full reference, see [server_info method][].

<!-- {% amendment-disclaimer name="SmartEscrow" mode="updated" /%} -->

## Response Format

When the SmartEscrow amendment is enabled, the `validated_ledger` object (or `closed_ledger` object, if the server doesn't have a validated ledger) in the response includes the following additional fields:

| Field                 | Type   | Description |
|:----------------------|:-------|:------------|
| `bytecode_size_limit` | Number | The maximum size, in bytes, of a smart function's WASM code, as set by [fee voting](../concepts/fee-voting.md). |
| `gas_limit`           | Number | The maximum amount of gas that a single transaction can allow a smart function to use, as set by [fee voting](../concepts/fee-voting.md). |
| `gas_price`           | Number | The cost of gas, in millionths of a drop of XRP per 1 gas, as set by [fee voting](../concepts/fee-voting.md). |

These fields use the same values as the `BytecodeSizeLimit`, `GasLimit`, and `GasPrice` fields of the [FeeSettings entry](./feesettings.md) in that ledger. Unlike the `base_fee_xrp` and `reserve_*_xrp` fields, they aren't converted to XRP.

Example `validated_ledger` object:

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

## See Also

- [server_state method](./server_state.md)
- [Fee Voting](../concepts/fee-voting.md)
- [FeeSettings entry](./feesettings.md)

{% raw-partial file="/docs/_snippets/common-links.md" /%}
