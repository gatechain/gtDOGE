use std::mem::size_of;

use crate::constants::{SEED_AUTH_STORE, SEED_MINT, SEED_GTBTC_AUTHORITY};
use crate::states::{AuthStore, InitializeEvent};
use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token};

#[derive(Accounts)]
#[instruction(
    params: InitializeParams
)]
pub struct Initialize<'info> {
    #[account(mut,)]
    pub admin: Signer<'info>,

    #[account(
        init, 
        payer = admin, 
        space = 8 + size_of::<AuthStore>(),
        seeds=[SEED_AUTH_STORE],
        bump,
    )]
    pub auth_store: AccountLoader<'info, AuthStore>,

    #[account(
        init,
        payer = admin,
        mint::decimals = 6,
        mint::authority = gtbtc_authority.key(),
        mint::freeze_authority = gtbtc_authority.key(),
        seeds = [SEED_MINT, params.gtbtc_mint_seed.as_bytes().as_ref()],
        bump,
    )]
    pub gtbtc_mint: Account<'info, Mint>,

    #[account(
        mut,
        seeds = [SEED_GTBTC_AUTHORITY],
        bump,
    )]
    pub gtbtc_authority: SystemAccount<'info>,

    pub system_program: Program<'info, System>,

    pub token_program: Program<'info, Token>,
}

#[derive(AnchorSerialize, AnchorDeserialize, Debug, Clone)]
pub struct InitializeParams {
    pub operator_pub_key: Pubkey,
    pub gtbtc_mint_seed: String,
    pub max_supply: u64,
}

pub fn initialize(ctx: Context<Initialize>, params: InitializeParams) -> Result<()> {
    let auth_store = &mut ctx.accounts.auth_store.load_init()?;
    // Only allowed to be initialized once
    require_keys_eq!(auth_store.admin_key.key(), Pubkey::default());
    require_keys_neq!(params.operator_pub_key, Pubkey::default());

    auth_store.admin_key = ctx.accounts.admin.key();   
    auth_store.exchange_ratio_operator = params.operator_pub_key;
    auth_store.is_paused = 0; // 0: not paused, 1: paused
    auth_store.exchange_ratio = 1; // initially, 1 GTBTC = 1 BTC
    auth_store.max_supply = params.max_supply;

    emit!(InitializeEvent {
        admin_pub_key: auth_store.admin_key,
        exchange_ratio_operator_pub_key: auth_store.exchange_ratio_operator,
        is_paused: auth_store.is_paused,
        exchange_ratio: auth_store.exchange_ratio,
        max_supply: auth_store.max_supply,
    });

    Ok(())
}



