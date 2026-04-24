# 📷 PhotoLog — Visual Diary

A beautiful, minimal photo log website that uses **Claude AI** to automatically extract the **date** and **location** from your uploaded photos and weave them into a visual timeline.

## ✨ Features

- **AI-powered analysis** — Claude reads visual clues in your photo (landmarks, signage, seasons, architecture) to infer when and where it was taken
- **Drag & drop upload** — drop any photo straight onto the page
- **Auto timeline** — photos are sorted newest-first into a masonry-style grid
- **Persistent storage** — entries are saved in `localStorage` so your diary survives page refreshes
- **Zero backend** — pure HTML/CSS/JS, hosts anywhere (GitHub Pages, Netlify, Vercel…)

## 🚀 Quick Start (GitHub Pages)

### 1. Fork / clone this repo

```bash
git clone https://github.com/YOUR_USERNAME/photolog.git
cd photolog
```

### 2. Enable GitHub Pages

1. Go to **Settings → Pages**
2. Source: **Deploy from a branch**
3. Branch: `main` / `(root)`
4. Hit **Save** — your site is live at `https://YOUR_USERNAME.github.io/photolog`

### 3. Open the site and add your Anthropic API key

The app will ask for your key the first time you upload a photo.  
Get one free at <https://console.anthropic.com/>

> Your key is saved only in your own browser's `localStorage` — it never leaves your machine.

## 📁 File Structure

```
photolog/
├── index.html   # Main page & modal markup
├── style.css    # Dark editorial theme
├── app.js       # Upload, AI analysis, storage, rendering
└── README.md
```

## 🔑 API Key Security

- The key is stored in **your browser only** (`localStorage`)
- API calls are made **directly from your browser** to Anthropic — no proxy or server involved
- Never commit your API key to the repo

## 🛠 How the AI Analysis Works

When you upload a photo, the app sends it (base64-encoded) to `claude-opus-4-5` with a prompt asking Claude to:

1. **Date** — Infer from EXIF hints, seasons, shadows, event signage, etc.
2. **Location** — Identify from landmarks, street signs, architecture, flags, language, etc.
3. **Caption** — Write one poetic sentence describing the scene

The response is JSON-parsed and posted to your timeline instantly.

## 🎨 Customisation

| What | Where |
|---|---|
| Colour scheme | CSS variables at top of `style.css` |
| Card layout | `.timeline` grid in `style.css` |
| AI prompt | `prompt` constant in `app.js` |
| Model | `model` field in the fetch call in `app.js` |

## 📜 License

MIT — do whatever you like with it.
