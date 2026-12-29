import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  Button,
  Chip,
  Dialog,
  Icon,
  Portal,
  RadioButton,
  Text,
  TouchableRipple,
  useTheme,
} from "react-native-paper";
import { DatePickerModal } from "react-native-paper-dates";

import { Account } from "../../accounts/types/account";
import { Category } from "../../categories/types/category";
import { Transaction } from "../types/transaction";

export type FilterType = "all" | "income" | "expense" | "transfer";
type DateFilter = "all" | "thisMonth" | "lastMonth" | "custom";

interface UseTransactionFiltersProps {
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  search: string;
}

interface FilterState {
  filter: FilterType;
  setFilter: (value: FilterType) => void;
  accountFilter: string;
  setAccountFilter: (value: string) => void;
  categoryFilter: string;
  setCategoryFilter: (value: string) => void;
  dateFilter: DateFilter;
  setDateFilter: (value: DateFilter) => void;
  customStartDate?: Date;
  setCustomStartDate: (value?: Date) => void;
  customEndDate?: Date;
  setCustomEndDate: (value?: Date) => void;
  filterMenuVisible: boolean;
  setFilterMenuVisible: (value: boolean) => void;
  filterTab: "account" | "category" | "date";
  setFilterTab: (value: "account" | "category" | "date") => void;
  draftAccountFilter: string;
  setDraftAccountFilter: (value: string) => void;
  draftCategoryFilter: string;
  setDraftCategoryFilter: (value: string) => void;
  draftDateFilter: DateFilter;
  setDraftDateFilter: (value: DateFilter) => void;
  draftCustomStartDate?: Date;
  setDraftCustomStartDate: (value?: Date) => void;
  draftCustomEndDate?: Date;
  setDraftCustomEndDate: (value?: Date) => void;
  dateRangeVisible: boolean;
  setDateRangeVisible: (value: boolean) => void;
  activeFilterCount: number;
  openFilterDialog: () => void;
  applyFilters: () => void;
  resetFilters: () => void;
}

interface FilterControlsProps {
  state: FilterState;
  accounts: Account[];
  categories: Category[];
}

function getAccountName(accounts: Account[], accountId: string) {
  return accounts.find((account) => account.id === accountId)?.name ?? "Unknown account";
}

function getCategoryName(categories: Category[], categoryId?: string) {
  if (!categoryId) {
    return "Other";
  }
  return categories.find((category) => category.id === categoryId)?.name ?? "Other";
}

function FilterControls({ state, accounts, categories }: FilterControlsProps) {
  const theme = useTheme();

  const renderRadioOption = (
    label: string,
    selected: boolean,
    onPress: () => void,
    keyValue = label
  ) => (
    <TouchableRipple
      key={keyValue}
      onPress={onPress}
      style={styles.radioOption}
    >
      <View style={styles.radioOptionContent}>
        <RadioButton
          value={label}
          status={selected ? "checked" : "unchecked"}
          onPress={onPress}
          color={theme.colors.primary}
        />
        <Text variant="bodyLarge">{label}</Text>
      </View>
    </TouchableRipple>
  );

  const renderTypeChip = (
    label: string,
    type: FilterType,
    icon: string
  ) => {
    const selected =
      type === "all"
        ? state.filter === "all" &&
          state.accountFilter === "all" &&
          state.categoryFilter === "all" &&
          state.dateFilter === "all"
        : state.filter === type;

    const onPress = () => {
      state.setFilter(type);
      if (type === "all") {
        state.setAccountFilter("all");
        state.setCategoryFilter("all");
        state.setDateFilter("all");
        state.setCustomStartDate(undefined);
        state.setCustomEndDate(undefined);
        return;
      }
      state.setAccountFilter("all");
      state.setCategoryFilter("all");
    };

    return (
      <TouchableRipple
        key={type}
        borderless
        onPress={onPress}
        style={[
          styles.typeChip,
          {
            backgroundColor:
              selected
                ? theme.colors.primary
                : theme.colors.surfaceVariant,
          },
        ]}
      >
        <View style={styles.typeChipContent}>
          <Icon
            source={selected ? "check" : icon}
            size={16}
            color={
              selected
                ? theme.colors.onPrimary
                : theme.colors.onSurfaceVariant
            }
          />
          <Text
            variant="labelLarge"
            style={[
              styles.typeChipText,
              {
                color:
                  selected
                    ? theme.colors.onPrimary
                    : theme.colors.onSurface,
              },
            ]}
          >
            {label}
          </Text>
        </View>
      </TouchableRipple>
    );
  };

  return (
    <>
      <View style={styles.filterRow}>
        {renderTypeChip("All", "all", "check")}
        {renderTypeChip("Income", "income", "arrow-down")}
        {renderTypeChip("Expense", "expense", "arrow-up")}
        {renderTypeChip("Transfer", "transfer", "swap-horizontal")}

        <Chip
          mode="flat"
          selected={
            state.accountFilter !== "all" ||
            state.categoryFilter !== "all" ||
            state.dateFilter !== "all"
          }
          selectedColor={
            state.accountFilter !== "all" ||
            state.categoryFilter !== "all" ||
            state.dateFilter !== "all"
              ? theme.colors.onPrimary
              : undefined
          }
          onPress={state.openFilterDialog}
          style={[
            styles.chip,
            {
              backgroundColor:
                state.accountFilter !== "all" ||
                state.categoryFilter !== "all" ||
                state.dateFilter !== "all"
                  ? theme.colors.primary
                  : theme.colors.surfaceVariant,
            },
          ]}
          icon={() => (
            <Icon
              source="tune-variant"
              size={18}
              color={
                state.accountFilter !== "all" ||
                state.categoryFilter !== "all" ||
                state.dateFilter !== "all"
                  ? theme.colors.onPrimary
                  : theme.colors.onSurfaceVariant
              }
            />
          )}
        >
          {state.activeFilterCount
            ? `Filters (${state.activeFilterCount})`
            : "Filters"}
        </Chip>
      </View>

      <Portal>
        <Dialog
          visible={state.filterMenuVisible}
          onDismiss={() => state.setFilterMenuVisible(false)}
          style={styles.filterDialog}
        >
          <Dialog.Title>Filters</Dialog.Title>
          <Dialog.Content>
            <View style={styles.filterTabs}>
              {(["account", "category", "date"] as const).map((tab) => (
                <Chip
                  key={tab}
                  compact
                  mode="flat"
                  selected={state.filterTab === tab}
                  onPress={() => state.setFilterTab(tab)}
                  style={styles.filterTab}
                >
                  {tab === "account"
                    ? "Account"
                    : tab === "category"
                      ? "Category"
                      : "Date"}
                </Chip>
              ))}
            </View>

            <ScrollView
              style={styles.filterOptions}
              showsVerticalScrollIndicator={false}
            >
              {state.filterTab === "account" ? (
                <>
                  {renderRadioOption(
                    "All accounts",
                    state.draftAccountFilter === "all",
                    () => state.setDraftAccountFilter("all")
                  )}
                  {accounts.map((account) =>
                    renderRadioOption(
                      account.name,
                      state.draftAccountFilter === account.id,
                      () => state.setDraftAccountFilter(account.id),
                      account.id
                    )
                  )}
                </>
              ) : state.filterTab === "category" ? (
                <>
                  {renderRadioOption(
                    "All categories",
                    state.draftCategoryFilter === "all",
                    () => state.setDraftCategoryFilter("all")
                  )}
                  {renderRadioOption(
                    "Other",
                    state.draftCategoryFilter === "__other__",
                    () => state.setDraftCategoryFilter("__other__")
                  )}
                  {categories.map((category) =>
                    renderRadioOption(
                      category.name,
                      state.draftCategoryFilter === category.id,
                      () => state.setDraftCategoryFilter(category.id),
                      category.id
                    )
                  )}
                </>
              ) : (
                <>
                  {renderRadioOption(
                    "All dates",
                    state.draftDateFilter === "all",
                    () => state.setDraftDateFilter("all")
                  )}
                  {renderRadioOption(
                    "This month",
                    state.draftDateFilter === "thisMonth",
                    () => state.setDraftDateFilter("thisMonth")
                  )}
                  {renderRadioOption(
                    "Last month",
                    state.draftDateFilter === "lastMonth",
                    () => state.setDraftDateFilter("lastMonth")
                  )}
                  {renderRadioOption(
                    "Custom range",
                    state.draftDateFilter === "custom",
                    () => {
                      state.setDraftDateFilter("custom");
                      state.setDateRangeVisible(true);
                    }
                  )}
                </>
              )}
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={state.resetFilters}>Reset all</Button>
            <Button onPress={() => state.setFilterMenuVisible(false)}>Cancel</Button>
            <Button onPress={state.applyFilters}>Apply</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <DatePickerModal
        locale="en"
        mode="range"
        visible={state.dateRangeVisible}
        startDate={state.draftCustomStartDate}
        endDate={state.draftCustomEndDate}
        onDismiss={() => state.setDateRangeVisible(false)}
        onConfirm={({ startDate, endDate }) => {
          state.setDateRangeVisible(false);
          if (startDate && endDate) {
            state.setDraftCustomStartDate(startDate);
            state.setDraftCustomEndDate(endDate);
            state.setDraftDateFilter("custom");
          }
        }}
      />
    </>
  );
}

export function useTransactionFilters({
  transactions,
  accounts,
  categories,
  search,
}: UseTransactionFiltersProps) {
  const [filter, setFilter] = useState<FilterType>("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [customStartDate, setCustomStartDate] = useState<Date>();
  const [customEndDate, setCustomEndDate] = useState<Date>();
  const [filterMenuVisible, setFilterMenuVisible] = useState(false);
  const [filterTab, setFilterTab] = useState<"account" | "category" | "date">("account");
  const [draftAccountFilter, setDraftAccountFilter] = useState("all");
  const [draftCategoryFilter, setDraftCategoryFilter] = useState("all");
  const [draftDateFilter, setDraftDateFilter] = useState<DateFilter>("all");
  const [draftCustomStartDate, setDraftCustomStartDate] = useState<Date>();
  const [draftCustomEndDate, setDraftCustomEndDate] = useState<Date>();
  const [dateRangeVisible, setDateRangeVisible] = useState(false);

  const activeFilterCount = [
    accountFilter !== "all",
    categoryFilter !== "all",
    dateFilter !== "all",
  ].filter(Boolean).length;

  const openFilterDialog = () => {
    setDraftAccountFilter(accountFilter);
    setDraftCategoryFilter(categoryFilter);
    setDraftDateFilter(dateFilter);
    setDraftCustomStartDate(customStartDate);
    setDraftCustomEndDate(customEndDate);
    setFilterTab("account");
    setFilterMenuVisible(true);
  };

  const applyFilters = () => {
    setAccountFilter(draftAccountFilter);
    setCategoryFilter(draftCategoryFilter);
    setDateFilter(draftDateFilter);
    setCustomStartDate(draftCustomStartDate);
    setCustomEndDate(draftCustomEndDate);
    if (draftAccountFilter !== "all" || draftCategoryFilter !== "all") {
      setFilter("all");
    }
    setFilterMenuVisible(false);
  };

  const resetFilters = () => {
    setAccountFilter("all");
    setCategoryFilter("all");
    setDateFilter("all");
    setCustomStartDate(undefined);
    setCustomEndDate(undefined);
    setDraftAccountFilter("all");
    setDraftCategoryFilter("all");
    setDraftDateFilter("all");
    setDraftCustomStartDate(undefined);
    setDraftCustomEndDate(undefined);
    setFilter("all");
    setFilterMenuVisible(false);
  };

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();
    const now = new Date();

    return transactions
      .filter((transaction) => {
        if (filter !== "all" && transaction.type !== filter) {
          return false;
        }
        if (
          accountFilter !== "all" &&
          transaction.accountId !== accountFilter &&
          transaction.toAccountId !== accountFilter
        ) {
          return false;
        }
        if (categoryFilter === "__other__" && transaction.category) {
          return false;
        }
        if (
          categoryFilter !== "all" &&
          categoryFilter !== "__other__" &&
          transaction.category !== categoryFilter
        ) {
          return false;
        }

        const transactionDate = new Date(transaction.date);
        if (dateFilter === "thisMonth") {
          const start = new Date(now.getFullYear(), now.getMonth(), 1);
          const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
          if (transactionDate < start || transactionDate >= end) {
            return false;
          }
        }
        if (dateFilter === "lastMonth") {
          const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          const end = new Date(now.getFullYear(), now.getMonth(), 1);
          if (transactionDate < start || transactionDate >= end) {
            return false;
          }
        }
        if (
          dateFilter === "custom" &&
          customStartDate &&
          customEndDate
        ) {
          const start = new Date(
            customStartDate.getFullYear(),
            customStartDate.getMonth(),
            customStartDate.getDate()
          );
          const end = new Date(
            customEndDate.getFullYear(),
            customEndDate.getMonth(),
            customEndDate.getDate() + 1
          );
          if (transactionDate < start || transactionDate >= end) {
            return false;
          }
        }

        if (!query) {
          return true;
        }
        const accountName = getAccountName(accounts, transaction.accountId);
        const categoryName = getCategoryName(categories, transaction.category);
        const toAccountName = transaction.toAccountId
          ? getAccountName(accounts, transaction.toAccountId)
          : "";
        return (
          (transaction.details ?? "").toLowerCase().includes(query) ||
          (transaction.notes ?? "").toLowerCase().includes(query) ||
          accountName.toLowerCase().includes(query) ||
          categoryName.toLowerCase().includes(query) ||
          (transaction.paymentType ?? "").toLowerCase().includes(query) ||
          toAccountName.toLowerCase().includes(query)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime()
      );
  }, [
    transactions,
    filter,
    accountFilter,
    categoryFilter,
    dateFilter,
    customStartDate,
    customEndDate,
    search,
    accounts,
    categories,
  ]);

  const state: FilterState = {
    filter,
    setFilter,
    accountFilter,
    setAccountFilter,
    categoryFilter,
    setCategoryFilter,
    dateFilter,
    setDateFilter,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    filterMenuVisible,
    setFilterMenuVisible,
    filterTab,
    setFilterTab,
    draftAccountFilter,
    setDraftAccountFilter,
    draftCategoryFilter,
    setDraftCategoryFilter,
    draftDateFilter,
    setDraftDateFilter,
    draftCustomStartDate,
    setDraftCustomStartDate,
    draftCustomEndDate,
    setDraftCustomEndDate,
    dateRangeVisible,
    setDateRangeVisible,
    activeFilterCount,
    openFilterDialog,
    applyFilters,
    resetFilters,
  };

  return {
    filteredTransactions,
    filterControls: (
      <FilterControls
        state={state}
        accounts={accounts}
        categories={categories}
      />
    ),
  };
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginHorizontal: -16,
    marginTop: 0,
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  chip: {
    alignSelf: "center",
    borderRadius: 20,
    height: 32,
    minHeight: 32,
    paddingVertical: 0,
  },
  typeChip: {
    borderRadius: 20,
    height: 32,
    minHeight: 32,
    overflow: "hidden",
  },
  typeChipContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 32,
    paddingHorizontal: 12,
    gap: 6,
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: "500",
  },
  filterDialog: {
    maxWidth: 480,
    alignSelf: "center",
    width: "92%",
  },
  filterTabs: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  filterTab: {
    flex: 1,
  },
  filterOptions: {
    maxHeight: 360,
  },
  radioOption: {
    borderRadius: 12,
    marginBottom: 4,
  },
  radioOptionContent: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    paddingHorizontal: 8,
  },
});
