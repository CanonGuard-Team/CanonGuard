import { useState } from 'react';
import { BookOpen, Gamepad2, BarChart3 } from 'lucide-react';

type TabId = 'setup' | 'sandbox' | 'dashboard';

const TABS: { id: TabId; label: string; icon: typeof BookOpen }[] = [
  { id: 'setup', label: '1. Studio Setup', icon: BookOpen },
  { id: 'sandbox', label: '2. 2D Sandbox & Live X-Ray', icon: Gamepad2 },
  { id: 'dashboard', label: '3. QA & Benchmark Dashboard', icon: BarChart3 },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('setup');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">CanonGuard</h1>
          <p className="text-xs text-slate-400">
            Canon-Safe RAG NPC Studio &amp; Real-Time Hallucination Auditor
          </p>
        </div>

        <nav className="flex gap-2" aria-label="Main sections">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 p-6">
        {activeTab === 'setup' && (
          <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <h2 className="text-lg font-semibold">Studio Setup</h2>
            <p className="mt-1 text-sm text-slate-400">
              Upload a World Bible, preview chunks, and configure NPCs.
            </p>
          </section>
        )}

        {activeTab === 'sandbox' && (
          <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <h2 className="text-lg font-semibold">2D Sandbox &amp; Live X-Ray</h2>
            <p className="mt-1 text-sm text-slate-400">
              50/50 split view for Phaser 3 gameplay and claim verification results.
            </p>
          </section>
        )}

        {activeTab === 'dashboard' && (
          <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <h2 className="text-lg font-semibold">QA &amp; Benchmark Dashboard</h2>
            <p className="mt-1 text-sm text-slate-400">
              Stress-test controls, accuracy KPIs, and 3-way benchmark metrics.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;