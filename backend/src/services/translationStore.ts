import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { SupportedLanguage, TranslationEntry } from '../../../shared/types.js';

const DATA_FILE = resolve(process.cwd(), 'data', 'translations.json');

const DEFAULT_TRANSLATIONS: TranslationEntry[] = [
  { key: 'OVERVIEW', en: 'Overview', ar: 'نظرة عامة', hi: 'अवलोकन', editCount: 0, updatedBy: 'system' },
  { key: 'USER_MANAGEMENT', en: 'User Management', ar: 'إدارة المستخدمين', hi: 'उपयोगकर्ता प्रबंधन', editCount: 0, updatedBy: 'system' },
  { key: 'TRACKERS_MANAGEMENT', en: 'Trackers Management', ar: 'إدارة أجهزة التتبع', hi: 'ट्रैकर प्रबंधन', editCount: 0, updatedBy: 'system' },
  { key: 'LANGUAGE_EDITOR', en: 'Language Editor', ar: 'محرر اللغة', hi: 'भाषा संपादक', editCount: 0, updatedBy: 'system' },
  { key: 'SAVE', en: 'Save', ar: 'حفظ', hi: 'सहेजें', editCount: 0, updatedBy: 'system' },
  { key: 'CANCEL', en: 'Cancel', ar: 'إلغاء', hi: 'रद्द करें', editCount: 0, updatedBy: 'system' },
  { key: 'ADD', en: 'Add', ar: 'إضافة', hi: 'जोड़ें', editCount: 0, updatedBy: 'system' },
  { key: 'EDIT', en: 'Edit', ar: 'تعديل', hi: 'संपादित करें', editCount: 0, updatedBy: 'system' },
  { key: 'REMOVE', en: 'Remove', ar: 'حذف', hi: 'हटाएं', editCount: 0, updatedBy: 'system' },
  { key: 'SEARCH', en: 'Search', ar: 'بحث', hi: 'खोजें', editCount: 0, updatedBy: 'system' },
  { key: 'ADD_ADMIN', en: 'Add Admin', ar: 'إضافة مشرف', hi: 'एडमिन जोड़ें', editCount: 0, updatedBy: 'system' },
  { key: 'ADD_FLEET', en: 'Add Fleet User', ar: 'إضافة مستخدم أسطول', hi: 'फ्लीट उपयोगकर्ता जोड़ें', editCount: 0, updatedBy: 'system' },
  { key: 'ADD_VEHICLE', en: 'Add Vehicle', ar: 'إضافة مركبة', hi: 'वाहन जोड़ें', editCount: 0, updatedBy: 'system' },
  { key: 'LIVE_MAP', en: 'Live Map', ar: 'الخريطة المباشرة', hi: 'लाइव मैप', editCount: 0, updatedBy: 'system' },
  { key: 'START_SHIFT', en: 'Start Shift', ar: 'بدء الوردية', hi: 'शिफ्ट शुरू करें', editCount: 0, updatedBy: 'system' },
  { key: 'END_SHIFT', en: 'End Shift', ar: 'إنهاء الوردية', hi: 'शिफ्ट समाप्त करें', editCount: 0, updatedBy: 'system' },
  { key: 'ACTIVE', en: 'Active', ar: 'نشط', hi: 'सक्रिय', editCount: 0, updatedBy: 'system' },
  { key: 'SUSPENDED', en: 'Suspended', ar: 'موقوف', hi: 'निलंबित', editCount: 0, updatedBy: 'system' },
  { key: 'LOGIN', en: 'Log In', ar: 'تسجيل الدخول', hi: 'लॉग इन', editCount: 0, updatedBy: 'system' },
  { key: 'LOGOUT', en: 'Sign Out', ar: 'تسجيل الخروج', hi: 'लॉग आउट', editCount: 0, updatedBy: 'system' },
  { key: 'LICENSING', en: 'Licensing', ar: 'التراخيص', hi: 'लाइसेंसिंग', editCount: 0, updatedBy: 'system' },
  { key: '_7DAYS', en: '7 Days', ar: '7 أيام', hi: '7 दिन', editCount: 0, updatedBy: 'system' },
];

class TranslationStore {
  private entries = new Map<string, TranslationEntry>();

  constructor() {
    for (const item of DEFAULT_TRANSLATIONS) {
      this.entries.set(item.key, { ...item });
    }
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!existsSync(DATA_FILE)) return;
      const raw = readFileSync(DATA_FILE, 'utf8');
      const saved = JSON.parse(raw) as TranslationEntry[];
      if (!Array.isArray(saved)) return;
      for (const item of saved) {
        if (item && typeof item.key === 'string') {
          const cleanKey = item.key.toUpperCase();
          this.entries.set(cleanKey, {
            key: cleanKey,
            en: String(item.en ?? ''),
            ar: String(item.ar ?? ''),
            hi: String(item.hi ?? ''),
            editCount: Number(item.editCount ?? 0),
            updatedBy: item.updatedBy ? String(item.updatedBy) : 'system',
            updatedAt: item.updatedAt ? String(item.updatedAt) : undefined,
          });
        }
      }
    } catch {
      // Keep defaults if disk read fails
    }
  }

  private saveToDisk(): void {
    try {
      mkdirSync(dirname(DATA_FILE), { recursive: true });
      writeFileSync(DATA_FILE, JSON.stringify(this.listAll(), null, 2), 'utf8');
    } catch {
      // Non-fatal in read-only environments
    }
  }

  listAll(): TranslationEntry[] {
    return Array.from(this.entries.values()).sort((a, b) => a.key.localeCompare(b.key));
  }

  getDictionary(lang: SupportedLanguage): Record<string, string> {
    const dict: Record<string, string> = {};
    for (const item of this.entries.values()) {
      dict[item.key] = item[lang] || item.en;
    }
    return dict;
  }

  upsertMany(items: TranslationEntry[], actorName = 'root', updateExisting = true): TranslationEntry[] {
    const now = new Date().toISOString();
    for (const item of items) {
      const cleanKey = item.key.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
      if (!cleanKey) continue;

      const existing = this.entries.get(cleanKey);
      if (existing && !updateExisting) continue;

      const changed =
        !existing ||
        existing.en !== item.en.trim() ||
        existing.ar !== item.ar.trim() ||
        existing.hi !== item.hi.trim();

      if (changed) {
        this.entries.set(cleanKey, {
          key: cleanKey,
          en: item.en.trim(),
          ar: item.ar.trim(),
          hi: item.hi.trim(),
          editCount: existing ? (existing.editCount ?? 0) + 1 : 1,
          updatedBy: actorName,
          updatedAt: now,
        });
      }
    }
    this.saveToDisk();
    return this.listAll();
  }

  removeKeys(keys: string[]): TranslationEntry[] {
    for (const rawKey of keys) {
      const cleanKey = rawKey.trim().toUpperCase();
      this.entries.delete(cleanKey);
    }
    this.saveToDisk();
    return this.listAll();
  }
}

export const translationStore = new TranslationStore();
