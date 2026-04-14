import { evaluate, compile } from 'mathjs';

// Type pour Prisma
type PrismaClient = any;

/**
 * KPI Engine - Moteur de calcul dynamique des KPI avec MathJS
 * Responsabilités:
 * - Validation des formules
 * - Détection des dépendances circulaires
 * - Calcul des valeurs KPI
 * - Gestion du cache (MaterializedKPI)
 */

export interface KPICalculationContext {
  counters: Record<string, number>;
  kpiValues?: Record<string, number>;
}

export interface KPICalculationResult {
  value: number;
  formula: string;
  calculatedAt: Date;
  dependencies: string[];
}

export class KPIEngine {
  constructor(private db: any) {}

  /**
   * Valide une formule MathJS
   * Retourne les variables utilisées dans la formule
   */
  async validateFormula(formula: string): Promise<{
    isValid: boolean;
    error?: string;
    variables: string[];
  }> {
    try {
      const compiled = compile(formula);
      const variables = this.extractVariables(formula);
      return {
        isValid: true,
        variables,
      };
    } catch (error) {
      return {
        isValid: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        variables: [],
      };
    }
  }

  /**
   * Extrait les variables d'une formule MathJS
   */
  private extractVariables(formula: string): string[] {
    try {
      const compiled = compile(formula);
      const variables = new Set<string>();

      const traverse = (node: any): void => {
        if (node && typeof node === 'object') {
          if (node.type === 'SymbolNode') {
            variables.add(node.name);
          } else if (node.type === 'FunctionNode') {
            // Skip built-in functions
            if (node.args) {
              node.args.forEach((arg: any) => traverse(arg));
            }
          } else if (node.args) {
            node.args.forEach((arg: any) => traverse(arg));
          } else if (node.left && node.right) {
            traverse(node.left);
            traverse(node.right);
          }
        }
      };

      traverse(compiled);
      return Array.from(variables);
    } catch {
      return [];
    }
  }

  /**
   * Détecte les dépendances circulaires dans les KPI
   */
  async detectCircularDependencies(
    kpiId: number,
    formula: string
  ): Promise<{
    hasCircular: boolean;
    cycle?: string[];
  }> {
    const variables = this.extractVariables(formula);

    // Récupère tous les KPI et leurs formules
    const allKpis = await this.db.kPIDefinition.findMany({
      where: { isActive: true },
    });

    const kpiMap = new Map(allKpis.map((k: any) => [k.name, k.id]));
    const graph = new Map<number, number[]>();

    // Construit le graphe de dépendances
    for (const kpi of allKpis) {
      const deps = this.extractVariables(kpi.formula);
      const depIds = deps
        .map((dep) => kpiMap.get(dep))
        .filter((id): id is number => id !== undefined);
      graph.set(kpi.id, depIds);
    }

    // Détecte les cycles avec DFS
    const visited = new Set<number>();
    const recursionStack = new Set<number>();

    const hasCycle = (nodeId: number, path: number[]): boolean => {
      visited.add(nodeId);
      recursionStack.add(nodeId);
      path.push(nodeId);

      const neighbors = graph.get(nodeId) || [];
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          if (hasCycle(neighbor, [...path])) {
            return true;
          }
        } else if (recursionStack.has(neighbor)) {
          return true;
        }
      }

      recursionStack.delete(nodeId);
      return false;
    };

    const path: number[] = [];
    const hasCircular = hasCycle(kpiId, path);

    return {
      hasCircular,
      cycle: hasCircular ? path.map(String) : undefined,
    };
  }

  /**
   * Calcule la valeur d'un KPI
   */
  async calculateKPI(
    kpiId: number,
    context: KPICalculationContext
  ): Promise<KPICalculationResult> {
    const kpi = await this.db.kPIDefinition.findUnique({
      where: { id: kpiId },
    });

    if (!kpi) {
      throw new Error(`KPI ${kpiId} not found`);
    }

    if (!kpi.isActive) {
      throw new Error(`KPI ${kpi.name} is not active`);
    }

    // Prépare le contexte d'évaluation
    let scope = {
      ...context.counters,
      ...(context.kpiValues || {}),
    };

    // Applique les mappings d'entrée si définis
    if (kpi.inputMappings) {
      try {
        const mappings = JSON.parse(kpi.inputMappings) as Array<{ alias: string, source: string }>;
        const mappedScope: Record<string, number> = {};
        
        for (const mapping of mappings) {
          if (scope[mapping.source] !== undefined) {
             mappedScope[mapping.alias] = scope[mapping.source];
          }
        }
        
        // On fusionne les variables mappées avec le scope existant
        // Cela permet d'utiliser les alias tout en gardant accès aux noms originaux si besoin
        scope = { ...scope, ...mappedScope };
      } catch (e) {
        console.warn(`Failed to parse inputMappings for KPI ${kpi.name}:`, e);
      }
    }

    try {
      const value = evaluate(kpi.formula, scope) as number;

      if (typeof value !== 'number' || isNaN(value)) {
        throw new Error('KPI calculation resulted in non-numeric value');
      }

      const variables = this.extractVariables(kpi.formula);

      return {
        value,
        formula: kpi.formula,
        calculatedAt: new Date(),
        dependencies: variables,
      };
    } catch (error) {
      throw new Error(
        `Failed to calculate KPI ${kpi.name}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Calcule tous les KPI pour une date et une ligne donnée
   */
  async calculateAllKPIs(
    line: string,
    date: Date,
    counters: Record<string, number>
  ): Promise<Map<number, KPICalculationResult>> {
    const results = new Map<number, KPICalculationResult>();
    const kpiValues: Record<string, number> = {};

    // Récupère tous les KPI actifs
    const kpis = await this.db.kPIDefinition.findMany({
      where: { isActive: true },
      orderBy: { id: 'asc' }, // Ordre pour éviter les dépendances circulaires
    });

    for (const kpi of kpis) {
      try {
        const result = await this.calculateKPI(kpi.id, {
          counters,
          kpiValues,
        });
        results.set(kpi.id, result);
        kpiValues[kpi.name] = result.value;
      } catch (error) {
        console.error(`Error calculating KPI ${kpi.name}:`, error);
        // Continue avec les autres KPI
      }
    }

    return results;
  }

  /**
   * Sauvegarde les valeurs KPI calculées
   */
  async saveKPIValues(
    line: string,
    date: Date,
    calculations: Map<number, KPICalculationResult>
  ): Promise<void> {
    const kpiValues = Array.from(calculations.entries()).map(
      ([kpiId, result]) => ({
        kpiId,
        line,
        date,
        value: result.value,
        formula: result.formula,
        formulaVersion: 1,
      })
    );

    // Utilise upsert pour éviter les doublons
    for (const kpiValue of kpiValues) {
      await this.db.kPIValue.upsert({
        where: {
          kpiId_line_date: {
            kpiId: kpiValue.kpiId,
            line: kpiValue.line,
            date: kpiValue.date,
          },
        },
        update: kpiValue,
        create: kpiValue,
      });
    }
  }

  /**
   * Invalide le cache MaterializedKPI
   */
  async invalidateCache(kpiId?: number): Promise<void> {
    const now = new Date();

    if (kpiId) {
      await this.db.materializedKPI.deleteMany({
        where: { kpiId },
      });
    } else {
      await this.db.materializedKPI.deleteMany({
        where: { expiresAt: { lte: now } },
      });
    }
  }
}
