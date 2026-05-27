import { MongoClient, ServerApiVersion } from "mongodb";

export const collection = {
  PRODUCTS: "products",
  USERS: "users",
};

// ── Environment validation ────────────────────────────────────────────────────
const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

if (!uri)
  throw new Error("MONGODB_URI is not defined in environment variables");
if (!dbName) throw new Error("DB_NAME is not defined in environment variables");

// ── Client singleton ──────────────────────────────────────────────────────────
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// ── Index definitions ─────────────────────────────────────────────────────────
const INDEX_DEFINITIONS = [
  {
    collection: collection.USERS,
    key: { email: 1 },
    options: { unique: true },
  },
  {
    collection: collection.PRODUCTS,
    key: { id: 1, name: "text", description: "text" },
    options: { unique: true },
  },
];

// ── Index initialisation (runs once) ─────────────────────────────────────────
let indexesInitialized = false;

const initIndexes = async () => {
  if (indexesInitialized) return;

  await client.connect();
  const db = client.db(dbName);

  await Promise.all(
    INDEX_DEFINITIONS.map(({ collection, key, options }) =>
      db.collection(collection).createIndex(key, options),
    ),
  );

  indexesInitialized = true;
  console.log("✅ Database indexes created successfully");
};

// Fire-and-forget on module load; errors are logged but won't crash the process
initIndexes().catch((err) => {
  console.error("❌ Failed to initialise database indexes:", err);
});

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Returns a MongoDB Collection handle for the given collection name.
 * @param {string} collectionName - One of the values in `collection`.
 * @returns {import("mongodb").Collection}
 */
export const dbConnect = (collectionName) => {
  return client.db(dbName).collection(collectionName);
};

/**
 * Gracefully closes the MongoDB client connection.
 * Call this during application shutdown (e.g. SIGTERM handler).
 */
export const closeConnection = async () => {
  await client.close();
  console.log("🔌 MongoDB connection closed");
};
