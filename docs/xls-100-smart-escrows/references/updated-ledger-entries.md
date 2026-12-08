# Updated Ledger Entries

The [SmartEscrow amendment][] updates the following ledger entries.

## Escrow

[[Source]](https://github.com/XRPLF/rippled/blob/ripple/smart-escrow/include/xrpl/protocol/detail/ledger_entries.macro#L339-L357 "Source")

### New Fields

| Name       | JSON Type | [Internal Type][] | Required? | Description |
| :--------- | :-------- | :---------------- | :-------- | :---------- |
| `Bytecode` | String    | Blob              | No        | Compiled WebAssembly (WASM) code with a [smart function](../concepts/smart-escrows.md) that must return a positive value for the escrow to finish. This field can't be changed after the escrow is created. An escrow with this field always has a `CancelAfter` field. |
| `Data`     | String    | Blob              | No        | Arbitrary data, up to 1 KB, that this escrow's smart function can read and overwrite. The initial value comes from the [EscrowCreate transaction](./updated-transactions.md#escrowcreate). After that, only the smart function can change it, when an [EscrowFinish transaction](./updated-transactions.md#escrowfinish) runs it. Only present if the escrow has a `Bytecode` field. |

### Reserve

An escrow without a `Bytecode` field counts as one item toward the sender's [owner reserve][reserves], as before. An escrow with a `Bytecode` field counts as one item per 500 bytes of bytecode, rounded up. For example, an escrow with 1,200 bytes of bytecode counts as three items.

Finishing or canceling the escrow frees up the reserve.

### Example Smart Escrow JSON

```json
{
    "Account": "rsaKvWqK7PzmbSHHfXw7yH1Azy1CLxGJmr",
    "Amount": "10000000",
    "Bytecode": "0061736D01000000010C0260037F7F7F...",
    "CancelAfter": 849992770,
    "Data": "99AF738FC81917DC01DE99A693CB5EA337F7563D",
    "Destination": "rBeqBn5EAZp6UPc2qudpZTvmXQNYSSxP8T",
    "DestinationNode": "0",
    "Flags": 0,
    "LedgerEntryType": "Escrow",
    "OwnerNode": "0",
    "PreviousTxnID": "D30184461143292A38E9BC49BB62BF4812BEB38CFD82F46BC3F3F0F14761BF66",
    "PreviousTxnLgrSeq": 2108387,
    "Sequence": 2108383,
    "index": "06C2021E1DCA2CA9D000B5D0407754E079E1C49F9D23C11B42E81579C592D211"
}
```

## FeeSettings

[[Source]](https://github.com/XRPLF/rippled/blob/ripple/smart-escrow/include/xrpl/protocol/detail/ledger_entries.macro#L302-L319 "Source")

### New Fields

| Name                | JSON Type | [Internal Type][] | Required? | Description |
| :------------------ | :-------- | :---------------- | :-------- | :---------- |
| `BytecodeSizeLimit` | Number    | UInt32            | No        | The maximum size, in bytes, of a WASM smart function, such as the `Bytecode` field of a [smart escrow](../concepts/smart-escrows.md). Can be up to 200,000. A value of `0` means new smart escrows can't be created. |
| `GasLimit`          | Number    | UInt32            | No        | The maximum amount of gas that a single transaction can allow a [smart function](../concepts/programmability.md) to use. Gas is a measure of the computing resources (including CPU and memory) used by smart function code, as defined by the WASM engine. Can be up to 2,000,000. A value of `0` means smart functions can't be created or run. |
| `GasPrice`          | Number    | UInt32            | No        | The cost of gas, in millionths of a drop of XRP per 1 gas. For example, a value of `1000000` (1 million) means that 1 gas costs 1 drop of XRP. The minimum value is `1`. |

These fields are added when the SmartEscrow amendment becomes enabled, with the following default values. After that, [fee voting](../concepts/fee-voting.md) can change them.

| Field               | Default Value | Meaning |
| :------------------ | :------------ | :------ |
| `BytecodeSizeLimit` | `100000`      | 100 KB  |
| `GasLimit`          | `1000000`     | 1 million gas |
| `GasPrice`          | `1000000`     | 1 drop of XRP per gas |

### Example FeeSettings JSON

```json
{
    "BaseFeeDrops": "10",
    "BytecodeSizeLimit": 100000,
    "Flags": 0,
    "GasLimit": 1000000,
    "GasPrice": 1000000,
    "LedgerEntryType": "FeeSettings",
    "ReserveBaseDrops": "10000000",
    "ReserveIncrementDrops": "2000000",
    "index": "4BC50C9B0D8515D3EAAE1E74B29A95804346C491EE1A95BF25E4AAB854A6A651"
}
```

{% raw-partial file="/docs/_snippets/common-links.md" /%}

<!-- TODO: remove when migrating back to xrpl.org -->
[SmartEscrow amendment]: https://xls.xrpl.org/xls/XLS-0100-smart-escrows.html
