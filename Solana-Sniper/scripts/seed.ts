import { storage } from "../server/storage";
import { SolanaService } from "../server/solana";
import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";

async function main() {
  console.log("Seeding database...");
  
  const existingWallets = await storage.getWallets();
  if (existingWallets.length > 0) {
    console.log("Wallets already exist, skipping wallet seed.");
  } else {
    // Create 3 demo wallets
    for (let i = 0; i < 3; i++) {
       const kp = Keypair.generate();
       const pk = bs58.encode(kp.secretKey);
       await storage.createWallet({
          label: `Demo Wallet ${i+1}`,
          privateKey: pk,
          publicKey: kp.publicKey.toString(),
          balance: (Math.random() * 2).toFixed(4),
          status: "active"
       });
    }
    console.log("Seeded 3 wallets.");
  }

  const existingLaunches = await storage.getLaunches();
  if (existingLaunches.length > 0) {
    console.log("Launches already exist, skipping launch seed.");
  } else {
    await storage.createLaunch({
      tokenName: "Replit Coin",
      tokenSymbol: "RPLT",
      description: "The official coin of Replit builders.",
      amountToBuy: "0.1",
      status: "draft"
    });
    console.log("Seeded 1 launch.");
  }
  
  console.log("Done seeding.");
  process.exit(0);
}

main().catch(console.error);
