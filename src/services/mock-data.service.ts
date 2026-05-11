import { v4 as uuidv4 } from "uuid";
import { Transaction } from "../types";

export class MockDataService {
  private readonly categories = [
    "Food & Dining",
    "Shopping",
    "Transportation",
    "Entertainment",
    "Healthcare",
    "Utilities",
    "Rent",
    "Salary",
    "Investment",
    "Insurance",
    "Education",
    "Travel",
    "Groceries",
    "Restaurants",
    "Technology",
  ];

  private readonly sources: Transaction["source"][] = [
    "bank",
    "credit_card",
    "mobile_money",
    "investment",
  ];

  private readonly merchants = [
    "Capitec",
    "Nedbank",
    "Standard Bank",
    "FNB",
    "ABSA",
    "Amazon",
    "Walmart",
    "Netflix",
    "Spotify",
    "Uber",
    "DoorDash",
    "Apple",
    "Google",
    "Microsoft",
    "Starbucks",
    "McDonalds",
    "Target",
    "Best Buy",
    "Delta Airlines",
    "Hilton Hotels",
  ];

  private readonly currencies = ["ZAR", "USD", "EUR", "GBP", "JPY", "CAD"];

  private readonly descriptions = {
    credit: [
      "Salary deposit",
      "Freelance payment",
      "Investment return",
      "Refund",
      "Bonus",
      "Commission",
      "Dividend payment",
      "Interest income",
    ],
    debit: [
      "Online purchase",
      "Grocery shopping",
      "Restaurant payment",
      "Utility bill",
      "Subscription renewal",
      "Transportation fare",
      "Healthcare service",
      "Entertainment booking",
    ],
  };

  generateTransactions(count: number, userId?: string): Transaction[] {
    const transactions: Transaction[] = [];
    const now = new Date();
    const sixMonthsAgo = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);

    for (let i = 0; i < count; i++) {
      const isDebit = Math.random() > 0.3; // 70% chance of debit
      const type = isDebit ? "debit" : "credit";
      const category =
        this.categories[Math.floor(Math.random() * this.categories.length)];

      const transaction: Transaction = {
        id: uuidv4(),
        userId: userId || uuidv4(),
        amount:
          type === "debit"
            ? -Math.round(Math.random() * 5000 * 100) / 100
            : Math.round(Math.random() * 10000 * 100) / 100,
        currency:
          this.currencies[Math.floor(Math.random() * this.currencies.length)],
        type,
        category,
        subcategory: undefined,
        description:
          type === "debit"
            ? this.descriptions.debit[
                Math.floor(Math.random() * this.descriptions.debit.length)
              ]
            : this.descriptions.credit[
                Math.floor(Math.random() * this.descriptions.credit.length)
              ],
        merchant: isDebit
          ? this.merchants[Math.floor(Math.random() * this.merchants.length)]
          : undefined,
        source: this.sources[Math.floor(Math.random() * this.sources.length)],
        status: Math.random() > 0.1 ? "completed" : "pending",
        reference: `REF-${uuidv4().substring(0, 8).toUpperCase()}`,
        metadata: {
          platform: "Web",
          location: "Online",
          ipAddress: "192.168.1.1",
        },
        transactionDate: new Date(
          sixMonthsAgo.getTime() +
            Math.random() * (now.getTime() - sixMonthsAgo.getTime()),
        ),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      transactions.push(transaction);
    }

    return transactions.sort(
      (a, b) => b.transactionDate.getTime() - a.transactionDate.getTime(),
    );
  }
}
