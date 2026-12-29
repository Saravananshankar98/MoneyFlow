import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

import { Transaction } from "../../features/transactions/types/transaction";

import { ITransactionRepository } from "./ITransactionRepository";

const STORAGE_KEY = "moneyflow_transactions";

class AsyncStorageTransactionRepository implements ITransactionRepository {
  async getAll(): Promise<Transaction[]> {
    try {
      const data =
        await AsyncStorage.getItem(STORAGE_KEY);

      if (!data) {
        return [];
      }

      const parsed = JSON.parse(data);

      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error(
        "Failed to load transactions:",
        error
      );

      return [];
    }
  }

  async getById(
    id: string
  ): Promise<Transaction | null> {
    const transactions = await this.getAll();

    return (
      transactions.find(
        (transaction) => transaction.id === id
      ) ?? null
    );
  }

  async add(
    transaction: Transaction
  ): Promise<void> {
    const transactions = await this.getAll();

    transactions.unshift(transaction);

    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(transactions)
    );
  }

  async update(
    transaction: Transaction
  ): Promise<void> {
    const transactions = await this.getAll();

    const updated = transactions.map((item) =>
      item.id === transaction.id
        ? transaction
        : item
    );

    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updated)
    );
  }

  async delete(id: string): Promise<void> {
    const transactions = await this.getAll();

    const updated = transactions.filter(
      (item) => item.id !== id
    );

    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updated)
    );
  }

  async replaceAll(transactions: Transaction[]): Promise<void> {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(transactions)
    );
  }

  async clear(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEY);
  }
}

export class LocalTransactionRepository implements ITransactionRepository {
  private repository: ITransactionRepository & {
    replaceAll(transactions: Transaction[]): Promise<void>;
    clear(): Promise<void>;
  };

  constructor() {
    if (Platform.OS === "web") {
      this.repository = new AsyncStorageTransactionRepository();
      return;
    }

    const sqliteModule = require("./SqliteTransactionRepository") as {
      SqliteTransactionRepository: new () => ITransactionRepository & {
        replaceAll(transactions: Transaction[]): Promise<void>;
        clear(): Promise<void>;
      };
    };
    this.repository = new sqliteModule.SqliteTransactionRepository();
  }

  getAll(): Promise<Transaction[]> {
    return this.repository.getAll();
  }

  getById(id: string): Promise<Transaction | null> {
    return this.repository.getById(id);
  }

  add(transaction: Transaction): Promise<void> {
    return this.repository.add(transaction);
  }

  update(transaction: Transaction): Promise<void> {
    return this.repository.update(transaction);
  }

  delete(id: string): Promise<void> {
    return this.repository.delete(id);
  }

  replaceAll(transactions: Transaction[]): Promise<void> {
    return this.repository.replaceAll(transactions);
  }

  clear(): Promise<void> {
    return this.repository.clear();
  }
}