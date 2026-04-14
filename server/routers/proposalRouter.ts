import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import { TRPCError } from '@trpc/server';

/**
 * Proposal Router - Procédures tRPC pour la gouvernance
 */

export const proposalRouter = router({
  /**
   * Liste toutes les proposals
   */
  list: protectedProcedure
    .input(
      z.object({
        status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
        limit: z.number().default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      if (!ctx.db) return [];

      try {
        const proposals = await ctx.db.proposal.findMany({
          where: input.status ? { status: input.status } : {},
          include: {
            proposer: {
              select: { id: true, name: true, email: true },
            },
            approvedBy: {
              select: { id: true, name: true, email: true },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: input.limit,
        });

        return proposals;
      } catch (error) {
        console.error('Error fetching proposals:', error);
        return [];
      }
    }),

  /**
   * Récupère une proposal spécifique
   */
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      if (!ctx.db) return null;

      try {
        const proposal = await ctx.db.proposal.findUnique({
          where: { id: input.id },
          include: {
            proposer: true,
            approvedBy: true,
            auditLogs: true,
          },
        });

        return proposal;
      } catch (error) {
        console.error('Error fetching proposal:', error);
        return null;
      }
    }),

  /**
   * Crée une nouvelle proposal
   */
  create: protectedProcedure
    .input(
      z.object({
        title: z.string(),
        description: z.string().optional(),
        type: z.enum(['KPI_MODIFICATION', 'DATA_CORRECTION', 'THRESHOLD_CHANGE']),
        payload: z.any(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user || !ctx.db) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      if (!['ADF', 'ADMIN', 'SUPER_ADMIN'].includes(ctx.user.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only ADF or admins can create proposals',
        });
      }

      try {
        const proposal = await ctx.db.proposal.create({
          data: {
            title: input.title,
            description: input.description || undefined,
            type: input.type,
            proposerId: ctx.user.id,
            payload: JSON.stringify(input.payload),
          },
        });

        return proposal;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create proposal',
        });
      }
    }),

  /**
   * Approuve une proposal
   */
  approve: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user || !ctx.db) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can approve proposals',
        });
      }

      try {
        const proposal = await ctx.db.proposal.update({
          where: { id: input.id },
          data: {
            status: 'APPROVED',
            approvedById: ctx.user.id,
            approvalDate: new Date(),
          },
        });

        return proposal;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to approve proposal',
        });
      }
    }),

  /**
   * Rejette une proposal
   */
  reject: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        reason: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user || !ctx.db) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can reject proposals',
        });
      }

      try {
        const proposal = await ctx.db.proposal.update({
          where: { id: input.id },
          data: {
            status: 'REJECTED',
            approvedById: ctx.user.id,
            rejectionReason: input.reason,
            approvalDate: new Date(),
          },
        });

        return proposal;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to reject proposal',
        });
      }
    }),
});
