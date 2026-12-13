# DukaanVaani

Real-time vernacular voice operations agent for Indian kirana and neighbourhood retail counters, built with React, Express, WebSockets, and the Gemini Live API (`gemini-4-live`).

## Overview

DukaanVaani enables hands-free retail counter operations in Hinglish, Hindi, Tanglish/Tamil, Marathi, Telugu, Kannada, and Indian English. Shopkeepers can speak naturally—including mid-sentence barge-in corrections—to execute real backend actions:

- **Khata & Credit Risk Management**: Record customer credit (*udhaar*) or payments (*jama*) with automatic credit-limit and overdue warnings.
- **Counter Billing & Live Inventory**: Generate GST bills and WhatsApp receipts while deducting real-time SKU stock and catching low-stock alerts.
- **Supplier Reordering**: Dispatch distributor purchase orders directly by voice.
- **Spoken Shop Broadcasts**: Convert spoken daily deals and arrivals into shareable vernacular WhatsApp Status cards.
- **Acoustic Resilience & Impact Tracking**: Includes client-side 120Hz high-pass filtering, an opt-in shop noise stress test, real measured first-audio and tool latency, and an interactive commercial ROI calculator.

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, TypeScript, Web Audio API (16kHz PCM capture / 24kHz gapless playback)
- **Backend**: Node.js, Express, `ws` WebSocket bridge, `@google/genai` (Gemini Live API `v1beta`)

## Local Setup

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file from `.env.example` and add your Gemini API key:
   ```bash
   cp .env.example .env
   ```
   ```env
   GEMINI_API_KEY="your-gemini-api-key"
   ```

3. Start the development server on port `3000`:
   ```bash
   npm run dev
   ```

4. Build and run for production:
   ```bash
   npm run build
   npm start
   ```

## Scripts

- `npm run dev` — Run Express + Vite middleware + Gemini Live WebSocket server (`tsx server.ts`)
- `npm run build` — Compile frontend assets into `dist/`
- `npm start` — Run the production server (`node server.ts`)
- `npm run lint` — Type-check with `tsc --noEmit`
