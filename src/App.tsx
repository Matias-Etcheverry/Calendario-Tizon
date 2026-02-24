import { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, LogOut, Moon, Sun } from 'lucide-react';
import { supabase } from './lib/supabase';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import { ThemeProvider, useTheme } from './components/ThemeProvider';

function AppContent() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center transition-colors duration-200">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-state-blue-900 dark:border-state-blue-400"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col transition-colors duration-200">
      <header className="bg-state-blue-900 dark:bg-slate-950 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CalendarIcon className="w-6 h-6 text-white drop-shadow-sm" />
            <h1 className="text-xl font-bold tracking-wide hidden sm:block text-white drop-shadow-sm">
              Centro Cultural Héctor Tizón <span className="text-orange-100 font-medium opacity-90">| Calendario</span>
            </h1>
            <h1 className="text-xl font-semibold tracking-wide sm:hidden">
              Héctor Tizón
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 text-slate-300 hover:text-white dark:text-slate-400 dark:hover:text-white transition-colors rounded-full"
              aria-label="Toggle dark mode"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {session && (
              <button
                onClick={() => supabase.auth.signOut()}
                className="flex items-center gap-2 text-sm text-slate-300 hover:text-white dark:text-slate-400 dark:hover:text-white transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Cerrar Sesión</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {!session ? <Auth /> : <Dashboard />}
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

export default App;

