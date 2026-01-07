import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, Transaction, SystemProgram, sendAndConfirmTransaction } from "@solana/web3.js";
import bs58 from "bs58";

// Connect to devnet for safety/testing, user can change env to mainnet-beta
const connection = new Connection("https://api.devnet.solana.com", "confirmed");

export class SolanaService {
  
  static isValidPrivateKey(key: string): boolean {
    try {
      const decoded = bs58.decode(key);
      return decoded.length === 64;
    } catch {
      return false;
    }
  }

  static getPublicKey(privateKey: string): string {
    const decoded = bs58.decode(privateKey);
    const keypair = Keypair.fromSecretKey(decoded);
    return keypair.publicKey.toString();
  }

  static async getBalance(publicKey: string): Promise<number> {
    try {
      const pubKey = new PublicKey(publicKey);
      const balance = await connection.getBalance(pubKey);
      return balance / LAMPORTS_PER_SOL;
    } catch (error) {
      console.error("Error getting balance:", error);
      return 0;
    }
  }

  // MOCK function to simulate creating a token on pump.fun
  // In reality, this would interact with the Pump.fun program via IDL
  static async createToken(
    privateKey: string,
    tokenMetadata: { name: string; symbol: string; description?: string; imageUrl?: string }
  ): Promise<{ signature: string; tokenAddress: string }> {
    // Simulate delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // For MVP/Demo purposes, we'll just generate a random address
    // and "pretend" we launched it. 
    // A real implementation would require signing a transaction to the pump.fun program.
    const mockTokenAddress = Keypair.generate().publicKey.toString();
    const mockSignature = "simulated_launch_signature_" + Date.now();
    
    return { signature: mockSignature, tokenAddress: mockTokenAddress };
  }

  // Execute a buy transaction
  // For MVP, we will simulate a "Self Transfer" or a transfer to a random address 
  // to prove the wallet works, since we don't have the actual pump.fun liquidity pool to swap against.
  static async buyToken(
    walletPrivateKey: string,
    amountSol: number,
    tokenAddress: string
  ): Promise<string> {
    const decoded = bs58.decode(walletPrivateKey);
    const senderKeypair = Keypair.fromSecretKey(decoded);
    
    // In a real scenario, this would be a swap instruction (e.g. Jupiter or Pump.fun SDK)
    // Here we perform a system transfer of 0.000001 SOL to self to verify liveliness/signatures
    // This allows testing the "sequence" logic without burning real funds on devnet if empty.
    
    // Check balance first to avoid errors
    const balance = await connection.getBalance(senderKeypair.publicKey);
    if (balance < 1000) { // arbitrary small amount
         // If balance is too low (likely 0 on devnet for random wallets), we'll throw a simulation success 
         // so the UI flow can be demonstrated without funding 10 wallets.
         console.log("Balance too low for real tx, simulating success for demo.");
         await new Promise(resolve => setTimeout(resolve, 1000));
         return "simulated_buy_signature_" + Date.now();
    }

    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: senderKeypair.publicKey,
        toPubkey: senderKeypair.publicKey, // Send to self to keep it simple
        lamports: 1000, // tiny amount
      })
    );

    const signature = await sendAndConfirmTransaction(connection, transaction, [senderKeypair]);
    return signature;
  }
}
