import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import { TRPCError } from '@trpc/server';

/**
 * Audit Router - Procédures tRPC pour la traçabilité et l'audit
 */

export const auditRouter = router({
  /**
   * Liste les logs d'audit avec filtres
   */
  listLogs: protectedProcedure
    .input(
      z.object({
        action: z.string().optional(),
        entityType: z.string().optional(),
        userId: z.number().optional(),
        limit: z.number().default(100),
        offset: z.number().default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user?.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Accès réservé aux administrateurs',
        });
      }

      const logs = await ctx.db.auditLog.findMany({
        where: {
          ...(input.action && { action: input.action }),
          ...(input.entityType && { entityType: input.entityType }),
          ...(input.userId && { userId: input.userId }),
        },
        include: {
          user: {
            select: { name: true, email: true, role: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: input.limit,
        skip: input.offset,
      });

      const totalCount = await ctx.db.auditLog.count({
        where: {
          ...(input.action && { action: input.action }),
          ...(input.entityType && { entityType: input.entityType }),
          ...(input.userId && { userId: input.userId }),
        }
      });

      return {
        logs,
        totalCount
      };
    }),

  /**
   * Récupère les statistiques d'audit pour le dashboard admin
   */
  getStats: protectedProcedure.query(async ({ ctx }) => {
    if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user?.role || '')) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Accès réservé aux administrateurs',
      });
    }

    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [totalLogs, activeUsers, lastDayLogs] = await Promise.all([
      ctx.db.auditLog.count(),
      ctx.db.user.count({ where: { lastSignedIn: { gte: last24h } } }),
      ctx.db.auditLog.count({ where: { createdAt: { gte: last24h } } }),
    ]);

    return {
      totalLogs,
      activeUsers,
      lastDayLogs
    };
  }),
});
