# Fee Voting

The [SmartEscrow amendment][] adds three settings to [fee voting](https://xrpl.org/docs/concepts/consensus-protocol/fee-voting), so that validators can control the cost and limits of running [smart functions](./programmability.md). The voting process itself doesn't change: validators vote on these settings alongside the reference transaction cost and reserves, and the network adopts the median of trusted validators' preferences.

<!-- {% amendment-disclaimer name="SmartEscrow" mode="updated" /%} -->

## New Voting Parameters

[Validator](https://xrpl.org/docs/infrastructure/configuration/server-modes/run-xrpld-as-a-validator) operators can set their preferred values for the following parameters in the `[voting]` stanza of the `xrpld.cfg` file:

| Parameter             | Description | Default Value |
| :-------------------- | :---------- | :------------ |
| `bytecode_size_limit` | The maximum size, in bytes, of a WebAssembly (WASM) smart function, such as the `Bytecode` field of a [smart escrow](./smart-escrows.md). | `100000` (100,000 bytes) |
| `gas_limit`           | The maximum amount of [gas](./programmability.md#gas-costs) that a single transaction can allow a smart function to use. | `1000000` (one million gas) |
| `gas_price`           | The cost of gas, in millionths of a drop of XRP per unit of gas. For example, a value of `1000000` (one million) means that one unit of gas costs one drop of XRP. | `1000000` (one drop per unit of gas) |

For example:

```ini
[voting]
reference_fee = 10
account_reserve = 1000000
owner_reserve = 200000
bytecode_size_limit = 100000
gas_limit = 1000000
gas_price = 1000000
```

When the SmartEscrow amendment becomes enabled, the network starts with the default values, regardless of validators' preferences. A new network that starts with the amendment already enabled uses the values from the `[voting]` stanza instead. After that, validators can change them through the normal voting process.

## Limits

Unlike the reference transaction cost and reserves, the smart function settings have fixed limits. These limits are part of the protocol, and only an amendment can change them:

| Parameter             | Minimum Value | Maximum Value |
| :-------------------- | :------------ | :------------ |
| `bytecode_size_limit` | `0`           | `200000` (200,000 bytes) |
| `gas_limit`           | `0`           | `2000000` (two million gas) |
| `gas_price`           | `1`           | `4294967295` |

If a validator's config file specifies a value outside these ranges, the validator ignores that value and votes for the default instead. The minimum `gas_price` of `1` means that gas can never be free.

## Disabling Smart Functions

Validators can temporarily disable smart functions without an amendment by voting to set one of these limits to `0`:

| Setting                     | Effect |
| :-------------------------- | :----- |
| `bytecode_size_limit` = `0` | No one can create new smart escrows. Anyone can still finish existing smart escrows. |
| `gas_limit` = `0`           | Smart functions are disabled entirely. No one can create new smart escrows or finish existing ones. |

In both cases, blocked transactions fail with `temTEMP_DISABLED`, and anyone can still cancel expired smart escrows with an [EscrowCancel transaction][]. Smart functions become available again when the network votes the limit back above `0`.

## Precautions

As with the other fee settings, setting the smart function limits too loosely could expose the network to denial-of-service attacks:

- The bytecode size limit protects the network from excessive _data storage_, alongside the reserve settings. Every server must store every smart function that's in the ledger.
- The gas limit and gas price protect the network from excessive use of _compute resources_ (primarily CPU, but also memory) to run smart functions. If the limit is too high or the price too low, malicious users can overload the network with smart functions that perform excessive or repetitive calculations or memory accesses.

## Where to Find the Current Settings

The current values of the smart function settings appear in:

- The `BytecodeSizeLimit`, `GasLimit`, and `GasPrice` fields of the [FeeSettings entry][].
- The `BytecodeSizeLimit`, `GasLimit`, and `GasPrice` fields of [SetFee pseudo-transactions][SetFee pseudo-transaction]. After the SmartEscrow amendment is enabled, every SetFee pseudo-transaction includes all three fields, even if only the transaction cost or reserves changed.
- The `bytecode_size_limit`, `gas_limit`, and `gas_price` fields of the [server_info](../references/updated-api-methods.md#server_info) and [server_state](../references/updated-api-methods.md#server_state) methods, and the [ledger stream](../references/updated-api-methods.md#ledger-stream).

Validators' votes on these settings appear in the [validations stream](../references/updated-api-methods.md#validations-stream).

## See Also

- **Concepts:**
    - [Fee Voting](https://xrpl.org/docs/concepts/consensus-protocol/fee-voting)
    - [Programmability](./programmability.md)
    - [Smart Escrows](./smart-escrows.md)
- **References:**
    - [Updated Ledger Entries](../references/updated-ledger-entries.md)
    - [Updated Transactions](../references/updated-transactions.md)
    - [Updated API Methods](../references/updated-api-methods.md)

{% raw-partial file="/docs/_snippets/common-links.md" /%}
