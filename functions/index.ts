import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { createMarketDataApp } from '../server';
import {
  createManagedUser,
  deleteManagedUser,
  listManagedUsers,
  updateManagedUser,
} from './user-admin';

const censusApiKey = defineSecret('CENSUS_API_KEY');
const fredApiKey = defineSecret('FRED_API_KEY');

export const apiHandler = onRequest(
  {
    region: 'us-central1',
    secrets: [censusApiKey, fredApiKey],
  },
  createMarketDataApp(),
);

export {
  createManagedUser,
  deleteManagedUser,
  listManagedUsers,
  updateManagedUser,
};
