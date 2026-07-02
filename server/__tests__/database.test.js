const SQLite = require('better-sqlite3');

describe('Document Persistence Layer', () => {
  let db;
  let selectDoc;
  let upsertDoc;

  // Before all tests, create a fresh in-memory SQLite database
  beforeAll(() => {
    db = new SQLite(':memory:');
    db.exec(`
      CREATE TABLE IF NOT EXISTS documents (
        name TEXT PRIMARY KEY,
        data BLOB
      )
    `);
    selectDoc = db.prepare('SELECT data FROM documents WHERE name = ?');
    upsertDoc = db.prepare(`
      INSERT INTO documents (name, data) VALUES (?, ?)
      ON CONFLICT(name) DO UPDATE SET data = ?
    `);
  });

  afterAll(() => {
    db.close();
  });

  test('should return null for a document that does not exist', () => {
    const row = selectDoc.get('nonexistent-doc');
    expect(row).toBeUndefined();
  });

  test('should store and retrieve a document', () => {
    const docName = 'test-document';
    const mockData = Buffer.from('hello world');

    upsertDoc.run(docName, mockData, mockData);
    const row = selectDoc.get(docName);

    expect(row).toBeDefined();
    expect(Buffer.from(row.data).toString()).toBe('hello world');
  });

  test('should update an existing document (UPSERT)', () => {
    const docName = 'test-document';
    const updatedData = Buffer.from('updated content');

    upsertDoc.run(docName, updatedData, updatedData);
    const row = selectDoc.get(docName);

    expect(Buffer.from(row.data).toString()).toBe('updated content');
  });

  test('should handle multiple documents independently', () => {
    const doc1 = Buffer.from('document one');
    const doc2 = Buffer.from('document two');

    upsertDoc.run('doc-1', doc1, doc1);
    upsertDoc.run('doc-2', doc2, doc2);

    expect(Buffer.from(selectDoc.get('doc-1').data).toString()).toBe('document one');
    expect(Buffer.from(selectDoc.get('doc-2').data).toString()).toBe('document two');
  });
});
