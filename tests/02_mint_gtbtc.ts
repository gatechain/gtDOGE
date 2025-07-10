import { assert } from 'chai';

import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import {
  ComputeBudgetProgram,
  Connection,
  Keypair,
  SimulateTransactionConfig,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js';

import { SolanaGtBtc } from '../target/types/solana_gt_btc';
import {
  createAtaIx,
  getPdaAddress,
} from './utils';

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
  const SEED_MINT = "mint";
  const SEED_GTBTC_AUTHORITY = "gtbtc_authority";
  const gtbtcSeed = "gate224501910";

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

  it("mint gtbtc", async () => {
    const authStorePubkey = getPdaAddress(
      [Buffer.from(SEED_AUTH_STORE)],
      solBtcProgram.programId
    );
    console.log("authStorePubkey", authStorePubkey.pdaAddress.toBase58());
    console.log("authStorePubkey.bump", authStorePubkey.bump);

    const gtbtcMintPubkey = getPdaAddress(
      [Buffer.from(SEED_MINT), Buffer.from(gtbtcSeed)],
      solBtcProgram.programId
    );
    console.log("gtbtcMintPubkey", gtbtcMintPubkey.pdaAddress.toBase58());
    console.log("gtbtcMintPubkey.bump", gtbtcMintPubkey.bump);
    
    const gtbtcAuthorityPubkey = getPdaAddress(
      [Buffer.from(SEED_GTBTC_AUTHORITY)],
      solBtcProgram.programId
    );
    console.log("gtbtcAuthorityPubkey", gtbtcAuthorityPubkey.pdaAddress.toBase58());
    console.log("gtbtcAuthorityPubkey.bump", gtbtcAuthorityPubkey.bump);

    const {ata: recipientTokenAccountPubkey, createAtaIx: createAtaIxInstruction} = await createAtaIx(
      connection,
      mockOwnerKeypair.publicKey, // payer
      gtbtcMintPubkey.pdaAddress,
      mockOwnerKeypair.publicKey, // owner
      true
    );
    console.log('recipientTokenAccountPubkey:', recipientTokenAccountPubkey.toBase58());

    const mintGtbtcAccount = {
      admin: mockOwnerKeypair.publicKey,
      gtbtcMint: gtbtcMintPubkey.pdaAddress,
      gtbtcAuthority: gtbtcAuthorityPubkey.pdaAddress,
      authStore: authStorePubkey.pdaAddress,
      recipientTokenAccount: recipientTokenAccountPubkey,
      tokenProgram: TOKEN_PROGRAM_ID,
    };
    // console.log("mintGtbtcAccount", mintGtbtcAccount);
    const mintGtbtcParams = {
      amount: new anchor.BN(300_000_002_121_000),
      gtbtcMintSeed: gtbtcSeed,
    };

    const mintGtbtcIx = await solBtcProgram.methods.mintGtbtc(mintGtbtcParams).accountsStrict(mintGtbtcAccount).preInstructions([
      anchor.web3.ComputeBudgetProgram.setComputeUnitLimit({
        units: 4000000,
      }),
    ]).instruction();

    const simulateCuIx = ComputeBudgetProgram.setComputeUnitLimit({
      units: 1_400_000,
    });
    const cupIx = ComputeBudgetProgram.setComputeUnitPrice({
      microLamports: 200_000,
    });
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
    console.log('blockhash:', blockhash);
    let allSimulteInstructions = [simulateCuIx, cupIx];
    if (createAtaIxInstruction != null) {
      allSimulteInstructions.push(createAtaIxInstruction);
    }
    allSimulteInstructions.push(mintGtbtcIx);

    const simulateMessageV0 = new TransactionMessage({
      payerKey: mockOwnerKeypair.publicKey,
      recentBlockhash: blockhash,
      instructions: allSimulteInstructions,
    }).compileToV0Message();
    const simulateTx = new VersionedTransaction(simulateMessageV0);
    console.log('simulateTx Transaction size:', simulateTx.serialize().length);
    simulateTx.sign([mockOwnerKeypair]);

    const simulateConfig: SimulateTransactionConfig = {
      replaceRecentBlockhash: true,
      sigVerify: false,
    };
    const simulateResult = await connection.simulateTransaction(simulateTx, simulateConfig);
    if (simulateResult.value.err) {
      console.error('simulateResult.value.err:', simulateResult.value.err);
      console.log('simulateResult.value.logs:', simulateResult.value.logs);
      throw new Error(`simulateResult.value.err: ${JSON.stringify(simulateResult.value.err)}`);
    }

    const simulatedCu = simulateResult.value.unitsConsumed || 0;

    const cuIx = ComputeBudgetProgram.setComputeUnitLimit({
      units: simulatedCu + 10_000,
    });
    const { blockhash: newBlockhash, lastValidBlockHeight: newLastValidBlockHeight } = await connection.getLatestBlockhash();
    let allTxInstructions = [cuIx, cupIx];
    if (createAtaIxInstruction != null) {
      allTxInstructions.push(createAtaIxInstruction);
    }
    allTxInstructions.push(...[mintGtbtcIx]);

    const messageV0 = new TransactionMessage({
      payerKey: mockOwnerKeypair.publicKey,
      recentBlockhash: newBlockhash,
      instructions: allTxInstructions,
    }).compileToV0Message();
    const mintGtbtcTx = new VersionedTransaction(messageV0);
    mintGtbtcTx.sign([mockOwnerKeypair]);

    try {
      const signature = await connection.sendTransaction(mintGtbtcTx);

      await connection.confirmTransaction({
        signature,
        blockhash: newBlockhash,
        lastValidBlockHeight: newLastValidBlockHeight,
      });
      console.log(`https://solscan.io/tx/${signature}`);
    } catch (error) {
      console.log('sendTransaction error:', error);
    }

    {
      let afterAuthStore = await solBtcProgram.account.authStore.fetch(
        authStorePubkey.pdaAddress
      );
      console.log("afterAuthStore", afterAuthStore);

      let userGtbtcBalance = await connection.getTokenAccountBalance(recipientTokenAccountPubkey);
      console.log("end: userGtbtcBalance======>:", userGtbtcBalance.value.amount);
    }
  });
});
