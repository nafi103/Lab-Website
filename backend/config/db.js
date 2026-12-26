import mongoose from 'mongoose';

// Cache the connection across serverless invocations (e.g. Vercel)
const globalCache = globalThis.__mongooseCache || { conn: null, promise: null };
globalThis.__mongooseCache = globalCache;

export async function connectDB() {
  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  if (!globalCache.promise) {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/lab-website';
    globalCache.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
      })
      .then((mongooseInstance) => {
        const dbName = mongooseInstance.connection.db?.databaseName || 'unknown';
        const isAtlas = uri.includes('mongodb+srv');
        console.log(`Connected to MongoDB (${isAtlas ? 'Atlas' : 'Local'} | DB: ${dbName})`);
        return mongooseInstance;
      })
      .catch((error) => {
        globalCache.promise = null;
        throw error;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}

// Express middleware ensuring MongoDB is connected before running route handlers
export async function ensureDbConnected(req, res, next) {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error('MongoDB connection error:', error);
    res.status(503).json({
      message: 'Database connection unavailable. Please try again shortly.',
    });
  }
}
