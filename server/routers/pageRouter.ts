import { z } from 'zod';
import { protectedProcedure, router, publicProcedure } from '../_core/trpc';
import { TRPCError } from '@trpc/server';

/**
 * Page Router - Gestion des pages dynamiques du dashboard
 */

export const pageRouter = router({
  /**
   * Liste toutes les pages actives
   */
  list: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.dashboardPage.findMany({
      where: { isActive: true },
      orderBy: { order: 'asc' },
    });
  }),

  /**
   * Crée une nouvelle page (Admin only)
   */
  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1),
        slug: z.string().min(1),
        icon: z.string().optional(),
        order: z.number().default(0),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user?.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can create pages',
        });
      }

      return ctx.db.dashboardPage.create({
        data: {
          title: input.title,
          slug: input.slug,
          icon: input.icon,
          order: input.order,
        },
      });
    }),

  /**
   * Met à jour une page
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        slug: z.string().optional(),
        icon: z.string().optional(),
        order: z.number().optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user?.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can update pages',
        });
      }

      const { id, ...data } = input;
      return ctx.db.dashboardPage.update({
        where: { id },
        data,
      });
    }),

  /**
   * Supprime une page
   */
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user?.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can delete pages',
        });
      }

      return ctx.db.dashboardPage.delete({
        where: { id: input.id },
      });
    }),
});
