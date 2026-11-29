import { createClient, type RedisClientType } from "redis";

let redisClient: RedisClientType | null = null;
let redisSubscriber: RedisClientType | null = null;
let redisConnected = false;

export function isRedisConfigured(): boolean {
  return Boolean(process.env.REDIS_URL || process.env.REDIS_HOST);
}

export function isRedisReady(): boolean {
  return redisConnected && Boolean(redisClient?.isOpen);
}

export async function connectRedis(): Promise<boolean> {
  if (!isRedisConfigured()) {
    console.log("Redis env vars not set; skipping Redis connection");
    return false;
  }

  try {
    const clientOptions = process.env.REDIS_URL
      ? { url: process.env.REDIS_URL }
      : {
          username: process.env.REDIS_USERNAME,
          password: process.env.REDIS_PASSWORD,
          socket: {
            host: process.env.REDIS_HOST,
            port: Number(process.env.REDIS_PORT) || 6379,
          },
        };

    redisClient = createClient(clientOptions);
    redisClient.on("error", (error: Error) => {
      console.error("Redis Publisher Error:", error.message);
    });

    redisSubscriber = redisClient.duplicate();
    redisSubscriber.on("error", (error: Error) => {
      console.error("Redis Subscriber Error:", error.message);
    });

    await redisClient.connect();
    await redisSubscriber.connect();
    redisConnected = true;

    console.log("FleetDash Redis publisher connected");
    console.log("FleetDash Redis subscriber connected");
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`Redis unavailable (${message}); continuing without Redis`);
    redisConnected = false;
    return false;
  }
}

export async function publishToRedis(channel: string, message: string): Promise<void> {
  if (!isRedisReady() || !redisClient) {
    return;
  }
  await redisClient.publish(channel, message);
}

export async function subscribeToRedis(
  channel: string,
  handler: (message: string) => void
): Promise<void> {
  if (!redisConnected || !redisSubscriber?.isOpen) {
    return;
  }
  await redisSubscriber.subscribe(channel, handler);
}

export { redisClient, redisSubscriber };
