import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { SolanaService } from "./solana";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // --- Wallets ---
  app.get(api.wallets.list.path, async (req, res) => {
    const wallets = await storage.getWallets();
    res.json(wallets);
  });

  app.post(api.wallets.create.path, async (req, res) => {
    try {
      const input = api.wallets.create.input.parse(req.body);
      
      // Validate private key and derive public key
      if (!SolanaService.isValidPrivateKey(input.privateKey)) {
        return res.status(400).json({ message: "Invalid Private Key format (base58 required)" });
      }
      
      const derivedPublicKey = SolanaService.getPublicKey(input.privateKey);
      
      // Check for duplicates
      // (Simple check - in prod do DB constraint)
      
      const balance = await SolanaService.getBalance(derivedPublicKey);
      
      const wallet = await storage.createWallet({
        ...input,
        publicKey: derivedPublicKey,
        balance: balance.toString(),
      });
      
      res.status(201).json(wallet);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: (err as Error).message });
    }
  });

  app.post(api.wallets.bulkCreate.path, async (req, res) => {
    try {
      const { privateKeys } = req.body;
      let count = 0;
      
      for (const pk of privateKeys) {
         if (SolanaService.isValidPrivateKey(pk)) {
            const pub = SolanaService.getPublicKey(pk);
            const bal = await SolanaService.getBalance(pub);
      await storage.createWallet({
        label: `Wallet ${pub.slice(0, 4)}..${pub.slice(-4)}`,
        privateKey: pk,
        publicKey: pub,
        balance: bal.toString(),
      });
            count++;
         }
      }
      res.status(201).json({ count });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  });
  
  app.delete(api.wallets.delete.path, async (req, res) => {
     await storage.deleteWallet(Number(req.params.id));
     res.status(204).send();
  });

  app.post(api.wallets.refresh.path, async (req, res) => {
    const wallets = await storage.getWallets();
    for (const w of wallets) {
       const bal = await SolanaService.getBalance(w.publicKey);
       await storage.updateWalletBalance(w.id, bal.toString());
    }
    res.json({ message: "Balances refreshed" });
  });

  // --- Launches ---
  app.get(api.launches.list.path, async (req, res) => {
    const launches = await storage.getLaunches();
    res.json(launches);
  });

  app.post(api.launches.create.path, async (req, res) => {
    const input = api.launches.create.input.parse(req.body);
    const launch = await storage.createLaunch(input);
    res.status(201).json(launch);
  });

  // --- Auto Buy Logic ---
  app.post(api.launches.start.path, async (req, res) => {
    const launchId = Number(req.params.id);
    const launch = await storage.getLaunch(launchId);
    
    if (!launch) return res.status(404).json({ message: "Launch not found" });
    
    // Update status to 'launching'
    await storage.updateLaunchStatus(launchId, "launching");
    
    // 1. Get Wallets
    const wallets = await storage.getWallets();
    if (wallets.length === 0) {
       return res.status(400).json({ message: "No wallets available" });
    }
    
    // Start background process (don't block response)
    (async () => {
       try {
         // Step 1: Create Token (Simulated)
         // Use the first wallet as the "Dev" wallet
         const devWallet = wallets[0];
         await storage.createTransaction({
            launchId, 
            walletId: devWallet.id, 
            type: "create_token", 
            status: "pending" 
         });
         
         const tokenResult = await SolanaService.createToken(devWallet.privateKey, {
            name: launch.tokenName,
            symbol: launch.tokenSymbol
         });
         
         await storage.updateLaunchStatus(launchId, "buying", tokenResult.tokenAddress);
         await storage.createTransaction({
            launchId, 
            walletId: devWallet.id, 
            type: "create_token", 
            status: "success",
            signature: tokenResult.signature
         });

         // Step 2: Auto Buy Sequence
         const amountToBuy = parseFloat(launch.amountToBuy);
         
         for (const wallet of wallets) {
            // Log pending
            const tx = await storage.createTransaction({
              launchId,
              walletId: wallet.id,
              type: "buy",
              status: "pending"
            });
            
            try {
              // Execute Buy
              const sig = await SolanaService.buyToken(wallet.privateKey, amountToBuy, tokenResult.tokenAddress);
              
              // Update success
              await storage.updateTransactionStatus(tx.id, "success", sig);
              
              // Delay between buys (randomized 2-5s to avoid detection/congestion)
              await new Promise(r => setTimeout(r, Math.random() * 3000 + 2000));
              
            } catch (e) {
               await storage.updateTransactionStatus(tx.id, "failed", undefined, (e as Error).message);
            }
         }
         
         await storage.updateLaunchStatus(launchId, "completed");
         
       } catch (error) {
         console.error("Auto buy sequence failed:", error);
         await storage.updateLaunchStatus(launchId, "failed");
       }
    })();
    
    res.json(launch);
  });

  app.get(api.transactions.list.path, async (req, res) => {
    const launchId = req.query.launchId ? Number(req.query.launchId) : undefined;
    const txs = await storage.getTransactions(launchId);
    res.json(txs);
  });

  return httpServer;
}
