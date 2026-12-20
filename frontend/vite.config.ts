import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Lists the Power BI exports saved in public/powerbi/ (any PDF name, plus page
 * images) as a virtual module, so the Power BI page doesn't depend on one exact
 * file name. In dev the list refreshes when files are added or removed.
 */
function powerbiExports(): Plugin {
  const VIRTUAL_ID = 'virtual:powerbi-exports';
  const RESOLVED_ID = `\0${VIRTUAL_ID}`;
  const dir = fileURLToPath(new URL('./public/powerbi', import.meta.url));
  const EXTS = ['.pdf', '.png', '.jpg', '.jpeg', '.webp'];

  const listFiles = () => {
    try {
      return fs
        .readdirSync(dir)
        .filter((f) => EXTS.includes(path.extname(f).toLowerCase()))
        .sort((a, b) => a.localeCompare(b));
    } catch {
      return [];
    }
  };

  return {
    name: 'routeaware-powerbi-exports',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined;
      return `export default ${JSON.stringify(listFiles())};`;
    },
    configureServer(server) {
      const refresh = (file: string) => {
        if (!path.resolve(file).startsWith(dir)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.add(dir);
      server.watcher.on('add', refresh);
      server.watcher.on('unlink', refresh);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), powerbiExports()],
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
