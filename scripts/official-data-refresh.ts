import 'dotenv/config';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface OfficialDataSource {
  id: string;
  name: string;
  url: string;
  kind: 'csv' | 'json' | 'census-json';
  refreshHours: number;
  enabled: boolean;
}

export interface OfficialDataSourceStatus {
  id: string;
  name: string;
  url: string;
  status: 'live' | 'fallback' | 'error';
  refreshedAt?: string;
  recordCount: number;
  sha256?: string;
  error?: string;
}

export interface OfficialDataSnapshot {
  schemaVersion: 1;
  refreshedAt?: string;
  sources: Record<string, OfficialDataSourceStatus>;
}

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, '..');
const registryPath = path.join(projectRoot, 'config', 'official-data-sources.json');
const snapshotDir = path.join(projectRoot, 'src', 'data');
const snapshotPath = path.join(snapshotDir, 'official-data-snapshot.json');

async function parseCensusResponse(url: string): Promise<{ body: string; recordCount: number }> {
  const key = process.env.CENSUS_API_KEY?.trim();
  if (!key) throw new Error('CENSUS_API_KEY is not configured');
  const requestUrl = new URL(url);
  requestUrl.searchParams.set(
    'get',
    'NAME,B25064_001E,B19013_001E,B25103_001E,B25077_001E'
  );
  requestUrl.searchParams.set(
    'for',
    'metropolitan statistical area/micropolitan statistical area:*'
  );
  requestUrl.searchParams.set('key', key);
  const response = await fetch(requestUrl, {
    headers: { 'User-Agent': 'RealtySpecs/1.0' },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Census ACS HTTP ${response.status}`);
  const body = await response.text();
  const payload = JSON.parse(body) as unknown;
  if (!Array.isArray(payload) || payload.length < 2) {
    throw new Error('Census ACS returned no data rows');
  }
  return { body, recordCount: payload.length - 1 };
}

async function fetchSource(source: OfficialDataSource): Promise<{
  body: string;
  recordCount: number;
}> {
  if (source.kind === 'census-json') {
    return parseCensusResponse(source.url);
  }

  const response = await fetch(source.url, {
    headers: { 'User-Agent': 'RealtySpecs/1.0' },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`${source.name} HTTP ${response.status}`);
  const body = await response.text();
  if (!body.trim()) throw new Error(`${source.name} returned an empty response`);

  if (source.kind === 'json') {
    const payload = JSON.parse(body) as unknown;
    if (Array.isArray(payload)) return { body, recordCount: payload.length };
    if (payload && typeof payload === 'object') {
      return { body, recordCount: Object.keys(payload).length };
    }
    throw new Error(`${source.name} returned invalid JSON data`);
  }

  const lines = body
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);
  if (lines.length < 2) throw new Error(`${source.name} returned no CSV records`);
  return { body, recordCount: lines.length - 1 };
}

export async function refreshOfficialDataSources(): Promise<OfficialDataSnapshot> {
  let sources: OfficialDataSource[];
  try {
    sources = JSON.parse(await readFile(registryPath, 'utf8')) as OfficialDataSource[];
  } catch (error) {
    throw new Error(
      `Unable to read official source registry: ${error instanceof Error ? error.message : 'unknown error'}`
    );
  }

  let previous: OfficialDataSnapshot = { schemaVersion: 1, sources: {} };
  try {
    previous = JSON.parse(await readFile(snapshotPath, 'utf8')) as OfficialDataSnapshot;
  } catch {
    // A missing snapshot is allowed; all sources start with fallback status.
  }

  const refreshedAt = new Date().toISOString();
  const next: OfficialDataSnapshot = { schemaVersion: 1, refreshedAt, sources: {} };

  for (const source of sources) {
    if (!source.enabled) continue;
    try {
      const fetched = await fetchSource(source);
      const sha256 = createHash('sha256').update(fetched.body).digest('hex');
      next.sources[source.id] = {
        id: source.id,
        name: source.name,
        url: source.url,
        status: 'live',
        refreshedAt,
        recordCount: fetched.recordCount,
        sha256,
      };
    } catch (error) {
      const prior = previous.sources[source.id];
      next.sources[source.id] = {
        id: source.id,
        name: source.name,
        url: source.url,
        status: prior?.status === 'live' ? 'fallback' : 'error',
        refreshedAt: prior?.refreshedAt,
        recordCount: prior?.recordCount ?? 0,
        sha256: prior?.sha256,
        error: error instanceof Error ? error.message : 'Official data refresh failed',
      };
    }
  }

  await mkdir(snapshotDir, { recursive: true });
  await writeFile(snapshotPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  return next;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  refreshOfficialDataSources()
    .then((snapshot) => {
      const live = Object.values(snapshot.sources).filter((s) => s.status === 'live').length;
      const total = Object.keys(snapshot.sources).length;
      console.log(`Official data refresh complete: ${live}/${total} sources live`);
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    });
}
