/** Simulated network latency. Delete once services call the Express API. */
export const delay = (ms = 600) => new Promise<void>((resolve) => setTimeout(resolve, ms));
