export interface Transaction {
  date: string;
  description: string;
  amount: number;
  type: 'credit' | 'debit';
  category: string;
  fees?: number;
}

export interface StatementSummary {
  bankName: string;
  accountHolder: string;
  period: string;
  currency: string;
  totalIn: number;
  totalOut: number;
  openingBalance: number;
  closingBalance: number;
}

export interface AnalysisResult {
  summary: StatementSummary;
  transactions: Transaction[];
  uid?: string;
  updatedAt?: any;
}
