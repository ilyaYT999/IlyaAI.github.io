# IlyaAI

**IlyaAI** is a personal AI chat interface created by Ilya.

## Files

- `index.html` — app layout
- `style.css` — responsive dark interface
- `script.js` — chat, local chat history, and Cloudflare Worker connection
- `favicon.svg` — app icon

## Connect your Cloudflare Worker

1. Deploy your Cloudflare Worker.
2. In IlyaAI, open **Settings**.
3. Paste your Worker URL, for example `https://your-worker.workers.dev`.
4. Save and send a message.

The OpenRouter API key must stay in Cloudflare Worker Secrets as `OPENROUTER_KEY`. Never put it in this repository or in browser JavaScript.

## Important security note

The browser app is public, so its source code is visible. The API key is not included here. However, a public Worker endpoint can still be abused by other people if it has no access controls or rate limits. Add suitable protections before sharing the app publicly.

## License

MIT
