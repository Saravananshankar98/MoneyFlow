import AsyncStorage from "@react-native-async-storage/async-storage";
import { LocalTransactionRepository } from "../repositories/transaction";

const STORAGE_KEYS = [
  "moneyflow_accounts",
  "moneyflow_categories",
  "moneyflow_transactions",
  "moneyflow_budgets",
  "moneyflow_recurring_transactions",
  "moneyflow_savings_goals",
];

export async function resetAllData() {
  const transactionRepository = new LocalTransactionRepository();
  await transactionRepository.clear();
  await AsyncStorage.multiRemove(
    STORAGE_KEYS.filter(
      (key) => key !== "moneyflow_transactions"
    )
  );
}
