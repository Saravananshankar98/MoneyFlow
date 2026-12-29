import { Transaction } from "../../features/transactions/types/transaction";

function unavailable(): never {
  throw new Error("SQLite transaction storage is unavailable on web.");
}

export class SqliteTransactionRepository {
  getAll(): Promise<Transaction[]> {
    return unavailable();
  }

  getById(): Promise<Transaction | null> {
    return unavailable();
  }

  add(): Promise<void> {
    return unavailable();
  }

  update(): Promise<void> {
    return unavailable();
  }

  delete(): Promise<void> {
    return unavailable();
  }

  replaceAll(): Promise<void> {
    return unavailable();
  }

  clear(): Promise<void> {
    return unavailable();
  }
}
