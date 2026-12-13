import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  AudioLines,
  CheckCircle2,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Send,
  ShieldCheck,
  Volume2,
  Zap,
} from 'lucide-react';
import type { ActionLogEntry, StoreState, TranscriptEntry } from '../shared/types';
import type { ConnectionState, NoiseMode } from '../hooks/useLiveVoiceAgent';

interface LiveCounterViewProps {
  store: StoreState;
  connectionState: ConnectionState;
  micAvailable: boolean;
  isMuted: boolean;
  setIsMuted: (v: boolean) => void;
  isAgentSpeaking: boolean;
  isUserSpeaking: boolean;
  noiseMode: NoiseMode;
  setNoiseMode: (m: NoiseMode) => void;
  noiseFilterEnabled: boolean;
  setNoiseFilterEnabled: (v: boolean) => void;
  voiceName: string;
  setVoiceName: (v: string) => void;
  languageMode: string;
  setLanguageMode: (l: string) => void;
  errorMessage: string | null;
  lastLatencyMs: number | null;
  lastToolMs: number | null;
  interruptionBanner: string | null;
  inputDb: number;
  waveformBars: number[];
  transcripts: TranscriptEntry[];
  recentToolPulse: ActionLogEntry | null;
  onConnect: (overrides?: { voice?: string; lang?: string }) => void;
  onDisconnect: () => void;
  onSendScenario: (text: string, interrupt?: boolean) => void;
  onQuickReorder: (productId: string, qty: number) => void;
  onNavigate: (tab: 'counter' | 'khata' | 'inventory' | 'stories' | 'impact') => void;
}

const LANGUAGE_OPTIONS = [
  'Auto-Detect (Hinglish / Indic)',
  'Hinglish (Hindi + English)',
  'Hindi (हिंदी)',
  'Tanglish (Tamil + English)',
  'Marathi (मराठी)',
  'Telugu (తెలుగు)',
  'Kannada (ಕನ್ನಡ)',
];

const VOICE_OPTIONS = ['Kore', 'Puck', 'Aoede', 'Fenrir'];

const QUICK_SCENARIOS = [
  {
    id: 'hinglish_sale',
    lang: 'Hinglish',
    label: 'Hinglish Bill & Udhaar',
    prompt:
      'Suresh Sharma ko 2 kilo Aashirvaad atta aur 1 litre Fortune oil de do, unke udhaar khate mein likh lo.',
    interrupt: false,
  },
  {
    id: 'barge_in',
    lang: 'Barge-In',
    label: 'Mid-Sentence Correction',
    prompt: 'Nahi ruko ruko, Fortune oil 1 litre nahi, 2 litre karo aur check karo stock kitna bacha hai!',
    interrupt: true,
  },
  {
    id: 'tanglish_reorder',
    lang: 'Tanglish',
    label: 'Tanglish Stock & Reorder',
    prompt:
      'Enna stock kammiya irukku paaru? Toor dal kammiya iruntha supplier kitta 25 kg urgent reorder pottudu.',
    interrupt: false,
  },
  {
    id: 'marathi_credit',
    lang: 'Marathi',
    label: 'Marathi Credit Risk Check',
    prompt: 'Prakash Patil yancha udhaar kiti baki aahe? Tyanna aaj ajun ₹600 udhaar deu ka?',
    interrupt: false,
  },
  {
    id: 'offer_story',
    lang: 'Bonus Story',
    label: 'Voice WhatsApp Broadcast',
    prompt:
      'Aaj ka WhatsApp status bana do Hinglish mein ki fresh India Gate Basmati rice aur Red Label chai par shaam tak 10 percent discount hai.',
    interrupt: false,
  },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function LiveCounterView({
  store,
  connectionState,
  micAvailable,
  isMuted,
  setIsMuted,
  isAgentSpeaking,
  isUserSpeaking,
  noiseMode,
  setNoiseMode,
  noiseFilterEnabled,
  setNoiseFilterEnabled,
  voiceName,
  setVoiceName,
  languageMode,
  setLanguageMode,
  errorMessage,
  lastLatencyMs,
  lastToolMs,
  interruptionBanner,
  inputDb,
  waveformBars,
  transcripts,
  recentToolPulse,
  onConnect,
  onDisconnect,
  onSendScenario,
  onQuickReorder,
  onNavigate,
}: LiveCounterViewProps) {
  const [customUtterance, setCustomUtterance] = useState('');
  const [snapshotTab, setSnapshotTab] = useState<'khata' | 'stock'>('khata');
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [transcripts]);

  const lowStockItems = store.inventory.filter((i) => i.stock <= i.reorderLevel);
  const watchlistCustomers = store.customers.filter((c) => c.riskStatus !== 'nominal');

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUtterance.trim()) return;
    onSendScenario(customUtterance, isAgentSpeaking);
    setCustomUtterance('');
  };

  const isLive = connectionState === 'live';
  const isConnecting = connectionState === 'connecting';

  const statusText = isConnecting
    ? 'Connecting to Gemini Live'
    : isLive
      ? isAgentSpeaking
        ? 'Agent Speaking · Speak to interrupt'
        : isUserSpeaking
          ? 'Listening to Counter Speech'
          : isMuted
            ? 'Microphone Muted'
            : 'Live & Listening (16kHz PCM)'
      : 'Counter Voice Standby';

  return (
    <div className="space-y-6">
      {/* KPI Strip — real measured numbers, tabular numerals, flat 1px borders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Voice Actions Executed</div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {store.metrics.voiceTransactionsCount}
            </span>
            <span className="text-xs text-emerald-700 font-medium">
              {Math.round((store.metrics.manualTimeBaselineSec - store.metrics.actualVoiceTimeSec) / 60)} min saved today
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Measured First-Audio Latency</div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {lastLatencyMs !== null
                ? `${lastLatencyMs} ms`
                : store.metrics.lastFirstAudioLatencyMs !== null
                  ? `${store.metrics.lastFirstAudioLatencyMs} ms`
                  : '—'}
            </span>
            <span className="text-xs text-slate-500">Native audio-to-audio</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Backend Action Roundtrip</div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {lastToolMs !== null ? `${lastToolMs} ms` : `${store.metrics.averageToolMs} ms`}
            </span>
            <span className="text-xs text-slate-500">Live ledger & SKU DB</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Barge-In Interruptions</div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {store.metrics.interruptionsHandled}
            </span>
            <span className="text-xs text-slate-500">
              {store.metrics.languagesUsed.length} languages active
            </span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Operational Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Live Real-Time Voice Agent Console */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          {/* Console Header */}
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  isLive
                    ? 'bg-emerald-700 text-white'
                    : isConnecting
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                <AudioLines className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-900 truncate">
                    Real-Time Counter Voice Agent
                  </h2>
                  {isLive && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      Live
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 truncate">{statusText}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isLive && (
                <button
                  type="button"
                  onClick={() => setIsMuted(!isMuted)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isMuted
                      ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {isMuted ? 'Unmute Mic' : 'Mute Mic'}
                </button>
              )}

              {isLive || isConnecting ? (
                <button
                  type="button"
                  onClick={onDisconnect}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                  End Session
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onConnect()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  Start Voice Counter
                </button>
              )}
            </div>
          </div>

          {/* Language, Voice & Acoustic Resilience Controls */}
          <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="lang-select" className="text-xs font-medium text-slate-600 whitespace-nowrap">
                Language
              </label>
              <select
                id="lang-select"
                value={languageMode}
                onChange={(e) => {
                  const next = e.target.value;
                  setLanguageMode(next);
                  if (isLive) onConnect({ lang: next });
                }}
                className="flex-1 min-w-0 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <select
                aria-label="Agent voice"
                value={voiceName}
                onChange={(e) => {
                  const next = e.target.value;
                  setVoiceName(next);
                  if (isLive) onConnect({ voice: next });
                }}
                className="w-24 bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2">
              <span className="text-xs font-medium text-slate-600 whitespace-nowrap">Shop Noise Test</span>
              <div className="inline-flex items-center p-0.5 bg-slate-200/70 rounded-lg">
                {(
                  [
                    { id: 'off', label: 'Quiet' },
                    { id: 'moderate', label: 'Shop' },
                    { id: 'rush', label: 'Rush' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setNoiseMode(mode.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      noiseMode === mode.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setNoiseFilterEnabled(!noiseFilterEnabled)}
                title="120Hz High-pass filter attenuating ceiling fan & traffic rumble"
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  noiseFilterEnabled
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                DSP {noiseFilterEnabled ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          {/* Real-Time Acoustic Visualizer Strip */}
          <div className="px-5 py-4 border-b border-slate-200 bg-white">
            <div className="flex items-center justify-between gap-4 mb-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Radio className={`w-3.5 h-3.5 ${isLive ? 'text-emerald-700' : 'text-slate-400'}`} />
                <span>
                  {isLive
                    ? isAgentSpeaking
                      ? '24kHz Native Audio Output · Interrupt mid-sentence anytime'
                      : micAvailable
                        ? `Mic Input ${inputDb} dBFS · 16kHz PCM Stream`
                        : 'Listen + Scenario Trigger Mode (No Mic Detected)'
                    : 'Press "Start Voice Counter" or click a vernacular scenario below'}
                </span>
              </div>
              {noiseMode !== 'off' && (
                <span className="text-xs font-medium text-amber-700 whitespace-nowrap">
                  Injecting {noiseMode === 'rush' ? 'Peak Rush' : 'Shop Ambient'} Noise
                </span>
              )}
            </div>

            <div className="h-14 bg-slate-50 border border-slate-200/80 rounded-lg px-4 flex items-center justify-between gap-1.5">
              {waveformBars.map((height, idx) => {
                const activeHeight = isAgentSpeaking
                  ? Math.max(18, Math.round(28 + Math.sin(Date.now() / 160 + idx * 0.7) * 26 + ((idx * 17) % 30)))
                  : isLive
                    ? height
                    : 8;
                return (
                  <div
                    key={idx}
                    className="flex-1 flex items-center justify-center h-full"
                  >
                    <div
                      className={`w-full max-w-[8px] rounded-full transition-transform duration-100 ${
                        isAgentSpeaking
                          ? 'bg-emerald-600'
                          : isUserSpeaking
                            ? 'bg-slate-900'
                            : isLive
                              ? 'bg-emerald-700/40'
                              : 'bg-slate-300'
                      }`}
                      style={{ height: `${Math.min(100, Math.max(10, activeHeight))}%` }}
                    />
                  </div>
                );
              })}
            </div>

            {interruptionBanner && (
              <div className="mt-3 px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-2 text-xs font-medium text-amber-900">
                <Zap className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>{interruptionBanner}</span>
              </div>
            )}

            {errorMessage && (
              <div className="mt-3 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-xs font-medium text-red-800">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>

          {/* Live Transcript Stream */}
          <div className="px-5 py-4 h-[300px] overflow-y-auto space-y-3 bg-white">
            {transcripts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
                <Volume2 className="w-6 h-6 text-slate-400 mb-2" />
                <p className="text-sm font-medium text-slate-800">
                  Ready for hands-free counter operations
                </p>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Speak in Hinglish, Hindi, Tanglish, Marathi, Telugu, or Kannada. Every spoken
                  credit entry, counter sale, stock check, or supplier reorder executes live on the
                  backend ledger.
                </p>
              </div>
            ) : (
              transcripts.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex flex-col ${
                    entry.role === 'user'
                      ? 'items-end'
                      : entry.role === 'agent'
                        ? 'items-start'
                        : 'items-stretch'
                  }`}
                >
                  {entry.role === 'system' ? (
                    <div
                      className={`px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-3 border ${
                        entry.interrupted
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : entry.toolUsed
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <span className="font-medium">{entry.text}</span>
                      <span className="font-mono tabular-nums text-[11px] opacity-70 whitespace-nowrap shrink-0">
                        {entry.timestamp}
                      </span>
                    </div>
                  ) : (
                    <div
                      className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        entry.role === 'user'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-[11px] opacity-70 mb-1">
                        <span>{entry.role === 'user' ? 'Ramesh (Counter)' : 'DukaanVaani'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{entry.timestamp}</span>
                        {entry.interrupted && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Interrupted</span>
                          </>
                        )}
                      </div>
                      <p>{entry.text}</p>
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={transcriptEndRef} />
          </div>

          {/* Spoken Vernacular Scenarios + Direct Live Input */}
          <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 space-y-3">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-medium text-slate-600">
                  One-Click Vernacular Scenarios (Triggers Live Gemini Audio + Backend Tools)
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => onSendScenario(sc.prompt, sc.interrupt)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-emerald-600 hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={customUtterance}
                onChange={(e) => setCustomUtterance(e.target.value)}
                placeholder='Type or speak in Hinglish/Tanglish/Marathi (e.g., "Abdul Karim ne ₹500 jama kiya")...'
                className="flex-1 bg-white border border-slate-200 rounded-lg px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
              <button
                type="submit"
                disabled={!customUtterance.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Send to Live
              </button>
            </form>
          </div>
        </div>

        {/* Right 5 Columns: Real-Time Action Execution Feed + Live Store Watchlist */}
        <div className="lg:col-span-5 space-y-6">
          {/* Action Execution Pipeline Log */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Action Execution Log</h2>
                <p className="text-xs text-slate-500">
                  Real backend mutations triggered by spoken intent
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {store.actionLogs.length} events
              </span>
            </div>

            <div className="divide-y divide-slate-100 max-h-[296px] overflow-y-auto">
              {store.actionLogs.slice(0, 8).map((log) => {
                const isRecent = recentToolPulse?.id === log.id;
                return (
                  <div
                    key={log.id}
                    className={`px-5 py-3.5 transition-colors ${
                      isRecent ? 'bg-emerald-50/50' : 'hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono text-slate-700">{log.toolName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{log.executionMs} ms</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{log.timestamp}</span>
                        </div>
                        <p className="mt-1 text-sm font-medium text-slate-900">{log.summary}</p>
                        <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">{log.details}</p>
                      </div>
                      <div className="shrink-0 pt-0.5">
                        {log.status === 'warning' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-600" aria-label="Warning" />
                        ) : log.status === 'error' ? (
                          <AlertTriangle className="w-4 h-4 text-red-600" aria-label="Error" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-label="Executed" />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Instant Live Counter Snapshot (Khata Risk & Low Stock) */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setSnapshotTab('khata')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    snapshotTab === 'khata'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Khata Ledger ({store.customers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSnapshotTab('stock')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    snapshotTab === 'stock'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Low Stock ({lowStockItems.length})
                </button>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(snapshotTab === 'khata' ? 'khata' : 'inventory')}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Full View
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {snapshotTab === 'khata' ? (
              <div className="divide-y divide-slate-100">
                {store.customers.slice(0, 5).map((cust) => (
                  <div
                    key={cust.id}
                    className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{cust.name}</div>
                      <div className="text-xs text-slate-500">
                        {cust.preferredLanguage} · Limit {formatInr(cust.creditLimit)} ·{' '}
                        <span
                          className={
                            cust.riskStatus === 'blocked'
                              ? 'text-red-700 font-medium'
                              : cust.riskStatus === 'warning'
                                ? 'text-amber-700 font-medium'
                                : 'text-emerald-700 font-medium'
                          }
                        >
                          {cust.riskStatus === 'blocked'
                            ? 'Credit Hold'
                            : cust.riskStatus === 'warning'
                              ? 'Near Limit'
                              : 'Nominal'}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                        {formatInr(cust.balance)}
                      </div>
                      <div className="text-[11px] text-slate-500">{cust.lastActivity}</div>
                    </div>
                  </div>
                ))}
                {watchlistCustomers.length > 0 && (
                  <div className="px-5 py-2.5 bg-slate-50 text-xs text-slate-600 flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>
                      {watchlistCustomers.length} customer{watchlistCustomers.length > 1 ? 's' : ''} flagged for automatic voice credit alerts
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {lowStockItems.length === 0 ? (
                  <div className="px-5 py-8 text-center text-sm text-slate-500">
                    All inventory SKUs are above reorder thresholds.
                  </div>
                ) : (
                  lowStockItems.map((item) => (
                    <div
                      key={item.id}
                      className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {item.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          <span className="font-mono tabular-nums text-amber-700 font-medium">
                            {item.stock} {item.unit} left
                          </span>{' '}
                          · Min {item.reorderLevel} {item.unit} · {item.supplierName}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickReorder(item.id, 25)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-800 hover:border-emerald-600 hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Reorder 25{item.unit}
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
