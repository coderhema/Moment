import { randomUUID } from 'node:crypto';

export type PublishedMoment = {
  id: string;
  eventId: string;
  eventName: string;
  date: string;
  story: string;
  location: string;
  width: number;
  height: number;
  ext: string;
  createdAt: number;
};

export type PublicArchive = {
  source: 'snowflake';
  publishedAt: number;
  moments: PublishedMoment[];
  summary: {
    moments: number;
    events: number;
    months: { month: string; moments: number }[];
  };
};

type Row = Record<string, unknown>;
type Bind = string | number | null;

type SnowflakeConnection = {
  connect(callback: (error: unknown) => void): void;
  execute(options: {
    sqlText: string;
    binds: Bind[];
    complete: (error: unknown, statement: unknown, rows?: Row[]) => void;
  }): void;
  destroy(callback: (error: unknown) => void): void;
};

type SnowflakeSdk = {
  createConnection(options: Record<string, unknown>): SnowflakeConnection;
};

const TABLE = 'MOMENT_PUBLISHED_ARCHIVE';
const SDK_MODULE = 'snowflake-sdk';
const TIMEOUT_MS = 30_000;

let sdkPromise: Promise<SnowflakeSdk> | null = null;
let connecting: Promise<SnowflakeConnection> | null = null;
let activeConnection: SnowflakeConnection | null = null;
let initialized: Promise<void> | null = null;
let lastPublishedAt = 0;

const env = (name: string) => process.env[name]?.trim() || undefined;

const privateKey = () => {
  const key = process.env.SNOWFLAKE_PRIVATE_KEY;
  return key?.trim() ? key.replace(/\\n/g, '\n') : undefined;
};

function configured(): boolean {
  const password = process.env.SNOWFLAKE_PASSWORD;
  return Boolean(
    env('SNOWFLAKE_ACCOUNT') &&
      env('SNOWFLAKE_USERNAME') &&
      env('SNOWFLAKE_WAREHOUSE') &&
      env('SNOWFLAKE_DATABASE') &&
      (password || privateKey()),
  );
}

export function isSnowflakeConfigured(): boolean {
  return configured();
}

function connectionOptions(): Record<string, unknown> {
  const account = env('SNOWFLAKE_ACCOUNT');
  const username = env('SNOWFLAKE_USERNAME');
  const warehouse = env('SNOWFLAKE_WAREHOUSE');
  const database = env('SNOWFLAKE_DATABASE');
  const password = process.env.SNOWFLAKE_PASSWORD;
  const key = privateKey();
  if (!account || !username || !warehouse || !database || (!password && !key)) {
    throw new Error('Snowflake is not configured');
  }

  const options: Record<string, unknown> = {
    account,
    username,
    warehouse,
    database,
    schema: env('SNOWFLAKE_SCHEMA') ?? 'PUBLIC',
  };
  const role = env('SNOWFLAKE_ROLE');
  if (role) options.role = role;
  if (key) {
    options.authenticator = 'SNOWFLAKE_JWT';
    options.privateKey = key;
  } else {
    options.password = password;
  }
  return options;
}

async function loadSdk(): Promise<SnowflakeSdk> {
  if (!sdkPromise) {
    sdkPromise = (async () => {
      const module = (await import(SDK_MODULE)) as { default?: SnowflakeSdk } & SnowflakeSdk;
      const sdk = module.default ?? module;
      if (typeof sdk.createConnection !== 'function') {
        throw new Error('snowflake-sdk did not export createConnection');
      }
      return sdk;
    })().catch(error => {
      sdkPromise = null;
      throw error;
    });
  }
  return sdkPromise;
}

function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

async function withTimeout<T>(operation: Promise<T>, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out`)), TIMEOUT_MS);
        timer.unref?.();
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function destroy(connection: SnowflakeConnection): Promise<void> {
  return new Promise(resolve => {
    try {
      connection.destroy(() => resolve());
    } catch {
      resolve();
    }
  });
}

async function dropConnection(connection: SnowflakeConnection): Promise<void> {
  if (activeConnection === connection) {
    activeConnection = null;
    connecting = null;
    initialized = null;
  }
  await destroy(connection);
}

async function getConnection(): Promise<SnowflakeConnection> {
  if (activeConnection) return activeConnection;
  if (!connecting) {
    connecting = (async () => {
      const sdk = await loadSdk();
      const connection = sdk.createConnection(connectionOptions());
      try {
        await withTimeout(
          new Promise<void>((resolve, reject) => {
            connection.connect(error => (error ? reject(asError(error)) : resolve()));
          }),
          'Snowflake connection',
        );
        activeConnection = connection;
        return connection;
      } catch (error) {
        await destroy(connection);
        throw error;
      }
    })().catch(error => {
      connecting = null;
      throw error;
    });
  }
  return connecting;
}

async function usingConnection<T>(operation: (connection: SnowflakeConnection) => Promise<T>): Promise<T> {
  const connection = await getConnection();
  try {
    return await operation(connection);
  } catch (error) {
    await dropConnection(connection);
    throw error;
  }
}

function execute<T extends Row = Row>(
  connection: SnowflakeConnection,
  sqlText: string,
  binds: Bind[] = [],
): Promise<T[]> {
  return withTimeout(
    new Promise<T[]>((resolve, reject) => {
      connection.execute({
        sqlText,
        binds,
        complete: (error, _statement, rows) => {
          if (error) reject(asError(error));
          else resolve((rows ?? []) as T[]);
        },
      });
    }),
    'Snowflake query',
  );
}

function ensureInitialized(connection: SnowflakeConnection): Promise<void> {
  if (!initialized) {
    initialized = execute(
      connection,
      `CREATE TABLE IF NOT EXISTS ${TABLE} (
        SNAPSHOT STRING,
        PUBLISHED_AT NUMBER,
        POSITION NUMBER,
        PHOTO_ID STRING,
        EVENT_ID STRING,
        EVENT_NAME STRING,
        EVENT_DATE STRING,
        STORY STRING,
        LOCATION STRING,
        WIDTH NUMBER,
        HEIGHT NUMBER,
        EXT STRING,
        CREATED_AT NUMBER
      )`,
    )
      .then(() => execute(
        connection,
        `ALTER TABLE ${TABLE} ADD COLUMN IF NOT EXISTS LOCATION STRING`,
      ))
      .then(() => undefined)
      .catch(error => {
        initialized = null;
        throw error;
      });
  }
  return initialized;
}

function cell(row: Row, name: string): unknown {
  if (name in row) return row[name];
  const upper = name.toUpperCase();
  if (upper in row) return row[upper];
  const key = Object.keys(row).find(candidate => candidate.toLowerCase() === name.toLowerCase());
  return key ? row[key] : undefined;
}

function text(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}

function number(value: unknown): number {
  const result = typeof value === 'number' ? value : Number(value ?? 0);
  return Number.isFinite(result) ? result : 0;
}

function toMoment(row: Row): PublishedMoment {
  return {
    id: text(cell(row, 'PHOTO_ID')),
    eventId: text(cell(row, 'EVENT_ID')),
    eventName: text(cell(row, 'EVENT_NAME')),
    date: text(cell(row, 'EVENT_DATE')),
    story: text(cell(row, 'STORY')),
    location: text(cell(row, 'LOCATION')),
    width: number(cell(row, 'WIDTH')),
    height: number(cell(row, 'HEIGHT')),
    ext: text(cell(row, 'EXT')),
    createdAt: number(cell(row, 'CREATED_AT')),
  };
}

function summarize(moments: PublishedMoment[]): PublicArchive['summary'] {
  const months = new Map<string, number>();
  for (const moment of moments) {
    const month = moment.date.slice(0, 7);
    months.set(month, (months.get(month) ?? 0) + 1);
  }
  return {
    moments: moments.length,
    events: new Set(moments.map(moment => moment.eventId)).size,
    months: [...months.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({ month, moments: count })),
  };
}

const INSERT = `INSERT INTO ${TABLE}
  (SNAPSHOT, PUBLISHED_AT, POSITION, PHOTO_ID, EVENT_ID, EVENT_NAME, EVENT_DATE, STORY, LOCATION, WIDTH, HEIGHT, EXT, CREATED_AT)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

export async function publishArchive(moments: PublishedMoment[]): Promise<{ publishedAt: number; count: number }> {
  if (!configured()) throw new Error('Snowflake is not configured');

  return usingConnection(async connection => {
    await ensureInitialized(connection);

    const maxRows = await execute(connection, `SELECT COALESCE(MAX(PUBLISHED_AT), 0) AS MAX_PUBLISHED_AT FROM ${TABLE}`);
    const maxPublishedAt = number(maxRows[0] ? cell(maxRows[0], 'MAX_PUBLISHED_AT') : 0);
    const publishedAt = Math.max(Date.now(), lastPublishedAt + 1, maxPublishedAt + 1);
    lastPublishedAt = publishedAt;
    const snapshot = `${String(publishedAt).padStart(16, '0')}-${randomUUID()}`;

    try {
      for (const [position, moment] of moments.entries()) {
        await execute(connection, INSERT, [
          snapshot,
          publishedAt,
          position,
          moment.id,
          moment.eventId,
          moment.eventName,
          moment.date,
          moment.story,
          moment.location,
          moment.width,
          moment.height,
          moment.ext,
          moment.createdAt,
        ]);
      }
    } catch (error) {
      await execute(connection, `DELETE FROM ${TABLE} WHERE SNAPSHOT = ?`, [snapshot]).catch(() => {});
      throw error;
    }

    try {
      await execute(
        connection,
        `DELETE FROM ${TABLE}
         WHERE PUBLISHED_AT < ? OR (PUBLISHED_AT = ? AND SNAPSHOT <> ?)`,
        [publishedAt, publishedAt, snapshot],
      );
    } catch {
      // Cleanup must not turn a successful publish into a failed one.
    }

    return { publishedAt, count: moments.length };
  });
}

export async function readPublishedArchive(): Promise<PublicArchive | null> {
  if (!configured()) return null;

  return usingConnection(async connection => {
    await ensureInitialized(connection);

    const latest = await execute(
      connection,
      `SELECT SNAPSHOT, PUBLISHED_AT FROM ${TABLE}
       ORDER BY PUBLISHED_AT DESC, SNAPSHOT DESC LIMIT 1`,
    );
    if (latest.length === 0) return null;

    const snapshot = text(cell(latest[0]!, 'SNAPSHOT'));
    const publishedAt = number(cell(latest[0]!, 'PUBLISHED_AT'));
    const rows = await execute(
      connection,
      `SELECT POSITION, PHOTO_ID, EVENT_ID, EVENT_NAME, EVENT_DATE, STORY, LOCATION, WIDTH, HEIGHT, EXT, CREATED_AT
       FROM ${TABLE} WHERE SNAPSHOT = ? ORDER BY POSITION ASC`,
      [snapshot],
    );
    const moments = rows.map(toMoment);

    return {
      source: 'snowflake',
      publishedAt,
      moments,
      summary: summarize(moments),
    };
  });
}