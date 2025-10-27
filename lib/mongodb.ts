import mongoose, { Connection, ConnectOptions } from "mongoose";

/**
 * MongoDB connection configuration interface
 */
interface MongoDBConnection {
  conn: Connection | null;
  promise: Promise<Connection> | null;
}

/**
 * Global variable to cache the MongoDB connection in development
 * This prevents multiple connections during hot reloads in Next.js development mode
 */
declare global {
  var mongooseCache: MongoDBConnection | undefined;
}

// Initialize cache if it doesn't exist
const cached: MongoDBConnection = global.mongooseCache || {
  conn: null,
  promise: null,
};

// Cache the connection globally in development
if (process.env.NODE_ENV === "development") {
  global.mongooseCache = cached;
}

/**
 * Establishes and manages MongoDB connection using Mongoose
 *
 * Features:
 * - Connection caching to prevent multiple connections
 * - Proper error handling and logging
 * - TypeScript support with strict typing
 * - Environment-based connection string
 *
 * @returns Promise<Connection> - The Mongoose connection instance
 * @throws Error if MONGODB_URI is not defined or connection fails
 */
export async function connectToDatabase(): Promise<Connection> {
  // Check if MongoDB URI is configured
  const MONGODB_URI = process.env.MONGODB_URI;

  if (!MONGODB_URI) {
    throw new Error(
      "Please define the MONGODB_URI environment variable in your .env.local file"
    );
  }

  // Return existing connection if available
  if (cached.conn) {
    console.log("Using cached MongoDB connection");
    return cached.conn;
  }

  // Create new connection if no cached promise exists
  if (!cached.promise) {
    const connectionOptions: ConnectOptions = {
      bufferCommands: false, // Disable mongoose buffering
      maxPoolSize: 10, // Maintain up to 10 socket connections
      serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
    };

    console.log("Creating new MongoDB connection...");

    // Create connection promise
    cached.promise = mongoose
      .connect(MONGODB_URI, connectionOptions)
      .then((mongooseInstance) => {
        console.log("Successfully connected to MongoDB");
        return mongooseInstance.connection;
      })
      .catch((error) => {
        console.error("MongoDB connection error:", error);
        // Reset the cached promise on error so we can retry
        cached.promise = null;
        throw error;
      });
  }

  try {
    // Wait for the connection to be established
    cached.conn = await cached.promise;
  } catch (error) {
    // Reset both cache entries on connection failure
    cached.promise = null;
    cached.conn = null;
    throw error;
  }

  return cached.conn;
}

/**
 * Gracefully closes the MongoDB connection
 * Useful for cleanup in serverless environments or during application shutdown
 *
 * @returns Promise<void>
 */
export async function disconnectFromDatabase(): Promise<void> {
  if (cached.conn) {
    console.log("Closing MongoDB connection...");
    await mongoose.disconnect();
    cached.conn = null;
    cached.promise = null;
    console.log("MongoDB connection closed");
  }
}

/**
 * Checks if the database is currently connected
 *
 * @returns boolean - True if connected, false otherwise
 */
export function isConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

/**
 * Gets the current connection state
 *
 * @returns string - Current connection state description
 */
export function getConnectionState(): string {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  return (
    states[mongoose.connection.readyState as keyof typeof states] || "unknown"
  );
}

// Export the default connection for convenience
export default connectToDatabase;
