# Smart Escrows

A _smart escrow_ is an [escrow](https://xrpl.org/docs/concepts/payment-types/escrow) with a custom release condition that you write yourself. In addition to the time-based and crypto-condition release conditions that any escrow can have, a smart escrow contains a _smart function_: compiled WebAssembly (WASM) code that decides whether the escrow can finish.

The [SmartEscrow amendment][] adds smart escrows to the XRP Ledger. It's the first feature built on the XRP Ledger's [programmability](./programmability.md) layer.

## How smart escrows work

A smart escrow stores its smart function in the `Bytecode` field of its `Escrow` entry. The smart function must export a function named `escrow_finish` that takes no parameters and returns a 32-bit signed integer. Whenever someone sends an [EscrowFinish transaction][] for the escrow, every server in the network runs this function:

- If the function returns a **positive value**, the escrow finishes and delivers the funds to the recipient, as long as all other release conditions are also met.
- If the function returns **`0` or a negative value**, the transaction fails with `tecBYTECODE_REJECTED` and the escrow stays in the ledger. You can try again later with a new EscrowFinish transaction.

A smart escrow can also have a finish-after time (`FinishAfter`), a crypto-condition (`Condition`), or both. If it has more than one release condition, _all_ of them must be met for the escrow to finish. For example, a smart escrow with a crypto-condition can only finish if the transaction provides the correct fulfillment _and_ the smart function returns success. The smart function only runs after the escrow's time and crypto-condition checks pass.

## Use cases

Smart functions can read data from the EscrowFinish transaction, the escrow itself, and other ledger entries, so you can base the release on things like:

- **Who finishes the escrow:** Only a specific notary account can release the funds. For an example, see [Create a Smart Escrow](../tutorials/create-a-smart-escrow.md).
- **Credentials:** The recipient must hold a specific [credential][credentials], such as a KYC attestation.
- **Oracle data:** The price reported by a [price oracle](https://xrpl.org/docs/concepts/decentralized-storage/price-oracles) must reach a target value.
- **NFT ownership:** The recipient must own a specific NFT.
- **Other escrows:** Another escrow must exist or be in a particular state, which you can use to build trustless swaps between two escrows.
- **Approvals over time:** Multiple parties must each send an EscrowFinish transaction to approve the release, with the smart function tracking approvals in its `Data` field.

For details on what smart functions can and can't do, see [Programmability](./programmability.md).

## Escrow data

A smart escrow can have a `Data` field that holds up to 1 KB of arbitrary data. You can set the initial value of the `Data` field when you create the escrow. After that, only the escrow's smart function can change it. No transaction can modify it directly.

Each time the smart function runs, it can read the `Data` field and write a new value. If the smart function rejects the EscrowFinish transaction by returning `0` or a negative value, the new value is still saved. This lets a smart escrow track state across multiple EscrowFinish attempts, such as recording approvals until enough parties have approved. If the smart function fails for another reason, such as running out of gas, any changes to the `Data` field are discarded.

## Gas

Running a smart function uses computing resources, measured in units of _gas_. When you finish a smart escrow, your EscrowFinish transaction must include a `Gas` field specifying the maximum amount of gas that the smart function can use. You pay for the full amount as part of the [transaction cost][], even if the smart function uses less. If the smart function runs out of gas before it finishes, the transaction fails with `tecOUT_OF_GAS`.

After the smart function runs, the transaction metadata includes a `GasUsed` field, which you can use to choose a `Gas` value for future transactions. For more information, see [Gas Costs](./programmability.md#gas-costs).

## Required expiration

Every smart escrow must have an expiration time (`CancelAfter` field). If the smart function never returns success, whether intentionally or because of a bug, the escrow eventually expires and the funds can be returned to the sender with an [EscrowCancel transaction][]. Canceling a smart escrow doesn't run its smart function.

## Immutability

A smart escrow's smart function can't be changed after the escrow is created. You also can't add a smart function to an existing escrow. Test your smart function thoroughly before you create an escrow with it; for guidance, see [Smart Function Development](./smart-function-development.md).

## Smart escrow lifecycle

1. The sender creates a smart escrow with an [EscrowCreate transaction][] that includes:

    - The compiled smart function, in the `Bytecode` field.
    - An expiration time, in the `CancelAfter` field.
    - Optionally, initial data for the smart function, in the `Data` field.
    - Optionally, a finish-after time or crypto-condition.

    The server checks that the smart function is valid WASM that meets the [smart function requirements](./smart-function-development.md#smart-function-requirements). If it isn't, the transaction fails with `temINVALID_BYTECODE`.

2. Anyone can send an [EscrowFinish transaction][] with a `Gas` field to try to finish the escrow. The smart function runs, and:

    - If it returns a positive value and all other release conditions are met, the escrow is deleted and the funds are delivered to the recipient.
    - If it returns `0` or a negative value, the escrow stays in the ledger and any changes to its `Data` field are saved.

3. If no EscrowFinish transaction succeeds before the expiration time, the escrow expires. Anyone can then send an [EscrowCancel transaction][] to delete it and return the funds to the sender.

## Costs

Smart escrows have higher costs than other escrows:

- **Creating a smart escrow:** The EscrowCreate transaction cost is 10 times the reference transaction cost, plus 5 drops of XRP per byte of bytecode.
- **Reserve:** While the escrow is in the ledger, it counts as one item toward the sender's [owner reserve][reserves] for every 500 bytes of bytecode, rounded up.
- **Finishing a smart escrow:** The EscrowFinish transaction cost increases by the cost of the full gas allowance, at the network's current gas price. With the default gas price, each unit of gas costs 1 drop of XRP. You pay this cost every time you try to finish the escrow, including when the smart function rejects the transaction.

For the exact formulas, see [Updated Transactions](../references/updated-transactions.md).

## Limitations

- A smart function can only read ledger data. It can't send transactions or change ledger entries other than its own escrow's `Data` field.
- The size of a smart function is limited by the network's bytecode size limit, which is 100 KB by default.
- A single EscrowFinish transaction can only allow up to the network's gas limit, which is 1 million gas by default.
- Validators can temporarily disable creating and finishing smart escrows through [fee voting](./fee-voting.md). Canceling expired smart escrows is never disabled.

For the complete list of limits, see [Programmability](./programmability.md#limits).

## See Also

- **Concepts:**
    - [Escrow](https://xrpl.org/docs/concepts/payment-types/escrow)
    - [Programmability](./programmability.md)
    - [Smart Function Development](./smart-function-development.md)
- **Tutorials:**
    - [Create a Smart Escrow](../tutorials/create-a-smart-escrow.md)
- **References:**
    - [Updated Ledger Entries](../references/updated-ledger-entries.md)
    - [Updated Transactions](../references/updated-transactions.md)
    - [Transaction Results](../references/transaction-results.md)

{% raw-partial file="/docs/_snippets/common-links.md" /%}

<!-- TODO: remove when migrating back to xrpl.org -->
[SmartEscrow amendment]: https://xls.xrpl.org/xls/XLS-0100-smart-escrows.html
[EscrowCreate transaction]: ../references/updated-transactions.md#escrowcreate
[EscrowFinish transaction]: ../references/updated-transactions.md#escrowfinish
[EscrowCancel transaction]: https://xrpl.org/docs/references/protocol/transactions/types/escrowcancel
