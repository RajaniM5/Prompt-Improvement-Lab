# Prompt Improvement Lab

A small full-stack tool for practicing prompt engineering: rewrite a weak prompt into a
structured one (role, context, constraints, examples, output format), compare how it
performs zero-shot vs. one-shot vs. few-shot **live against Claude**, and build up a
before-and-after portfolio.

Plain HTML/CSS/JS frontend + a minimal Node/Express backend that proxies calls to the
Claude API — your API key stays server-side and is never exposed to the browser.
Everything you save is stored in your browser's `localStorage`.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Add your Anthropic API key:

   ```bash
   cp .env.example .env
   ```

   Then edit `.env` and set `ANTHROPIC_API_KEY=sk-ant-...` with your own key
   ([console.anthropic.com](https://console.anthropic.com/settings/keys)). `.env` is
   git-ignored — never commit it.

3. Start the server:

   ```bash
   npm start
   ```

   Then visit `http://localhost:3000`.

## Workflow

1. **Rewrite** — Paste a weak prompt (e.g. "Write something about dogs") and fill in
   role, context, constraints, examples, and output format. Click **Generate improved
   prompt** to see the combined result.
2. **Compare** — Click **Pre-fill prompts from Step 1** to auto-generate the zero-shot
   (no examples), one-shot (first example only), and few-shot (all examples) variants.
   Click **Generate with Claude** on any column (or **Generate all three**) to run that
   prompt against Claude and fill in the output automatically — or paste in an output
   you generated elsewhere. Jot down what changed in the notes field.
3. **Portfolio** — Click **Save this entry to portfolio** to add the before/after pair
   and shot comparison to your running list. Click **Export portfolio (Markdown)** at
   any point to download everything as a single `.md` file — that's your deliverable.

## Files

- `index.html`, `style.css`, `script.js` — the frontend
- `server.js` — Express server: serves the frontend and proxies `/api/complete` to the
  Claude API using the server-side API key
- `.env.example` — template for your `.env` file (model + port are optional overrides)

## Notes

- Default model is `claude-opus-5`. Override with `ANTHROPIC_MODEL` in `.env` (e.g.
  `claude-haiku-4-5` for cheaper/faster testing) if you want.
- Each "Generate with Claude" click is a real API call and will incur usage cost on
  your Anthropic account.
