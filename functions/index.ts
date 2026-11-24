import { onRequest } from 'firebase-functions/v2/https';
import { createMarketDataApp } from '../server';

export const apiHandler = onRequest(
  {
    region: 'us-central1',
  },
  createMarketDataApp(),
);
