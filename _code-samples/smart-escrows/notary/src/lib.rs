#![cfg_attr(target_arch = "wasm32", no_std)]

#[cfg(not(target_arch = "wasm32"))]
extern crate std;

use xrpl_common_stdlib::ctx::SmartFeatureContext;
use xrpl_common_stdlib::current_tx::traits::TransactionCommonFields;
use xrpl_common_stdlib::host::Result::{Err, Ok};
use xrpl_common_stdlib::smart_escrow;
use xrpl_common_stdlib::types::account_id::AccountID;
use xrpl_escrow_stdlib::ledger_objects::traits::CurrentEscrowFields;
use xrpl_escrow_stdlib::{EscrowFinishContext, FinishResult};

// An AccountID is always 20 bytes.
const ACCOUNT_ID_LENGTH: usize = 20;

#[smart_escrow]
fn notary_finish(ctx: EscrowFinishContext) -> FinishResult {
    // Read the notary's AccountID from the escrow's Data field.
    let data = match ctx.escrow().get_data() {
        Ok(data) => data,
        Err(e) => return e.code().into(),
    };
    // Use a code outside the host function error range (-1 to -20).
    if data.len != ACCOUNT_ID_LENGTH {
        return FinishResult::reject_with::<-100>();
    }
    let mut notary_bytes = [0u8; ACCOUNT_ID_LENGTH];
    notary_bytes.copy_from_slice(&data.data[..ACCOUNT_ID_LENGTH]);
    let notary = AccountID(notary_bytes);

    // Read the account that sent the EscrowFinish transaction.
    let sender = match ctx.tx().get_account() {
        Ok(account) => account,
        Err(e) => return e.code().into(),
    };

    // Release the funds only if the notary sent the transaction.
    if sender == notary {
        FinishResult::succeed()
    } else {
        FinishResult::reject()
    }
}
