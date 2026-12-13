import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';
import {
  executeBackendTool,
  getStoreState,
  manualQuickReorder,
  manualSettleCustomer,
  recordFirstAudioLatency,
  recordInterruptionMetric,
  resetStoreState,
  toggleStoryPublish,
} from './server/store.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const RESOLVED_GEMINI_API_KEY =
  process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY || '';

// Dedicated module-scope Gemini Live client (v1beta required for BidiGenerateContent / gemini-4-live)
const liveAi = new GoogleGenAI({
  apiKey: RESOLVED_GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const DUKAAN_TOOLS: FunctionDeclaration[] = [
  {
    name: 'record_udhaar_entry',
    description:
      'Record a customer credit (udhaar) or payment settlement (jama) in the store Khata ledger. Call this immediately whenever the merchant asks to add credit or record a payment for a customer.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: {
          type: Type.STRING,
          description: 'Customer name spoken by the merchant (e.g., Suresh Sharma, Lakshmi Narayanan, Prakash Patil).',
        },
        amount: {
          type: Type.NUMBER,
          description: 'Amount in Indian Rupees (INR).',
        },
        type: {
          type: Type.STRING,
          description: 'Either "credit" (udhaar / adding debt) or "payment" (jama / customer paying back).',
        },
        itemsSummary: {
          type: Type.STRING,
          description: 'Short description of groceries or payment mode (e.g., "2kg Atta, 1L Fortune Oil" or "UPI Jama").',
        },
        note: {
          type: Type.STRING,
          description: 'Optional short operational note.',
        },
        language: {
          type: Type.STRING,
          description: 'Language or mix spoken by the merchant (e.g., Hinglish, Hindi, Tanglish, Tamil, Marathi, Telugu, Kannada, English).',
        },
      },
      required: ['customerName', 'amount', 'type'],
    },
  },
  {
    name: 'check_customer_credit',
    description:
      'Query a customer Khata balance, credit limit, overdue days, and risk recommendation before approving credit.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: {
          type: Type.STRING,
          description: 'Customer name to look up.',
        },
      },
      required: ['customerName'],
    },
  },
  {
    name: 'create_sale_and_update_inventory',
    description:
      'Create a live counter bill, deduct sold quantities from real-time inventory, calculate GST, flag low-stock items, and optionally post to customer Khata if paymentMode is "udhaar".',
    parameters: {
      type: Type.OBJECT,
      properties: {
        items: {
          type: Type.ARRAY,
          description: 'List of grocery items sold in this transaction.',
          items: {
            type: Type.OBJECT,
            properties: {
              productName: {
                type: Type.STRING,
                description: 'Product name in English or regional vernacular (e.g., Atta, Toor Dal, Fortune Oil, Rice, Milk, Salt, Sugar, Tea, Maggi).',
              },
              quantity: {
                type: Type.NUMBER,
                description: 'Numeric quantity sold.',
              },
            },
            required: ['productName', 'quantity'],
          },
        },
        paymentMode: {
          type: Type.STRING,
          description: 'Payment method: "cash", "upi", or "udhaar".',
        },
        customerName: {
          type: Type.STRING,
          description: 'Optional customer name (required if paymentMode is "udhaar").',
        },
        language: {
          type: Type.STRING,
          description: 'Detected spoken language or code-switched mix.',
        },
      },
      required: ['items', 'paymentMode'],
    },
  },
  {
    name: 'check_inventory_stock',
    description:
      'Check live stock quantity, MRP, reorder threshold, and supplier for a specific SKU or scan all low-stock items.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productName: {
          type: Type.STRING,
          description: 'Product name to check, or "low" to list all items below reorder threshold.',
        },
      },
      required: ['productName'],
    },
  },
  {
    name: 'place_supplier_reorder',
    description:
      'Dispatch a wholesale purchase order to the mapped distributor when an item is running low.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productName: {
          type: Type.STRING,
          description: 'Product name to reorder from supplier.',
        },
        quantity: {
          type: Type.NUMBER,
          description: 'Order quantity in the item unit (kg, L, or packs).',
        },
        urgency: {
          type: Type.STRING,
          description: '"urgent" for same-day delivery or "standard" for next morning.',
        },
      },
      required: ['productName', 'quantity'],
    },
  },
  {
    name: 'capture_shop_story_or_offer',
    description:
      'Capture a merchant spoken announcement, fresh arrival deal, or neighborhood story and format it into a ready-to-share vernacular WhatsApp Status or neighborhood broadcast.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'Short catchy headline for the offer or story.',
        },
        spokenSummary: {
          type: Type.STRING,
          description: 'Brief summary of what the shopkeeper spoke.',
        },
        curatedMessage: {
          type: Type.STRING,
          description: 'Polished, friendly, shareable WhatsApp message in the target Indian vernacular or code-switched language.',
        },
        language: {
          type: Type.STRING,
          description: 'Target language of the curated broadcast (e.g., Hinglish, Hindi, Tanglish, Marathi, Telugu, Kannada).',
        },
        channel: {
          type: Type.STRING,
          description: '"whatsapp_status" or "neighborhood_broadcast".',
        },
      },
      required: ['title', 'curatedMessage', 'language'],
    },
  },
];

function buildSystemInstruction(languagePreference: string): string {
  const snapshot = getStoreState();
  const customerList = snapshot.customers
    .map((c) => `${c.name} (Balance ₹${c.balance}/${c.creditLimit}, ${c.riskStatus})`)
    .join('; ');
  const skuList = snapshot.inventory
    .map((i) => `${i.name} [${i.stock}${i.unit}, ₹${i.unitPrice}/${i.unit}]`)
    .join('; ');

  return `You are DukaanVaani, a fast, real-time vernacular voice operations co-pilot running live at the counter of "${snapshot.storeName}" owned by ${snapshot.ownerName} in Bengaluru.

CORE OPERATING RULES:
1. MATCH SPOKEN LANGUAGE & CODE-SWITCHING: Instantly understand and reply naturally in whatever Indian language or code-switched mix the shopkeeper uses — Hinglish, Hindi, Tanglish/Tamil, Telugu, Marathi, Kannada, Gujarati, Bengali, or Indian English. Current preferred counter mode: ${languagePreference}. If the shopkeeper switches languages mid-conversation, seamlessly follow their language.
2. ULTRA-CONCISE COUNTER REGISTER: The shopkeeper has hands busy weighing grains and customers waiting in line. Keep every spoken confirmation brisk, warm, and under 2 short sentences. State exact Rupee amounts, updated balance, or stock alerts clearly.
3. ACTION-FIRST EXECUTION: Never pretend to update a ledger or stock in speech without actually calling the tool first. Immediately invoke the right tool(s) for udhaar/credit, jama/payment, counter billing, stock checks, supplier reorders, or WhatsApp offer broadcasts.
4. MID-SENTENCE INTERRUPTIONS: If the shopkeeper interrupts you to correct an amount, quantity, customer, or item (e.g., "Nahi ruko, 2 kilo nahi 3 kilo karo"), stop immediately without verbose apologies and execute the corrected action right away.
5. PROACTIVE RISK & STOCK ALERTS: Whenever a tool returns a credit limit warning or a low-stock alert, immediately mention it in one short phrase and offer to place a supplier reorder or pause credit.

LIVE STORE CONTEXT:
- Regular Khata Customers: ${customerList}
- Active Counter Catalog: ${skuList}

Speak naturally like a sharp, dependable Indian retail assistant.`;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // REST API Routes
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      model: 'gemini-4-live',
      hasApiKey: Boolean(RESOLVED_GEMINI_API_KEY),
    });
  });

  app.get('/api/state', (_req, res) => {
    res.json(getStoreState());
  });

  app.post('/api/customers/:id/settle', (req, res) => {
    const amount = Number(req.body?.amount ?? 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Valid settlement amount is required.' });
      return;
    }
    const updated = manualSettleCustomer(req.params.id, amount);
    if (!updated) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json(updated);
  });

  app.post('/api/inventory/:id/reorder', (req, res) => {
    const quantity = Number(req.body?.quantity ?? 20);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      res.status(400).json({ error: 'Valid reorder quantity is required.' });
      return;
    }
    const updated = manualQuickReorder(req.params.id, quantity);
    if (!updated) {
      res.status(404).json({ error: 'Inventory item not found.' });
      return;
    }
    res.json(updated);
  });

  app.post('/api/stories/:id/toggle', (req, res) => {
    const updated = toggleStoryPublish(req.params.id);
    if (!updated) {
      res.status(404).json({ error: 'Story not found.' });
      return;
    }
    res.json(updated);
  });

  app.post('/api/reset', (_req, res) => {
    res.json(resetStoreState());
  });

  // Static / Vite middleware
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url ?? '/', `http://${request.headers.host}`);
    if (url.pathname === '/api/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', async (clientWs: WebSocket, request: http.IncomingMessage) => {
    const url = new URL(request.url ?? '/api/live', `http://${request.headers.host}`);
    const voiceName = url.searchParams.get('voice') || 'Kore';
    const languagePref = url.searchParams.get('lang') || 'Auto-Detect (Hinglish / Indic)';

    if (!RESOLVED_GEMINI_API_KEY) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          message:
            'GEMINI_API_KEY is not configured. Please check your key in the Settings > Secrets panel.',
        })
      );
      clientWs.close();
      return;
    }

    let closed = false;
    let turnRequestStartedAt: number | null = null;
    let firstAudioSentForTurn = false;

    const sendSafe = (payload: Record<string, unknown>) => {
      if (!closed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      const session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [{ functionDeclarations: DUKAAN_TOOLS }],
          systemInstruction: buildSystemInstruction(languagePref),
        },
        callbacks: {
          onopen: () => {
            sendSafe({
              type: 'ready',
              model: 'gemini-4-live',
              voice: voiceName,
              language: languagePref,
            });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;

            if (content?.inputTranscription?.text) {
              if (!turnRequestStartedAt) {
                turnRequestStartedAt = performance.now();
                firstAudioSentForTurn = false;
              }
              sendSafe({
                type: 'input_transcript',
                text: content.inputTranscription.text,
              });
            }

            if (content?.outputTranscription?.text) {
              sendSafe({
                type: 'output_transcript',
                text: content.outputTranscription.text,
              });
            }

            if (content?.interrupted) {
              const count = recordInterruptionMetric();
              turnRequestStartedAt = performance.now();
              firstAudioSentForTurn = false;
              sendSafe({
                type: 'interrupted',
                count,
                timestamp: new Date().toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: true,
                }),
              });
              sendSafe({
                type: 'state_update',
                state: getStoreState(),
              });
            }

            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                let firstAudioLatencyMs: number | undefined;
                if (!firstAudioSentForTurn && turnRequestStartedAt !== null) {
                  firstAudioLatencyMs = Math.max(
                    40,
                    Math.round(performance.now() - turnRequestStartedAt)
                  );
                  firstAudioSentForTurn = true;
                  recordFirstAudioLatency(firstAudioLatencyMs);
                }
                sendSafe({
                  type: 'audio',
                  data: part.inlineData.data,
                  firstAudioLatencyMs,
                });
              }
            }

            if (content?.turnComplete) {
              turnRequestStartedAt = null;
              firstAudioSentForTurn = false;
              sendSafe({ type: 'turn_complete' });
              sendSafe({ type: 'state_update', state: getStoreState() });
            }

            const calls = message.toolCall?.functionCalls ?? [];
            if (calls.length > 0) {
              const responses = calls.map((call) => {
                const args = (call.args ?? {}) as Record<string, unknown>;
                const outcome = executeBackendTool(call.name ?? '', args);
                sendSafe({
                  type: 'tool_call',
                  id: call.id,
                  name: call.name,
                  args,
                  result: outcome.result,
                  executionMs: outcome.executionMs,
                  actionLog: outcome.actionLog,
                });
                return {
                  id: call.id,
                  name: call.name,
                  response: outcome.result,
                };
              });

              sendSafe({
                type: 'state_update',
                state: getStoreState(),
              });

              session.sendToolResponse({
                functionResponses: responses,
              });
            }
          },
          onerror: (err: ErrorEvent) => {
            const detail = err?.message || 'Gemini Live connection error occurred.';
            sendSafe({ type: 'error', message: detail });
          },
          onclose: (ev: CloseEvent) => {
            if (!closed) {
              sendSafe({
                type: 'session_closed',
                reason: ev?.reason || 'Live voice session closed.',
              });
            }
          },
        },
      });

      clientWs.on('message', (raw) => {
        try {
          const msg = JSON.parse(raw.toString()) as {
            type: string;
            data?: string;
            text?: string;
          };

          if (msg.type === 'audio' && msg.data) {
            session.sendRealtimeInput({
              audio: {
                data: msg.data,
                mimeType: 'audio/pcm;rate=16000',
              },
            });
          } else if (msg.type === 'speech_end') {
            turnRequestStartedAt = performance.now();
            firstAudioSentForTurn = false;
          } else if (msg.type === 'text' && msg.text) {
            turnRequestStartedAt = performance.now();
            firstAudioSentForTurn = false;
            session.sendClientContent({
              turns: [{ role: 'user', parts: [{ text: msg.text }] }],
              turnComplete: true,
            });
          }
        } catch (parseErr) {
          console.error('WS client message parse error:', parseErr);
        }
      });

      clientWs.on('close', () => {
        closed = true;
        try {
          session.close();
        } catch {
          // ignore close errors
        }
      });
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Unable to establish Gemini Live API session.';
      console.error('Gemini Live connect failed:', err);
      sendSafe({ type: 'error', message: errorMessage });
      clientWs.close();
    }
  });

  const PORT = Number(process.env.PORT ?? 3000);
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`DukaanVaani server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
