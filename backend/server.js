import { createApp } from './app.js';
import { loadEnvFile } from 'node:process';
try {
  loadEnvFile();
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const {
  app,
  db
} = await createApp();
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3001);
const server = app.listen(port, host, () => console.log(`Academic TeamMatch API · http://${host}:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(async () => {
  await db.close();
  process.exit(0);
}));
