---
seo:
    description: Listen for updates about a particular subject, including smart escrow limits in the ledger and validations streams.
labels:
  - Core Server
---
# subscribe
<!-- {% source-link path="src/xrpld/app/misc/NetworkOPs.cpp" /%} -->
[[Source]](https://github.com/XRPLF/rippled/blob/ripple/smart-escrow/src/xrpld/app/misc/NetworkOPs.cpp "Source")

The `subscribe` method requests periodic notifications from the server when certain events happen. For the full reference, see [subscribe method](https://xrpl.org/docs/references/http-websocket-apis/public-api-methods/subscription-methods/subscribe).

<!-- {% amendment-disclaimer name="SmartEscrow" mode="updated" /%} -->

## Ledger Stream

When the SmartEscrow amendment is enabled, the response to a subscription request for the `ledger` stream, and each `ledgerClosed` message in that stream, include the following additional fields:

| Field                 | Type   | Description |
|:----------------------|:-------|:------------|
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

## Validations Stream

Messages in the `validations` stream can include the following additional fields. As with the other [fee voting](../concepts/fee-voting.md) fields in validation messages, a validator only includes these fields in its validations of flag ledgers, and only when its preferred value differs from the current setting.

| Field                 | Type   | Description |
|:----------------------|:-------|:------------|
| `bytecode_size_limit` | Number | _(May be omitted)_ The bytecode size limit, in bytes, that this validator wants to set. |
| `gas_limit`           | Number | _(May be omitted)_ The gas limit that this validator wants to set. |
| `gas_price`           | Number | _(May be omitted)_ The gas price, in millionths of a drop per 1 gas, that this validator wants to set. |

## See Also

- [Fee Voting](../concepts/fee-voting.md)
- [FeeSettings entry](./feesettings.md)
- [SetFee pseudo-transaction](./setfee.md)

{% raw-partial file="/docs/_snippets/common-links.md" /%}
