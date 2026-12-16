import { readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// The question review page (/review/) saves each click into review/decisions.json.
// Only on this computer, while the dev server runs. It is not part of the built game.
const saveReview = {
  name: 'save-review',
  apply: 'serve',
  configureServer(server) {
    const file = new URL('./review/decisions.json', import.meta.url);
    const read = () => {
      try {
        return JSON.parse(readFileSync(file, 'utf8'));
      } catch (err) {
        if (err.code === 'ENOENT') return {};
        throw err; // a damaged file must not be mistaken for an empty one and written over
      }
    };
    server.middlewares.use('/api/review', (req, res) => {
      const send = (status, body) => {
        res.statusCode = status;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(body));
      };
      if (req.method === 'GET') {
        try { send(200, read()); } catch (err) { send(500, { error: err.message }); }
        return;
      }
      if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) return send(400, {});
      let text = '';
      req.setEncoding('utf8');
      req.on('data', (part) => { text += part; });
      req.on('end', () => {
        try {
          // Only the questions that changed are sent. null means "not decided any more".
          const all = read();
          for (const [clue, decision] of Object.entries(JSON.parse(text))) {
            if (decision) all[clue] = decision;
            else delete all[clue];
          }
          writeFileSync(file, `${JSON.stringify(all, null, 2)}\n`);
          send(200, { ok: true });
        } catch (err) {
          send(500, { error: err.message });
        }
      });
    });
  },
};

// Relative paths so dist/ works on GitHub Pages, a local file server, or a USB stick.
export default defineConfig({
  base: './',
  plugins: [saveReview],
  build: {
    target: 'es2022',
  },
  server: {
    watch: { ignored: ['**/review/decisions.json'] },
  },
});
