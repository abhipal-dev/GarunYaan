import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { SupportedLanguage, TranslationEntry } from '../../../shared/types.js';

const DATA_FILE = resolve(process.cwd(), 'data', 'translations.json');

const DEFAULT_TRANSLATIONS: TranslationEntry[] = [
  { key: 'OVERVIEW', en: 'Overview', ar: 'نظرة عامة', hi: 'अवलोकन' },
  { key: 'USER_MANAGEMENT', en: 'User Management', ar: 'إدارة المستخدمين', hi: 'उपयोगकर्ता प्रबंधन' },
  { key: 'TRACKERS_MANAGEMENT', en: 'Trackers Management', ar: 'إدارة أجهزة التتبع', hi: 'ट्रैकर प्रबंधन' },
  { key: 'LANGUAGE_EDITOR', en: 'Language Editor', ar: 'محرر اللغة', hi: 'भाषा संपादक' },
  { key: 'SAVE', en: 'Save', ar: 'حفظ', hi: 'सहेजें' },
  { key: 'CANCEL', en: 'Cancel', ar: 'إلغاء', hi: 'रद्द करें' },
  { key: 'SEARCH', en: 'Search', ar: 'بحث', hi: 'खोजें' },
  { key: 'ADD_ADMIN', en: 'Add Admin', ar: 'إضافة مشرف', hi: 'एडमिन जोड़ें' },
  { key: 'ADD_FLEET', en: 'Add Fleet User', ar: 'إضافة مستخدم أسطول', hi: 'फ्लीट उपयोगकर्ता जोड़ें' },
  { key: 'ADD_VEHICLE', en: 'Add Tracker / Vehicle', ar: 'إضافة مركبة', hi: 'वाहन / ट्रैकर जोड़ें' },
  { key: 'LIVE_MAP', en: 'Live Map', ar: 'الخريطة المباشرة', hi: 'लाइव मैप' },
  { key: 'START_SHIFT', en: 'Start Shift', ar: 'بدء الوردية', hi: 'शिफ्ट शुरू करें' },
  { key: 'END_SHIFT', en: 'End Shift', ar: 'إنهاء الوردية', hi: 'शिफ्ट समाप्त करें' },
  { key: 'ACTIVE', en: 'Active', ar: 'نشط', hi: 'सक्रिय' },
  { key: 'SUSPENDED', en: 'Suspended', ar: 'موقوف', hi: 'निलंबित' },
  { key: 'LOGIN', en: 'Log In', ar: 'تسجيل الدخول', hi: 'लॉग इन' },
  { key: 'LOGOUT', en: 'Sign Out', ar: 'تسجيل الخروج', hi: 'लॉग आउट' },
  { key: 'LICENSING', en: 'Licensing', ar: 'التراخيص', hi: 'लाइसेंसिंग' },
];

/**
 * Simple static-key translation store persisted to backend/data/translations.json.
 */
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
          this.entries.set(item.key.toUpperCase(), {
            key: item.key.toUpperCase(),
            en: String(item.en ?? ''),
            ar: String(item.ar ?? ''),
            hi: String(item.hi ?? ''),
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
    return Array.from(this.entries.values());
  }

  getDictionary(lang: SupportedLanguage): Record<string, string> {
    const dict: Record<string, string> = {};
    for (const item of this.entries.values()) {
      dict[item.key] = item[lang] || item.en;
    }
    return dict;
  }

  upsertMany(items: TranslationEntry[]): TranslationEntry[] {
    for (const item of items) {
      const cleanKey = item.key.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
      if (!cleanKey) continue;
      this.entries.set(cleanKey, {
        key: cleanKey,
        en: item.en.trim(),
        ar: item.ar.trim(),
        hi: item.hi.trim(),
      });
    }
    this.saveToDisk();
    return this.listAll();
  }
}

export const translationStore = new TranslationStore();
