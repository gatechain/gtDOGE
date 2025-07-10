import { assert } from 'chai';

import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import {
  ComputeBudgetProgram,
  Connection,
  Keypair,
  SimulateTransactionConfig,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js';

import { SolanaGtBtc } from '../target/types/solana_gt_btc';
import { getPdaAddress } from './utils';

describe("solana-gt-btc", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());

  // const connection = new Connection("https://api.mainnet-beta.solana.com", "confirmed"); // todo
  const connection = new Connection("http://127.0.0.1:8899", "confirmed"); // todo
  const ownerKeypair = anchor.Wallet.local().payer;
  console.log("owner Public Key:", ownerKeypair.publicKey.toBase58());

  const solBtcProgram = anchor.workspace.SolanaGtBtc as Program<SolanaGtBtc>;
  assert(
    solBtcProgram.programId.toBase58() ===
      "gtMN4gZKmXpfm5CxeswjxiXL3oh1iKjsA5ET7po3XbU",
    "Program ID is not correct"
  );

  const SEED_AUTH_STORE = "auth_store";
  const SEED_MINT = "mint";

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
  console.log(
    "mockOwnerKeypair Public Key:",
    mockOwnerKeypair.publicKey.toBase58()
  );
  assert(
    mockOwnerKeypair.publicKey.toBase58() ===
      "2SzrVjzXctWo2ffr98o8bnh58Yn8vDiMprqELGka15mK",
    "mockOwner Public Key is not correct"
  );

  it("update exchange ratio action:", async () => {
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

    {
      let beforeAuthStore = await solBtcProgram.account.authStore.fetch(
        authStorePubkey.pdaAddress
      );
      console.log("beforeAuthStore", beforeAuthStore);
    }

    const updateExchangeRatioAccount = {
      operator: ownerKeypair.publicKey, // TODO: change to operator
      authStore: authStorePubkey.pdaAddress,
    };
    // console.log("updateExchangeRatioAccount", updateExchangeRatioAccount);

    const updateExchangeRatioIx = await solBtcProgram.methods
      .updateExchangeRatio({
        exchangeRatio: new anchor.BN(66022000),
      })
      .accountsStrict(updateExchangeRatioAccount)
      .preInstructions([
        anchor.web3.ComputeBudgetProgram.setComputeUnitLimit({
          units: 4000000,
        }),
      ])
      .instruction();

    const simulateCuIx = ComputeBudgetProgram.setComputeUnitLimit({
      units: 1_400_000,
    });
    const cupIx = ComputeBudgetProgram.setComputeUnitPrice({
      microLamports: 200_000,
    });
    const { blockhash, lastValidBlockHeight } =
      await connection.getLatestBlockhash();
    console.log("blockhash:", blockhash);
    let allSimulteInstructions = [simulateCuIx, cupIx];
    allSimulteInstructions.push(updateExchangeRatioIx);

    const simulateMessageV0 = new TransactionMessage({
      payerKey: ownerKeypair.publicKey, // TODO: change to operator
      recentBlockhash: blockhash,
      instructions: allSimulteInstructions,
    }).compileToV0Message();
    const simulateTx = new VersionedTransaction(simulateMessageV0);
    console.log("simulateTx Transaction size:", simulateTx.serialize().length);
    simulateTx.sign([ownerKeypair]);

    const simulateConfig: SimulateTransactionConfig = {
      replaceRecentBlockhash: true,
      sigVerify: false,
    };
    const simulateResult = await connection.simulateTransaction(
      simulateTx,
      simulateConfig
    );
    if (simulateResult.value.err) {
      console.error("simulateResult.value.err:", simulateResult.value.err);
      console.log("simulateResult.value.logs:", simulateResult.value.logs);
      throw new Error(
        `simulateResult.value.err: ${JSON.stringify(simulateResult.value.err)}`
      );
    }

    const simulatedCu = simulateResult.value.unitsConsumed || 0;

    const cuIx = ComputeBudgetProgram.setComputeUnitLimit({
      units: simulatedCu + 10_000,
    });
    const {
      blockhash: newBlockhash,
      lastValidBlockHeight: newLastValidBlockHeight,
    } = await connection.getLatestBlockhash();
    let allTxInstructions = [cuIx, cupIx];

    allTxInstructions.push(...[updateExchangeRatioIx]);

    const messageV0 = new TransactionMessage({
      payerKey: mockOwnerKeypair.publicKey, // TODO: change to operator
      recentBlockhash: newBlockhash,
      instructions: allTxInstructions,
    }).compileToV0Message();
    const mintGtbtcTx = new VersionedTransaction(messageV0);
    mintGtbtcTx.sign([ownerKeypair, mockOwnerKeypair]);

    try {
      const signature = await connection.sendTransaction(mintGtbtcTx);

      await connection.confirmTransaction({
        signature,
        blockhash: newBlockhash,
        lastValidBlockHeight: newLastValidBlockHeight,
      });

      console.log(`https://solscan.io/tx/${signature}`);
    } catch (error) {
      console.log("sendTransaction error:", error);
    }

    {
      let afterAuthStore = await solBtcProgram.account.authStore.fetch(
        authStorePubkey.pdaAddress
      );
      console.log("afterAuthStore", afterAuthStore);
    }
  });
});
