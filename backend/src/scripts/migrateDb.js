import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

const { MongoClient } = mongoose.mongo;

const SOURCE_DB = "ArtistCorner";
const TARGET_DB = "TimeToListen";
const MONGO_URI = "mongodb://localhost:27017";

async function migrate() {
  console.log("🚀 Starting database migration...");
  console.log(`Source DB: ${SOURCE_DB}`);
  console.log(`Target DB: ${TARGET_DB}`);

  const client = new MongoClient(MONGO_URI);

  try {
    await client.connect();
    console.log("✅ Connected to MongoDB server");

    const sourceDb = client.db(SOURCE_DB);
    const targetDb = client.db(TARGET_DB);

    // List all collections in source db
    const collections = await sourceDb.listCollections().toArray();
    
    if (collections.length === 0) {
      console.log(`⚠️ No collections found in source database '${SOURCE_DB}'. Nothing to migrate.`);
      return;
    }

    for (const colInfo of collections) {
      const colName = colInfo.name;
      // Skip system collections if any
      if (colName.startsWith("system.")) continue;

      console.log(`\n📦 Migrating collection: ${colName}...`);

      const sourceCol = sourceDb.collection(colName);
      const targetCol = targetDb.collection(colName);

      // Get all documents
      const docs = await sourceCol.find({}).toArray();
      console.log(`Found ${docs.length} documents in ${colName}`);

      if (docs.length > 0) {
        // Clear destination collection first to be safe
        await targetCol.deleteMany({});
        // Insert docs
        const result = await targetCol.insertMany(docs);
        console.log(`✅ Successfully migrated ${result.insertedCount} documents to ${colName}`);
      } else {
        console.log(`ℹ️ Collection ${colName} is empty, skipping insert.`);
      }
    }

    console.log("\n🎉 Database migration completed successfully!");
  } catch (error) {
    console.error("❌ Migration failed:", error);
  } finally {
    await client.close();
    console.log("🔌 Database connections closed");
  }
}

migrate();
