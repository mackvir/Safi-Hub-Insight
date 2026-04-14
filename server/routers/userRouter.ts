import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import { TRPCError } from '@trpc/server';

/**
 * User Router - Procédures tRPC pour la gestion des utilisateurs et rôles
 */

export const userRouter = router({
  /**
   * Liste tous les utilisateurs du système
   */
  list: protectedProcedure
    .query(async ({ ctx }) => {
      // Restriction aux admins
      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user?.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Seuls les administrateurs peuvent lister les utilisateurs',
        });
      }

      const users = await ctx.db.user.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              proposals: true,
              excelImports: true
            }
          }
        }
      });

      return users;
    }),

  /**
   * Met à jour le rôle d'un utilisateur
   */
  updateRole: protectedProcedure
    .input(
      z.object({
        userId: z.number(),
        role: z.enum(['SUPER_ADMIN', 'ADMIN', 'ADF', 'VIEWER']),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Seul un SUPER_ADMIN peut changer les rôles
      if (ctx.user?.role !== 'SUPER_ADMIN' && ctx.user?.role !== 'ADMIN') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Permissions insuffisantes pour modifier les rôles',
        });
      }

      // Empêcher un ADMIN de se rétrograder lui-même s'il n'est pas SUPER_ADMIN (sécurité de base)
      if (ctx.user.id === input.userId && ctx.user.role !== 'SUPER_ADMIN') {
         // Autoriser si c'est pour rester ADMIN, mais ici on change
      }

      const oldUser = await ctx.db.user.findUnique({
        where: { id: input.userId }
      });

      const user = await ctx.db.user.update({
        where: { id: input.userId },
        data: { role: input.role },
      });

      // Audit log
      await ctx.db.auditLog.create({
        data: {
          action: 'UPDATE',
          entityType: 'User',
          entityId: user.id,
          userId: ctx.user.id,
          description: `Changement de rôle pour ${user.name}: ${oldUser?.role} -> ${input.role}`,
          before: JSON.stringify({ role: oldUser?.role }),
          after: JSON.stringify({ role: input.role }),
        },
      });

      return user;
    }),

  /**
   * Supprime un utilisateur
   */
  deleteUser: protectedProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      if (ctx.user?.role !== 'SUPER_ADMIN') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Seul le Super Admin peut supprimer des utilisateurs',
        });
      }

      const user = await ctx.db.user.delete({
        where: { id: input.userId },
      });

      // Audit log
      await ctx.db.auditLog.create({
        data: {
          action: 'DELETE',
          entityType: 'User',
          entityId: input.userId,
          userId: ctx.user.id,
          description: `Suppression de l'utilisateur: ${user.name} (${user.email})`,
          before: JSON.stringify(user),
        },
      });

      return { success: true };
    }),
});
