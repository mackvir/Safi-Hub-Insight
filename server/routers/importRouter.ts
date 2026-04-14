import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import { TRPCError } from '@trpc/server';

/**
 * Import Router - Procédures tRPC pour l'ingestion Excel
 */

export const importRouter = router({
  /**
   * Liste tous les imports
   */
  list: protectedProcedure
    .input(
      z.object({
        status: z.enum(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']).optional(),
        limit: z.number().default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      if (!ctx.db) return [];

      try {
        const imports = await ctx.db.excelImport.findMany({
          where: input.status ? { status: input.status } : {},
          include: {
            uploadedBy: {
              select: { id: true, name: true, email: true },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: input.limit,
        });

        return imports;
      } catch (error) {
        console.error('Error fetching imports:', error);
        return [];
      }
    }),

  /**
   * Récupère un import spécifique
   */
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      if (!ctx.db) return null;

      try {
        const importRecord = await ctx.db.excelImport.findUnique({
          where: { id: input.id },
          include: {
            uploadedBy: true,
          },
        });

        return importRecord;
      } catch (error) {
        console.error('Error fetching import:', error);
        return null;
      }
    }),

  /**
   * Crée un nouvel import (stub - le vrai upload se fait via S3)
   */
  create: protectedProcedure
    .input(
      z.object({
        fileName: z.string(),
        fileKey: z.string(),
        fileUrl: z.string(),
        fileSize: z.number(),
        dateRange: z.string().optional(),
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
          message: 'Only ADF or admins can upload files',
        });
      }

      try {
        const excelImport = await ctx.db.excelImport.create({
          data: {
            fileName: input.fileName,
            fileKey: input.fileKey,
            fileUrl: input.fileUrl,
            fileSize: input.fileSize,
            uploadedById: ctx.user.id,
            status: 'PENDING',
            dateRange: input.dateRange,
          },
        });

        return excelImport;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create import record',
        });
      }
    }),

  /**
   * Met à jour le statut d'un import
   */
  updateStatus: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']),
        errorMessage: z.string().optional(),
        recordsCount: z.number().optional(),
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
          message: 'Only admins can update import status',
        });
      }

      try {
        const excelImport = await ctx.db.excelImport.update({
          where: { id: input.id },
          data: {
            status: input.status,
            errorMessage: input.errorMessage,
            recordsCount: input.recordsCount,
          },
        });

        return excelImport;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update import status',
        });
      }
    }),

  /**
   * Parse et importe un fichier Excel directement (Base64)
   */
  parseAndImport: protectedProcedure
    .input(
      z.object({
        fileName: z.string(),
        fileBase64: z.string(),
        line: z.string(),
        mapping: z.record(z.string()).optional(), // Map Excel columns to Counter names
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
          message: 'Only ADF and admins can upload data',
        });
      }

      const { ExcelIngestionService } = await import('../services/excelIngestion');
      const buffer = Buffer.from(input.fileBase64, 'base64');

      // 1. Fetch Global Mappings from DB
      const dbMappings = await ctx.db.excelColumnMapping.findMany({
        where: { isActive: true }
      });
      
      const activeMapping: Record<string, string> = {};
      dbMappings.forEach(m => {
        activeMapping[m.excelHeader] = m.counterName;
      });

      // Merge with input mapping if any (input mapping takes precedence)
      const finalMapping = { ...activeMapping, ...(input.mapping || {}) };
      
      // 2. Parse Excel
      const { data } = ExcelIngestionService.parseExcelFile(buffer);
      const sheetName = Object.keys(data)[0];
      const rows = data[sheetName];

      if (!rows || rows.length === 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Excel file is empty',
        });
      }

      // 3. Validate Data
      // Use mapping headers for validation
      const result = ExcelIngestionService.validateExcelData(rows, ['date', ...Object.keys(finalMapping)]);
      
      if (!result.isValid) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Validation failed: ${result.errors[0]?.error || 'Unknown error'}`,
        });
      }

      // 4. Convert to Counters
      const counters = ExcelIngestionService.convertToCounters(result.records, finalMapping);

      // 4. Save to DB (Transactional)
      await ctx.db.$transaction(async (tx: any) => {
        for (const counter of counters) {
          await tx.counter.upsert({
            where: {
              name_line_date: {
                name: counter.name,
                line: input.line,
                date: counter.date,
              },
            },
            update: { value: Number(counter.value) },
            create: {
              name: counter.name,
              line: input.line,
              date: counter.date,
              value: Number(counter.value),
            },
          });
        }

        // Create Import Log
        await tx.excelImport.create({
          data: {
            fileName: input.fileName,
            fileKey: `local/${input.fileName}`, // Placeholder for S3
            fileUrl: '', 
            fileSize: buffer.length,
            uploadedById: ctx.user!.id,
            status: 'COMPLETED',
            recordsCount: counters.length,
            dateRange: `${result.dateRange.start.toISOString()} - ${result.dateRange.end.toISOString()}`,
          },
        });
      });

      return {
        success: true,
        count: counters.length,
        warnings: result.warnings,
      };
    }),
});
