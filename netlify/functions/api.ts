import serverless from 'serverless-http';
import { createApp } from '../../server.js';

let appPromise: ReturnType<typeof createApp> | undefined;

export const handler = async (event: any, context: any) => {
  appPromise ??= createApp();
  const app = await appPromise;
  return serverless(app)(event, context);
};
