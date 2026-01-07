import { z } from 'zod';
import { insertWalletSchema, insertLaunchSchema, wallets, launches, transactions } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  wallets: {
    list: {
      method: 'GET' as const,
      path: '/api/wallets',
      responses: {
        200: z.array(z.custom<typeof wallets.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/wallets',
      input: insertWalletSchema,
      responses: {
        201: z.custom<typeof wallets.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    bulkCreate: {
      method: 'POST' as const,
      path: '/api/wallets/bulk',
      input: z.object({
        privateKeys: z.array(z.string()),
      }),
      responses: {
        201: z.object({ count: z.number() }),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/wallets/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
    refresh: {
      method: 'POST' as const,
      path: '/api/wallets/refresh',
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
  },
  launches: {
    list: {
      method: 'GET' as const,
      path: '/api/launches',
      responses: {
        200: z.array(z.custom<typeof launches.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/launches/:id',
      responses: {
        200: z.custom<typeof launches.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/launches',
      input: insertLaunchSchema,
      responses: {
        201: z.custom<typeof launches.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    start: {
      method: 'POST' as const,
      path: '/api/launches/:id/start',
      responses: {
        200: z.custom<typeof launches.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  transactions: {
    list: {
      method: 'GET' as const,
      path: '/api/transactions',
      input: z.object({
        launchId: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof transactions.$inferSelect>()),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
