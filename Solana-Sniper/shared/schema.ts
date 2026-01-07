import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const wallets = pgTable("wallets", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  publicKey: text("public_key").notNull(),
  privateKey: text("private_key").notNull(), // Note: In a real prod app, encrypt this!
  balance: text("balance").default("0"),
  status: text("status").default("active"), // active, empty, error
  createdAt: timestamp("created_at").defaultNow(),
});

export const launches = pgTable("launches", {
  id: serial("id").primaryKey(),
  tokenName: text("token_name").notNull(),
  tokenSymbol: text("token_symbol").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  twitterUrl: text("twitter_url"),
  telegramUrl: text("telegram_url"),
  websiteUrl: text("website_url"),
  amountToBuy: text("amount_to_buy").notNull(), // Amount of SOL to buy per wallet
  status: text("status").default("draft"), // draft, launched, buying, completed
  tokenAddress: text("token_address"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  launchId: integer("launch_id"),
  walletId: integer("wallet_id"),
  type: text("type").notNull(), // create_token, buy
  signature: text("signature"),
  status: text("status").notNull(), // pending, success, failed
  error: text("error"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertWalletSchema = createInsertSchema(wallets).omit({ id: true, createdAt: true });
export const insertLaunchSchema = createInsertSchema(launches).omit({ id: true, createdAt: true, status: true, tokenAddress: true });

export type Wallet = typeof wallets.$inferSelect;
export type InsertWallet = z.infer<typeof insertWalletSchema>;

export type Launch = typeof launches.$inferSelect;
export type InsertLaunch = z.infer<typeof insertLaunchSchema>;

export type Transaction = typeof transactions.$inferSelect;
