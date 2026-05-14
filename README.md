# Interview Question Generator

AI-powered interview question generator with **live streaming responses**.

Built with **Next.js 14**, **TypeScript**, and **Gemini 2.0 Flash**.

---

## Features

- **Live streaming** — questions appear token-by-token as the AI generates them
- **Three question types** — Behavioural, Situational, Role-specific skill
- **Copy to clipboard** — one-click copy per question
- **Regenerate** — refresh any individual question without regenerating all three
- **Suggestion chips** — click a role to instantly demo the tool
- **Staggered animations** — questions fade in as they stream in
- **Fully responsive** — works on mobile and desktop

---

## Project Structure

```
interview-generator/
├── app/
│   ├── api/generate-questions/
│   │   └── route.ts            # Streaming proxy — API key never leaves server
│   ├── globals.css             # Design system + animations
│   ├── layout.tsx              # Nav + footer shell
│   └── page.tsx                # Home page
├── components/
│   ├── InterviewGenerator.tsx  # Main UI — suggestions, input, results
│   ├── QuestionCard.tsx        # Card with copy + regenerate actions
│   └── useQuestionGenerator.ts # All streaming state logic
├── lib/
│   └── gemini.ts               # Gemini API client + SSE parser
├── types/
│   └── index.ts                # Shared TypeScript types
├── .env.example                # Template — safe to commit
└── .env.local                  # Your secrets — NEVER committed
```

---

## Setup

### 1. Get a free Gemini API key
Go to [https://ai.google.dev](https://ai.google.dev) — no credit card needed.

### 2. Configure environment
```bash
cp .env.example .env.local
# Open .env.local and paste your Gemini API key
```

### 3. Run locally
```bash
npm install
npm run dev
# Open http://localhost:3000
```

---

## Deploy to Vercel (free live URL)

1. Push this repo to GitHub
2. Import at [vercel.com](https://vercel.com)
3. Add `GEMINI_API_KEY` under **Settings → Environment Variables**
4. Deploy — you'll get a `https://your-app.vercel.app` URL in under a minute

---

## Key Technical Decisions

### Streaming architecture
`/api/generate-questions` proxies Gemini's `streamGenerateContent` SSE endpoint through a `TransformStream`, extracting text tokens before forwarding to the browser. The API key never touches the client.

### Prompt format
System prompt enforces labelled output (`BEHAVIOURAL:`, `SITUATIONAL:`, `SKILL:`) as reliable parsing delimiters — far more robust than numbered lists during partial streaming.

### Per-question regeneration
Re-calls the full API but cancels the reader as soon as the matching question type arrives, minimising wasted tokens.

### Model: gemini-2.0-flash
Fast, free tier, streaming support. Temperature 0.7 for structured-yet-varied output.

---

## What I'd add with more time
- Rate limiting on the API route
- Unit tests for `parseSSEChunk` and `parseLine`
- Export questions as PDF
- Question history persisted to localStorage
