import { Queue } from "bullmq";
import { createRedisConnection } from "./redis";

export const submissionQueue = new Queue("submission-queue", {
  connection: createRedisConnection(),
  defaultJobOptions: {
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
  },
});
