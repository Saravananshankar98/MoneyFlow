# MoneyFlow

MoneyFlow is a local-first personal finance application built with React Native and Expo. It manages accounts, income, expenses, transfers, categories, budgets, recurring transactions, savings goals, reports, backups, and app-lock settings.

Current app configuration version: **2.0.0**

## Download

- [Download MoneyFlow v2.0.0 APK](https://github.com/Saravananshankar98/MoneyFlow/releases/download/v2.0.0/MoneyFlow-v2.0.0.apk)
- [View GitHub release v2.0.0](https://github.com/Saravananshankar98/MoneyFlow/releases/tag/v2.0.0)

The APK is directly installable on Android. If you already have a development build installed with a different signature, uninstall the development build first, then install the production APK.

## Current Features

### Dashboard

- Total balance and current-month income/expense/savings.
- Recent transaction list.
- Account summaries.
- Quick income, expense, and transfer actions.
- Credit-card statement and payment reminders where applicable.

### Accounts

- Create, edit, archive, restore, and delete accounts.
- Account types include Savings, Current, Cash, Credit Card, Wallet, Investment, Loan, UPI, and Other.
- Store name, type, color, balance, outstanding amount, credit limit, billing dates, due day, and timestamps.
- Credit-card and loan balance rules are handled by the transaction store.

### Transactions

- Record income, expenses, and transfers.
- Edit and delete transactions.
- Store amount, details, account, destination account, category, payment type, notes, date/time, and attachment metadata.
- Search across details, notes, account, category, payment type, and destination account.
- Filter by:
  - All / Income / Expense / Transfer
  - Account
  - Category / Other
  - Date: All dates / This month / Last month / Custom range
- Combined filters use Apply / Reset all behavior.
- Transaction list uses virtualization for large transaction collections.
- 1000+ transactions are supported by SQLite on Android/iOS.

### Categories

- Create, edit, archive, restore, and delete categories.
- Category types: expense, income, or both.
- Custom name, icon, and color.
- Duplicate-name validation.
- Archived categories remain available for transaction history.

### Budgets

- Monthly expense budget per category.
- Current-month spending progress.
- Copy previous-month budgets.
- Budget create/update/delete flows.

### Recurring Transactions

- Weekly or monthly recurring income/expense rules.
- Account, amount, details, category, and frequency.
- Due items are processed automatically.
- Duplicate protection prevents the same scheduled item from being created twice.

### Savings Goals

- Create savings goals with target amount and target date.
- Track saved amount and progress.
- Edit/delete goals.

### Reports

- Monthly transaction report.
- Income, expenses, net savings, savings rate, transaction count.
- Expense by category.
- Account activity.
- Credit-card report information.
- CSV export and PDF export helpers.

### Backup and Restore

- Export MoneyFlow JSON backup.
- Import validated MoneyFlow backup.
- Native share/download support.
- Backup includes accounts, transactions, categories, budgets, recurring transactions, and savings goals.

### Settings and Security

- Light/dark/system theme.
- Currency preference.
- Notifications preference.
- App lock PIN and biometric unlock state.
- Refresh local data.
- Export/import backup.
- Reset all application data.

## Transaction Storage

Android and iOS transaction storage uses Expo SQLite.

The repository still exposes the same application API:

```text
getAll()
getById()
add()
update()
delete()
replaceAll()
clear()
```

The existing Zustand transaction store and screens do not need to change for SQLite.

On first native SQLite use:

1. The SQLite database/table is created.
2. Existing `moneyflow_transactions` AsyncStorage JSON is read.
3. Transactions are inserted into SQLite.
4. Legacy AsyncStorage key is removed after migration.

Web continues to use AsyncStorage.

## Balance Rules

```text
Income:
  account balance + amount

Expense:
  account balance - amount

Transfer:
  source account balance - amount
  destination account balance + amount
```

Editing a transaction reverses the old effect, then applies the new effect. Deleting a transaction reverses its effect. Account balance validation occurs before changes are applied.

Credit-card behavior:

- Spending increases outstanding debt.
- Payments reduce outstanding debt.
- Credit limit and outstanding amount are checked.

## Technology

| Technology | Role |
| --- | --- |
| React Native 0.81 | Mobile UI |
| Expo SDK 54 | Runtime/tooling |
| Expo Router | File-based navigation |
| TypeScript 5.9 | Static typing |
| Zustand | Application state |
| React Native Paper | UI components/dialogs/themes |
| React Hook Form + Zod | Form state/validation |
| Expo SQLite | Native transaction storage |
| AsyncStorage | Web transaction storage and other preferences |
| React Native Paper Dates | Date/time/range selection |
| Expo Updates | EAS Update delivery |
| Expo Dev Client | Development build |
| Expo FileSystem/Document Picker/Sharing | Backup file workflows |

## Project Structure

```text
MoneyFlow/
|-- app/                         Expo Router routes
|   |-- _layout.tsx              Root providers/navigation
|   |-- index.tsx                Entry route
|   |-- categories.tsx           Categories
|   |-- budgets.tsx              Monthly budgets
|   |-- recurring.tsx            Recurring transactions
|   |-- goals.tsx                Savings goals
|   |-- security.tsx             PIN/biometric settings
|   `-- (tabs)/                  Dashboard, transactions, accounts,
|       |                        reports, settings
|
|-- src/
|   |-- core/                    Providers/storage/theme
|   |-- features/                Feature components/screens/types
|   |-- repositories/            Local persistence adapters
|   |-- services/                Backup/report/reset services
|   |-- shared/                  Reusable UI components
|   `-- store/                   Zustand stores
|
|-- assets/                      Static assets
|-- app.json                     Expo app configuration
|-- eas.json                     EAS build/update profiles
|-- package.json                 Dependencies/scripts
`-- tsconfig.json                TypeScript configuration
```

## Getting Started

### Prerequisites

- Node.js and npm
- Android Studio/emulator or Android device for native Android development
- Expo/EAS account for EAS build/update

### Install

```powershell
npm install
```

### Start Development

```powershell
npm start
```

Useful scripts:

```powershell
npm run start:go             # Expo Go
npm run start:tunnel         # Tunnel
npm run start:dev-client     # Development client
npm run android:dev-client   # Android development client
npm run web                  # Web
npm run android              # Android Expo
npm run ios                  # iOS Expo Go
```

### Type Check

```powershell
npx tsc --noEmit
```

### Expo Doctor

```powershell
npx expo-doctor
```

### Android Development Build

```powershell
npx eas build --platform android --profile development
```

Development build channel is configured for production EAS Updates.

### Production APK

```powershell
npx eas build --platform android --profile production-apk
```

Production APK is directly installable on Android.

### Production AAB

```powershell
npx eas build --platform android --profile production
```

Production AAB is for Google Play submission.

### EAS Update

```powershell
npx eas update --channel production --message "MoneyFlow v2.0.0" --platform android
```

EAS Update is available for development/standalone builds with matching runtime. Expo Go cannot receive EAS Updates.

## Persistence Keys

Main AsyncStorage keys:

```text
moneyflow_accounts
moneyflow_transactions
moneyflow_categories
moneyflow_budgets
moneyflow_recurring_transactions
moneyflow_savings_goals
moneyflow_settings
```

Native transactions use SQLite database `moneyflow.db`.

## Backup Format

```json
{
  "app": "MoneyFlow",
  "version": 2,
  "createdAt": "ISO-8601 timestamp",
  "data": {
    "accounts": [],
    "transactions": [],
    "categories": [],
    "budgets": [],
    "recurringTransactions": [],
    "savingsGoals": []
  }
}
```

## Current Limitations

- Expo Go cannot receive EAS Updates.
- Native SQLite is used only for transactions; accounts/categories remain AsyncStorage.
- Existing native transaction data migrates from AsyncStorage once.
- No automated test suite is configured.
- Cloud sync/backend account system is not implemented.
- PIN/biometric settings are stored, but app-lock behavior should be tested on target device.
- Attachment fields store URI/name metadata; attachment preview workflow is limited.
- Currency formatting may still contain INR assumptions in some screens.
- Report CSV/PDF helpers exist and should be tested on target platform.

## Development Guidelines

- Keep transaction accounting in `src/store/transactionStore.ts`.
- Keep persistence access inside repositories/services.
- Keep filter logic in `src/features/transactions/components/TransactionFilters.tsx`.
- Reuse shared components from `src/shared/components`.
- Use existing Zod schemas for forms.
- Validate changes with `npx tsc --noEmit`.
- Test native SQLite, backup, sharing, and update flows on a real Android device.

## License

MoneyFlow is currently a private/personal project and does not declare an open-source license.
