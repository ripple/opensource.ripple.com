---
seo:
    description: An escrow, which holds funds to be released when certain conditions are met.
labels:
  - Escrow
---
# Escrow
[[Source]](https://github.com/XRPLF/rippled/blob/ripple/smart-escrow/include/xrpl/protocol/detail/ledger_entries.macro#L339-L357 "Source")

An `Escrow` ledger entry represents an [escrow](https://xrpl.org/docs/concepts/payment-types/escrow), which holds funds until specific conditions are met. You can create an escrow by sending an [EscrowCreate transaction][].

<!-- {% amendment-disclaimer name="TokenEscrow" mode="updated" /%} -->
<!-- {% amendment-disclaimer name="SmartEscrow" mode="updated" /%} -->

## Example {% $frontmatter.seo.title %} JSON

```json
{
    "Account": "rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn",
    "Amount": "10000",
    "CancelAfter": 545440232,
    "Condition": "A0258020A82A88B2DF843A54F58772E4A3861866ECDB4157645DD9AE528C1D3AEEDABAB6810120",
    "Destination": "ra5nK24KXen9AHvsdFTKHSANinZseWnPcX",
    "DestinationTag": 23480,
    "FinishAfter": 545354132,
    "Flags": 0,
    "LedgerEntryType": "Escrow",
    "OwnerNode": "0000000000000000",
    "DestinationNode": "0000000000000000",
    "PreviousTxnID": "C44F2EB84196B9AD820313DBEBA6316A15C9A2D35787579ED172B87A30131DA7",
    "PreviousTxnLgrSeq": 28991004,
    "SourceTag": 11747,
    "index": "DC5F3851D8A1AB622F957761E5963BC5BD439D5C24AC6AD7AC4523F0640244AC"
}
```

## {% $frontmatter.seo.title %} Fields

In addition to the [common fields](https://xrpl.org/docs/references/protocol/transactions/types/common-fields), {% code-page-name /%} entries have the following fields:

| Name                | JSON Type | [Internal Type][] | Required? | Description            |
|:--------------------|:----------|:------------------|:----------|:-----------------------|
| `Account`           | String    | AccountID         | Yes       | The address of the owner (sender) of this escrow. This is the account that provided the funds, and gets it back if the escrow is canceled. |
| `Amount`            | Object or String    | Amount            | Yes       | The amount to be delivered by the payment in escrow. The amount can be XRP, or with the TokenEscrow amendment, a fungible token. <!-- {% amendment-disclaimer name="TokenEscrow" mode="updated" /%} --> |
| `Bytecode`          | String    | Blob              | No        | Compiled WebAssembly (WASM) code with a [smart function](../concepts/escrow.md#smart-escrows) that must return a positive value for the escrow to finish. This field can't be changed after the escrow is created. An escrow with this field always has a `CancelAfter` field. <!-- {% amendment-disclaimer name="SmartEscrow" /%} --> |
| `CancelAfter`       | Number    | UInt32            | No        | The escrow can be canceled if and only if this field is present _and_ the time it specifies has passed. Specifically, this is specified as [seconds since the Ripple Epoch][] and it "has passed" if it's earlier than the close time of the previous validated ledger. |
| `Condition`         | String    | Blob              | No        | A [PREIMAGE-SHA-256 crypto-condition](https://tools.ietf.org/html/draft-thomas-crypto-conditions-02#section-8.1), as hexadecimal. If present, the [EscrowFinish transaction][] must contain a fulfillment that satisfies this condition. |
| `Data`              | String    | Blob              | No        | Arbitrary data, up to 1 KB, that this escrow's smart function can read and overwrite. The initial value comes from the [EscrowCreate transaction][]. After that, only the smart function can change it, when an [EscrowFinish transaction][] runs it. <!-- {% amendment-disclaimer name="SmartEscrow" /%} --> |
| `Destination`       | String    | AccountID         | Yes       | The destination address where the XRP is paid if the escrow is successful. |
| `DestinationNode`   | String    | UInt64            | No        | A hint indicating which page of the destination's owner directory links to this object, in case the directory consists of multiple pages. Omitted on escrows created before enabling the [fix1523 amendment][]. |
| `DestinationTag`    | Number    | UInt32            | No        | An arbitrary tag to further specify the destination for this escrow, such as a hosted recipient at the destination address. |
| `FinishAfter`       | Number    | UInt32            | No        | The time, in [seconds since the Ripple Epoch][], after which this escrow can be finished. Any [EscrowFinish transaction][] before this time fails. (Specifically, this is compared with the close time of the previous validated ledger.) |
| `OwnerNode`         | String    | UInt64            | Yes       | A hint indicating which page of the sender's owner directory links to this entry, in case the directory consists of multiple pages. |
| `PreviousTxnID`     | String    | UInt256           | Yes       | The identifying hash of the transaction that most recently modified this entry. |
| `PreviousTxnLgrSeq` | Number    | UInt32            | Yes       | The [index of the ledger][Ledger Index] that contains the transaction that most recently modified this entry. |
| `SourceTag`         | Number    | UInt32            | No        | An arbitrary tag to further specify the source for this escrow, such as a hosted recipient at the owner's address. |
| `TransferRate`      | Number    | UInt32            | No        | The transfer rate or fee to charge when users finish an escrow, locked at the creation of an escrow contract and used during settlement. Applicable to Trust Line Tokens and MPTs only. <!-- {% amendment-disclaimer name="TokenEscrow" /%} --> |
| `IssuerNode`        | Number    | UInt64            | No        | The ledger index of the issuer's directory node associated with the `Escrow`. Used when the issuer is neither the source nor destination account. <!-- {% amendment-disclaimer name="TokenEscrow" /%} --> |


## {% $frontmatter.seo.title %} Flags

There are no flags defined for {% code-page-name /%} entries.


## {% $frontmatter.seo.title %} Reserve

By default, {% code-page-name /%} entries count as one item towards the sender's owner reserve as long as the entry is in the ledger.

If the escrow has a `Bytecode` field, it instead counts as one item per 500 bytes of bytecode, rounded up. For example, an escrow with 1,200 bytes of bytecode counts as three items. <!-- {% amendment-disclaimer name="SmartEscrow" /%} -->

Finishing or canceling the escrow frees up the reserve.


## Escrow ID Format

The ID of an `Escrow` entry is the [SHA-512Half][] of the following values, concatenated in order:

* The Escrow space key (`0x0075`)
* The AccountID of the sender of the [EscrowCreate transaction][] that created the `Escrow` entry
* The Sequence number of the [EscrowCreate transaction][] that created the `Escrow` entry
    If the EscrowCreate transaction used a [Ticket](https://xrpl.org/docs/concepts/accounts/tickets), use the `TicketSequence` value instead.

## See Also

- **Concepts:**
  - [Escrow](../concepts/escrow.md)
- **Transactions:**
  - [EscrowCancel transaction][]
  - [EscrowCreate transaction][]
  - [EscrowFinish transaction][]

{% raw-partial file="/docs/_snippets/common-links.md" /%}

<!-- Remove when porting back to xrpl.org: -->
[EscrowCreate transaction]: ./escrowcreate.md
[EscrowFinish transaction]: ./escrowfinish.md
[EscrowCancel transaction]: https://xrpl.org/docs/references/protocol/transactions/types/escrowcancel
