---
seo:
    description: Escrow holds funds until specified conditions are met, including custom conditions defined by smart functions.
labels:
  - Escrow
  - Programmability
---
# Escrow

Traditionally, an escrow is a contract between two parties to facilitate financial transactions. An impartial third party receives and holds funds, and only releases them to the intended recipient when conditions specified by the contract are met. This method ensures both parties meet their obligations.

The XRP Ledger takes escrow a step further, replacing the third party with an automated system built into the ledger. An escrow locks up XRP or fungible tokens, which can't be used or destroyed until conditions are met. With smart escrows, those conditions can include custom logic that you write yourself.

<!-- {% amendment-disclaimer name="SmartEscrow" mode="updated" /%} -->

## Types of escrow

The XRP Ledger supports the following types of escrow:

- **Time-based escrow:** Funds only become available after a certain amount of time passes.
- **Conditional escrow:** This escrow is created with a corresponding condition and fulfillment. The condition serves as a lock on the funds and won't release until the correct fulfillment key is provided.
- **Combination escrow:** This escrow combines the features of time-based and conditional escrow. The escrow is completely inaccessible until the specified time passes, after which the funds can be released by providing the correct fulfillment.
- **Smart escrow:** This escrow has a custom _smart function_ that decides whether the escrow can be released. A smart escrow can also have a finish-after time, a crypto-condition, or both. <!-- {% amendment-disclaimer name="SmartEscrow" /%} -->

If an escrow has more than one release condition, _all_ of them must be met for the escrow to finish. For example, a smart escrow with a crypto-condition can only finish if the transaction provides the correct fulfillment _and_ the smart function returns success.

## Smart escrows

A smart escrow stores compiled [WebAssembly (WASM)](./programmability.md) code in the `Bytecode` field of its `Escrow` entry. This code must export a function named `escrow_finish` that takes no parameters and returns a 32-bit signed integer. Whenever someone sends an [EscrowFinish transaction][] for the escrow, every server in the network runs this function:

- If the function returns a **positive value**, the escrow finishes and delivers the funds to the recipient, as long as all other release conditions are also met.
- If the function returns **`0` or a negative value**, the transaction fails with `tecBYTECODE_REJECTED` and the escrow stays in the ledger. You can try again later with a new EscrowFinish transaction.

Smart functions can read data from the EscrowFinish transaction, the escrow itself, and other ledger entries, so you can base the release on things like:

- **Who finishes the escrow:** Only a specific notary account can release the funds.
- **Credentials:** The recipient must hold a specific [credential][credentials], such as a KYC attestation.
- **Oracle data:** The price reported by a [price oracle](https://xrpl.org/docs/concepts/decentralized-storage/price-oracles) must reach a target value.
- **NFT ownership:** The recipient must own a specific NFT.
- **Other escrows:** Another escrow must exist or be in a particular state, which you can use to build trustless swaps between two escrows.
- **Approvals over time:** Multiple parties must each send an EscrowFinish transaction to approve the release, with the smart function tracking approvals in its `Data` field.

For details on what smart functions can and can't do, see [Programmability](./programmability.md).

### Escrow data

A smart escrow can have a `Data` field that holds up to 1 KB of arbitrary data. You can set the initial value of the `Data` field when you create the escrow. After that, only the escrow's smart function can change it. No transaction can modify it directly.

Each time the smart function runs, it can read the `Data` field and write a new value. If the smart function rejects the EscrowFinish transaction by returning `0` or a negative value, the new value is still saved. This lets a smart escrow track state across multiple EscrowFinish attempts, such as recording approvals until enough parties have approved. If the smart function fails for another reason, such as running out of gas, any changes to the `Data` field are discarded.

### Gas

Running a smart function uses computing resources, measured in units of _gas_. When you finish a smart escrow, your EscrowFinish transaction must include a `Gas` field specifying the maximum amount of gas that the smart function can use. You pay for the full amount as part of the [transaction cost][], even if the smart function uses less. If the smart function runs out of gas before it finishes, the transaction fails with `tecOUT_OF_GAS`.

For more information about gas, see [Gas Costs](./programmability.md#gas-costs).

### Required expiration

Every smart escrow must have an expiration time (`CancelAfter` field). If the smart function never returns success, whether intentionally or because of a bug, the escrow eventually expires and the funds can be returned to the sender with an [EscrowCancel transaction][].

### Immutability

Like other escrow conditions, a smart escrow's smart function can't be changed after the escrow is created. You also can't add a smart function to an existing escrow.

## Escrow lifecycle

The lifecycle of an escrow is as follows:

1. The sender creates an escrow using the [EscrowCreate transaction][]. This transaction defines:

    - An amount of XRP or fungible tokens to lock up.
    - The conditions to release the funds.
      - For **XRP escrows** this can include a time when the escrow can complete, a cryptographic condition that must be fulfilled, a smart function, and optionally a time when the escrow expires.
      - For **token escrows** similar conditions apply, but an expiration time is _mandatory_.
      - For **smart escrows**, an expiration time is also _mandatory_.
    - The recipient of the funds. Any applicable transfer rates or fees are captured at creation time and apply when the escrow completes, ensuring predictability for the recipient.

2. When the transaction is processed successfully, the XRP Ledger creates an `Escrow` entry that holds the escrowed funds.

3. Anyone can send an [EscrowFinish transaction][] to deliver the funds. If the escrow has a smart function, the transaction must specify a gas allowance. If all the conditions are met, this destroys the `Escrow` entry and delivers the funds to the recipient. Additionally, any missing trust lines or MPT entries may be auto-created for recipients if authorization isn't required.

    {% admonition type="info" name="Note" %}
    If the escrow has an expiration time and isn't successfully finished before then, the escrow becomes expired. An expired escrow remains in the ledger until an [EscrowCancel transaction][] cancels it, returning the escrowed funds to the sender.
    {% /admonition %}

## Escrow states

An escrow can progress through the following states, depending on its finish-after time (`FinishAfter` field), crypto-condition (`Condition` field), smart function (`Bytecode` field), and expiration time (`CancelAfter` field):

| State | Description |
|:------|:------------|
| **Held** | The escrow has a finish-after time that hasn't passed yet. No one can finish it. |
| **Ready** | The escrow has no crypto-condition or smart function, and its finish-after time has passed. Anyone can finish it. |
| **Conditionally Ready** | The escrow has a crypto-condition, a smart function, or both, and its finish-after time (if any) has passed. Anyone can try to finish it, but the transaction only succeeds if it provides the correct fulfillment and the smart function returns success. |
| **Expired** | The escrow's expiration time has passed. No one can finish it, but anyone can cancel it. |

If an escrow doesn't have a `CancelAfter` field, it never expires and can't be canceled. Only time-based and combination XRP escrows can exist without an expiration time.

## Limitations

- The costs can make it infeasible for small amounts.
    - Escrow requires two transactions: one to create the escrow, and one to finish or cancel it. Crypto-conditions and smart functions incur a higher [transaction cost][] than usual.
    - While the escrow is incomplete, the sender is responsible for the [reserve requirement][reserves] of the `Escrow` entry. A smart escrow counts as one item toward the reserve for every 500 bytes of bytecode, rounded up.
- You can't create an escrow with past time values.
- Timed releases and expirations resolve according to [ledger close times](https://xrpl.org/docs/concepts/ledgers/ledger-close-times). In practice, actual release and expiration times can vary by about five seconds as ledgers close.
- The only supported crypto-condition type is PREIMAGE-SHA-256.
- Smart functions can only read ledger data; they can't send transactions or change ledger entries other than their own escrow's `Data` field.
- If a token holder is deep frozen (Trust Line Tokens) or locked (MPTs), they can't finish an escrow to receive tokens, but they can still cancel an escrow to return tokens to the sender. Individual or global freezes for Trust Line Tokens don't prevent escrow completion.
- For tokens requiring authorization, both sender and recipient must be pre-authorized by the issuer before creating or finishing the escrow, respectively. Authorization can't be granted during the escrow completion process.

## Escrow transaction costs

Escrows with crypto-conditions or smart functions have higher transaction costs than other escrows:

- **EscrowCreate with a smart function:** The transaction cost is 10 times the reference transaction cost, plus 5 drops of XRP per byte of bytecode. For details, see [EscrowCreate](../references/escrowcreate.md#special-transaction-cost-and-reserve).
- **EscrowFinish with a fulfillment:** The transaction cost increases in proportion to the size of the fulfillment. With the default reference transaction cost of 10 drops, the minimum cost is 330 [drops of XRP][] plus 10 drops per 16 bytes in the size of the fulfillment.
- **EscrowFinish with a gas allowance:** The transaction cost increases by the cost of the full gas allowance, at the network's current gas price. With the default gas price, each unit of gas costs 1 drop of XRP.

For the exact formulas, see [EscrowFinish](../references/escrowfinish.md#special-transaction-cost).

## See Also

- **Concepts:**
    - [Programmability](./programmability.md)
    - [Smart Function Development](./smart-function-development.md)
- **Tutorials:**
    - [Create a Smart Escrow](../tutorials/create-a-smart-escrow.md)
    - [Send a Timed Escrow](https://xrpl.org/docs/tutorials/payments/send-a-timed-escrow)
    - [Send a Conditional Escrow](https://xrpl.org/docs/tutorials/payments/send-a-conditional-escrow)
    - [Cancel an Expired Escrow](https://xrpl.org/docs/tutorials/payments/cancel-an-expired-escrow)
- **References:**
    - [EscrowCreate transaction][]
    - [EscrowFinish transaction][]
    - [EscrowCancel transaction][]
    - [Escrow entry][]

{% raw-partial file="/docs/_snippets/common-links.md" /%}

<!-- TODO: remove when migrating back to xrpl.org -->
[Escrow entry]: ../references/escrow-entry.md
[EscrowCreate transaction]: ../references/escrowcreate.md
[EscrowFinish transaction]: ../references/escrowfinish.md
[EscrowCancel transaction]: https://xrpl.org/docs/references/protocol/transactions/types/escrowcancel
