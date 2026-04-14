import * as XLSX from 'xlsx';
// Decimal removed for SQLite fallback

/**
 * Excel Ingestion Service
 * Responsabilités:
 * - Parsing des fichiers Excel
 * - Validation des données
 * - Détection des gaps et doublons
 * - Conversion en format Counter
 */

export interface ExcelRow {
  date: Date;
  line: string;
  [key: string]: any;
}

export interface ValidationError {
  row: number;
  field: string;
  value: any;
  error: string;
}

export interface IngestionResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: string[];
  records: ExcelRow[];
  dateRange: {
    start: Date;
    end: Date;
  };
}

export class ExcelIngestionService {
  /**
   * Parse un fichier Excel
   */
  static parseExcelFile(buffer: Buffer): {
    sheets: string[];
    data: Record<string, any[]>;
  } {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheets = workbook.SheetNames;
    const data: Record<string, any[]> = {};

    for (const sheet of sheets) {
      data[sheet] = XLSX.utils.sheet_to_json(workbook.Sheets[sheet]);
    }

    return { sheets, data };
  }

  /**
   * Valide les données Excel
   */
  static validateExcelData(
    rows: any[],
    expectedColumns: string[]
  ): IngestionResult {
    const errors: ValidationError[] = [];
    const warnings: string[] = [];
    const validRecords: ExcelRow[] = [];
    const dates = new Set<number>();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const record: ExcelRow = {
        date: new Date(),
        line: '',
      };

      // Valide les colonnes requises
      for (const col of expectedColumns) {
        if (!(col in row)) {
          errors.push({
            row: i + 2, // +2 car header + 1-indexed
            field: col,
            value: undefined,
            error: `Missing required column: ${col}`,
          });
          continue;
        }

        const value = row[col];

        // Validation spécifique par colonne
        if (col === 'date') {
          const date = this.parseDate(value);
          if (!date) {
            errors.push({
              row: i + 2,
              field: col,
              value,
              error: 'Invalid date format',
            });
            continue;
          }
          record.date = date;
          dates.add(date.getTime());
        } else if (col === 'line') {
          if (!value || typeof value !== 'string') {
            errors.push({
              row: i + 2,
              field: col,
              value,
              error: 'Line code must be a string identifier',
            });
            continue;
          }
          record.line = value;
        } else if (typeof value === 'number' && value < 0) {
          errors.push({
            row: i + 2,
            field: col,
            value,
            error: 'Numeric values must be non-negative',
          });
          continue;
        } else {
          record[col] = value;
        }
      }

      if (errors.filter((e) => e.row === i + 2).length === 0) {
        validRecords.push(record);
      }
    }

    // Détecte les gaps dans les dates
    if (validRecords.length > 0) {
      const sortedDates = Array.from(dates).sort();
      for (let i = 1; i < sortedDates.length; i++) {
        const gap = (sortedDates[i] - sortedDates[i - 1]) / (1000 * 60 * 60 * 24);
        if (gap > 1) {
          warnings.push(
            `Gap detected: ${gap} days between ${new Date(sortedDates[i - 1]).toISOString().split('T')[0]} and ${new Date(sortedDates[i]).toISOString().split('T')[0]}`
          );
        }
      }
    }

    // Détecte les doublons
    const dateLineSet = new Set<string>();
    for (const record of validRecords) {
      const key = `${record.date.toISOString()}-${record.line}`;
      if (dateLineSet.has(key)) {
        warnings.push(
          `Duplicate entry: ${record.date.toISOString()} for line ${record.line}`
        );
      }
      dateLineSet.add(key);
    }

    const dateArray = Array.from(dates);
    const dateRange = {
      start: validRecords.length > 0 ? new Date(Math.min(...dateArray)) : new Date(),
      end: validRecords.length > 0 ? new Date(Math.max(...dateArray)) : new Date(),
    };

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      records: validRecords,
      dateRange,
    };
  }

  /**
   * Parse une date depuis différents formats
   */
  private static parseDate(value: any): Date | null {
    if (value instanceof Date) {
      return value;
    }

    if (typeof value === 'string') {
      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }

    if (typeof value === 'number') {
      // Excel date format (days since 1900-01-01)
      const excelDate = new Date((value - 25569) * 86400 * 1000);
      if (!isNaN(excelDate.getTime())) {
        return excelDate;
      }
    }

    return null;
  }

  /**
   * Convertit les données Excel en Counters
   */
  static convertToCounters(
    records: ExcelRow[],
    counterMapping: Record<string, string>
  ): Array<{
    name: string;
    line: string;
    date: Date;
    value: number;
    unit?: string;
  }> {
    const counters: Array<{
      name: string;
      line: string;
      date: Date;
      value: number;
      unit?: string;
    }> = [];

    for (const record of records) {
      for (const [excelColumn, counterName] of Object.entries(counterMapping)) {
        if (excelColumn in record) {
          const value = record[excelColumn];
          if (typeof value === 'number') {
            counters.push({
              name: counterName,
              line: record.line,
              date: record.date,
              value: Number(value),
            });
          }
        }
      }
    }

    return counters;
  }
}
