import { useCallback, useEffect, useRef, useState } from 'react';
import type { ActionLogEntry, StoreState, TranscriptEntry } from '../shared/types';

export type ConnectionState = 'idle' | 'connecting' | 'live' | 'error';
export type NoiseMode = 'off' | 'moderate' | 'rush';

interface UseLiveVoiceAgentOptions {
  onStateUpdate: (state: StoreState) => void;
}

function float32ToBase64Pcm16(samples: Float32Array): string {
  const int16 = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

function formatClock(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export function useLiveVoiceAgent({ onStateUpdate }: UseLiveVoiceAgentOptions) {
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [micAvailable, setMicAvailable] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState<boolean>(false);
  const [isUserSpeaking, setIsUserSpeaking] = useState<boolean>(false);
  const [noiseMode, setNoiseMode] = useState<NoiseMode>('off');
  const [noiseFilterEnabled, setNoiseFilterEnabled] = useState<boolean>(true);
  const [voiceName, setVoiceName] = useState<string>('Kore');
  const [languageMode, setLanguageMode] = useState<string>('Auto-Detect (Hinglish / Indic)');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);
  const [lastToolMs, setLastToolMs] = useState<number | null>(null);
  const [interruptionBanner, setInterruptionBanner] = useState<string | null>(null);
  const [inputDb, setInputDb] = useState<number>(-60);
  const [waveformBars, setWaveformBars] = useState<number[]>(Array(24).fill(6));
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [recentToolPulse, setRecentToolPulse] = useState<ActionLogEntry | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const nextStartTimeRef = useRef<number>(0);

  // Refs synced for onaudioprocess (avoid stale closures)
  const isMutedRef = useRef(isMuted);
  const noiseModeRef = useRef<NoiseMode>(noiseMode);
  const noiseFilterRef = useRef(noiseFilterEnabled);
  const userSpeakingRef = useRef(false);
  const lastVoiceActiveMsRef = useRef(0);
  const speechEndNotifiedRef = useRef(true);
  const pinkNoiseStateRef = useRef({ b0: 0, b1: 0, b2: 0, phase: 0 });
  const highPassStateRef = useRef({ prevIn: 0, prevOut: 0 });
  const onStateUpdateRef = useRef(onStateUpdate);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    noiseModeRef.current = noiseMode;
  }, [noiseMode]);

  useEffect(() => {
    noiseFilterRef.current = noiseFilterEnabled;
  }, [noiseFilterEnabled]);

  useEffect(() => {
    onStateUpdateRef.current = onStateUpdate;
  }, [onStateUpdate]);

  const stopAllPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // already ended
      }
    }
    activeSourcesRef.current = [];
    nextStartTimeRef.current = 0;
    setIsAgentSpeaking(false);
  }, []);

  const playAudioChunk = useCallback((base64Pcm24k: string) => {
    const ctx = outputAudioCtxRef.current;
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const samples = base64Pcm16ToFloat32(base64Pcm24k);
    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.015, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.push(source);
    setIsAgentSpeaking(true);

    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
      if (activeSourcesRef.current.length === 0) {
        setIsAgentSpeaking(false);
      }
    };
  }, []);

  const appendTranscript = useCallback(
    (role: 'user' | 'agent' | 'system', text: string, extra?: Partial<TranscriptEntry>) => {
      const cleaned = text.trim();
      if (!cleaned) return;

      setTranscripts((prev) => {
        const last = prev[prev.length - 1];
        // Coalesce streaming partial chunks from the same speaker when no interruption/tool separates them
        if (
          last &&
          last.role === role &&
          role !== 'system' &&
          !last.interrupted &&
          !extra?.interrupted &&
          !extra?.toolUsed &&
          !last.toolUsed
        ) {
          const needsSpace = !last.text.endsWith(' ') && !cleaned.startsWith(' ');
          const updated = {
            ...last,
            text: `${last.text}${needsSpace ? ' ' : ''}${cleaned}`,
            latencyMs: extra?.latencyMs ?? last.latencyMs,
          };
          return [...prev.slice(0, -1), updated];
        }

        return [
          ...prev,
          {
            id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            role,
            text: cleaned,
            timestamp: formatClock(),
            ...extra,
          },
        ].slice(-40);
      });
    },
    []
  );

  const disconnect = useCallback(() => {
    stopAllPlayback();

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      void inputAudioCtxRef.current.close();
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      void outputAudioCtxRef.current.close();
      outputAudioCtxRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    setConnectionState('idle');
    setIsUserSpeaking(false);
    setIsAgentSpeaking(false);
    setInputDb(-60);
    setWaveformBars(Array(24).fill(6));
  }, [stopAllPlayback]);

  const connect = useCallback(
    async (overrides?: { voice?: string; lang?: string }) => {
      disconnect();
      setConnectionState('connecting');
      setErrorMessage(null);

      const selectedVoice = overrides?.voice ?? voiceName;
      const selectedLang = overrides?.lang ?? languageMode;

      try {
        // 24kHz playback context (must be created within user gesture)
        const outputCtx = new AudioContext({ sampleRate: 24000 });
        outputAudioCtxRef.current = outputCtx;

        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/api/live?voice=${encodeURIComponent(
          selectedVoice
        )}&lang=${encodeURIComponent(selectedLang)}`;

        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = async () => {
          // Try capturing 16kHz microphone stream
          try {
            const stream = await navigator.mediaDevices.getUserMedia({
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
                channelCount: 1,
                sampleRate: 16000,
              },
            });
            mediaStreamRef.current = stream;
            setMicAvailable(true);

            const inputCtx = new AudioContext({ sampleRate: 16000 });
            inputAudioCtxRef.current = inputCtx;

            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(2048, 1, 1);
            processorRef.current = processor;

            const silentGain = inputCtx.createGain();
            silentGain.gain.value = 0;

            source.connect(processor);
            processor.connect(silentGain);
            silentGain.connect(inputCtx.destination);

            processor.onaudioprocess = (event) => {
              if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
              if (isMutedRef.current) {
                setInputDb(-60);
                setWaveformBars(Array(24).fill(5));
                return;
              }

              const raw = event.inputBuffer.getChannelData(0);
              const processed = new Float32Array(raw.length);
              const noiseSetting = noiseModeRef.current;
              const applyFilter = noiseFilterRef.current;
              const pn = pinkNoiseStateRef.current;
              const hp = highPassStateRef.current;

              let sumSquares = 0;
              for (let i = 0; i < raw.length; i++) {
                let sample = raw[i];

                // Optional realistic Indian counter ambient noise injection for acoustic resilience stress testing
                if (noiseSetting !== 'off') {
                  const white = Math.random() * 2 - 1;
                  pn.b0 = 0.997 * pn.b0 + white * 0.029;
                  pn.b1 = 0.985 * pn.b1 + white * 0.032;
                  pn.b2 = 0.95 * pn.b2 + white * 0.048;
                  pn.phase += 0.065;
                  const fanHum = Math.sin(pn.phase) * 0.14;
                  const streetMurmur = pn.b0 + pn.b1 + pn.b2 + white * 0.05;
                  const gain = noiseSetting === 'rush' ? 0.13 : 0.055;
                  sample = Math.max(-1, Math.min(1, sample + (streetMurmur + fanHum) * gain));
                }

                // 1st-order high-pass filter (~120Hz @ 16kHz) to strip ceiling fan / traffic rumble
                if (applyFilter) {
                  const y = 0.953 * (hp.prevOut + sample - hp.prevIn);
                  hp.prevIn = sample;
                  hp.prevOut = y;
                  sample = y;
                }

                processed[i] = sample;
                sumSquares += sample * sample;
              }

              const rms = Math.sqrt(sumSquares / processed.length);
              const db = rms > 0.0001 ? Math.max(-60, Math.min(0, 20 * Math.log10(rms))) : -60;
              setInputDb(Math.round(db));

              // Update 24-bar visualizer efficiently
              const bars: number[] = [];
              const step = Math.floor(processed.length / 24);
              for (let b = 0; b < 24; b++) {
                let peak = 0;
                for (let j = 0; j < step; j += 4) {
                  const v = Math.abs(processed[b * step + j] ?? 0);
                  if (v > peak) peak = v;
                }
                bars.push(Math.max(6, Math.min(100, Math.round(peak * 360))));
              }
              setWaveformBars(bars);

              // Simple VAD for real end-of-speech latency timestamping
              const nowMs = performance.now();
              if (rms > 0.025) {
                lastVoiceActiveMsRef.current = nowMs;
                speechEndNotifiedRef.current = false;
                if (!userSpeakingRef.current) {
                  userSpeakingRef.current = true;
                  setIsUserSpeaking(true);
                }
              } else if (
                userSpeakingRef.current &&
                nowMs - lastVoiceActiveMsRef.current > 650 &&
                !speechEndNotifiedRef.current
              ) {
                userSpeakingRef.current = false;
                speechEndNotifiedRef.current = true;
                setIsUserSpeaking(false);
                wsRef.current.send(JSON.stringify({ type: 'speech_end' }));
              }

              const base64Audio = float32ToBase64Pcm16(processed);
              wsRef.current.send(JSON.stringify({ type: 'audio', data: base64Audio }));
            };
          } catch {
            // Mic denied or unavailable — keep Live WebSocket active for scenario / text-to-audio testing
            setMicAvailable(false);
            appendTranscript(
              'system',
              'Microphone unavailable — connected in Listen + Voice Scenario mode. Use any vernacular scenario button or input bar to trigger live Gemini audio & backend tools.'
            );
          }
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as {
              type: string;
              data?: string;
              text?: string;
              firstAudioLatencyMs?: number;
              count?: number;
              timestamp?: string;
              name?: string;
              executionMs?: number;
              actionLog?: ActionLogEntry;
              state?: StoreState;
              message?: string;
              reason?: string;
            };

            if (msg.type === 'ready') {
              setConnectionState('live');
              appendTranscript(
                'system',
                `Live counter audio active (${selectedVoice} · ${selectedLang}). Speak naturally in Hindi, Hinglish, Tanglish, Marathi, Telugu, or English — interrupt anytime.`
              );
            } else if (msg.type === 'audio' && msg.data) {
              if (typeof msg.firstAudioLatencyMs === 'number') {
                setLastLatencyMs(msg.firstAudioLatencyMs);
              }
              playAudioChunk(msg.data);
            } else if (msg.type === 'input_transcript' && msg.text) {
              appendTranscript('user', msg.text);
            } else if (msg.type === 'output_transcript' && msg.text) {
              appendTranscript('agent', msg.text);
            } else if (msg.type === 'interrupted') {
              stopAllPlayback();
              const label = `Barge-in interruption handled at ${msg.timestamp ?? formatClock()} — audio flushed immediately`;
              setInterruptionBanner(label);
              appendTranscript('system', label, { interrupted: true });
              window.setTimeout(() => {
                setInterruptionBanner((curr) => (curr === label ? null : curr));
              }, 5000);
            } else if (msg.type === 'tool_call' && msg.actionLog) {
              if (typeof msg.executionMs === 'number') {
                setLastToolMs(msg.executionMs);
              }
              setRecentToolPulse(msg.actionLog);
              appendTranscript(
                'system',
                `${msg.actionLog.summary} (${msg.executionMs ?? msg.actionLog.executionMs} ms)`,
                { toolUsed: msg.name }
              );
            } else if (msg.type === 'state_update' && msg.state) {
              onStateUpdateRef.current(msg.state);
            } else if (msg.type === 'error') {
              setErrorMessage(msg.message ?? 'Live session error occurred.');
              setConnectionState('error');
            } else if (msg.type === 'session_closed') {
              setConnectionState('idle');
            }
          } catch (err) {
            console.error('Failed to handle WS message:', err);
          }
        };

        ws.onerror = () => {
          setErrorMessage('WebSocket connection to DukaanVaani server failed.');
          setConnectionState('error');
        };

        ws.onclose = () => {
          setConnectionState((prev) => (prev === 'error' ? 'error' : 'idle'));
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to start voice session.';
        setErrorMessage(message);
        setConnectionState('error');
      }
    },
    [appendTranscript, disconnect, languageMode, playAudioChunk, stopAllPlayback, voiceName]
  );

  const sendSpokenScenario = useCallback(
    async (utterance: string, interruptCurrentAudio = false) => {
      const trimmed = utterance.trim();
      if (!trimmed) return;

      if (interruptCurrentAudio) {
        stopAllPlayback();
      }

      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        await connect();
        // Wait briefly for WS to become ready
        await new Promise<void>((resolve) => {
          const started = Date.now();
          const timer = window.setInterval(() => {
            if (wsRef.current?.readyState === WebSocket.OPEN || Date.now() - started > 4500) {
              window.clearInterval(timer);
              resolve();
            }
          }, 120);
        });
      }

      if (wsRef.current?.readyState === WebSocket.OPEN) {
        appendTranscript('user', trimmed, { interrupted: interruptCurrentAudio });
        wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
      }
    },
    [appendTranscript, connect, stopAllPlayback]
  );

  const clearTranscripts = useCallback(() => {
    setTranscripts([]);
  }, []);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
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
    connect,
    disconnect,
    sendSpokenScenario,
    clearTranscripts,
  };
}
