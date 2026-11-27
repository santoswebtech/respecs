import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { OfficialDataSnapshot, OfficialDataSource } from './official-data-refresh';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, '..');
const registryPath = path.join(projectRoot, 'config', 'official-data-sources.json');
const snapshotPath = path.join(
  projectRoot,
  'src',
  'data',
  'official-data-snapshot.json'
);

async function validate(): Promise<void> {
  const [registryValue, snapshotValue] = await Promise.all([
    readFile(registryPath, 'utf8'),
    readFile(snapshotPath, 'utf8'),
  ]);
  const registry = JSON.parse(registryValue) as OfficialDataSource[];
  const snapshot = JSON.parse(snapshotValue) as OfficialDataSnapshot;
  if (snapshot.schemaVersion !== 1) throw new Error('Unsupported official data snapshot schema');

  const now = Date.now();
  const failures: string[] = [];
  for (const source of registry) {
    if (!source.enabled) continue;
    const status = snapshot.sources[source.id];
    if (!status) {
      failures.push(`${source.id}: missing snapshot status`);
      continue;
    }
    if (status.status === 'error') {
      failures.push(`${source.id}: ${status.error ?? 'unknown ingestion error'}`);
      continue;
    }
    if (status.status === 'fallback') continue;
    if (!status.refreshedAt) {
      failures.push(`${source.id}: missing refresh timestamp`);
      continue;
    }
    const ageHours =
      (now - new Date(status.refreshedAt).getTime()) / (60 * 60 * 1000);
    if (!Number.isFinite(ageHours) || ageHours > source.refreshHours) {
      failures.push(`${source.id}: stale (${ageHours.toFixed(1)}h old)`);
      continue;
    }
    if (status.recordCount < 1) {
      failures.push(`${source.id}: snapshot has no records`);
    }
    if (!status.sha256 || !/^[a-f0-9]{64}$/i.test(status.sha256)) {
      failures.push(`${source.id}: missing valid SHA-256 integrity hash`);
    }
  }

  if (failures.length > 0) {
    throw new Error(`Official data validation failed:\n- ${failures.join('\n- ')}`);
  }
  console.log(`Official data validation passed for ${registry.filter((s) => s.enabled).length} sources`);
}

validate().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
