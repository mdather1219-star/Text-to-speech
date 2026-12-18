# Sonora Studio — Text-to-Speech Application

A full-stack Text-to-Speech (TTS) web application built with **React**, **TypeScript**, **Tailwind CSS**, **Node.js**, and **Express.js**. Users can enter or paste written text, select a language and voice profile, generate natural-sounding speech through a backend REST API, play and scrub the waveform audio in the browser, and download the generated audio as a WAV file.

---

## Architecture Overview

```text
User
  │
  ▼
React Frontend (src/)
  │  HTTP (GET /api/voices, POST /api/tts, GET /audio/:filename)
  ▼
Express.js Backend (server.ts + server/)
  │  Validation, Rate Limiting, Ephemeral WAV Storage
  ▼
Neural Text-to-Speech Service (@google/genai, server-side only)
  │
  ▼
24 kHz WAV Audio Stream / Download
```

---

## Project Structure

```text
.
├── server/
│   ├── config/
│   │   └── voices.ts            # Supported languages, sample scripts, and voice catalog
│   ├── controllers/
│   │   └── ttsController.ts     # Handlers for /api/voices, /api/tts, and /audio/:filename
│   ├── middleware/
│   │   └── security.ts          # Security headers, CORS, Content-Type check, rate limiter
│   ├── routes/
│   │   └── ttsRoutes.ts         # Express routers for /api/* and /audio/*
│   ├── services/
│   │   └── ttsService.ts        # Server-side Gemini 3.8 TTS integration & error mapping
│   └── utils/
│       ├── audioStorage.ts      # Ephemeral temp WAV storage with TTL cleanup & path safety
│       └── validation.ts        # Input sanitization, length limits, language-voice checks
├── src/
│   ├── components/
│   │   ├── ApiReferenceSection.tsx
│   │   ├── AudioPlayer.tsx      # Custom waveform scrub player, transport, speed & volume
│   │   ├── DownloadButton.tsx   # WAV file download control
│   │   ├── ErrorMessage.tsx     # Accessible HTTP/validation/network error banner
│   │   ├── GenerateButton.tsx   # Synthesis submit button with loading state
│   │   ├── LanguageSelector.tsx # Language dropdown with native labels
│   │   ├── TextInput.tsx        # Script editor with char/word count and sample loader
│   │   └── VoiceSelector.tsx    # Voice profile selector and optional delivery style
│   ├── services/
│   │   └── ttsApi.ts            # Fetch API client for backend endpoints
│   ├── types/
│   │   └── tts.ts               # Shared frontend TypeScript interfaces
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── server.ts                    # Express + Vite middleware server entry point (Port 3000)
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── .env.example
├── .gitignore
└── README.md
```

---

## Core Features

- **Script Input (`TextInput`)**: Live character count (`3,000` character cap), word count, estimated speech duration, language-specific sample scripts, and one-click clear/reset.
- **Language & Voice Selection (`LanguageSelector`, `VoiceSelector`)**: Supports 10 languages (`en-US`, `en-GB`, `hi-IN`, `gu-IN`, `mr-IN`, `es-ES`, `fr-FR`, `de-DE`, `ja-JP`, `pt-BR`) paired with curated voice personas (`Kore`, `Zephyr`, `Puck`, `Charon`, `Fenrir`) and optional delivery style instructions.
- **Interactive Audio Player (`AudioPlayer`)**: Decodes generated WAV audio via Web Audio API for a clickable waveform progress bar, alongside play/pause, seeking, playback speed (`0.75x`–`1.5x`), mute toggle, and volume slider.
- **WAV Download (`DownloadButton`)**: Streams generated audio directly as an attachment via `GET /audio/:filename?download=1`.
- **Session Clips**: Keeps a temporary list of clips generated during the active browser session for quick reloading and downloading.
- **Error Handling (`ErrorMessage`)**: Displays clear, accessible alerts for empty input, character-limit violations, language-voice mismatches, `429` rate limits, `401/403` authentication errors, `503` service unavailability, and network failures.

---

## Backend REST API

### `GET /api/voices`
Returns the supported languages, voice catalog, and maximum allowed character length. Supports optional `?language=en-US` query filtering.

**Example Response (`200 OK`):**
```json
{
  "success": true,
  "maxTextLength": 3000,
  "languages": [
    {
      "code": "en-US",
      "name": "English (US)",
      "nativeName": "English",
      "region": "United States"
    }
  ],
  "voices": [
    {
      "id": "en-us-kore",
      "name": "Kore (English (US))",
      "geminiVoice": "Kore",
      "language": "en-US",
      "gender": "Female",
      "accent": "United States",
      "style": "Clear, balanced, broadcast-ready"
    }
  ]
}
```

### `POST /api/tts`
Validates the JSON payload, enforces rate limits, synthesizes speech on the server, and stores a temporary WAV file.

**Request Body (`Content-Type: application/json`):**
```json
{
  "text": "Hello, welcome to Sonora Studio.",
  "language": "en-US",
  "voice": "en-us-kore",
  "style": "Clear, balanced studio narrator"
}
```

**Response (`201 Created`):**
```json
{
  "success": true,
  "id": "9861651f-a636-47a5-b1a5-f955c6f9786c",
  "audioUrl": "/audio/9861651f-a636-47a5-b1a5-f955c6f9786c.wav",
  "format": "wav",
  "mimeType": "audio/wav",
  "durationSeconds": 2.8,
  "sizeBytes": 134480,
  "characterCount": 32,
  "wordCount": 5,
  "language": "en-US",
  "voice": {
    "id": "en-us-kore",
    "name": "Kore (English (US))",
    "gender": "Female",
    "accent": "United States"
  }
}
```

### `GET /audio/:filename`
Serves the temporary WAV file with HTTP `Range` (`206 Partial Content`) support for browser seeking. Append `?download=1` to trigger a file download (`Content-Disposition: attachment`).

### `GET /api/health`
Returns `{ "status": "ok" }` (`200 OK`).

---

## Security & Validation Practices

- **Server-Side API Key**: `GEMINI_API_KEY` is read strictly from `process.env` on the server and is never exposed in client bundles.
- **Input & Header Validation**: Rejects non-JSON `Content-Type` headers, empty or control-character-only text, text over `3,000` characters, unsupported languages, and voices that do not belong to the selected language.
- **Rate Limiting**: Sliding-window per-IP rate limiter (`15` synthesis requests per minute) returning HTTP `429` with a `Retry-After` header.
- **Ephemeral Storage & Path Confinement**: Temporary `.wav` files are stored in the OS temp directory using UUID filenames, validated against strict regex and `path.resolve` boundary checks, capped at 50 cached files, and automatically purged after 15 minutes.
- **CORS & Headers**: Origin-checked CORS policy alongside `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`.

---

## Environment Variables

Configure environment variables in your secrets manager or local `.env` (never commit `.env` to version control; see `.env.example`):

```env
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="MY_APP_URL"
```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Express + Vite development server on port `3000` |
| `npm run build` | Builds the production React bundle into `dist/` |
| `npm start` | Starts the production Node.js Express server on port `3000` |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
