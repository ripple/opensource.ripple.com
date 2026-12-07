# Smart Escrows

Code samples for [XLS-100 Smart Escrows](https://opensource.ripple.com/docs/xls-100-smart-escrows).

- `notary/`: A Rust smart function that only lets a notary account, stored in the escrow's `Data` field, finish the escrow.
- `js/`: A JavaScript script that creates and finishes a smart escrow using the notary smart function.
