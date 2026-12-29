import AsyncStorage from "@react-native-async-storage/async-storage";
import { openDatabaseSync } from "expo-sqlite";

import { Transaction } from "../../features/transactions/types/transaction";
import { ITransactionRepository } from "./ITransactionRepository";

const LEGACY_STORAGE_KEY = "moneyflow_transactions";
const MIGRATION_KEY = "transactions_async_storage_migrated";

interface SqliteTransactionRow {
  id: string;
  type: string;
  amount: number;
  details: string;
  accountId: string;
  toAccountId: string | null;
  paymentType: string | null;
  category: string | null;
  notes: string | null;
  attachmentUri: string | null;
  attachmentName: string | null;
  recurringId: string | null;
  date: string;
  createdAt: string;
  updatedAt: string;
}

const db = openDatabaseSync("moneyflow.db");

function mapRow(row: SqliteTransactionRow): Transaction {
  return {
    id: row.id,
    type: row.type as Transaction["type"],
    amount: row.amount,
    details: row.details,
    accountId: row.accountId,
    toAccountId: row.toAccountId ?? undefined,
    paymentType: row.paymentType as Transaction["paymentType"],
    category: row.category ?? undefined,
    notes: row.notes ?? undefined,
    attachmentUri: row.attachmentUri ?? undefined,
    attachmentName: row.attachmentName ?? undefined,
    recurringId: row.recurringId ?? undefined,
    date: row.date,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class SqliteTransactionRepository implements ITransactionRepository {
  private initializePromise: Promise<void> | null = null;

  private async initialize(): Promise<void> {
    if (!this.initializePromise) {
      this.initializePromise = this.initializeDatabase();
    }

    await this.initializePromise;
  }

  private async initializeDatabase(): Promise<void> {
    db.execSync(`
      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY NOT NULL,
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        details TEXT NOT NULL,
        accountId TEXT NOT NULL,
        toAccountId TEXT,
        paymentType TEXT,
        category TEXT,
        notes TEXT,
        attachmentUri TEXT,
        attachmentName TEXT,
        recurringId TEXT,
        date TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS transactions_date_idx ON transactions(date DESC);
      CREATE TABLE IF NOT EXISTS metadata (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);

    const migration = db.getFirstSync<{ value: string }>(
      "SELECT value FROM metadata WHERE key = ?",
      [MIGRATION_KEY]
    );

    const transactionCount = db.getFirstSync<{ count: number }>(
      "SELECT COUNT(*) AS count FROM transactions"
    );

    if (migration && (transactionCount?.count ?? 0) > 0) {
      return;
    }

    const legacyData = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
    if (!legacyData) {
      db.runSync(
        "INSERT OR REPLACE INTO metadata(key, value) VALUES (?, ?)",
        [MIGRATION_KEY, "1"]
      );
      return;
    }

    const parsed = JSON.parse(legacyData);
    if (!Array.isArray(parsed)) {
      throw new Error("Legacy transaction storage is invalid.");
    }

    db.withTransactionSync(() => {
      parsed.forEach((transaction: Transaction) => {
        this.insertSync(transaction);
      });
      db.runSync(
        "INSERT OR REPLACE INTO metadata(key, value) VALUES (?, ?)",
        [MIGRATION_KEY, "1"]
      );
    });

    await AsyncStorage.removeItem(LEGACY_STORAGE_KEY);
  }

  private insertSync(transaction: Transaction): void {
    db.runSync(
      `INSERT OR REPLACE INTO transactions(
        id, type, amount, details, accountId, toAccountId, paymentType,
        category, notes, attachmentUri, attachmentName, recurringId,
        date, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        transaction.id,
        transaction.type,
        transaction.amount,
        transaction.details,
        transaction.accountId,
        transaction.toAccountId ?? null,
        transaction.paymentType ?? null,
        transaction.category ?? null,
        transaction.notes ?? null,
        transaction.attachmentUri ?? null,
        transaction.attachmentName ?? null,
        transaction.recurringId ?? null,
        transaction.date,
        transaction.createdAt,
        transaction.updatedAt,
      ]
    );
  }

  async getAll(): Promise<Transaction[]> {
    await this.initialize();
    const rows = db.getAllSync<SqliteTransactionRow>(
      "SELECT * FROM transactions ORDER BY date DESC, createdAt DESC"
    );
    return rows.map(mapRow);
  }

  async getById(id: string): Promise<Transaction | null> {
    await this.initialize();
    const row = db.getFirstSync<SqliteTransactionRow>(
      "SELECT * FROM transactions WHERE id = ?",
      [id]
    );
    return row ? mapRow(row) : null;
  }

  async add(transaction: Transaction): Promise<void> {
    await this.initialize();
    this.insertSync(transaction);
  }

  async update(transaction: Transaction): Promise<void> {
    await this.initialize();
    this.insertSync(transaction);
  }

  async delete(id: string): Promise<void> {
    await this.initialize();
    db.runSync("DELETE FROM transactions WHERE id = ?", [id]);
  }

  async replaceAll(transactions: Transaction[]): Promise<void> {
    await this.initialize();
    db.withTransactionSync(() => {
      db.runSync("DELETE FROM transactions");
      transactions.forEach((transaction) => this.insertSync(transaction));
    });
  }

  async clear(): Promise<void> {
    await this.initialize();
    db.runSync("DELETE FROM transactions");
  }
}
