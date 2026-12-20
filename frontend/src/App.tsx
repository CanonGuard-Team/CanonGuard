import { useState } from 'react';
import { Hammer, MessageSquareCode, BarChart3 } from 'lucide-react';
import { SetupStudio } from './components/SetupStudio/SetupStudio';

type TabId = 'setup' | 'sandbox' | 'dashboard';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('setup');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="border-b border-slate-800 bg-slate-900/80 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <h1 className="text-base font-bold tracking-tight text-white">
            CanonGuard <span className="font-normal text-slate-400">| RAG NPC Studio & Auditor</span>
          </h1>
        </div>

        <nav className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('setup')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition cursor-pointer ${
              activeTab === 'setup'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Hammer className="h-4 w-4" />
            <span>1. Studio Setup</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sandbox')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition cursor-pointer ${
              activeTab === 'sandbox'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <MessageSquareCode className="h-4 w-4" />
            <span>2. 2D Sandbox & X-Ray</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>3. QA & Benchmarks</span>
          </button>
        </nav>
      </header>

      {/* Active Screen */}
      <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
        {activeTab === 'setup' && <SetupStudio />}

        {activeTab === 'sandbox' && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400">
            2D Sandbox & Live Claim X-Ray goes here next (Screen 2).
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400">
            QA Stress-Test & 3-Way Benchmark Dashboard goes here next (Screen 3).
          </div>
        )}
      </main>
    </div>
  );
}

export default App;