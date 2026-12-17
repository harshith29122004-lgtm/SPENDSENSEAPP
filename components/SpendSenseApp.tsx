import React, { useState, useMemo, useCallback } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { Transaction, TransactionType, Category, Budget, FilterState, User } from '../types';
import Header from './Header';
import Dashboard from './Dashboard';
import TransactionList from './TransactionList';
import AddTransactionModal from './AddTransactionModal';
import GeminiAnalysisModal from './GeminiAnalysisModal';
import ProfilePage from './ProfilePage';

interface SpendSenseAppProps {
    currentUserEmail: string;
    onLogout: () => void;
    users: User[];
    setUsers: React.Dispatch<React.SetStateAction<User[]>>;
}

const SpendSenseApp: React.FC<SpendSenseAppProps> = ({ currentUserEmail, onLogout, users, setUsers }) => {
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>(`transactions_${currentUserEmail}`, []);
  const [budget, setBudget] = useLocalStorage<Budget>(`budget_${currentUserEmail}`, { amount: 1000, period: 'monthly' });
  
  const [currentView, setCurrentView] = useState<'dashboard' | 'profile'>('dashboard');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [filters, setFilters] = useState<FilterState>({ type: 'all', category: 'all', dateFrom: '', dateTo: '' });

  const handleAddTransaction = (transaction: Omit<Transaction, 'id'>) => {
    setTransactions(prev => [...prev, { ...transaction, id: crypto.randomUUID() }]);
  };

  const handleUpdateTransaction = (updatedTransaction: Transaction) => {
    setTransactions(prev => prev.map(t => t.id === updatedTransaction.id ? updatedTransaction : t));
  };
  
  const handleDeleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  const openAddModal = () => {
    setEditingTransaction(null);
    setIsAddModalOpen(true);
  };
  
  const openEditModal = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setIsAddModalOpen(true);
  };

  const { totalIncome, totalExpense, balance, categorySpending, monthlyTrends } = useMemo(() => {
    const income = transactions
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + t.amount, 0);

    const expense = transactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((sum, t) => sum + t.amount, 0);

    const spending: { [key in Category]?: number } = {};
    transactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .forEach(t => {
        spending[t.category] = (spending[t.category] || 0) + t.amount;
      });
      
    const trends: { [key: string]: { income: number, expense: number } } = {};
    transactions.forEach(t => {
      const month = new Date(t.date).toLocaleString('default', { month: 'short', year: '2-digit' });
      if (!trends[month]) {
        trends[month] = { income: 0, expense: 0 };
      }
      if (t.type === TransactionType.INCOME) {
        trends[month].income += t.amount;
      } else {
        trends[month].expense += t.amount;
      }
    });

    return {
      totalIncome: income,
      totalExpense: expense,
      balance: income - expense,
      categorySpending: Object.entries(spending).map(([name, value]) => ({ name: name as Category, value: value || 0 })),
      monthlyTrends: Object.entries(trends).map(([name, values]) => ({ name, ...values })).reverse(),
    };
  }, [transactions]);

  const filteredAndSortedTransactions = useMemo(() => {
    return transactions
      .filter(t => {
        if (filters.type !== 'all' && t.type !== filters.type) return false;
        if (filters.category !== 'all' && t.category !== filters.category) return false;
        if (filters.dateFrom && t.date < filters.dateFrom) return false;
        if (filters.dateTo && t.date > filters.dateTo) return false;
        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, filters]);
  
  const exportTransactions = () => {
    // Escape CSV fields and neutralize spreadsheet formula prefixes.
    const cell = (value: unknown) => {
      const raw = String(value ?? '');
      const safe = /^[\s]*[=+@-]/.test(raw) ? "'" + raw : raw;
      return '"' + safe.replace(/"/g, '""') + '"';
    };
    const rows = [['Date', 'Type', 'Category', 'Amount', 'Note'], ...filteredAndSortedTransactions.map(t => [t.date,t.type,t.category,t.amount,t.note || ''])];
    const url = URL.createObjectURL(new Blob([rows.map(row => row.map(cell).join(',')).join('\r\n')], {type: 'text/csv;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'spendsense-transactions.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSetBudget = useCallback((amount: number) => {
      setBudget(prev => ({...prev, amount}));
  }, [setBudget]);

  return (
    <>
      <Header 
        onAddTransaction={openAddModal} 
        onShowAnalysis={() => setIsAnalysisModalOpen(true)}
        onLogout={onLogout}
        onNavigateToProfile={() => setCurrentView('profile')}
      />
      <main className="container mx-auto p-4 md:p-6 lg:p-8">
        <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 dark:bg-gray-800 dark:text-blue-100 dark:border-gray-600" role="note">
          {currentUserEmail === 'portfolio-demo@example.invalid' ? 'Sample workspace: synthetic transactions, stored locally in this browser.' : 'Local workspace: records are stored in this browser.'} Do not enter sensitive financial data.
        </div>
        {currentView === 'dashboard' ? (
          <>
            <Dashboard
              totalIncome={totalIncome}
              totalExpense={totalExpense}
              balance={balance}
              categorySpending={categorySpending}
              monthlyTrends={monthlyTrends}
              budget={budget}
              onSetBudget={handleSetBudget}
            />
            <div className="flex justify-end mt-6 mb-2">
              <button type="button" onClick={exportTransactions} disabled={!filteredAndSortedTransactions.length} className="rounded-lg border border-gray-300 bg-white dark:bg-gray-800 px-4 py-2 text-sm font-medium disabled:opacity-50">Export filtered transactions (CSV)</button>
            </div>
            <TransactionList 
              transactions={filteredAndSortedTransactions} 
              filters={filters}
              setFilters={setFilters}
              onEdit={openEditModal}
              onDelete={handleDeleteTransaction}
            />
          </>
        ) : (
          <ProfilePage 
            currentUserEmail={currentUserEmail}
            users={users}
            setUsers={setUsers}
            onLogout={onLogout}
            onBack={() => setCurrentView('dashboard')}
          />
        )}
      </main>
      
      {isAddModalOpen && (
        <AddTransactionModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onAddTransaction={handleAddTransaction}
          onUpdateTransaction={handleUpdateTransaction}
          existingTransaction={editingTransaction}
        />
      )}
      
      {isAnalysisModalOpen && (
        <GeminiAnalysisModal
          isOpen={isAnalysisModalOpen}
          onClose={() => setIsAnalysisModalOpen(false)}
          transactions={transactions}
        />
      )}
    </>
  );
};

export default SpendSenseApp;