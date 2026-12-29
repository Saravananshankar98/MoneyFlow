import {
  useCallback,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";

import {
  Button,
  Card,
  Dialog,
  Divider,
  Icon,
  IconButton,
  Portal,
  Searchbar,
  Text,
  useTheme,
} from "react-native-paper";

import {
  useFocusEffect,
} from "expo-router";

import {
  useTransactionStore,
} from "../../src/store/transactionStore";

import {
  useAccountStore,
} from "../../src/store/accountStore";

import {
  useCategoryStore,
} from "../../src/store/categoryStore";

import {
  useNotificationStore,
} from "../../src/store/notificationStore";
import { useCurrencyFormatter } from "../../src/store/settingsStore";

import ExpenseModal from "../../src/features/transactions/components/ExpenseModal";

import IncomeModal from "../../src/features/transactions/components/IncomeModal";

import TransferModal from "../../src/features/transactions/components/TransferModal";
import {
  useTransactionFilters,
} from "../../src/features/transactions/components/TransactionFilters";

import { Transaction } from "../../src/features/transactions/types/transaction";

type GroupedTransactions = {
  title: string;
  data: Transaction[];
};

type TransactionListRow =
  | {
      kind: "header";
      key: string;
      title: string;
    }
  | {
      kind: "transaction";
      key: string;
      transaction: Transaction;
    };

export default function TransactionsScreen() {
  const theme = useTheme();
  const { formatMoney } = useCurrencyFormatter();

  const transactions =
    useTransactionStore((state) => state.transactions);
  const loadTransactions =
    useTransactionStore((state) => state.loadTransactions);
  const deleteTransaction =
    useTransactionStore((state) => state.deleteTransaction);
  const loading =
    useTransactionStore((state) => state.loading);

  const {
    accounts,
    loadAccounts,
  } = useAccountStore();

  const {
    categories,
    loadCategories,
  } = useCategoryStore();

  const {
    showNotification,
  } = useNotificationStore();

  // ========================================
  // STATE
  // ========================================

  const [
    search,
    setSearch,
  ] = useState("");

  const {
    filteredTransactions,
    filterControls,
  } = useTransactionFilters({
    transactions,
    accounts,
    categories,
    search,
  });

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    expenseVisible,
    setExpenseVisible,
  ] = useState(false);

  const [
    incomeVisible,
    setIncomeVisible,
  ] = useState(false);

  const [
    transferVisible,
    setTransferVisible,
  ] = useState(false);

  const [
    selectedTransaction,
    setSelectedTransaction,
  ] =
    useState<Transaction | null>(
      null
    );

  const [
    transactionToDelete,
    setTransactionToDelete,
  ] = useState<Transaction | null>(null);

  const [
    deleteDialogVisible,
    setDeleteDialogVisible,
  ] = useState(false);

  const [
    deleting,
    setDeleting,
  ] = useState(false);

  // ========================================
  // LOAD DATA
  // ========================================

  const loadData =
    useCallback(async () => {
      await Promise.all([
        loadTransactions(),
        loadAccounts(),
        loadCategories(),
      ]);
    }, [
      loadTransactions,
      loadAccounts,
      loadCategories,
    ]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // ========================================
  // REFRESH
  // ========================================

  const handleRefresh =
    async () => {
      setRefreshing(true);

      try {
        await loadData();
      } finally {
        setRefreshing(false);
      }
    };

  // ========================================
  // MONEY
  // ========================================

  // ========================================
  // ACCOUNT
  // ========================================

  const getAccountName = (
    accountId: string
  ) => {
    return (
      accounts.find(
        (account) =>
          account.id === accountId
      )?.name ??
      "Unknown account"
    );
  };

  // ========================================
  // CATEGORY
  // ========================================

  const getCategoryName = (
    categoryId?: string
  ) => {
    if (!categoryId) {
      return "Other";
    }

    return (
      categories.find(
        (category) =>
          category.id ===
          categoryId
      )?.name ??
      "Other"
    );
  };

  // ========================================
  // FILTER + SEARCH
  // ========================================

  // ========================================
  // DATE HELPERS
  // ========================================

  const isSameDay = (
    first: Date,
    second: Date
  ) => {
    return (
      first.getFullYear() ===
        second.getFullYear() &&
      first.getMonth() ===
        second.getMonth() &&
      first.getDate() ===
        second.getDate()
    );
  };

  const getDateGroup = (
    dateString: string
  ) => {
    const date =
      new Date(dateString);

    const today =
      new Date();

    const yesterday =
      new Date();

    yesterday.setDate(
      yesterday.getDate() - 1
    );

    if (
      isSameDay(
        date,
        today
      )
    ) {
      return "Today";
    }

    if (
      isSameDay(
        date,
        yesterday
      )
    ) {
      return "Yesterday";
    }

    return date.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  // ========================================
  // GROUP
  // ========================================

  const groupedTransactions =
    useMemo(() => {
      const groups =
        new Map<
          string,
          Transaction[]
        >();

      filteredTransactions.forEach(
        (transaction) => {
          const group =
            getDateGroup(
              transaction.date
            );

          const existing =
            groups.get(group);

          if (existing) {
            existing.push(
              transaction
            );
          } else {
            groups.set(
              group,
              [transaction]
            );
          }
        }
      );

      return Array.from(
        groups.entries()
      ).map(
        ([
          title,
          data,
        ]) => ({
          title,
          data,
        })
      );
    }, [
      filteredTransactions,
    ]);

  const flatTransactionRows =
    useMemo<TransactionListRow[]>(() => {
      const rows: TransactionListRow[] = [];

      groupedTransactions.forEach((group) => {
        rows.push({
          kind: "header",
          key: `header-${group.title}`,
          title: group.title,
        });

        group.data.forEach((transaction) => {
          rows.push({
            kind: "transaction",
            key: `transaction-${transaction.id}`,
            transaction,
          });
        });
      });

      return rows;
    }, [groupedTransactions]);

  const transactionListLayouts =
    useMemo(() => {
      let offset = 0;

      return flatTransactionRows.map((row, index) => {
        const length =
          row.kind === "header" ? 24 : 79;
        const layout = {
          length,
          offset,
          index,
        };

        offset += length;
        return layout;
      });
    }, [flatTransactionRows]);

  // ========================================
  // TOTALS
  // ========================================

  const totalIncome =
    filteredTransactions
      .filter(
        (transaction) =>
          transaction.type ===
          "income"
      )
      .reduce(
        (total, transaction) =>
          total +
          transaction.amount,
        0
      );

  const totalExpense =
    filteredTransactions
      .filter(
        (transaction) =>
          transaction.type ===
          "expense"
      )
      .reduce(
        (total, transaction) =>
          total +
          transaction.amount,
        0
      );

  // ========================================
  // DELETE
  // ========================================

  const handleDelete = (
    transaction: Transaction
  ) => {
    setTransactionToDelete(transaction);
    setDeleteDialogVisible(true);
  };

  const handleDeleteConfirm = async () => {
    if (!transactionToDelete || deleting) {
      return;
    }

    setDeleting(true);

    try {
      const result = await deleteTransaction(transactionToDelete.id);

      if (!result.success) {
        showNotification(
          result.error ?? "Unable to delete transaction.",
          "error"
        );
        return;
      }

      setDeleteDialogVisible(false);
      setTransactionToDelete(null);
      await loadData();

      showNotification(
        "Transaction deleted successfully.",
        "success"
      );
    } finally {
      setDeleting(false);
    }
  };

  const dismissDeleteDialog = () => {
    if (deleting) {
      return;
    }

    setDeleteDialogVisible(false);
    setTransactionToDelete(null);
  };

  // ========================================
  // EDIT
  // ========================================

  const handleEdit = (
    transaction: Transaction
  ) => {
    setSelectedTransaction(
      transaction
    );

    if (
      transaction.type ===
      "expense"
    ) {
      setExpenseVisible(
        true
      );

      return;
    }

    if (
      transaction.type ===
      "income"
    ) {
      setIncomeVisible(
        true
      );

      return;
    }

    if (
      transaction.type ===
      "transfer"
    ) {
      setTransferVisible(
        true
      );
    }
  };

  // ========================================
  // CLOSE EXPENSE
  // ========================================

  const closeExpense = () => {
    setExpenseVisible(
      false
    );

    setSelectedTransaction(
      null
    );

    loadData();
  };

  // ========================================
  // CLOSE INCOME
  // ========================================

  const closeIncome = () => {
    setIncomeVisible(
      false
    );

    setSelectedTransaction(
      null
    );

    loadData();
  };

  // ========================================
  // CLOSE TRANSFER
  // ========================================

  const closeTransfer = () => {
    setTransferVisible(
      false
    );

    setSelectedTransaction(
      null
    );

    loadData();
  };

  // ========================================
  // TRANSACTION ITEM
  // ========================================

  const renderTransaction = (
    transaction: Transaction
  ) => {
    const isExpense =
      transaction.type ===
      "expense";

    const isTransfer =
      transaction.type ===
      "transfer";

    const accountName =
      getAccountName(
        transaction.accountId
      );

    const categoryName =
      getCategoryName(
        transaction.category
      );

    const transactionDate =
      new Date(
        transaction.date
      );

    const time =
      transactionDate.toLocaleTimeString(
        "en-IN",
        {
          hour: "2-digit",
          minute: "2-digit",
        }
      );

    const toAccountName =
      transaction.toAccountId
        ? getAccountName(
            transaction.toAccountId
          )
        : "";

    return (
      <View
        key={
          transaction.id
        }
      >
        <View
          style={
            styles.transactionRow
          }
        >
          {/* ================================= */}
          {/* LEFT */}
          {/* ================================= */}

          <View
            style={
              styles.leftSection
            }
          >
            <View
              style={[
                styles.iconContainer,
                {
                  backgroundColor:
                    isTransfer
                      ? "#DBEAFE"
                      : isExpense
                        ? "#FEE2E2"
                        : "#DCFCE7",
                },
              ]}
            >
              <Icon
                source={
                  isTransfer
                    ? "swap-horizontal"
                    : isExpense
                      ? "arrow-up"
                      : "arrow-down"
                }
                size={21}
                color={
                  isTransfer
                    ? "#2563EB"
                    : isExpense
                      ? "#D32F2F"
                      : "#16A34A"
                }
              />
            </View>

            <View
              style={
                styles.transactionInfo
              }
            >
              <Text
                variant="titleSmall"
                style={
                  styles.transactionTitle
                }
                numberOfLines={1}
              >
                {transaction.details ||
                  "Transaction"}
              </Text>

              {/* Account */}
              <Text
                variant="bodySmall"
                style={
                  styles.secondaryText
                }
                numberOfLines={1}
              >
                {accountName}

                {isTransfer &&
                toAccountName
                  ? ` → ${toAccountName}`
                  : ` • ${categoryName}`}
              </Text>

              {/* Time + payment */}
              <Text
                variant="bodySmall"
                style={
                  styles.dateText
                }
                numberOfLines={1}
              >
                {time}

                {transaction.paymentType
                  ? ` • ${transaction.paymentType}`
                  : ""}

                {transaction.notes
                  ? ` • ${transaction.notes}`
                  : ""}
              </Text>
            </View>
          </View>

          {/* ================================= */}
          {/* RIGHT */}
          {/* ================================= */}

          <View
            style={
              styles.rightSection
            }
          >
            <Text
              variant="titleSmall"
              style={
                isExpense
                  ? styles.expense
                  : isTransfer
                    ? styles.transfer
                    : styles.income
              }
            >
              {isTransfer
                ? ""
                : isExpense
                  ? "-"
                  : "+"}

              {formatMoney(
                transaction.amount
              )}
            </Text>

            <View
              style={
                styles.actions
              }
            >
              <IconButton
                icon="pencil-outline"
                size={18}
                onPress={() =>
                  handleEdit(
                    transaction
                  )
                }
              />

              <IconButton
                icon="delete-outline"
                size={18}
                iconColor="#D32F2F"
                onPress={() =>
                  handleDelete(
                    transaction
                  )
                }
              />
            </View>
          </View>
        </View>

        <Divider />
      </View>
    );
  };

  // ========================================
  // UI
  // ========================================

  return (
    <>
      <View
        style={[
          styles.container,
          styles.screenPadding,
          {
            backgroundColor:
              theme.colors.background,
          },
        ]}
      >
        {/* ================================= */}
        {/* HEADER */}
        {/* ================================= */}

        <View
          style={
            styles.header
          }
        >
          <View>
            <Text
              variant="headlineMedium"
              style={
                styles.title
              }
            >
              Transactions
            </Text>

            <Text
              variant="bodySmall"
              style={
                styles.subtitle
              }
            >
              {
                filteredTransactions.length
              }{" "}
              transactions
            </Text>
          </View>
        </View>

        {/* ================================= */}
        {/* SEARCH */}
        {/* ================================= */}

        <Searchbar
          placeholder="Search transactions"
          value={search}
          onChangeText={
            setSearch
          }
          style={
            styles.searchbar
          }
        />

        {/* ================================= */}
        {/* FILTERS */}
        {/* ================================= */}

        {filterControls}

        {/* ================================= */}
        {/* SUMMARY */}
        {/* ================================= */}

        <Card
          style={
            styles.summaryCard
          }
        >
          <Card.Content>
            <View
              style={
                styles.summaryRow
              }
            >
              <View>
                <Text
                  variant="bodySmall"
                  style={
                    styles.secondaryText
                  }
                >
                  Income
                </Text>

                <Text
                  variant="titleMedium"
                  style={
                    styles.income
                  }
                >
                  +{formatMoney(
                    totalIncome
                  )}
                </Text>
              </View>

              <View>
                <Text
                  variant="bodySmall"
                  style={
                    styles.secondaryText
                  }
                >
                  Expense
                </Text>

                <Text
                  variant="titleMedium"
                  style={
                    styles.expense
                  }
                >
                  -{formatMoney(
                    totalExpense
                  )}
                </Text>
              </View>

              <View>
                <Text
                  variant="bodySmall"
                  style={
                    styles.secondaryText
                  }
                >
                  Count
                </Text>

                <Text
                  variant="titleMedium"
                  style={
                    styles.bold
                  }
                >
                  {
                    filteredTransactions.length
                  }
                </Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* ================================= */}
        {/* EMPTY */}
        {/* ================================= */}

        {loading &&
        transactions.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Card.Content style={styles.loadingContent}>
              <ActivityIndicator
                animating
                size="large"
              />
              <Text
                variant="bodyMedium"
                style={styles.loadingText}
              >
                Loading transactions...
              </Text>
            </Card.Content>
          </Card>
        ) : groupedTransactions.length ===
        0 ? (
          <Card
            style={
              styles.emptyCard
            }
          >
            <Card.Content
              style={
                styles.emptyContent
              }
            >
              <Icon
                source="receipt-text-outline"
                size={52}
                color="#999"
              />

              <Text
                variant="titleMedium"
                style={
                  styles.emptyTitle
                }
              >
                No transactions
              </Text>

              <Text
                variant="bodyMedium"
                style={
                  styles.emptyText
                }
              >
                {search
                  ? "No transactions match your search."
                  : "Your transactions will appear here."}
              </Text>

              {search && (
                <Button
                  mode="outlined"
                  onPress={() =>
                    setSearch("")
                  }
                  style={
                    styles.clearButton
                  }
                >
                  Clear Search
                </Button>
              )}
            </Card.Content>
          </Card>
        ) : (
          <FlatList
            data={flatTransactionRows}
            renderItem={({ item }) =>
              item.kind === "header" ? (
                <Text
                  variant="titleSmall"
                  style={styles.groupTitle}
                >
                  {item.title}
                </Text>
              ) : (
                renderTransaction(item.transaction)
              )
            }
            keyExtractor={(item) => item.key}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
              />
            }
            initialNumToRender={15}
            maxToRenderPerBatch={15}
            windowSize={5}
            getItemLayout={(_, index) =>
              transactionListLayouts[index]
            }
            removeClippedSubviews
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      {/* ================================== */}
      {/* EXPENSE */}
      {/* ================================== */}

      <ExpenseModal
        visible={
          expenseVisible
        }
        transaction={
          selectedTransaction
        }
        onDismiss={
          closeExpense
        }
      />

      {/* ================================== */}
      {/* INCOME */}
      {/* ================================== */}

      <IncomeModal
        visible={
          incomeVisible
        }
        transaction={
          selectedTransaction
        }
        onDismiss={
          closeIncome
        }
      />

      {/* ================================== */}
      {/* TRANSFER */}
      {/* ================================== */}

      <TransferModal
        visible={
          transferVisible
        }
        transaction={
          selectedTransaction
        }
        onDismiss={
          closeTransfer
        }
      />

      <Portal>
        <Dialog
          visible={deleteDialogVisible}
          onDismiss={dismissDeleteDialog}
        >
          <Dialog.Title>Delete Transaction?</Dialog.Title>
          <Dialog.Content>
            <Text>
              Are you sure you want to delete{" "}
              <Text style={styles.bold}>
                {transactionToDelete?.details || "this transaction"}
              </Text>
              ?
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={dismissDeleteDialog}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              textColor="#D32F2F"
              onPress={handleDeleteConfirm}
              loading={deleting}
              disabled={deleting}
            >
              Delete
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

    </>
  );
}

// ========================================
// STYLES
// ========================================

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
    },

    screenPadding: {
      padding: 16,
    },

    list: {
      flex: 1,
    },

    listContent: {
      paddingBottom: 40,
    },

    content: {
      padding: 16,
      paddingBottom: 40,
    },

    header: {
      marginBottom: 16,
    },

    title: {
      fontWeight: "700",
    },

    subtitle: {
      color: "#777",
      marginTop: 3,
    },

    searchbar: {
      borderRadius: 12,
      marginBottom: 12,
    },

    summaryCard: {
      borderRadius: 14,
      marginBottom: 22,
    },

    summaryRow: {
      flexDirection: "row",
      justifyContent:
        "space-between",
    },

    group: {
      marginBottom: 18,
    },

    groupTitle: {
      fontWeight: "700",
      color: "#555",
      marginBottom: 8,
    },

    transactionCard: {
      borderRadius: 14,
      overflow: "hidden",
    },

    transactionContent: {
      paddingVertical: 0,
      paddingHorizontal: 14,
    },

    transactionRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
      minHeight: 78,
      paddingVertical: 10,
    },

    leftSection: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
      minWidth: 0,
    },

    iconContainer: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: "center",
      justifyContent:
        "center",
    },

    transactionInfo: {
      flex: 1,
      marginLeft: 11,
      marginRight: 8,
    },

    transactionTitle: {
      fontWeight: "600",
    },

    secondaryText: {
      color: "#777",
      marginTop: 2,
    },

    dateText: {
      color: "#999",
      marginTop: 2,
    },

    rightSection: {
      alignItems: "flex-end",
    },

    actions: {
      flexDirection: "row",
      marginRight: -8,
      marginTop: -4,
    },

    income: {
      color: "#16A34A",
      fontWeight: "700",
    },

    expense: {
      color: "#D32F2F",
      fontWeight: "700",
    },

    transfer: {
      color: "#2563EB",
      fontWeight: "700",
    },

    bold: {
      fontWeight: "700",
    },

    emptyCard: {
      borderRadius: 16,
      marginTop: 10,
    },

    emptyContent: {
      alignItems: "center",
      paddingVertical: 40,
    },

    loadingContent: {
      alignItems: "center",
      paddingVertical: 40,
    },

    loadingText: {
      color: "#777",
      marginTop: 12,
    },

    emptyTitle: {
      fontWeight: "600",
      marginTop: 12,
    },

    emptyText: {
      color: "#777",
      textAlign: "center",
      marginTop: 6,
      textAlignVertical: "center",
    },

    clearButton: {
      marginTop: 16,
    },
  });
