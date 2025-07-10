import * as anchor from '@coral-xyz/anchor';
import { } from '@coral-xyz/anchor';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import {
  ComputeBudgetProgram,
  Connection,
  Keypair,
  PublicKey,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js';

import {
  createAtaIx,
} from '../tests/utils';
import { getAuthStoreAddress, getBtcAuthorityAddress, getBtcMintAddress, gtbtcSeed } from "./pda";

import bs58 from "bs58"

const solGtBtcIDL = require("./solana_gt_btc.json");
const RPC_ENDPOINT_URL = "https://api.devnet.solana.com"


export async function createSimulateMintTx(
  connection: Connection,
  program: anchor.Program,
  payer: PublicKey,
  admin: PublicKey,
  mintAmount: number,
  recentBlockhash: string
) {


  const { pdaAddress: authStorePubkey } = getAuthStoreAddress(program.programId);
  const { pdaAddress: gtbtcMintPubkey } = getBtcMintAddress(program.programId);
  const { pdaAddress: gtbtcAuthorityPubkey } = getBtcAuthorityAddress(program.programId);

  const { ata: recipientTokenAccountPubkey, createAtaIx: createAtaIxInstruction } = await createAtaIx(
    connection,
    payer, // payer
    gtbtcMintPubkey,
    admin, // owner
    true
  );
  console.log('recipientTokenAccountPubkey:', recipientTokenAccountPubkey.toBase58());

  const mintGtbtcAccount = {
    admin: admin,
    gtbtcMint: gtbtcMintPubkey,
    gtbtcAuthority: gtbtcAuthorityPubkey,
    authStore: authStorePubkey,
    recipientTokenAccount: recipientTokenAccountPubkey,
    tokenProgram: TOKEN_PROGRAM_ID,
  };
  // console.log("mintGtbtcAccount", mintGtbtcAccount);
  const mintGtbtcParams = {
    amount: new anchor.BN(mintAmount),
    gtbtcMintSeed: gtbtcSeed,
  };

  const mintGtbtcIx = await program.methods.mintGtbtc(mintGtbtcParams).accountsStrict(mintGtbtcAccount).preInstructions([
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
    payerKey: payer,
    recentBlockhash: blockhash,
    instructions: allSimulteInstructions,
  }).compileToV0Message();
  const simulateTx = new VersionedTransaction(simulateMessageV0);
  console.log('simulateTx Transaction size:', simulateTx.serialize().length);

  const rawTx = bs58.encode(simulateTx.serialize())
  return rawTx
}

export async function createMintTx(
  connection: Connection,
  program: anchor.Program,
  payer: PublicKey,
  admin: PublicKey,
  mintAmount: number,
  recentBlockhash: string
) {
  const { pdaAddress: authStorePubkey } = getAuthStoreAddress(program.programId);
  const { pdaAddress: gtbtcMintPubkey } = getBtcMintAddress(program.programId);
  const { pdaAddress: gtbtcAuthorityPubkey } = getBtcAuthorityAddress(program.programId);

  const { ata: recipientTokenAccountPubkey, createAtaIx: createAtaIxInstruction } = await createAtaIx(
    connection,
    payer, // payer
    gtbtcMintPubkey,
    admin, // owner
    true
  );
  console.log('recipientTokenAccountPubkey:', recipientTokenAccountPubkey.toBase58());

  const mintGtbtcAccount = {
    admin: admin,
    gtbtcMint: gtbtcMintPubkey,
    gtbtcAuthority: gtbtcAuthorityPubkey,
    authStore: authStorePubkey,
    recipientTokenAccount: recipientTokenAccountPubkey,
    tokenProgram: TOKEN_PROGRAM_ID,
  };

  const cupIx = ComputeBudgetProgram.setComputeUnitPrice({
    microLamports: 200_000,
  });
  const cuIx = ComputeBudgetProgram.setComputeUnitLimit({
    units: 1_400_000,
  });

  const mintGtbtcParams = {
    amount: new anchor.BN(mintAmount),
    gtbtcMintSeed: gtbtcSeed,
  };

  const mintGtbtcIx = await program.methods.mintGtbtc(mintGtbtcParams).accountsStrict(mintGtbtcAccount).preInstructions([
    anchor.web3.ComputeBudgetProgram.setComputeUnitLimit({
      units: 4000000,
    }),
  ]).instruction();


  let allTxInstructions = [cuIx, cupIx];
  allTxInstructions.push(...[mintGtbtcIx]);

  const messageV0 = new TransactionMessage({
    payerKey: payer,
    recentBlockhash: recentBlockhash,
    instructions: allTxInstructions,
  }).compileToV0Message();
  const mintGtbtcTx = new VersionedTransaction(messageV0);

  const rawTx = bs58.encode(mintGtbtcTx.serialize())
  return rawTx
}

async function main() {
  const connection = new Connection(RPC_ENDPOINT_URL, 'confirmed'); // todo
  const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(new Keypair()),
    anchor.AnchorProvider.defaultOptions());
  anchor.setProvider(provider)
  const solBtcProgram = new anchor.Program(solGtBtcIDL, undefined);

  const { blockhash: newBlockhash, lastValidBlockHeight: newLastValidBlockHeight } = await connection.getLatestBlockhash();
  const payer = new Keypair()
  const admin = new Keypair()

  const rawTx = await createMintTx(
    connection,
    solBtcProgram,
    payer.publicKey,
    admin.publicKey,
    1000000000000,
    newBlockhash
  )
  console.log("raw tx: ", rawTx)
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
