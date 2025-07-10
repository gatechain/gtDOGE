# GTBTC Smart Contract

## Overview

GTBTC is a Solana-based token contract that implements a Bitcoin-pegged token on the Solana blockchain. This contract allows for minting and burning of GTBTC tokens with administrative controls for managing supply and exchange ratios.

GTBTC (GT Bitcoin) is designed to be a fully collateralized Bitcoin representation on the Solana blockchain, enabling users to access Bitcoin's value while leveraging Solana's speed and low transaction costs. The contract provides:

- **Pegged Value**: Each GTBTC token represents a specific amount of Bitcoin based on the configurable exchange ratio
- **Controlled Supply**: Minting and burning mechanisms with maximum supply limits
- **Administrative Controls**: Role-based access for different operations
- **Safety Mechanisms**: Pause functionality for emergency situations
- **Transparent Operations**: Event emissions for all significant state changes

## Architecture

The GTBTC contract is built using the Anchor framework for Solana and follows a modular architecture designed for security, maintainability, and upgradability.

### Project Structure

```
programs/solana-gt-btc/
├── src/
│   ├── lib.rs                 # Main program entry point and instruction definitions
│   ├── instructions/          # Implementation of all contract instructions
│   │   ├── initialize.rs      # Contract initialization logic
│   │   ├── mint_gtbtc.rs      # Token minting functionality
│   │   ├── burn_gtbtc.rs      # Token burning functionality
│   │   ├── update_status.rs   # Administrative functions for updating contract state
│   │   └── mod.rs             # Module exports
│   ├── states/                # Contract state definitions
│   │   ├── auth_store.rs      # Main contract configuration state
│   │   ├── events.rs          # Event definitions for on-chain logging
│   │   └── mod.rs             # Module exports
│   ├── constants/             # Contract constants
│   │   ├── constants.rs       # Seed constants for PDAs
│   │   └── mod.rs             # Module exports
│   └── error.rs               # Custom error definitions
```

### Core Components

1. **Program Module (`lib.rs`)**: 
   - Serves as the main entry point for the contract
   - Defines all the instructions available in the contract
   - Routes instruction calls to their respective implementation modules
   - Declares the program ID: `gtMN4gZKmXpfm5CxeswjxiXL3oh1iKjsA5ET7po3XbU`

2. **Instructions**: 
   - Separate modules for each core functionality
   - Each module contains account validation structures and instruction logic
   - Implements access control checks for different operations
   - Emits events for on-chain logging

3. **States**: 
   - Defines data structures that store the contract's state
   - Includes the main `AuthStore` configuration state
   - Contains event definitions for on-chain logging

4. **Constants**: 
   - Defines predefined values and seeds used throughout the contract
   - Includes seeds for Program Derived Addresses (PDAs)

5. **Error Handling**: 
   - Custom error types with descriptive messages
   - Specific error codes for different validation failures

### Design Patterns

1. **Program Derived Addresses (PDAs)**:
   - Used for deterministic address generation
   - Ensures that contract accounts can only be modified by the program
   - Key PDAs include the auth store, token mint, and token authority

2. **Cross-Program Invocation (CPI)**:
   - Used to interact with the SPL Token program for token operations
   - Enables minting and burning of GTBTC tokens

3. **Event-driven architecture**:
   - Emits events for all significant state changes
   - Provides transparency and auditability

4. **Access control**:
   - Role-based permissions for different operations
   - Admin role for contract management
   - Exchange ratio operator role for updating exchange parameters

## Data Structures

### AuthStore

The central state account that stores the contract's configuration:

```rust
#[account(zero_copy(unsafe))]
#[derive(Default, Debug)]
#[repr(C)]
pub struct AuthStore {
    pub admin_key: Pubkey,                // Administrator public key with full control
    pub exchange_ratio_operator: Pubkey,  // Operator authorized to update exchange ratio
    pub exchange_ratio: u64,              // GTBTC:BTC exchange ratio (multiplier)
    pub max_supply: u64,                  // Maximum token supply limit
    pub is_paused: u8,                    // Minting/burning status (0: active, 1: paused)
}
```

**Field Details:**

- **admin_key**: The public key of the administrator who has full control over the contract. The admin can mint and burn tokens, pause and resume operations, and update the maximum supply.

- **exchange_ratio_operator**: The public key of the operator who is authorized to update the exchange ratio between GTBTC and BTC. This role is separated from the admin role for better security and operational flexibility.

- **exchange_ratio**: The conversion rate between GTBTC and BTC. A ratio of 1 means 1 GTBTC = 1 BTC, a ratio of 2 means 1 GTBTC = 2 BTC, and so on. This allows for adjustments in the token's value relative to Bitcoin.

- **max_supply**: The maximum number of GTBTC tokens that can be minted. This cap provides protection against inflation and ensures the token maintains its value proposition.

- **is_paused**: A flag indicating whether minting and burning operations are currently paused. A value of 0 means operations are active, while a value of 1 means they are paused. This provides an emergency stop mechanism.

### Events

The contract emits various events to track operations and provide transparency:

#### InitializeEvent
```rust
#[event]
pub struct InitializeEvent {
    pub admin_pub_key: Pubkey,
    pub exchange_ratio_operator_pub_key: Pubkey,
    pub is_paused: u8,
    pub exchange_ratio: u64,
    pub max_supply: u64,
}
```
Emitted when the contract is initialized with its initial configuration.

#### MintGtbtcEvent
```rust
#[event]
pub struct MintGtbtcEvent {
    pub mint: Pubkey,
    pub recipient_token_account: Pubkey,
    pub amount: u64,
}
```
Emitted when GTBTC tokens are minted, recording the mint address, recipient account, and amount.

#### BurnGtbtcEvent
```rust
#[event]
pub struct BurnGtbtcEvent {
    pub mint: Pubkey,
    pub source_token_account: Pubkey,
    pub amount: u64,
}
```
Emitted when GTBTC tokens are burned, recording the mint address, source account, and amount.

#### MintAndBurnStatusEvent
```rust
#[event]
pub struct MintAndBurnStatusEvent {
    pub is_paused: u8,
}
```
Emitted when the minting/burning status changes (paused or resumed).

#### UpdateExchangeRatioEvent
```rust
#[event]
pub struct UpdateExchangeRatioEvent {
    pub previous_exchange_ratio: u64,
    pub exchange_ratio: u64,
}
```
Emitted when the exchange ratio between GTBTC and BTC is updated, recording both the previous and new values.

#### UpdateMaxSupplyEvent
```rust
#[event]
pub struct UpdateMaxSupplyEvent {
    pub previous_max_supply: u64,
    pub max_supply: u64,
}
```
Emitted when the maximum supply limit is updated, recording both the previous and new values.

### Error Codes

The contract defines custom error codes for better error reporting:

```rust
#[error_code]
pub enum ErrorCode {
    #[msg("Invalid Exchange Ratio")]
    InvalidExchangeRatio,

    #[msg("Invalid Admin")]
    InvalidAdmin,

    #[msg("Invalid Exchange Ratio Operator")]
    InvalidExchangeRatioOperator,

    #[msg("Mint and Burn Already Paused")]
    MintAndBurnAlreadyPaused,

    #[msg("Mint and Burn Not Paused")]
    MintAndBurnNotPaused,

    #[msg("Invalid burn authority")]
    InvalidBurnAuthority,

    #[msg("Invalid Amount")]
    InvalidAmount,

    #[msg("Max Supply Reached")]
    MaxSupplyReached,

    #[msg("Less Than Previous Max Supply")]
    LessThanPreviousMaxSupply,
}
```

## Core Functions

### Initialization

```rust
pub fn initialize(ctx: Context<Initialize>, params: InitializeParams) -> Result<()>
```

**Purpose**: Initializes the GTBTC contract with its initial configuration.

**Parameters**:
- `params.operator_pub_key`: The public key of the exchange ratio operator
- `params.gtbtc_mint_seed`: A seed string used to generate the GTBTC token mint address
- `params.max_supply`: The maximum supply limit for the GTBTC token

**Implementation Details**:
- Creates the `auth_store` PDA to store contract configuration
- Creates the GTBTC token mint with 6 decimals
- Sets the initial exchange ratio to 1 (1 GTBTC = 1 BTC)
- Sets the initial paused status to 0 (not paused)
- Emits an `InitializeEvent` with the initial configuration

**Access Control**:
- Can only be called once (enforced by checking if admin_key is default)
- Requires a valid operator public key (non-zero)

**Account Structure**:
```rust
pub struct Initialize<'info> {
    #[account(mut,)]
    pub admin: Signer<'info>,
    #[account(init, payer = admin, space = 8 + size_of::<AuthStore>(), seeds=[SEED_AUTH_STORE], bump,)]
    pub auth_store: AccountLoader<'info, AuthStore>,
    #[account(init, payer = admin, mint::decimals = 6, mint::authority = gtbtc_authority.key(), 
              mint::freeze_authority = gtbtc_authority.key(), 
              seeds = [SEED_MINT, params.gtbtc_mint_seed.as_bytes().as_ref()], bump,)]
    pub gtbtc_mint: Account<'info, Mint>,
    #[account(mut, seeds = [SEED_GTBTC_AUTHORITY], bump,)]
    pub gtbtc_authority: SystemAccount<'info>,
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
}
```

### Token Operations

#### Mint GTBTC

```rust
pub fn mint_gtbtc(ctx: Context<MintGtbtcAccounts>, params: MintGtbtcParams) -> Result<()>
```

**Purpose**: Mints new GTBTC tokens to a specified account.

**Parameters**:
- `params.amount`: The amount of GTBTC tokens to mint (in base units)
- `params.gtbtc_mint_seed`: The seed string used to derive the GTBTC token mint address

**Implementation Details**:
- Validates that the amount is greater than 0
- Checks that minting won't exceed the maximum supply limit
- Uses the GTBTC authority PDA to mint tokens to the recipient account
- Emits a `MintGtbtcEvent` with the mint details

**Access Control**:
- Only the admin can mint tokens
- Minting must not be paused (`is_paused == 0`)
- The recipient token account must belong to the admin

**Validation**:
- Checks that the amount is greater than 0
- Ensures that minting won't exceed the maximum supply limit

#### Burn GTBTC

```rust
pub fn burn_gtbtc(ctx: Context<BurnGtbtcAccounts>, params: BurnGtbtcParams) -> Result<()>
```

**Purpose**: Burns GTBTC tokens from a specified account.

**Parameters**:
- `params.burn_amount`: The amount of GTBTC tokens to burn (in base units)
- `params.gtbtc_mint_seed`: The seed string used to derive the GTBTC token mint address

**Implementation Details**:
- Validates that the burn amount is greater than 0
- Burns the specified amount of tokens from the source account
- Emits a `BurnGtbtcEvent` with the burn details

**Access Control**:
- Only the admin can burn tokens
- Burning must not be paused (`is_paused == 0`)
- The source token account must belong to the admin

**Validation**:
- Checks that the burn amount is greater than 0
- Verifies that the source token account belongs to the admin

### Administrative Functions

#### Pause Mint and Burn

```rust
pub fn pause_mint_and_burn(ctx: Context<UpdateByAdminAccounts>) -> Result<()>
```

**Purpose**: Pauses the minting and burning operations in case of emergencies.

**Implementation Details**:
- Sets the `is_paused` flag to 1
- Emits a `MintAndBurnStatusEvent` with the updated status

**Access Control**:
- Only the admin can pause minting and burning
- Cannot pause if already paused

#### Resume Mint and Burn

```rust
pub fn resume_mint_and_burn(ctx: Context<UpdateByAdminAccounts>) -> Result<()>
```

**Purpose**: Resumes the minting and burning operations after they have been paused.

**Implementation Details**:
- Sets the `is_paused` flag to 0
- Emits a `MintAndBurnStatusEvent` with the updated status

**Access Control**:
- Only the admin can resume minting and burning
- Cannot resume if not paused

#### Update Maximum Supply

```rust
pub fn update_max_supply(ctx: Context<UpdateByAdminAccounts>, params: UpdateMaxSupplyParams) -> Result<()>
```

**Purpose**: Updates the maximum supply limit for the GTBTC token.

**Parameters**:
- `params.max_supply`: The new maximum supply limit

**Implementation Details**:
- Validates that the new max supply is greater than the previous max supply
- Updates the `max_supply` in the auth_store
- Emits an `UpdateMaxSupplyEvent` with the previous and new max supply

**Access Control**:
- Only the admin can update the maximum supply

**Validation**:
- New max supply must be greater than the previous max supply

#### Update Exchange Ratio

```rust
pub fn update_exchange_ratio(ctx: Context<UpdateExchangeRatioAccounts>, params: UpdateExchangeRatioParams) -> Result<()>
```

**Purpose**: Updates the exchange ratio between GTBTC and BTC.

**Parameters**:
- `params.exchange_ratio`: The new exchange ratio (GTBTC:BTC)

**Implementation Details**:
- Validates that the new exchange ratio is at least 1
- Updates the `exchange_ratio` in the auth_store
- Emits an `UpdateExchangeRatioEvent` with the previous and new exchange ratio

**Access Control**:
- Only the exchange ratio operator can update the exchange ratio

**Validation**:
- New exchange ratio must be at least 1

## Security Features

### Role-Based Access Control

The contract implements strict role-based access control:

1. **Admin Role**: 
   - Has full control over the contract
   - Can mint and burn tokens
   - Can pause and resume minting/burning
   - Can update the maximum supply
   - Set during initialization and cannot be changed

2. **Exchange Ratio Operator Role**:
   - Can only update the exchange ratio
   - Cannot perform any other administrative functions
   - Set during initialization and cannot be changed

### Supply Management

1. **Maximum Supply Cap**:
   - Prevents minting beyond the defined maximum supply
   - Can only be increased, not decreased
   - Provides protection against inflation
   - Enforced in the mint_gtbtc function

2. **Controlled Minting**:
   - Only the admin can mint tokens
   - Minting can be paused in emergency situations
   - All mint operations are logged with events

### Emergency Controls

1. **Pause Mechanism**:
   - Allows the admin to immediately pause minting and burning
   - Provides protection against potential exploits or issues
   - Can be resumed when the situation is resolved
   - Status changes are logged with events

2. **Validation Checks**:
   - Extensive validation to prevent invalid operations
   - Checks for valid amounts, authorities, and state conditions
   - Custom error messages for better debugging

## Technical Details

### Token Specifications

- **Name**: GTBTC (GT Bitcoin)
- **Decimals**: 6 (same as standard SPL tokens)
- **Program ID**: `gtMN4gZKmXpfm5CxeswjxiXL3oh1iKjsA5ET7po3XbU`
- **Initial Exchange Ratio**: 1 GTBTC = 1 BTC

### Program Derived Addresses (PDAs)

The contract uses several PDAs for deterministic address generation:

1. **Auth Store PDA**:
   - Seed: `auth_store`
   - Stores the contract configuration
   - Created during initialization

2. **GTBTC Mint PDA**:
   - Seeds: `mint` + `gtbtc_mint_seed`
   - The token mint address
   - Created during initialization

3. **GTBTC Authority PDA**:
   - Seed: `gtbtc_authority`
   - The authority for minting tokens
   - Used for token operations

### Exchange Ratio Mechanism

The exchange ratio represents the conversion rate between GTBTC and BTC:
- A ratio of 1 means 1 GTBTC = 1 BTC
- A ratio of 2 means 1 GTBTC = 2 BTC
- The ratio can only be updated by the designated exchange ratio operator
- The ratio must be at least 1
- Changes to the ratio are logged with events

## Development and Testing

### Local Development

To set up the development environment:

1. Install dependencies:
   ```bash
   npm install
   ```

2. Build the program:
   ```bash
   anchor build
   ```

3. Deploy to local validator:
   ```bash
   anchor deploy
   ```

### Testing

The project includes comprehensive test suites:

1. **Unit Tests**:
   - Test individual functions in isolation
   - Verify error conditions and edge cases
   - Located in the `tests` directory

2. **Integration Tests**:
   - Test end-to-end scenarios
   - Verify interactions between different components
   - Ensure all functionality works as expected

To run tests:
```bash
anchor test
```

## Deployment

### Devnet Deployment

To deploy to Solana devnet:

1. Update `Anchor.toml` with your devnet configuration
2. Build and deploy:
   ```bash
   anchor build
   anchor deploy --provider.cluster devnet
   ```

### Mainnet Deployment

For mainnet deployment:

1. Update `Anchor.toml` with your mainnet configuration
2. Build and deploy:
   ```bash
   anchor build
   anchor deploy --provider.cluster mainnet-beta
   ```

## Client Integration

### JavaScript/TypeScript

Example of interacting with the GTBTC contract using the Anchor client:

```typescript
import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';
import { SolanaGtBtc } from '../target/types/solana_gt_btc';

// Initialize the program
const provider = anchor.AnchorProvider.env();
anchor.setProvider(provider);
const program = anchor.workspace.SolanaGtBtc as Program<SolanaGtBtc>;

// Initialize the contract
const initializeTx = await program.methods
  .initialize({
    operatorPubKey: operatorKeypair.publicKey,
    gtbtcMintSeed: 'gtbtc_v1',
    maxSupply: new anchor.BN('1000000000000') // 1 million GTBTC
  })
  .accounts({
    admin: provider.wallet.publicKey,
    // other accounts...
  })
  .rpc();

// Mint GTBTC
const mintTx = await program.methods
  .mintGtbtc({
    amount: new anchor.BN('1000000'), // 1 GTBTC
    gtbtcMintSeed: 'gtbtc_v1'
  })
  .accounts({
    admin: provider.wallet.publicKey,
    // other accounts...
  })
  .rpc();
```

## Dependencies

- **Anchor Framework**: `@coral-xyz/anchor` (v0.30.1)
  - Solana's framework for building secure smart contracts
  - Provides a more developer-friendly experience

- **Solana Web3.js**: `@solana/web3.js` (v1.98.2)
  - Core Solana JavaScript API
  - Used for interacting with the Solana blockchain

- **SPL Token**: `@solana/spl-token` (v0.4.13)
  - Solana Program Library token implementation
  - Used for token operations

## License

ISC
