const { Server } = require('@hocuspocus/server');
const { Database } = require('@hocuspocus/extension-database');
const Redis = require('ioredis');
const SQLite = require('better-sqlite3');

// --- 1. Initialize SQLite Database ---
// This creates a file called "documents.db" on disk.
// Unlike RAM, this file survives server crashes and restarts.
const sqlite = new SQLite('documents.db');

// Create a table to store our CRDT document snapshots.
// "name" is the document/room name, "data" is the raw binary CRDT state.
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS documents (
    name TEXT PRIMARY KEY,
    data BLOB
  )
`);

// Prepare reusable SQL statements (faster than writing raw SQL every time)
const selectDoc = sqlite.prepare('SELECT data FROM documents WHERE name = ?');
const upsertDoc = sqlite.prepare(`
  INSERT INTO documents (name, data) VALUES (?, ?)
  ON CONFLICT(name) DO UPDATE SET data = ?
`);

// --- 2. Initialize Redis Client ---
// Connects to the Redis container we just started via Docker on port 6379.
const redis = new Redis({
  host: '127.0.0.1',
  port: 6379,
});

redis.on('connect', () => console.log('Connected to Redis!'));
redis.on('error', (err) => console.error('Redis error:', err));

// --- 3. Configure Hocuspocus with Extensions ---
const server = new Server({
  port: 1234,

  async onConnect(data) {
    console.log(`Client connected to document: ${data.documentName}`);
  },
   // When the server receives a stateless message (like a ping), 
  // it immediately bounces the exact same payload back to the client.
  async onStateless({ payload, documentName, connection }) {
    connection.sendStateless(payload);
  },
  extensions: [
    new Database({
      // Called when a client connects and needs the document.
      // We load the saved CRDT state from SQLite.
      fetch: async ({ documentName }) => {
        const row = selectDoc.get(documentName);
        console.log(`[SQLite] Fetching document: ${documentName}, found: ${!!row}`);
        return row ? row.data : null;
      },

      // Called periodically to save the document state.
      // We write the CRDT binary snapshot to SQLite.
      store: async ({ documentName, state }) => {
        console.log(`[SQLite] Storing document: ${documentName} (${state.length} bytes)`);
        upsertDoc.run(documentName, state, state);

        // Also cache the latest state in Redis for faster reads
        await redis.set(`doc:${documentName}`, Buffer.from(state));
        console.log(`[Redis] Cached document: ${documentName}`);
      },
    }),
  ],
});

// --- 4. Start the server ---
server.listen();
