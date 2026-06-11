import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer = null;

const connectDB = async () => {
  const configuredUri = process.env.MONGO_URI || '';

  // Try configured URI first (Atlas or local install)
  if (configuredUri && !configuredUri.includes('localhost')) {
    try {
      const conn = await mongoose.connect(configuredUri);
      console.log(`[DB] MongoDB Connected (Atlas): ${conn.connection.host}`);
      return;
    } catch (error) {
      console.warn(`[DB] Failed to connect to configured URI: ${error.message}`);
    }
  }

  // Try local MongoDB
  if (configuredUri.includes('localhost')) {
    try {
      const conn = await mongoose.connect(configuredUri, {
        serverSelectionTimeoutMS: 3000,
      });
      console.log(`[DB] MongoDB Connected (Local): ${conn.connection.host}`);
      return;
    } catch (error) {
      console.warn(`[DB] Local MongoDB not available: ${error.message}`);
      console.log(`[DB] Falling back to in-memory MongoDB...`);
    }
  }

  // Fallback: In-memory MongoDB (no installation needed)
  try {
    mongoServer = await MongoMemoryServer.create();
    const memUri = mongoServer.getUri();
    const conn = await mongoose.connect(memUri);
    console.log(`[DB] MongoDB Connected (In-Memory): ${conn.connection.host}`);
    console.log(`[DB] WARNING: Data will be lost when server stops. Use MongoDB Atlas for persistence.`);
  } catch (error) {
    console.error(`[DB] All MongoDB connections failed: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
