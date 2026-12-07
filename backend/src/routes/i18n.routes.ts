import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AuthUser, SupportedLanguage } from '../../../shared/types.js';
import { authStore } from '../services/authStore.js';
import { translationStore } from '../services/translationStore.js';

const entrySchema = z.object({
  key: z.string().trim().min(1).max(60),
  en: z.string().max(300),
  ar: z.string().max(300),
  hi: z.string().max(300),
});

const bulkSaveSchema = z.object({
  entries: z.array(entrySchema).min(1),
  updateExisting: z.boolean().optional().default(true),
});

const deleteKeysSchema = z.object({
  keys: z.array(z.string().trim().min(1)).min(1),
});

function getActor(request: FastifyRequest): AuthUser | null {
  const header = request.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  return token ? authStore.getUserFromToken(token) : null;
}

/**
 * Static-key localization routes for English (en), Arabic (ar), and Hindi (hi).
 */
export async function registerI18nRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/i18n', async () => {
    return {
      languages: [
        { code: 'en', label: 'English', dir: 'ltr' },
        { code: 'ar', label: 'العربية', dir: 'rtl' },
        { code: 'hi', label: 'हिन्दी', dir: 'ltr' },
      ],
      entries: translationStore.listAll(),
    };
  });

  app.get<{ Params: { lang: string } }>('/v1/i18n/:lang', async (request, reply) => {
    const lang = request.params.lang as SupportedLanguage;
    if (lang !== 'en' && lang !== 'ar' && lang !== 'hi') {
      return reply.status(400).send({ error: 'Supported languages are en, ar, and hi.' });
    }
    return {
      lang,
      messages: translationStore.getDictionary(lang),
    };
  });

  app.put('/v1/i18n', async (request, reply) => {
    const actor = getActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    if (actor.role !== 'root' && actor.role !== 'admin') {
      return reply.status(403).send({ error: 'Only Root or Admin can update languages.' });
    }

    const parsed = bulkSaveSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: 'Invalid translation entries.' });
    }

    const updated = translationStore.upsertMany(
      parsed.data.entries,
      actor.username,
      parsed.data.updateExisting
    );
    return { entries: updated };
  });

  app.post('/v1/i18n/keys', async (request, reply) => {
    const actor = getActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    if (actor.role !== 'root' && actor.role !== 'admin') {
      return reply.status(403).send({ error: 'Only Root or Admin can add language keys.' });
    }

    const parsed = entrySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: 'Provide key and translation values.' });
    }

    const updated = translationStore.upsertMany([parsed.data], actor.username, true);
    return reply.status(201).send({ entries: updated });
  });

  app.delete('/v1/i18n/keys', async (request, reply) => {
    const actor = getActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    if (actor.role !== 'root' && actor.role !== 'admin') {
      return reply.status(403).send({ error: 'Only Root or Admin can remove language keys.' });
    }

    const parsed = deleteKeysSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: 'Select at least one key to remove.' });
    }

    const updated = translationStore.removeKeys(parsed.data.keys);
    return { entries: updated };
  });
}
