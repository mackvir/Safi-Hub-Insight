import { z } from 'zod';
import { protectedProcedure, router, publicProcedure } from '../_core/trpc';
import { TRPCError } from '@trpc/server';

/**
 * Mapping Router - Gestion des correspondances colonnes Excel -> Compteurs
 */

export const mappingRouter = router({
  /**
   * Liste tous les mappings actifs
   */
  list: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.excelColumnMapping.findMany({
      orderBy: { excelHeader: 'asc' },
    });
  }),

  /**
   * Crée ou met à jour un mapping
   */
  upsert: protectedProcedure
    .input(
      z.object({
        excelHeader: z.string().min(1),
        counterName: z.string().min(1),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user?.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can manage mappings',
        });
      }

      return ctx.db.excelColumnMapping.upsert({
        where: { excelHeader: input.excelHeader },
        update: {
          counterName: input.counterName,
          description: input.description,
        },
        create: {
          excelHeader: input.excelHeader,
          counterName: input.counterName,
          description: input.description,
        },
      });
    }),

  /**
   * Supprime un mapping
   */
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user?.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can delete mappings',
        });
      }

      return ctx.db.excelColumnMapping.delete({
        where: { id: input.id },
      });
    }),
});
