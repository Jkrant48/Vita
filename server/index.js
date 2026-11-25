import "dotenv/config";
import app from "./app.js";
import { closePool } from "./db.js";

const port = Number(process.env.PORT) || 3001;
const server = app.listen(port, () => {
  console.log(`Vita Terra API listening on http://localhost:${port}`);
});

async function shutdown() {
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
