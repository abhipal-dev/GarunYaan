import { randomBytes } from 'node:crypto';
import type { AuthUser, IconCategory, ManagedIcon } from '../../../shared/types.js';
import { DEFAULT_ICONS } from '../../../shared/icons.js';

class IconStore {
  private customIcons = new Map<string, ManagedIcon>();

  snapshot(): ManagedIcon[] {
    return Array.from(this.customIcons.values());
  }

  restore(items?: ManagedIcon[]): void {
    this.customIcons.clear();
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (item && item.id) {
        this.customIcons.set(item.id, { ...item, isCustom: true });
      }
    }
  }

  list(): ManagedIcon[] {
    return [...DEFAULT_ICONS, ...this.customIcons.values()];
  }

  has(id: string): boolean {
    return DEFAULT_ICONS.some((item) => item.id === id) || this.customIcons.has(id);
  }

  create(
    actor: AuthUser,
    input: {
      name: string;
      category: IconCategory;
      color: string;
      symbol?: string;
      svgPath?: string;
      imageUrl?: string;
    }
  ): ManagedIcon {
    const id = `custom_${randomBytes(4).toString('hex')}`;
    const fallbackShape =
      DEFAULT_ICONS.find((i) => i.id === input.symbol)?.svgPath ||
      DEFAULT_ICONS.find((i) => i.category === input.category)?.svgPath ||
      DEFAULT_ICONS[0].svgPath;

    const icon: ManagedIcon = {
      id,
      name: input.name.trim(),
      category: input.category,
      color: /^#[a-f0-9]{6}$/i.test(input.color) ? input.color : '#2563eb',
      symbol: input.symbol || 'custom',
      svgPath: input.imageUrl ? undefined : input.svgPath || fallbackShape,
      imageUrl: input.imageUrl || undefined,
      isCustom: true,
      createdBy: actor.username,
      createdAt: new Date().toISOString(),
    };
    this.customIcons.set(id, icon);
    return icon;
  }

  update(
    actor: AuthUser,
    iconId: string,
    input: {
      name?: string;
      category?: IconCategory;
      color?: string;
      imageUrl?: string;
    }
  ): { ok: true; icon: ManagedIcon } | { ok: false; statusCode: number; error: string } {
    if (DEFAULT_ICONS.some((item) => item.id === iconId)) {
      return { ok: false, statusCode: 400, error: 'Built-in icons cannot be edited.' };
    }
    const existing = this.customIcons.get(iconId);
    if (!existing) {
      return { ok: false, statusCode: 404, error: 'Icon not found.' };
    }
    if (actor.role !== 'root' && existing.createdBy && existing.createdBy !== actor.username) {
      return { ok: false, statusCode: 403, error: 'You can only edit icons you created.' };
    }

    const updated: ManagedIcon = {
      ...existing,
      name: input.name !== undefined ? input.name.trim() : existing.name,
      category: input.category ?? existing.category,
      color: input.color && /^#[a-f0-9]{6}$/i.test(input.color) ? input.color : existing.color,
      imageUrl: input.imageUrl !== undefined ? input.imageUrl || undefined : existing.imageUrl,
      svgPath: input.imageUrl ? undefined : existing.svgPath,
    };
    this.customIcons.set(iconId, updated);
    return { ok: true, icon: updated };
  }

  remove(actor: AuthUser, iconId: string): { ok: true } | { ok: false; statusCode: number; error: string } {
    if (DEFAULT_ICONS.some((item) => item.id === iconId)) {
      return { ok: false, statusCode: 400, error: 'Built-in icons cannot be deleted.' };
    }
    const existing = this.customIcons.get(iconId);
    if (!existing) {
      return { ok: false, statusCode: 404, error: 'Icon not found.' };
    }
    if (actor.role !== 'root' && existing.createdBy && existing.createdBy !== actor.username) {
      return { ok: false, statusCode: 403, error: 'You can only delete icons you created.' };
    }
    this.customIcons.delete(iconId);
    return { ok: true };
  }
}

export const iconStore = new IconStore();
