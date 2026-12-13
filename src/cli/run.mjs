import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const server = await createServer({
  root: fileURLToPath(new URL('../../', import.meta.url)),
  configFile: false,
  logLevel: 'silent',
  server: { middlewareMode: true, watch: null, ws: false },
});

try {
  const { runCli } = await server.ssrLoadModule('/src/cli/main.ts');
  process.exitCode = await runCli(process.argv.slice(2));
} finally {
  await server.close();
}
