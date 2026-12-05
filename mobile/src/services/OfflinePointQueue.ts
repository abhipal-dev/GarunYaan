import type { TelemetryBatchPayload, TelemetryPoint } from '../../../shared/types';

export interface StorageAdapter {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
}

const STORAGE_KEY = '@garunyaan_gps_queue';
const MAX_LOCAL_POINTS = 5000;

/**
 * Local buffered GPS queue with idempotent batch uploads.
 */
export class OfflinePointQueue {
  private queue: TelemetryPoint[] = [];
  private isFlushing = false;

  constructor(private readonly storage: StorageAdapter, private readonly apiBaseUrl: string) {
    this.hydrate();
  }

  private hydrate(): void {
    try {
      const raw = this.storage.getString(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.queue = parsed;
        }
      }
    } catch {
      this.queue = [];
    }
  }

  private persist(): void {
    const trimmed = this.queue.slice(-MAX_LOCAL_POINTS);
    this.queue = trimmed;
    this.storage.set(STORAGE_KEY, JSON.stringify(trimmed));
  }

  enqueue(point: TelemetryPoint): void {
    this.queue.push(point);
    this.persist();
  }

  pendingCount(): number {
    return this.queue.length;
  }

  async flush(deviceId: string, vehicleId: string): Promise<{ sent: number; remaining: number }> {
    if (this.isFlushing || this.queue.length === 0) {
      return { sent: 0, remaining: this.queue.length };
    }

    this.isFlushing = true;
    const batch = this.queue.slice(0, 50);

    try {
      const payload: TelemetryBatchPayload = {
        deviceId,
        vehicleId,
        points: batch,
      };

      const res = await fetch(`${this.apiBaseUrl}/v1/telemetry/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        return { sent: 0, remaining: this.queue.length };
      }

      this.queue = this.queue.slice(batch.length);
      this.persist();
      return { sent: batch.length, remaining: this.queue.length };
    } catch {
      return { sent: 0, remaining: this.queue.length };
    } finally {
      this.isFlushing = false;
    }
  }
}
