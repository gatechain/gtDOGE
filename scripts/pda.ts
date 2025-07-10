import {
    PublicKey,
} from '@solana/web3.js';

const SEED_AUTH_STORE = "auth_store";
const SEED_GTBTC_AUTHORITY = "gtbtc_authority";
const SEED_MINT = "mint";
export const gtbtcSeed = "gate224501910";


export function getPdaAddress(
    seeds: Buffer[],
    programId: PublicKey
): { pdaAddress: PublicKey; bump: number } {
    const [pdaAddress, bump] = PublicKey.findProgramAddressSync(seeds, programId);
    return { pdaAddress, bump };
}


export function getAuthStoreAddress(programId: PublicKey) {
    return getPdaAddress([Buffer.from(SEED_AUTH_STORE)], programId)
}

export function getBtcMintAddress(programId: PublicKey) {
    return getPdaAddress([Buffer.from(SEED_MINT), Buffer.from(gtbtcSeed)], programId)
}

export function getBtcAuthorityAddress(programId: PublicKey) {
    return getPdaAddress([Buffer.from(SEED_GTBTC_AUTHORITY)], programId)
}