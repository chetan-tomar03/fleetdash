import mongoose from "mongoose";

let memoryServer: any = null;

export async function connectDB(): Promise<string> {
  const configuredUri = process.env.MONGODB_URI;

  if (configuredUri && !/localhost|127\.0\.0\.1/.test(configuredUri)) {
    try {
      console.log(`Connecting to MongoDB...`);
      await mongoose.connect(configuredUri, {
        serverSelectionTimeoutMS: 3000,
      });
      console.log("FleetDash MongoDB connected successfully");
      return configuredUri;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Could not connect to configured MongoDB (${message}).`);
      throw error;
    }
  }

  if (configuredUri && process.env.NODE_ENV === "production") throw new Error("Configured MongoDB URI is local and unreachable.");
  if (process.env.NODE_ENV === "production") throw new Error("MONGODB_URI is required in production.");
  console.log("Starting ephemeral development MongoDB (data will not survive restart)...");
  try {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    const memoryUri = memoryServer.getUri("fleetdash");
    await mongoose.connect(memoryUri);
    console.log(`FleetDash embedded MongoDB running and connected at ${memoryUri}`);
    return memoryUri;
  } catch (embeddedError) {
    console.error("Failed to start embedded MongoDB:", embeddedError);
    throw embeddedError;
  }
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
