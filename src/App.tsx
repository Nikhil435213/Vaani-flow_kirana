import React, { useCallback, useEffect, useState } from 'react';
import {
  AudioLines,
  BookOpen,
  Boxes,
  Megaphone,
  Menu,
  Mic,
  PhoneOff,
  RotateCcw,
  TrendingUp,
  X,
} from 'lucide-react';
import type { StoreState } from './shared/types';
import { useLiveVoiceAgent } from './hooks/useLiveVoiceAgent';
import { LiveCounterView } from './components/LiveCounterView';
import { KhataLedgerView } from './components/KhataLedgerView';
import { InventoryBillsView } from './components/InventoryBillsView';
import { StoriesBroadcastView } from './components/StoriesBroadcastView';
import { ImpactRoiView } from './components/ImpactRoiView';

type ActiveTab = 'counter' | 'khata' | 'inventory' | 'stories' | 'impact';

const MERCHANT_AVATAR_PATH = '/src/assets/images/merchant_avatar_ramesh_1796550274747.jpg';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'counter', label: 'Live Counter', icon: AudioLines },
  { id: 'khata', label: 'Khata & Credit', icon: BookOpen },
  { id: 'inventory', label: 'Inventory & Bills', icon: Boxes },
  { id: 'stories', label: 'Shop Broadcasts', icon: Megaphone },
  { id: 'impact', label: 'Impact & ROI', icon: TrendingUp },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('counter');
  const [store, setStore] = useState<StoreState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [resetting, setResetting] = useState(false);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Failed to load counter state');
      const data = (await res.json()) as StoreState;
      setStore(data);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to reach store backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  const voiceAgent = useLiveVoiceAgent({
    onStateUpdate: (nextState) => {
      setStore(nextState);
    },
  });

  const handleSettleCustomer = useCallback(async (customerId: string, amount: number) => {
    const res = await fetch(`/api/customers/${encodeURIComponent(customerId)}/settle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
    });
    if (res.ok) {
      const updated = (await res.json()) as StoreState;
      setStore(updated);
    }
  }, []);

  const handleQuickReorder = useCallback(async (productId: string, quantity: number) => {
    const res = await fetch(`/api/inventory/${encodeURIComponent(productId)}/reorder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity }),
    });
    if (res.ok) {
      const updated = (await res.json()) as StoreState;
      setStore(updated);
    }
  }, []);

  const handleToggleStory = useCallback(async (storyId: string) => {
    const res = await fetch(`/api/stories/${encodeURIComponent(storyId)}/toggle`, {
      method: 'POST',
    });
    if (res.ok) {
      const updated = (await res.json()) as StoreState;
      setStore(updated);
    }
  }, []);

  const handleResetDemo = useCallback(async () => {
    setResetting(true);
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      if (res.ok) {
        const fresh = (await res.json()) as StoreState;
        setStore(fresh);
        voiceAgent.clearTranscripts();
      }
    } finally {
      setResetting(false);
    }
  }, [voiceAgent]);

  const handleJumpToVoice = useCallback(
    (prompt: string) => {
      setActiveTab('counter');
      void voiceAgent.sendSpokenScenario(prompt, false);
    },
    [voiceAgent]
  );

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];
  const isLive = voiceAgent.connectionState === 'live' || voiceAgent.connectionState === 'connecting';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand Wordmark */}
      <div className="h-16 px-6 border-b border-slate-200 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            setActiveTab('counter');
            setMobileMenuOpen(false);
          }}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          DukaanVaani
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-emerald-50 text-emerald-900'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-700' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Merchant Profile & Reset Utility */}
      <div className="p-4 border-t border-slate-200 space-y-3">
        <div className="flex items-center gap-3">
          {!avatarError ? (
            <img
              src={MERCHANT_AVATAR_PATH}
              alt="Ramesh Verma, store owner"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-sm font-semibold shrink-0">
              RV
            </div>
          )}
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 truncate">
              {store?.ownerName ?? 'Ramesh Verma'}
            </div>
            <div className="text-xs text-slate-500 truncate">
              {store?.storeName ?? 'Verma Kirana Store'}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={resetting}
          onClick={handleResetDemo}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {resetting ? 'Resetting Store...' : 'Reset Demo Data'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F9FA] text-slate-900">
      {/* Desktop Sidebar (248px) */}
      <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[264px] h-full">{sidebarContent}</div>
          <div
            className="flex-1 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on Left, Single Primary Action on Right */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                Verma Kirana
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display text-base font-semibold text-slate-900 truncate">
                {activeNavMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isLive ? (
              <button
                type="button"
                onClick={voiceAgent.disconnect}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PhoneOff className="w-3.5 h-3.5" />
                End Live Counter
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('counter');
                  void voiceAgent.connect();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                Start Voice Counter
              </button>
            )}
          </div>
        </header>

        {/* Active Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1360px] w-full mx-auto">
          {loading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-[88px] bg-white border border-slate-200 rounded-xl animate-pulse"
                  />
                ))}
              </div>
              <div className="h-[460px] bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : loadError || !store ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-md mx-auto mt-12">
              <p className="text-sm font-medium text-slate-900">
                {loadError ?? 'Unable to load store counter state.'}
              </p>
              <button
                type="button"
                onClick={() => void fetchState()}
                className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
              >
                Retry Connection
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'counter' && (
                <LiveCounterView
                  store={store}
                  connectionState={voiceAgent.connectionState}
                  micAvailable={voiceAgent.micAvailable}
                  isMuted={voiceAgent.isMuted}
                  setIsMuted={voiceAgent.setIsMuted}
                  isAgentSpeaking={voiceAgent.isAgentSpeaking}
                  isUserSpeaking={voiceAgent.isUserSpeaking}
                  noiseMode={voiceAgent.noiseMode}
                  setNoiseMode={voiceAgent.setNoiseMode}
                  noiseFilterEnabled={voiceAgent.noiseFilterEnabled}
                  setNoiseFilterEnabled={voiceAgent.setNoiseFilterEnabled}
                  voiceName={voiceAgent.voiceName}
                  setVoiceName={voiceAgent.setVoiceName}
                  languageMode={voiceAgent.languageMode}
                  setLanguageMode={voiceAgent.setLanguageMode}
                  errorMessage={voiceAgent.errorMessage}
                  lastLatencyMs={voiceAgent.lastLatencyMs}
                  lastToolMs={voiceAgent.lastToolMs}
                  interruptionBanner={voiceAgent.interruptionBanner}
                  inputDb={voiceAgent.inputDb}
                  waveformBars={voiceAgent.waveformBars}
                  transcripts={voiceAgent.transcripts}
                  recentToolPulse={voiceAgent.recentToolPulse}
                  onConnect={(overrides) => void voiceAgent.connect(overrides)}
                  onDisconnect={voiceAgent.disconnect}
                  onSendScenario={(text, interrupt) =>
                    void voiceAgent.sendSpokenScenario(text, interrupt)
                  }
                  onQuickReorder={(id, qty) => void handleQuickReorder(id, qty)}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'khata' && (
                <KhataLedgerView
                  customers={store.customers}
                  onSettleCustomer={handleSettleCustomer}
                  onVoicePrompt={handleJumpToVoice}
                />
              )}

              {activeTab === 'inventory' && (
                <InventoryBillsView
                  inventory={store.inventory}
                  bills={store.bills}
                  purchaseOrders={store.purchaseOrders}
                  onQuickReorder={handleQuickReorder}
                />
              )}

              {activeTab === 'stories' && (
                <StoriesBroadcastView
                  stories={store.stories}
                  onTogglePublish={handleToggleStory}
                  onTriggerVoiceStory={handleJumpToVoice}
                />
              )}

              {activeTab === 'impact' && <ImpactRoiView store={store} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
