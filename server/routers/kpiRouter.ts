import { z } from 'zod';
import { protectedProcedure, publicProcedure, router } from '../_core/trpc';
import { KPIEngine } from '../services/kpiEngine';
import { GovernanceService } from '../services/governanceService';
import { NotificationService } from '../services/notificationService';
import { TRPCError } from '@trpc/server';

/**
 * KPI Router - Procédures tRPC pour la gestion des KPI
 */

export const kpiRouter = router({
  /**
   * Récupère tous les KPI actifs
   */
  listKPIs: publicProcedure.query(async ({ ctx }) => {
    const kpis = await ctx.db.kPIDefinition.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        description: true,
        unit: true,
        formula: true,
        warningThreshold: true,
        criticalThreshold: true,
      },
      orderBy: { name: 'asc' },
    });

    return kpis;
  }),

  /**
   * Récupère un KPI spécifique
   */
  getKPI: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const kpi = await ctx.db.kPIDefinition.findUnique({
        where: { id: input.id },
        include: {
          values: {
            orderBy: { date: 'desc' },
            take: 30,
          },
          alerts: {
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
        },
      });

      if (!kpi) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'KPI not found',
        });
      }

      return kpi;
    }),

  /**
   * Liste tous les noms de compteurs uniques disponibles
   */
  listCounterNames: publicProcedure.query(async ({ ctx }) => {
    const [counters, Mappings] = await Promise.all([
      ctx.db.counter.groupBy({ by: ['name'] }),
      ctx.db.excelColumnMapping.findMany({ select: { counterName: true } })
    ]);
    
    const names = new Set([
      ...counters.map((c: any) => c.name),
      ...Mappings.map((m: any) => m.counterName)
    ]);
    
    return Array.from(names).sort();
  }),

  /**
   * Crée un nouveau KPI (Admin only)
   */
  createKPI: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        unit: z.string(),
        formula: z.string(),
        inputMappings: z.array(z.object({
           alias: z.string(),
           source: z.string()
        })).optional(),
        visualizationType: z.enum(['CARD', 'CHART', 'MODAL']).default('CARD'),
        chartType: z.enum(['LINE', 'BAR', 'AREA', 'PIE']).optional(),
        pageId: z.number().optional(),
        warningThreshold: z.number().optional(),
        criticalThreshold: z.number().optional(),
        targetLines: z.array(z.string()).optional(),
        comparisonMode: z.enum(['NONE', 'LINES', 'METRICS']).default('NONE'),
        comparisonIds: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Vérifier que l'utilisateur est admin
      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user?.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can create KPI',
        });
      }

      // Valider la formule
      const kpiEngine = new KPIEngine(ctx.db);
      const validation = await kpiEngine.validateFormula(input.formula);

      if (!validation.isValid) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Invalid formula: ${validation.error}`,
        });
      }

      // Vérifier les dépendances circulaires
      const circular = await kpiEngine.detectCircularDependencies(0, input.formula);
      if (circular.hasCircular) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Formula contains circular dependencies',
        });
      }

      // Créer le KPI
      const kpi = await ctx.db.kPIDefinition.create({
        data: {
          name: input.name,
          description: input.description,
          unit: input.unit,
          formula: input.formula,
          inputMappings: input.inputMappings ? JSON.stringify(input.inputMappings) : null,
          visualizationType: input.visualizationType,
          chartType: input.chartType,
          pageId: input.pageId,
          warningThreshold: input.warningThreshold,
          criticalThreshold: input.criticalThreshold,
          targetLines: input.targetLines ? JSON.stringify(input.targetLines) : null,
          comparisonMode: input.comparisonMode,
          comparisonIds: input.comparisonIds ? JSON.stringify(input.comparisonIds) : null,
        },
      });

      // Audit log
      await ctx.db.auditLog.create({
        data: {
          action: 'CREATE',
          entityType: 'KPIDefinition',
          entityId: kpi.id,
          userId: ctx.user!.id,
          kpiId: kpi.id,
          description: `Created KPI: ${input.name}`,
          after: JSON.stringify(kpi),
        },
      });

      return kpi;
    }),

  /**
   * Modifie un KPI (via proposal)
   */
  modifyKPI: protectedProcedure
    .input(
      z.object({
        kpiId: z.number(),
        formula: z.string().optional(),
        warningThreshold: z.number().optional(),
        criticalThreshold: z.number().optional(),
        description: z.string().optional(),
        inputMappings: z.array(z.object({
           alias: z.string(),
           source: z.string()
        })).optional(),
        visualizationType: z.enum(['CARD', 'CHART', 'MODAL']).optional(),
        chartType: z.enum(['LINE', 'BAR', 'AREA', 'PIE']).optional(),
        pageId: z.number().optional(),
        targetLines: z.array(z.string()).optional(),
        comparisonMode: z.enum(['NONE', 'LINES', 'METRICS']).optional(),
        comparisonIds: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Vérifier que l'utilisateur est ADF ou Admin
      if (!['ADF', 'ADMIN', 'SUPER_ADMIN'].includes(ctx.user?.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only ADF or admins can modify KPI',
        });
      }

      // Récupérer le KPI
      const kpi = await ctx.db.kPIDefinition.findUnique({
        where: { id: input.kpiId },
      });

      if (!kpi) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'KPI not found',
        });
      }

      // Valider la nouvelle formule si fournie
      if (input.formula) {
        const kpiEngine = new KPIEngine(ctx.db);
        const validation = await kpiEngine.validateFormula(input.formula);

        if (!validation.isValid) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Invalid formula: ${validation.error}`,
          });
        }
      }

      // Créer une proposal
      const proposal = await ctx.db.proposal.create({
        data: {
          title: `Modify KPI: ${kpi.name}`,
          description: input.description,
          type: 'KPI_MODIFICATION',
          proposerId: ctx.user!.id,
          payload: JSON.stringify({
            type: 'KPI_MODIFICATION',
            title: `Modify KPI: ${kpi.name}`,
            changes: {
              kpiId: input.kpiId,
              formula: input.formula || kpi.formula,
              warningThreshold:
                input.warningThreshold !== undefined
                  ? input.warningThreshold
                  : kpi.warningThreshold,
              criticalThreshold:
                input.criticalThreshold !== undefined
                  ? input.criticalThreshold
                  : kpi.criticalThreshold,
              inputMappings: input.inputMappings || (kpi.inputMappings ? JSON.parse(kpi.inputMappings) : []),
              visualizationType: input.visualizationType || kpi.visualizationType,
              chartType: input.chartType || kpi.chartType,
              pageId: input.pageId || kpi.pageId,
              targetLines: input.targetLines || (kpi.targetLines ? JSON.parse(kpi.targetLines) : []),
              comparisonMode: input.comparisonMode || kpi.comparisonMode,
              comparisonIds: input.comparisonIds || (kpi.comparisonIds ? JSON.parse(kpi.comparisonIds) : []),
            },
          }),
        },
      });

      // Notifier les admins
      await NotificationService.notifyAdminsOfProposal(
        proposal.id,
        proposal.title,
        ctx.user!.id,
        ctx.db
      );

      return proposal;
    }),

  /**
   * Récupère les valeurs KPI pour une période
   */
  getKPIValues: publicProcedure
    .input(
      z.object({
        kpiId: z.number(),
        startDate: z.date(),
        endDate: z.date(),
        line: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const values = await ctx.db.kPIValue.findMany({
        where: {
          kpiId: input.kpiId,
          date: {
            gte: input.startDate,
            lte: input.endDate,
          },
          ...(input.line && { line: input.line }),
        },
        orderBy: { date: 'asc' },
      });

      return values.map((v: any) => ({
        date: v.date,
        line: v.line,
        value: parseFloat(v.value.toString()),
      }));
    }),

  /**
   * Récupère les alertes KPI
   */
  getAlerts: publicProcedure
    .input(
      z.object({
        resolved: z.boolean().optional(),
        limit: z.number().default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const alerts = await ctx.db.kPIAlert.findMany({
        where: {
          ...(input.resolved !== undefined && { isResolved: input.resolved }),
        },
        include: {
          kpi: true,
        },
        orderBy: { createdAt: 'desc' },
        take: input.limit,
      });

      return alerts;
    }),

  /**
   * Marque une alerte comme résolue
   */
  resolveAlert: protectedProcedure
    .input(z.object({ alertId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      if (!['ADMIN', 'SUPER_ADMIN'].includes(ctx.user?.role || '')) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can resolve alerts',
        });
      }

      const alert = await ctx.db.kPIAlert.update({
        where: { id: input.alertId },
        data: {
          isResolved: true,
          resolvedAt: new Date(),
        },
      });

      return alert;
    }),

  /**
   * Récupère l'historique d'un KPI pour charting (Public)
   */
  getKPIHistory: publicProcedure
    .input(
      z.object({
        kpiId: z.number(),
        days: z.number().default(30),
        line: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const history = await ctx.db.kPIValue.findMany({
        where: {
          kpiId: input.kpiId,
          date: { gte: startDate },
          ...(input.line && { line: input.line }),
        },
        orderBy: { date: 'asc' },
      });

      return history.map((h: any) => ({
        date: h.date,
        value: h.value,
        line: h.line,
      }));
    }),

  /**
   * Récupère l'historique pour plusieurs séries (multi-KPI ou multi-lignes)
   */
  getMultiKPIHistory: publicProcedure
    .input(
      z.object({
        days: z.number().default(30),
        series: z.array(z.object({
          kpiId: z.number(),
          line: z.string()
        }))
      })
    )
    .query(async ({ ctx, input }) => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const seriesData = await Promise.all(
        input.series.map(async (s) => {
          const history = await ctx.db.kPIValue.findMany({
            where: {
              kpiId: s.kpiId,
              line: s.line,
              date: { gte: startDate }
            },
            orderBy: { date: 'asc' }
          });
          return {
            kpiId: s.kpiId,
            line: s.line,
            data: history.map(h => ({
              date: h.date,
              value: Number(h.value)
            }))
          };
        })
      );

      return seriesData;
    }),
});
