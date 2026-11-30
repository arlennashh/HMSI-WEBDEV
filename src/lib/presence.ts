import { promises as fs } from "fs";
import path from "path";
import type { DevicePlatform } from "@/data/notifications";

export interface UserPresenceRecord {
  userId: string;
  lastSeenAt: string;
  path: string;
  platform: DevicePlatform;
}

type PresenceMap = Record<string, UserPresenceRecord>;

const REDIS_URL = (
  process.env.UPSTASH_REDIS_REST_URL ||
  process.env.KV_REST_API_URL ||
  ""
).replace(/\/+$/, "");
const REDIS_TOKEN =
  process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
const PRESENCE_REDIS_KEY =
  process.env.HMSI_PRESENCE_REDIS_KEY || "hmsi:presence:v1";

const PRESENCE_DIR = path.join(process.cwd(), "data");
const PRESENCE_PATH = path.join(PRESENCE_DIR, "hmsi-presence.json");

const CACHE_TTL_MS = 15_000;
const RETENTION_MS = 24 * 60 * 60 * 1000; // keep last 24h only
const MIN_WRITE_GAP_MS = 25_000;

let memoryPresence: PresenceMap = {};
let memoryLoadedAt = 0;
let writeQueue: Promise<void> = Promise.resolve();

function isRemote(): boolean {
  return Boolean(REDIS_URL && REDIS_TOKEN);
}

function pruneStale(map: PresenceMap): PresenceMap {
  const cutoff = Date.now() - RETENTION_MS;
  const cleaned: PresenceMap = {};
  for (const [uid, rec] of Object.entries(map)) {
    const ts = new Date(rec.lastSeenAt).getTime();
    if (!Number.isNaN(ts) && ts >= cutoff) {
      cleaned[uid] = rec;
    }
  }
  return cleaned;
}

export async function readPresenceMap(forceFresh = false): Promise<PresenceMap> {
  if (
    !forceFresh &&
    memoryLoadedAt > 0 &&
    Date.now() - memoryLoadedAt < CACHE_TTL_MS
  ) {
    return memoryPresence;
  }

  try {
    let raw: string | null = null;
    if (isRemote()) {
      const res = await fetch(`${REDIS_URL}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${REDIS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(["GET", PRESENCE_REDIS_KEY]),
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as { result?: string | null };
        raw = typeof json?.result === "string" ? json.result : null;
      }
    } else {
      raw = await fs.readFile(PRESENCE_PATH, "utf-8");
    }

    if (raw) {
      const parsed = JSON.parse(raw) as PresenceMap;
      if (parsed && typeof parsed === "object") {
        memoryPresence = pruneStale(parsed);
        memoryLoadedAt = Date.now();
        return memoryPresence;
      }
    }
  } catch {
    // fallback to in-memory map
  }

  memoryLoadedAt = Date.now();
  return memoryPresence;
}

async function persistPresenceMap(map: PresenceMap): Promise<void> {
  const pruned = pruneStale(map);
  memoryPresence = pruned;
  memoryLoadedAt = Date.now();

  writeQueue = writeQueue
    .catch(() => undefined)
    .then(async () => {
      const serialized = JSON.stringify(pruned);
      if (isRemote()) {
        await fetch(`${REDIS_URL}`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${REDIS_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(["SET", PRESENCE_REDIS_KEY, serialized]),
          cache: "no-store",
        }).catch(() => undefined);
        return;
      }
      try {
        await fs.mkdir(PRESENCE_DIR, { recursive: true });
        await fs.writeFile(PRESENCE_PATH, serialized, "utf-8");
      } catch {
        // ignore read-only FS fallback
      }
    });

  await writeQueue;
}

export async function recordUserPresence(
  userId: string,
  currentPath: string,
  platform: DevicePlatform
): Promise<void> {
  const map = await readPresenceMap();
  const prev = map[userId];
  const nowMs = Date.now();

  // Throttle writes when same user stays on same path within 25s
  if (prev && prev.path === currentPath) {
    const prevMs = new Date(prev.lastSeenAt).getTime();
    if (!Number.isNaN(prevMs) && nowMs - prevMs < MIN_WRITE_GAP_MS) {
      return;
    }
  }

  const next: PresenceMap = {
    ...map,
    [userId]: {
      userId,
      lastSeenAt: new Date(nowMs).toISOString(),
      path: currentPath.slice(0, 80) || "/",
      platform,
    },
  };

  await persistPresenceMap(next);
}
