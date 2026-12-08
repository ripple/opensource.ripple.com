---
seo:
    description: Run a transaction without submitting it, including smart escrow transactions.
labels:
  - Transaction Sending
---
# simulate
<!-- {% source-link path="src/xrpld/rpc/handlers/transaction/Simulate.cpp" /%} -->
[[Source]](https://github.com/XRPLF/rippled/blob/ripple/smart-escrow/src/xrpld/rpc/handlers/transaction/Simulate.cpp "Source")

The `simulate` method executes a dry run of any transaction type, so you can preview the results and metadata of a transaction without committing it to the ledger. For the full reference, see [simulate method](https://xrpl.org/docs/references/http-websocket-apis/public-api-methods/transaction-methods/simulate).

<!-- {% amendment-disclaimer name="SmartEscrow" mode="updated" /%} -->

## Smart Escrow Transactions

You can use `simulate` to run the following transactions, which use the server's WASM engine:

- An [EscrowCreate transaction](./escrowcreate.md) with a `Bytecode` field. The server checks the WASM module the same way it would for a real transaction, so you can confirm that your smart function is accepted before paying to submit it.
- An [EscrowFinish transaction](./escrowfinish.md) with a `Gas` field. The server runs the escrow's smart function, and the simulated metadata includes the `GasUsed` and `VMReturnCode` fields, so you can check the result and choose a `Gas` value before submitting a real transaction.

Running smart functions is expensive for the server, and a simulated transaction doesn't pay a transaction cost. For that reason, the server charges a higher [load cost](https://xrpl.org/docs/references/http-websocket-apis/api-conventions/rate-limiting) for these requests than for other `simulate` requests. The higher load cost applies to any `simulate` request for an EscrowCreate transaction with a `Bytecode` field or an EscrowFinish transaction with a `Gas` field, even if the request fails before the smart function runs. If you send many of these requests to a public server, you may be rate-limited sooner.

## See Also

- [Smart Function Development](../concepts/smart-function-development.md)
- [EscrowFinish transaction](./escrowfinish.md)

{% raw-partial file="/docs/_snippets/common-links.md" /%}
