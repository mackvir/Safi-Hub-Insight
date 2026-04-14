import { z } from 'zod';
import { protectedProcedure, router, publicProcedure } from '../_core/trpc';
import { TRPCError } from '@trpc/server';

/**
 * Router pour la gestion des lignes de production
 */
export const lineRouter = router({
  /**
   * Liste toutes les lignes de production actives
   */
  list: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.productionLine.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
    });
  }),

  /**
   * Crée une nouvelle ligne de production (Admin only)
   */
  create: protectedProcedure
    .input(z.object({
      name: z.string().min(2),
      code: z.string().min(2).max(10),
      description: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Seuls les administrateurs peuvent créer des lignes',
        });
      }

      return ctx.db.productionLine.create({
        data: {
          name: input.name,
          code: input.code,
          description: input.description,
        },
      });
    }),

  /**
   * Supprime (désactive) une ligne de production
   */
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Seuls les administrateurs peuvent supprimer des lignes',
        });
      }

      return ctx.db.productionLine.update({
        where: { id: input.id },
        data: { isActive: false },
      });
    }),
});
