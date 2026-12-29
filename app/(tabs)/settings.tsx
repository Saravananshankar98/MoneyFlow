import {
  useEffect,
  useState,
} from "react";
import { useRouter } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  exportBackup,
  importBackup,
} from "../../src/services/backupService";
import {
  resetAllData,
} from "../../src/services/resetService";
import {
  Button,
  Card,
  Divider,
  List,
  Portal,
  Switch,
  Dialog,
  Text,
  useTheme,
} from "react-native-paper";

import { useAccountStore } from "../../src/store/accountStore";
import { useTransactionStore } from "../../src/store/transactionStore";
import { useCategoryStore } from "../../src/store/categoryStore";
import { useNotificationStore } from "../../src/store/notificationStore";
import {
  AppThemeMode,
  AppCurrency,
  CURRENCIES,
  useSettingsStore,
} from "../../src/store/settingsStore";
import { checkFinancialReminders, ensureNotificationPermission } from "../../src/services/reminderService";

export default function SettingsScreen() {
  const theme = useTheme();
  const router = useRouter();

  const {
    accounts,
    loadAccounts,
  } = useAccountStore();

  const transactionCount =
    useTransactionStore((state) => state.transactions.length);
  const loadTransactions =
    useTransactionStore((state) => state.loadTransactions);

  const {
    categories,
    loadCategories,
  } = useCategoryStore();

  const {
    themeMode,
    setThemeMode,
    currency,
    setCurrency,
    notificationsEnabled,
    setNotificationsEnabled,
  } = useSettingsStore();

  const {
    showNotification,
  } = useNotificationStore();

  const [
    resetDialogVisible,
    setResetDialogVisible,
  ] = useState(false);

  const [
    themeDialogVisible,
    setThemeDialogVisible,
  ] = useState(false);

  const [currencyDialogVisible, setCurrencyDialogVisible] = useState(false);

  const [
    loading,
    setLoading,
  ] = useState(false);

  // ========================================
  // DATA SUMMARY
  // ========================================

  const accountCount =
    accounts.length;

  const categoryCount =
    categories.length;

  const themeDescription =
    themeMode === "system"
      ? "System default"
      : themeMode === "dark"
        ? "Dark"
        : "Light";

  // ========================================
  // RELOAD
  // ========================================

  const reloadData =
    async (
      options?: {
        silent?: boolean;
      }
    ) => {
      try {
        setLoading(true);

        await Promise.all([
          loadAccounts(),
          loadTransactions(),
          loadCategories(),
        ]);

        if (!options?.silent) {
          showNotification(
            "Accounts, transactions, and categories are up to date.",
            "success"
          );
        }
      } catch (error) {
        console.error(
          "Refresh data failed:",
          error
        );

        if (!options?.silent) {
          showNotification(
            "Unable to refresh your MoneyFlow data.",
            "error"
          );
        }
      } finally {
        setLoading(false);
      }
    };

  useEffect(() => {
    reloadData({
      silent: true,
    });
  }, []);

  // ========================================
  // RESET DATA
  // ========================================

  const handleResetData =
  async () => {
    try {
      await resetAllData();

      await reloadData({
        silent: true,
      });

      setResetDialogVisible(
        false
      );

      showNotification(
        "All MoneyFlow data has been deleted.",
        "success"
      );
    } catch (error) {
      console.error(
        "Reset data failed:",
        error
      );

      showNotification(
        "Unable to delete your data.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };


    const handleExportBackup =
  async () => {
    try {
      setLoading(true);

      await exportBackup();

      showNotification(
        "Your MoneyFlow backup has been created.",
        "success"
      );
    } catch (error) {
      console.error(
        "Export backup failed:",
        error
      );

      showNotification(
        "Unable to create the backup.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

const handleImportBackup =
  async () => {
    try {
      setLoading(true);

      const result =
        await importBackup();

      if (result.canceled) {
        return;
      }

      await reloadData({
        silent: true,
      });

      showNotification(
        "Your MoneyFlow data has been restored successfully.",
        "success"
      );
    } catch (error) {
      console.error(
        "Import backup failed:",
        error
      );

      showNotification(
        error instanceof Error
          ? error.message
          : "Unable to restore backup.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleThemeChange =
    async (
      nextThemeMode: AppThemeMode
    ) => {
      await setThemeMode(
        nextThemeMode
      );

      showNotification(
        `Theme changed to ${nextThemeMode}.`,
        "success"
      );

      setThemeDialogVisible(
        false
      );
    };

  const handleCurrencyChange = async (nextCurrency: AppCurrency) => {
    await setCurrency(nextCurrency);
    showNotification(`Currency changed to ${nextCurrency.code}.`, "success");
    setCurrencyDialogVisible(false);
  };

  const handleReminderToggle = async (enabled: boolean) => {
    if (enabled && !(await ensureNotificationPermission())) {
      showNotification("Notification permission is required for reminders.", "error");
      return;
    }
    await setNotificationsEnabled(enabled);
    if (enabled) {
      await checkFinancialReminders();
    }
    showNotification(enabled ? "Financial reminders enabled." : "Financial reminders disabled.", "success");
  };

  // ========================================
  // UI
  // ========================================

  return (
    <>
      <ScrollView
        style={[
          styles.container,
          {
            backgroundColor:
              theme.colors.background,
          },
        ]}
        contentContainerStyle={
          styles.content
        }
        showsVerticalScrollIndicator={
          false
        }
      >
        {/* ================================= */}
        {/* HEADER */}
        {/* ================================= */}

        <Text
          variant="headlineMedium"
          style={styles.title}
        >
          Settings
        </Text>

        <Text
          variant="bodyMedium"
          style={styles.subtitle}
        >
          Manage your MoneyFlow
          app.
        </Text>

        {/* ================================= */}
        {/* DATA */}
        {/* ================================= */}

        <Text
          variant="titleMedium"
          style={styles.sectionTitle}
        >
          Your Data
        </Text>

        <Card
          style={styles.card}
        >
          <List.Item
            title="Accounts"
            description={`${accountCount} ${
              accountCount ===
              1
                ? "account"
                : "accounts"
            }`}
            left={(props) => (
              <List.Icon
                {...props}
                icon="wallet"
              />
            )}
          />

          <Divider />

          <List.Item
            title="Transactions"
            description={`${transactionCount} ${
              transactionCount ===
              1
                ? "transaction"
                : "transactions"
            }`}
            left={(props) => (
              <List.Icon
                {...props}
                icon="swap-horizontal"
              />
            )}
          />

          <Divider />

          <List.Item
            title="Categories"
            description={`${categoryCount} ${
              categoryCount ===
              1
                ? "category"
                : "categories"
            }`}
            left={(props) => (
              <List.Icon
                {...props}
                icon="shape"
              />
            )}
          />
        </Card>

        <Text variant="titleMedium" style={styles.sectionTitle}>
          Planning
        </Text>

        <Card style={styles.card}>
          <List.Item
            title="Monthly Budgets"
            description="Set category spending limits and track progress"
            left={(props) => <List.Icon {...props} icon="chart-donut" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => router.push("/budgets")}
          />

          <Divider />

          <List.Item
            title="Recurring Transactions"
            description="Automate salary, rent, EMI, and subscriptions"
            left={(props) => <List.Icon {...props} icon="calendar-sync" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => router.push("/recurring")}
          />

          <Divider />

          <List.Item
            title="Savings Goals"
            description="Track goals such as travel or an emergency fund"
            left={(props) => <List.Icon {...props} icon="target" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => router.push("/goals")}
          />
        </Card>

        {/* ================================= */}
        {/* DATA MANAGEMENT */}
        {/* ================================= */}

        <Text
          variant="titleMedium"
          style={styles.sectionTitle}
        >
          Data Management
        </Text>

        <Card
          style={styles.card}
        >
          <List.Item
            title="Export Backup"
            description="Create a JSON backup of your MoneyFlow data"
            left={(props) => (
                <List.Icon
                {...props}
                icon="export"
                />
            )}
            onPress={
                handleExportBackup
            }
            />

            <Divider />

            <List.Item
            title="Import Backup"
            description="Restore MoneyFlow from a backup file"
            left={(props) => (
                <List.Icon
                {...props}
                icon="import"
                />
            )}
            onPress={
                handleImportBackup
            }
            />

          <Divider />

          <List.Item
            title="Reset Data"
            description="Delete all accounts and transactions"
            titleStyle={
              styles.dangerText
            }
            descriptionStyle={
              styles.dangerDescription
            }
            left={(props) => (
              <List.Icon
                {...props}
                icon="delete-outline"
                color="#D32F2F"
              />
            )}
            onPress={() =>
              setResetDialogVisible(
                true
              )
            }
          />
        </Card>

        {/* ================================= */}
        {/* APP */}
        {/* ================================= */}

        <Text
          variant="titleMedium"
          style={styles.sectionTitle}
        >
          App
        </Text>

        <Card
          style={styles.card}
        >
          <List.Item
            title="Currency"
            description={`${currency.code} (${currency.symbol})`}
            left={(props) => (
              <List.Icon
                {...props}
                icon="currency-inr"
              />
            )}
            onPress={() => setCurrencyDialogVisible(true)}
          />

          <Divider />

          <List.Item
            title="App Lock"
            description="Protect MoneyFlow with a PIN or biometrics"
            left={(props) => <List.Icon {...props} icon="shield-lock-outline" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => router.push("/security")}
          />

          <Divider />

          <List.Item
            title="Financial Reminders"
            description="Budget, card due date, and recurring payment alerts"
            left={(props) => <List.Icon {...props} icon="bell-outline" />}
            right={() => <Switch value={notificationsEnabled} onValueChange={handleReminderToggle} />}
          />

          <Divider />

          <List.Item
            title="Theme"
            description={
              themeDescription
            }
            left={(props) => (
              <List.Icon
                {...props}
                icon="theme-light-dark"
              />
            )}
            onPress={() =>
              setThemeDialogVisible(
                true
              )
            }
          />
        </Card>

        {/* ================================= */}
        {/* ABOUT */}
        {/* ================================= */}

        <Text
          variant="titleMedium"
          style={styles.sectionTitle}
        >
          About
        </Text>

        <Card
          style={styles.card}
        >
          <List.Item
            title="MoneyFlow"
            description="Personal Finance Tracker"
            left={(props) => (
              <List.Icon
                {...props}
                icon="cash-multiple"
              />
            )}
          />

          <Divider />

          <List.Item
            title="Version"
            description="1.0.0"
            left={(props) => (
              <List.Icon
                {...props}
                icon="information-outline"
              />
            )}
          />
        </Card>

        {/* ================================= */}
        {/* REFRESH */}
        {/* ================================= */}

        <View
          style={
            styles.refreshContainer
          }
        >
          <Button
            mode="outlined"
            icon="refresh"
            loading={loading}
            onPress={() =>
              reloadData()
            }
          >
            Refresh Data
          </Button>
        </View>

        {/* ================================= */}
        {/* FOOTER */}
        {/* ================================= */}

        <Text
          variant="bodySmall"
          style={styles.footer}
        >
          MoneyFlow
        </Text>

        <Text
          variant="bodySmall"
          style={styles.footerSub}
        >
          Your money. Your control.
        </Text>
      </ScrollView>

      {/* ================================== */}
      {/* RESET DIALOG */}
      {/* ================================== */}

      <Portal>
        <Dialog
          visible={
            resetDialogVisible
          }
          onDismiss={() =>
            setResetDialogVisible(
              false
            )
          }
        >
          <Dialog.Title>
            Reset all data?
          </Dialog.Title>

          <Dialog.Content>
            <Text>
                This will permanently delete:
            </Text>

            <Text style={styles.resetItem}>
                • All accounts
            </Text>

            <Text style={styles.resetItem}>
                • All transactions
            </Text>

            <Text style={styles.resetItem}>
                • All categories
            </Text>

            <Text style={styles.warning}>
                This action cannot be undone.
            </Text>
            </Dialog.Content>

          <Dialog.Actions>
            <Button
              onPress={() =>
                setResetDialogVisible(
                  false
                )
              }
            >
              Cancel
            </Button>

            <Button
              textColor="#D32F2F"
               loading={loading}
                disabled={loading}
                onPress={
                    handleResetData
                }
            >
               Delete Everything
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Portal>
        <Dialog
          visible={
            themeDialogVisible
          }
          onDismiss={() =>
            setThemeDialogVisible(
              false
            )
          }
        >
          <Dialog.Title>
            Choose theme
          </Dialog.Title>

          <Dialog.Content>
            <List.Item
              title="System default"
              description="Follow your device theme"
              left={(props) => (
                <List.Icon
                  {...props}
                  icon="theme-light-dark"
                />
              )}
              right={(props) =>
                themeMode === "system" ? (
                  <List.Icon
                    {...props}
                    icon="check"
                  />
                ) : null
              }
              onPress={() =>
                handleThemeChange(
                  "system"
                )
              }
            />

            <Divider />

            <List.Item
              title="Light"
              description="Use light mode"
              left={(props) => (
                <List.Icon
                  {...props}
                  icon="white-balance-sunny"
                />
              )}
              right={(props) =>
                themeMode === "light" ? (
                  <List.Icon
                    {...props}
                    icon="check"
                  />
                ) : null
              }
              onPress={() =>
                handleThemeChange(
                  "light"
                )
              }
            />

            <Divider />

            <List.Item
              title="Dark"
              description="Use dark mode"
              left={(props) => (
                <List.Icon
                  {...props}
                  icon="weather-night"
                />
              )}
              right={(props) =>
                themeMode === "dark" ? (
                  <List.Icon
                    {...props}
                    icon="check"
                  />
                ) : null
              }
              onPress={() =>
                handleThemeChange(
                  "dark"
                )
              }
            />
          </Dialog.Content>

          <Dialog.Actions>
            <Button
              onPress={() =>
                setThemeDialogVisible(
                  false
                )
              }
            >
              Cancel
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Portal>
        <Dialog
          visible={currencyDialogVisible}
          onDismiss={() => setCurrencyDialogVisible(false)}
        >
          <Dialog.Title>Choose currency</Dialog.Title>
          <Dialog.Content>
            {CURRENCIES.map((option, index) => (
              <View key={option.code}>
                {index > 0 && <Divider />}
                <List.Item
                  title={option.code}
                  description={`${option.symbol} · ${option.locale}`}
                  right={(props) => currency.code === option.code ? <List.Icon {...props} icon="check" /> : null}
                  onPress={() => handleCurrencyChange(option)}
                />
              </View>
            ))}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setCurrencyDialogVisible(false)}>Cancel</Button>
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

    content: {
      padding: 16,
      paddingBottom: 50,
    },

    title: {
      fontWeight: "700",
    },

    subtitle: {
      color: "#777",
      marginTop: 4,
      marginBottom: 22,
    },

    sectionTitle: {
      fontWeight: "600",
      marginBottom: 10,
      marginTop: 8,
    },

    card: {
      borderRadius: 14,
      marginBottom: 20,
      overflow: "hidden",
    },

    dangerText: {
      color: "#D32F2F",
    },

    dangerDescription: {
      color: "#D32F2F",
    },

    refreshContainer: {
      marginTop: 4,
      marginBottom: 20,
    },

    warning: {
      color: "#D32F2F",
      marginTop: 12,
      fontWeight: "600",
    },

    footer: {
      textAlign: "center",
      color: "#777",
      marginTop: 10,
    },

    footerSub: {
      textAlign: "center",
      color: "#999",
      marginTop: 4,
    },

    resetItem: {
      marginTop: 6,
    },
  });
