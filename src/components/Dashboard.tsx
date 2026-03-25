import React, { useState, useMemo } from 'react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, 
  XAxis, YAxis, Tooltip, AreaChart, Area
} from 'recharts';
import { 
  TrendingUp, Wallet, CreditCard, 
  ArrowUpRight, ArrowDownLeft, Calendar,
  ChevronRight, Search, X, Info, Filter, BarChart3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AnalysisResult, Transaction } from '../types';
import { formatCurrency, cn } from '../lib/utils';

interface DashboardProps {
  data: AnalysisResult;
  onReset: () => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  Food: '#F59E0B',
  Transport: '#3B82F6',
  Utilities: '#10B981',
  Subscriptions: '#8B5CF6',
  Shopping: '#EC4899',
  Cash: '#6366F1',
  Fees: '#6B7280',
  Income: '#14B8A6',
  Health: '#EF4444',
  Other: '#94A3B8',
};

export const Dashboard: React.FC<DashboardProps> = ({ data, onReset }) => {
  const { summary, transactions } = data;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' });

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const matchesSearch = t.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = !selectedCategory || t.category === selectedCategory;
      const matchesDate = (!dateRange.start || t.date >= dateRange.start) && 
                         (!dateRange.end || t.date <= dateRange.end);
      return matchesSearch && matchesCategory && matchesDate;
    });
  }, [transactions, searchTerm, selectedCategory, dateRange]);

  const categoryData = useMemo(() => {
    return Object.entries(
      filteredTransactions
        .filter(t => t.type === 'debit')
        .reduce((acc, t) => {
          acc[t.category] = (acc[t.category] || 0) + Math.abs(t.amount);
          return acc;
        }, {} as Record<string, number>)
    ).map(([name, value]) => ({ name, value: Number(value) }));
  }, [filteredTransactions]);

  const dailyData = useMemo(() => {
    return Object.entries(
      filteredTransactions.reduce((acc, t) => {
        const date = t.date;
        if (!acc[date]) acc[date] = { date, debit: 0, credit: 0 };
        if (t.type === 'debit') acc[date].debit += Math.abs(t.amount);
        else acc[date].credit += t.amount;
        return acc;
      }, {} as Record<string, any>)
    ).sort((a, b) => a[0].localeCompare(b[0])).map(([_, val]) => val);
  }, [filteredTransactions]);

  const frequencyStats = useMemo(() => {
    if (!searchTerm && !selectedCategory) return null;
    const count = filteredTransactions.length;
    const totalAmount = filteredTransactions.reduce((sum, t) => sum + t.amount, 0);
    const months = new Set(filteredTransactions.map(t => t.date.substring(0, 7))).size || 1;
    return {
      count,
      avgPerMonth: (count / months).toFixed(1),
      totalAmount
    };
  }, [filteredTransactions, searchTerm, selectedCategory]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 md:p-8 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-[10px] font-bold uppercase tracking-wider rounded">
                {summary.bankName}
              </span>
              <span className="text-slate-400 dark:text-slate-500 text-sm font-medium flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {summary.period}
              </span>
            </div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
              Finance.AI
              <span className="text-slate-300 dark:text-slate-800 font-light">/</span>
              <span className="text-slate-500 dark:text-slate-400 font-medium text-xl truncate max-w-[200px] md:max-w-none">
                {summary.accountHolder}
              </span>
            </h1>
          </div>
          <button
            onClick={onReset}
            className="px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm"
          >
            Reset Dashboard
          </button>
        </div>

        {/* Top Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard 
            title="Total Income" 
            value={summary.totalIn} 
            icon={<ArrowUpRight className="text-emerald-500" />}
            color="emerald"
          />
          <StatCard 
            title="Total Expenses" 
            value={summary.totalOut} 
            icon={<ArrowDownLeft className="text-rose-500" />}
            color="rose"
          />
          <StatCard 
            title="Opening Balance" 
            value={summary.openingBalance} 
            icon={<Wallet className="text-blue-500" />}
            color="blue"
          />
          <StatCard 
            title="Closing Balance" 
            value={summary.closingBalance} 
            icon={<CreditCard className="text-slate-500" />}
            color="slate"
          />
        </div>

        {/* Filters Bar */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 mb-8 flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search transactions (e.g. 'liquor')..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 transition-all dark:text-white"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select 
              value={selectedCategory || ''}
              onChange={(e) => setSelectedCategory(e.target.value || null)}
              className="bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm py-2 px-3 focus:ring-2 focus:ring-blue-500 dark:text-white"
            >
              <option value="">All Categories</option>
              {Object.keys(CATEGORY_COLORS).map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input 
              type="date" 
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              className="bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm py-2 px-3 focus:ring-2 focus:ring-blue-500 dark:text-white"
            />
            <span className="text-slate-400">to</span>
            <input 
              type="date" 
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              className="bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm py-2 px-3 focus:ring-2 focus:ring-blue-500 dark:text-white"
            />
          </div>
        </div>

        {/* Frequency Insights */}
        {frequencyStats && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/30 rounded-2xl flex items-center gap-6"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-800 rounded-full flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-blue-400 mb-0.5">Frequency</div>
                <div className="text-lg font-bold text-blue-900 dark:text-blue-100">{frequencyStats.avgPerMonth} times / month</div>
              </div>
            </div>
            <div className="h-8 w-px bg-blue-200 dark:bg-blue-800" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-blue-400 mb-0.5">Total Matches</div>
              <div className="text-lg font-bold text-blue-900 dark:text-blue-100">{frequencyStats.count} transactions</div>
            </div>
            <div className="h-8 w-px bg-blue-200 dark:bg-blue-800" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-blue-400 mb-0.5">Filtered Total</div>
              <div className="text-lg font-bold text-blue-900 dark:text-blue-100">{formatCurrency(frequencyStats.totalAmount)}</div>
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Chart Area */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-500" />
                Cashflow Trend
              </h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyData}>
                    <defs>
                      <linearGradient id="colorDebit" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#F43F5E" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorCredit" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" hide />
                    <YAxis hide />
                    <Tooltip 
                      contentStyle={{ 
                        borderRadius: '16px', 
                        border: 'none', 
                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                        backgroundColor: '#1e293b',
                        color: '#f8fafc'
                      }}
                      itemStyle={{ color: '#f8fafc' }}
                      formatter={(value: number) => formatCurrency(value)}
                    />
                    <Area type="monotone" dataKey="credit" stroke="#10B981" fillOpacity={1} fill="url(#colorCredit)" strokeWidth={2} />
                    <Area type="monotone" dataKey="debit" stroke="#F43F5E" fillOpacity={1} fill="url(#colorDebit)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
              <div className="p-6 border-bottom border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Transactions</h3>
                <span className="text-xs font-medium text-slate-400">{filteredTransactions.length} results</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 dark:bg-slate-800/50">
                      <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Date</th>
                      <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Description</th>
                      <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Category</th>
                      <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                    {filteredTransactions.slice(0, 50).map((t, i) => (
                      <tr 
                        key={i} 
                        onClick={() => setSelectedTransaction(t)}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors group cursor-pointer"
                      >
                        <td className="px-6 py-4 text-sm text-slate-500 font-mono">{t.date}</td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-200 truncate max-w-[200px]">{t.description}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span 
                            className="px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
                            style={{ 
                              backgroundColor: `${CATEGORY_COLORS[t.category] || '#94A3B8'}20`,
                              color: CATEGORY_COLORS[t.category] || '#94A3B8'
                            }}
                          >
                            {t.category}
                          </span>
                        </td>
                        <td className={cn(
                          "px-6 py-4 text-sm font-bold text-right",
                          t.type === 'credit' ? "text-emerald-600" : "text-slate-900 dark:text-white"
                        )}>
                          {t.type === 'credit' ? '+' : '-'}{formatCurrency(t.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Spending Breakdown</h3>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name] || '#94A3B8'} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      formatter={(value: number) => formatCurrency(value)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3 mt-4">
                {categoryData.sort((a, b) => Number(b.value) - Number(a.value)).slice(0, 8).map((cat) => (
                  <button 
                    key={cat.name} 
                    onClick={() => setSelectedCategory(selectedCategory === cat.name ? null : cat.name)}
                    className={cn(
                      "w-full flex items-center justify-between group p-2 rounded-xl transition-all",
                      selectedCategory === cat.name ? "bg-blue-50 dark:bg-blue-900/20" : "hover:bg-slate-50 dark:hover:bg-slate-800"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[cat.name] }} />
                      <span className="text-sm font-medium text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">{cat.name}</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{formatCurrency(cat.value)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-blue-600 p-6 rounded-3xl shadow-lg text-white relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="text-lg font-bold mb-2">Financial Health</h3>
                <p className="text-blue-100 text-sm mb-4">
                  You've analyzed {transactions.length} transactions across {summary.bankName}.
                </p>
                <div className="space-y-4">
                  <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-sm border border-white/10">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200 mb-1">Net Flow</div>
                    <div className="text-sm font-bold">
                      {formatCurrency(Number(summary.totalIn) - Number(summary.totalOut))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/5 rounded-full blur-3xl" />
              <div className="absolute -left-10 -top-10 w-40 h-40 bg-blue-400/20 rounded-full blur-3xl" />
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Detail Modal */}
      <AnimatePresence>
        {selectedTransaction && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTransaction(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-[32px] shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex justify-between items-start mb-8">
                  <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center">
                    <Info className="w-7 h-7 text-blue-500" />
                  </div>
                  <button 
                    onClick={() => setSelectedTransaction(null)}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                  >
                    <X className="w-6 h-6 text-slate-400" />
                  </button>
                </div>

                <div className="mb-8">
                  <div className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Transaction Details</div>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                    {selectedTransaction.description}
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-6 mb-8">
                  <DetailItem label="Date" value={selectedTransaction.date} />
                  <DetailItem label="Category" value={selectedTransaction.category} isBadge color={CATEGORY_COLORS[selectedTransaction.category]} />
                  <DetailItem label="Type" value={selectedTransaction.type.toUpperCase()} />
                  <DetailItem label="Amount" value={formatCurrency(selectedTransaction.amount)} isBold />
                  {selectedTransaction.fees !== undefined && (
                    <DetailItem label="Bank Fees" value={formatCurrency(selectedTransaction.fees)} color="#EF4444" />
                  )}
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    This transaction was identified as <span className="font-bold text-slate-700 dark:text-slate-200">{selectedTransaction.category}</span>. 
                    {selectedTransaction.type === 'debit' ? ' It represents an outflow of funds from your account.' : ' It represents an inflow of funds to your account.'}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const DetailItem: React.FC<{ label: string; value: string; isBadge?: boolean; isBold?: boolean; color?: string }> = ({ label, value, isBadge, isBold, color }) => (
  <div>
    <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">{label}</div>
    {isBadge ? (
      <span 
        className="px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
        style={{ backgroundColor: `${color}20`, color }}
      >
        {value}
      </span>
    ) : (
      <div className={cn(
        "text-sm font-medium text-slate-900 dark:text-slate-200",
        isBold && "text-lg font-bold",
        color && "text-rose-500"
      )}>
        {value}
      </div>
    )}
  </div>
);

const StatCard: React.FC<{ title: string; value: number; icon: React.ReactNode; color: string }> = ({ title, value, icon, color }) => (
  <motion.div 
    whileHover={{ y: -4 }}
    className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center gap-4 group transition-all"
  >
    <div className={cn(
      "w-12 h-12 rounded-2xl flex items-center justify-center transition-colors",
      color === 'emerald' ? "bg-emerald-50 dark:bg-emerald-900/20 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/30" :
      color === 'rose' ? "bg-rose-50 dark:bg-rose-900/20 group-hover:bg-rose-100 dark:group-hover:bg-rose-900/30" :
      color === 'blue' ? "bg-blue-50 dark:bg-blue-900/20 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/30" :
      "bg-slate-50 dark:bg-slate-800 group-hover:bg-slate-100 dark:group-hover:bg-slate-700"
    )}>
      {icon}
    </div>
    <div>
      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-0.5">{title}</div>
      <div className="text-xl font-bold text-slate-900 dark:text-white">{formatCurrency(value)}</div>
    </div>
  </motion.div>
);
