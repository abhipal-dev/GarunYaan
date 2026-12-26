import { randomBytes } from 'node:crypto';
import type { AuditLogEntry } from '../../../shared/types.js';

const MAX_AUDIT_LOGS = 200;

class AuditStore {
  private logs: AuditLogEntry[] = [];

  snapshot(): AuditLogEntry[] {
    return this.logs;
  }

  restore(entries?: AuditLogEntry[]): void {
    if (!Array.isArray(entries)) {
      this.logs = [];
      return;
    }
    this.logs = entries.slice(0, MAX_AUDIT_LOGS);
  }

  record(input: { actor: string; action: string; target: string; details?: string }): AuditLogEntry {
    const entry: AuditLogEntry = {
      id: `aud_${randomBytes(4).toString('hex')}`,
      timestamp: new Date().toISOString(),
      actor: input.actor,
      action: input.action,
      target: input.target,
      details: input.details,
    };
    this.logs.unshift(entry);
    if (this.logs.length > MAX_AUDIT_LOGS) {
      this.logs.length = MAX_AUDIT_LOGS;
    }
    return entry;
  }

  list(limit = 50): AuditLogEntry[] {
    const count = Math.max(1, Math.min(MAX_AUDIT_LOGS, limit));
    return this.logs.slice(0, count);
  }
}

export const auditStore = new AuditStore();
