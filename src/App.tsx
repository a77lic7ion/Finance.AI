import { useState, useEffect } from 'react';
import { Uploader } from './components/Uploader';
import { Dashboard } from './components/Dashboard';
import { Auth, UserMenu } from './components/Auth';
import { analyzeStatement } from './services/gemini';
import { AnalysisResult, Transaction } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { Moon, Sun, Plus, FileText, Loader2 } from 'lucide-react';
import { cn } from './lib/utils';
import { auth, db } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isAppendMode, setIsAppendMode] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Load existing data from Firestore
        try {
          const docRef = doc(db, 'financialData', currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setAnalysis(docSnap.data() as AnalysisResult);
          }
        } catch (error) {
          console.error("Error loading financial data:", error);
        }
      } else {
        setAnalysis(null);
      }
      setIsAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const saveToFirestore = async (data: AnalysisResult) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'financialData', user.uid), {
        ...data,
        uid: user.uid,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Error saving to Firestore:", error);
    }
  };

  const handleUpload = async (base64: string) => {
    setIsLoading(true);
    try {
      const result = await analyzeStatement(base64);
      
      let newAnalysis: AnalysisResult;
      if (isAppendMode && analysis) {
        const mergedTransactions = [...analysis.transactions, ...result.transactions]
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        const totalIn = mergedTransactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
        const totalOut = mergedTransactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0);

        newAnalysis = {
          summary: {
            ...result.summary,
            totalIn,
            totalOut,
            openingBalance: analysis.summary.openingBalance,
            closingBalance: result.summary.closingBalance,
            period: `${analysis.summary.period.split(' - ')[0]} - ${result.summary.period.split(' - ')[1] || result.summary.period}`
          },
          transactions: mergedTransactions
        };
      } else {
        newAnalysis = result;
      }
      
      setAnalysis(newAnalysis);
      await saveToFirestore(newAnalysis);
    } catch (error) {
      console.error("Failed to analyze statement:", error);
      alert("Something went wrong while analyzing your statement. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className={cn(
      "min-h-screen font-sans selection:bg-blue-100 selection:text-blue-900 transition-colors duration-300",
      isDarkMode ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"
    )}>
      {/* Global Controls */}
      <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
        {user && <UserMenu email={user.email || ''} />}
        
        <button
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
        >
          {isDarkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-600" />}
        </button>
        
        {analysis && (
          <button
            onClick={() => setIsAppendMode(!isAppendMode)}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-xl border shadow-sm transition-all text-sm font-semibold",
              isAppendMode 
                ? "bg-blue-600 border-blue-500 text-white" 
                : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            )}
          >
            {isAppendMode ? <Plus className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
            {isAppendMode ? "Append Mode: ON" : "Append Mode: OFF"}
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!user ? (
          <motion.div
            key="auth"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <Auth />
          </motion.div>
        ) : !analysis || (isAppendMode && isLoading) ? (
          <motion.div
            key="uploader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Uploader onUpload={handleUpload} isLoading={isLoading} />
          </motion.div>
        ) : (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <Dashboard data={analysis} onReset={() => {
              setAnalysis(null);
            }} />
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Footer */}
      <footer className="py-8 text-center text-slate-400 dark:text-slate-600 text-xs font-medium">
        <p>© 2026 Finance.AI • Smart Financial Analysis</p>
      </footer>
    </div>
  );
}
