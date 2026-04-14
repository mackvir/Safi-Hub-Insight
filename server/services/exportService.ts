import * as XLSX from 'xlsx';

/**
 * Export Service
 * Responsabilités:
 * - Export en CSV
 * - Export en Excel
 * - Export en PDF (via ReportLab ou WeasyPrint)
 */

export interface ExportOptions {
  startDate: Date;
  endDate: Date;
  lines: string[];
  kpiIds?: number[];
  format: 'csv' | 'excel' | 'pdf';
}

export class ExportService {
  /**
   * Exporte les données KPI en CSV
   */
  static async exportToCSV(
    data: any[],
    columns: string[]
  ): Promise<string> {
    // En-tête
    const header = columns.join(',');

    // Lignes
    const rows = data.map((row) =>
      columns
        .map((col) => {
          const value = row[col];
          // Échappe les guillemets et les virgules
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        })
        .join(',')
    );

    return [header, ...rows].join('\n');
  }

  /**
   * Exporte les données KPI en Excel
   */
  static async exportToExcel(
    data: any[],
    sheetName: string = 'Data'
  ): Promise<Buffer> {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  /**
   * Récupère les données KPI pour l'export
   */
  static async getKPIDataForExport(
    db: any,
    options: ExportOptions
  ): Promise<any[]> {
    const kpiValues = await db.kPIValue.findMany({
      where: {
        date: {
          gte: options.startDate,
          lte: options.endDate,
        },
        line: { in: options.lines },
        ...(options.kpiIds && { kpiId: { in: options.kpiIds } }),
      },
      include: {
        kpi: true,
      },
      orderBy: [{ date: 'asc' }, { kpi: { name: 'asc' } }],
    });

    return kpiValues.map((kpiValue: any) => ({
      date: kpiValue.date.toISOString().split('T')[0],
      line: kpiValue.line,
      kpiName: kpiValue.kpi.name,
      kpiUnit: kpiValue.kpi.unit,
      value: parseFloat(kpiValue.value.toString()),
      formula: kpiValue.formula,
    }));
  }

  /**
   * Récupère les données Counter pour l'export
   */
  static async getCounterDataForExport(
    db: any,
    options: ExportOptions
  ): Promise<any[]> {
    const counters = await db.counter.findMany({
      where: {
        date: {
          gte: options.startDate,
          lte: options.endDate,
        },
        line: { in: options.lines },
      },
      orderBy: [{ date: 'asc' }, { name: 'asc' }],
    });

    return counters.map((counter: any) => ({
      date: counter.date.toISOString().split('T')[0],
      line: counter.line,
      counterName: counter.name,
      unit: counter.unit,
      value: parseFloat(counter.value.toString()),
    }));
  }

  /**
   * Récupère les données d'audit pour l'export
   */
  static async getAuditDataForExport(
    db: any,
    options: ExportOptions
  ): Promise<any[]> {
    const auditLogs = await db.auditLog.findMany({
      where: {
        createdAt: {
          gte: options.startDate,
          lte: options.endDate,
        },
      },
      include: {
        user: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return auditLogs.map((log: any) => ({
      timestamp: log.createdAt.toISOString(),
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      user: log.user.name || log.user.email,
      description: log.description,
    }));
  }

  /**
   * Exporte un rapport complet
   */
  static async exportCompleteReport(
    db: any,
    options: ExportOptions
  ): Promise<Buffer> {
    const kpiData = await this.getKPIDataForExport(db, options);
    const counterData = await this.getCounterDataForExport(db, options);
    const auditData = await this.getAuditDataForExport(db, options);

    const worksheet1 = XLSX.utils.json_to_sheet(kpiData);
    const worksheet2 = XLSX.utils.json_to_sheet(counterData);
    const worksheet3 = XLSX.utils.json_to_sheet(auditData);

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet1, 'KPI Values');
    XLSX.utils.book_append_sheet(workbook, worksheet2, 'Counters');
    XLSX.utils.book_append_sheet(workbook, worksheet3, 'Audit Log');

    return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  /**
   * Formate les données pour l'affichage
   */
  static formatForDisplay(data: any[], columns: string[]): any[] {
    return data.map((row) => {
      const formatted: Record<string, any> = {};
      for (const col of columns) {
        const value = row[col];
        if (value instanceof Date) {
          formatted[col] = value.toISOString().split('T')[0];
        } else if (typeof value === 'number') {
          formatted[col] = value.toFixed(2);
        } else {
          formatted[col] = value;
        }
      }
      return formatted;
    });
  }
}
