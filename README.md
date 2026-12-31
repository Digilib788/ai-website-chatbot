<div align="center">

# 💬 AI Website Chatbot

### Instant answers. Leads captured. 24/7.

**An embeddable chat widget that answers pricing, hours, services, and booking questions — and saves every visitor's name, phone, and email for follow-up.**

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen?style=flat-square)
![Tests](https://img.shields.io/badge/tests-11%20passing-brightgreen?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)

![Demo site with chat widget](docs/screenshot.png)

</div>

> **Demo note:** "Northwind Home Services" is a fictional business. Captured leads are kept in memory and reset on restart.

## ✨ Features

- **🧩 One-line embed** — drop `widget.js` into any website; it injects its own styles and UI, no framework needed
- **🎨 Premium widget** — animated open/close, typing indicator, quick-reply chips, timestamps, online status, mobile layout, programmatic API (`AIChatWidget.open() / .send(text) / .close()`)
- **🧠 Rule-based FAQ engine** — pricing, hours, services, booking, human handoff; works immediately, no API key, no cost
- **🎯 Lead capture** — extracts **name / phone / email** from free-text messages and stores them with the full message
- **🤖 Optional LLM mode** — set `LLM_API_KEY` and free-form questions go to any OpenAI-compatible chat API, with the FAQ engine as automatic fallback
- **⚡ Zero dependencies** — pure Node.js, 11 tests on the built-in `node:test` runner

<p align="center"><img src="docs/mobile.png" alt="Mobile widget" width="300"></p>

## 🚀 Quick start

Requires Node.js 18+.

```bash
git clone https://github.com/Digilib788/ai-website-chatbot.git
cd ai-website-chatbot
npm start   # demo business site → http://localhost:3000
npm test    # 11 unit + API tests
```

## 🧩 Embed on any website

```html
<script src="https://your-server/widget.js" data-api="https://your-server" defer></script>
```

`data-api` is optional when the script is served from the same origin as the API.

## 🤖 Enable the LLM (optional)

Copy `.env.example` to `.env`, set your key there (**never commit a real key**), and export it before starting:

```bash
LLM_API_KEY=your-key npm start
```

| Variable | Default | Purpose |
|---|---|---|
| `LLM_API_KEY` | — | Enables LLM answers |
| `LLM_API_URL` | `https://api.openai.com/v1/chat/completions` | Any OpenAI-compatible endpoint |
| `LLM_MODEL` | `gpt-4o-mini` | Model name |
| `PORT` | `3000` | Server port |

Lead capture and known FAQs always run through the deterministic rules first, so contact details are never lost to a model hiccup. If the LLM endpoint errors, the bot falls back to rules silently.

## 🔌 API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Demo business website with the widget embedded |
| `GET` | `/widget.js` | Embeddable widget script |
| `POST` | `/api/chat` | `{ "message": "..." }` → `{ reply, intent, lead, captured, engine }` |
| `GET` | `/api/leads` | Captured demo leads |
| `GET` | `/api/health` | Health check + whether LLM mode is configured |

## 🏗️ Architecture

```
src/chat.js     Brain — FAQ rules, lead extraction, optional LLM call (injectable fetch)
src/app.js      HTTP layer — demo page, widget serving, chat/leads API
src/server.js   Entry point (PORT env, default 3000)
public/         Demo site + embeddable widget.js (self-contained, scoped styles)
test/           node:test — extraction, intents, capture, LLM plug-in, API flow
docs/           Real screenshots (desktop + mobile)
```

## 🛣️ Taking it to production

Persist leads to a database, notify the business on capture (email/SMS/webhook), add rate limiting, and tune the FAQ rules — or the LLM system prompt — to the real business.

## 📄 License

MIT
