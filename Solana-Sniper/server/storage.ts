import { db } from "./db";
import { wallets, launches, transactions, type Wallet, type InsertWallet, type Launch, type InsertLaunch, type Transaction } from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Wallets
  getWallets(): Promise<Wallet[]>;
  getWallet(id: number): Promise<Wallet | undefined>;
  createWallet(wallet: InsertWallet): Promise<Wallet>;
  deleteWallet(id: number): Promise<void>;
  updateWalletBalance(id: number, balance: string): Promise<Wallet>;

  // Launches
  getLaunches(): Promise<Launch[]>;
  getLaunch(id: number): Promise<Launch | undefined>;
  createLaunch(launch: InsertLaunch): Promise<Launch>;
  updateLaunchStatus(id: number, status: string, tokenAddress?: string): Promise<Launch>;

  // Transactions
  getTransactions(launchId?: number): Promise<Transaction[]>;
  createTransaction(tx: { launchId: number | null, walletId: number, type: string, signature?: string, status: string, error?: string }): Promise<Transaction>;
  updateTransactionStatus(id: number, status: string, signature?: string, error?: string): Promise<Transaction>;
}

export class DatabaseStorage implements IStorage {
  async getWallets(): Promise<Wallet[]> {
    return await db.select().from(wallets).orderBy(desc(wallets.createdAt));
  }

  async getWallet(id: number): Promise<Wallet | undefined> {
    const [wallet] = await db.select().from(wallets).where(eq(wallets.id, id));
    return wallet;
  }

  async createWallet(insertWallet: InsertWallet): Promise<Wallet> {
    const [wallet] = await db.insert(wallets).values(insertWallet).returning();
    return wallet;
  }

  async deleteWallet(id: number): Promise<void> {
    await db.delete(wallets).where(eq(wallets.id, id));
  }

  async updateWalletBalance(id: number, balance: string): Promise<Wallet> {
    const [wallet] = await db.update(wallets)
      .set({ balance })
      .where(eq(wallets.id, id))
      .returning();
    return wallet;
  }

  async getLaunches(): Promise<Launch[]> {
    return await db.select().from(launches).orderBy(desc(launches.createdAt));
  }

  async getLaunch(id: number): Promise<Launch | undefined> {
    const [launch] = await db.select().from(launches).where(eq(launches.id, id));
    return launch;
  }

  async createLaunch(insertLaunch: InsertLaunch): Promise<Launch> {
    const [launch] = await db.insert(launches).values(insertLaunch).returning();
    return launch;
  }

  async updateLaunchStatus(id: number, status: string, tokenAddress?: string): Promise<Launch> {
    const updates: Partial<Launch> = { status };
    if (tokenAddress) updates.tokenAddress = tokenAddress;
    
    const [launch] = await db.update(launches)
      .set(updates)
      .where(eq(launches.id, id))
      .returning();
    return launch;
  }

  async getTransactions(launchId?: number): Promise<Transaction[]> {
    if (launchId) {
      return await db.select().from(transactions)
        .where(eq(transactions.launchId, launchId))
        .orderBy(desc(transactions.createdAt));
    }
    return await db.select().from(transactions).orderBy(desc(transactions.createdAt));
  }

  async createTransaction(tx: { launchId: number | null, walletId: number, type: string, signature?: string, status: string, error?: string }): Promise<Transaction> {
    const [transaction] = await db.insert(transactions).values(tx).returning();
    return transaction;
  }

  async updateTransactionStatus(id: number, status: string, signature?: string, error?: string): Promise<Transaction> {
    const updates: any = { status };
    if (signature) updates.signature = signature;
    if (error) updates.error = error;

    const [transaction] = await db.update(transactions)
      .set(updates)
      .where(eq(transactions.id, id))
      .returning();
    return transaction;
  }
}

export const storage = new DatabaseStorage();
