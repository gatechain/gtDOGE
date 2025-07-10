import { assert } from 'chai';

import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  sendAndConfirmTransaction,
  SystemProgram,
} from '@solana/web3.js';

import { SolanaGtBtc } from '../target/types/solana_gt_btc';
import { getPdaAddress } from './utils';

describe("solana-gt-btc", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());

  // const connection = new Connection("https://api.mainnet-beta.solana.com", "confirmed"); // todo
  const connection = new Connection("http://127.0.0.1:8899", "confirmed"); // todo
  const owner = anchor.Wallet.local().payer;
  console.log("owner Public Key:", owner.publicKey.toBase58());

  const solBtcProgram = anchor.workspace.SolanaGtBtc as Program<SolanaGtBtc>;
  assert(solBtcProgram.programId.toBase58() === "gtMN4gZKmXpfm5CxeswjxiXL3oh1iKjsA5ET7po3XbU", "Program ID is not correct");

  const SEED_AUTH_STORE = "auth_store";
  const SEED_GTBTC_AUTHORITY = "gtbtc_authority";
  const SEED_MINT = "mint";

  const gtbtcSeed = "gate224501910"; // TODO
  const maxSupply = new anchor.BN(2_000_000_000); // 1_000_000_000_000000 GTBTC // TODO; PS: decimal is 6

  const TOKEN_METADATA_PROGRAM_ID = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");

  let mockOwnerKeypair = Keypair.fromSecretKey(
    Uint8Array.from([
      226, 109, 129, 41, 70, 31, 214, 165, 207, 137, 224, 81, 58, 144, 41, 117,
      173, 157, 221, 143, 147, 134, 198, 237, 250, 87, 57, 184, 247, 114, 93,
      159, 21, 132, 159, 70, 115, 199, 146, 0, 224, 138, 187, 159, 15, 52, 49,
      247, 217, 101, 114, 254, 185, 98, 15, 201, 121, 180, 220, 96, 157, 241,
      157, 202,
    ])
  );
  console.log("mockOwnerKeypair Public Key:", mockOwnerKeypair.publicKey.toBase58());

  it("(airdrop)", async () => {
    
    let ownerPubkeyBalance = await connection.getBalance(owner.publicKey);
    console.log("ownerPubkeyBalance=>", ownerPubkeyBalance);

    const airdropSignature = await connection.requestAirdrop(
      mockOwnerKeypair.publicKey,
      100 * LAMPORTS_PER_SOL
    );
    console.log("airdropSignature", airdropSignature);
    await connection.confirmTransaction(airdropSignature);

    let mockOwnerPubkeyBalance = await connection.getBalance(mockOwnerKeypair.publicKey);
    console.log("mockOwnerPubkeyBalance=>", mockOwnerPubkeyBalance);

  });

  it("Is initialized!", async () => {

    const authStorePubkey = getPdaAddress(
      [Buffer.from(SEED_AUTH_STORE)],
      solBtcProgram.programId
    );
    console.log("authStorePubkey", authStorePubkey.pdaAddress.toBase58());
    console.log("authStorePubkey.bump", authStorePubkey.bump);

    const gtbtcAuthorityPubkey = getPdaAddress(
      [Buffer.from(SEED_GTBTC_AUTHORITY)],
      solBtcProgram.programId
    );
    console.log("gtbtcAuthorityPubkey", gtbtcAuthorityPubkey.pdaAddress.toBase58());
    console.log("gtbtcAuthorityPubkey.bump", gtbtcAuthorityPubkey.bump);

    const gtbtcMintPubkey = getPdaAddress(
      [Buffer.from(SEED_MINT), Buffer.from(gtbtcSeed)],
      solBtcProgram.programId
    );
    console.log("gtbtcMintPubkey", gtbtcMintPubkey.pdaAddress.toBase58());
    console.log("gtbtcMintPubkey.bump", gtbtcMintPubkey.bump);


    const metadataPubkey = getPdaAddress(
      [Buffer.from("metadata"), Buffer.from(TOKEN_METADATA_PROGRAM_ID.toBuffer()), Buffer.from(gtbtcMintPubkey.pdaAddress.toBuffer())],
      TOKEN_METADATA_PROGRAM_ID
    );
    console.log("metadataPubkey", metadataPubkey.pdaAddress.toBase58());
    console.log("metadataPubkey.bump", metadataPubkey.bump);

    const initializeAccount = {
      admin: mockOwnerKeypair.publicKey,
      authStore: authStorePubkey.pdaAddress,
      gtbtcMint: gtbtcMintPubkey.pdaAddress,
      systemProgram: SystemProgram.programId,
      tokenProgram: TOKEN_PROGRAM_ID,
      gtbtcAuthority: gtbtcAuthorityPubkey.pdaAddress,
      tokenMetadataProgram: TOKEN_METADATA_PROGRAM_ID,
      metadata: metadataPubkey.pdaAddress,
    };
    console.log("initializeAccount", initializeAccount);
    const initializeParams = {
      operatorPubKey: owner.publicKey,  // TODO: replace it with your key.
      gtbtcMintSeed: gtbtcSeed,
      maxSupply: maxSupply, 
      name: "Gate Wrapped BTC",
      symbol: "gtBTC",
      uri: "",
    };

    const initializeTx = await solBtcProgram.methods.initialize(initializeParams).accountsStrict(initializeAccount).preInstructions([
      anchor.web3.ComputeBudgetProgram.setComputeUnitLimit({
        units: 4000000,
      }),
    ]).transaction();
    const initializeTxHash = await sendAndConfirmTransaction(
      connection,
      initializeTx,
      [mockOwnerKeypair]
    );
    console.log(
      "initialize ",
      `https://explorer.solana.com/tx/${initializeTxHash}`
    );

    let afterAuthStore = await solBtcProgram.account.authStore.fetch(
      authStorePubkey.pdaAddress
    );
    console.log("afterAuthStore", afterAuthStore);
  });
});
