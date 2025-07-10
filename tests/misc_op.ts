import {
  createTransferInstruction,
  TOKEN_PROGRAM_ID,
} from '@solana/spl-token';
import {
  Connection,
  Keypair,
  PublicKey,
  sendAndConfirmTransaction,
  Transaction,
} from '@solana/web3.js';

import { createAssociatedSplTokenAccount } from './utils';

// const connection = new Connection("https://api.mainnet-beta.solana.com", "confirmed"); // todo
const connection = new Connection("http://127.0.0.1:8899", "confirmed"); // todo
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

const authStorePubkey = new PublicKey("6REQeGpiHa24znV4PSaVNcV3SXE4zhZGf5N2XVrr3H4E");
console.log("authStorePubkey", authStorePubkey.toBase58());

const gtbtcMintPubkey = new PublicKey("2JpytTWGti4SMmR88VTuCrq5DARW4jYTVpF9LsQLzEBQ");
console.log("gtbtcMintPubkey", gtbtcMintPubkey.toBase58());

const sourceGtBtcTokenAccountPubkey = new PublicKey("GfXpEVxMt4oiqdckfruUTU3qq8Ydv4KeZDudb4zK2LEn");

const backupWalletPubkey = new PublicKey("DpkR7HumcGpkUnuofEKNwf1YjCsPd7cYyrD45YSrZZjy");


async function transfer_token() {
  const destinationGtBtcTokenAccount = await createAssociatedSplTokenAccount(
    backupWalletPubkey, // owner
    gtbtcMintPubkey,              // token mint
    connection,
    mockOwnerKeypair,        // payer
    true,
  );
  console.log("destinationGtBtcTokenAccount", destinationGtBtcTokenAccount);

  {
    const userGtBtcBalance = await connection.getTokenAccountBalance(
      sourceGtBtcTokenAccountPubkey
    );
    console.log("userGtBtcBalance", userGtBtcBalance.value.amount);
  
    const destinationGtBtcBalance = await connection.getTokenAccountBalance(
      destinationGtBtcTokenAccount
    );
    console.log("destinationGtBtcBalance", destinationGtBtcBalance.value.amount);
  }

  const amount = BigInt(1_000_000_000); // 1 * 10^9
  const transferIx = createTransferInstruction(
    sourceGtBtcTokenAccountPubkey,
    destinationGtBtcTokenAccount,
    mockOwnerKeypair.publicKey, // authority
    amount,
    [],
    TOKEN_PROGRAM_ID,
  );


  const tx = new Transaction().add(transferIx);
  const sig = await sendAndConfirmTransaction(connection, tx, [mockOwnerKeypair]);

  // console.log("sig", sig);

  {
    const userGtBtcBalance = await connection.getTokenAccountBalance(
      sourceGtBtcTokenAccountPubkey
    );
    console.log("userGtBtcBalance", userGtBtcBalance.value.amount);
  
    const destinationGtBtcBalance = await connection.getTokenAccountBalance(
      destinationGtBtcTokenAccount
    );
    console.log("destinationGtBtcBalance", destinationGtBtcBalance.value.amount);
  }

}

transfer_token().then(() => {
  console.log("transfer_token done");
});