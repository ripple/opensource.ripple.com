# Smart Escrows

Code samples for [XLS-100 Smart Escrows](https://opensource.ripple.com/docs/xls-100-smart-escrows).

- `notary/`: A Rust smart function that only lets a notary account, stored in the escrow's `Data` field, finish the escrow.
- `js/`: A JavaScript script that creates and finishes a smart escrow using the notary smart function.

Build the smart function in `notary/` first, then run the script in `js/`. For setup and build instructions, see [js/README.md](js/README.md). For a step-by-step walkthrough, see [Create a Smart Escrow](https://opensource.ripple.com/docs/xls-100-smart-escrows/tutorials/create-a-smart-escrow).
