/**
 * Governance Service
 * Responsabilités:
 * - Gestion des proposals (soumission, approbation, rejet)
 * - Simulation d'impact (30 jours)
 * - Audit trail complet
 */

export interface ProposalPayload {
  type: 'KPI_MODIFICATION' | 'DATA_CORRECTION' | 'THRESHOLD_CHANGE';
  title: string;
  description?: string;
  changes: Record<string, any>;
}

export interface SimulationResult {
  kpiId?: number;
  date: Date;
  originalValue: number;
  simulatedValue: number;
  difference: number;
  percentageChange: number;
}

export class GovernanceService {
  /**
   * Simule l'impact d'une modification KPI sur 30 jours
   */
  static async simulateKPIModification(
    kpiId: number,
    newFormula: string,
    db: any,
    kpiEngine: any
  ): Promise<SimulationResult[]> {
    const results: SimulationResult[] = [];

    // Récupère les 30 derniers jours de données
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const historicalKPIValues = await db.kPIValue.findMany({
      where: {
        kpiId,
        date: {
          gte: thirtyDaysAgo,
        },
      },
      orderBy: { date: 'asc' },
    });

    // Pour chaque jour, simule le calcul avec la nouvelle formule
    for (const record of historicalKPIValues) {
      // Récupère les counters pour ce jour
      const counters = await db.counter.findMany({
        where: {
          date: record.date,
          line: record.line,
        },
      });

      const counterMap: Record<string, number> = {};
      for (const counter of counters) {
        counterMap[counter.name] = parseFloat(counter.value.toString());
      }

      try {
        // Calcule avec la nouvelle formule
        // Note: C'est une simulation, donc on ne sauvegarde pas
        const simulatedValue = await this.evaluateFormula(
          newFormula,
          counterMap
        );

        results.push({
          kpiId,
          date: record.date,
          originalValue: parseFloat(record.value.toString()),
          simulatedValue,
          difference: simulatedValue - parseFloat(record.value.toString()),
          percentageChange:
            ((simulatedValue - parseFloat(record.value.toString())) /
              parseFloat(record.value.toString())) *
            100,
        });
      } catch (error) {
        console.error(`Error simulating KPI for date ${record.date}:`, error);
      }
    }

    return results;
  }

  /**
   * Simule l'impact d'une correction de données
   */
  static async simulateDataCorrection(
    counterId: number,
    newValue: number,
    db: any,
    kpiEngine: any
  ): Promise<SimulationResult[]> {
    const results: SimulationResult[] = [];

    // Récupère le counter
    const counter = await db.counter.findUnique({
      where: { id: counterId },
    });

    if (!counter) {
      throw new Error(`Counter ${counterId} not found`);
    }

    // Récupère tous les KPI qui dépendent de ce counter
    const affectedKPIs = await db.kPIDefinition.findMany({
      where: { isActive: true },
    });

    // Filtre les KPI qui utilisent ce counter
    const dependentKPIs = affectedKPIs.filter((kpi: any) =>
      kpi.formula.includes(counter.name)
    );

    // Simule l'impact sur 30 jours
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    for (const kpi of dependentKPIs) {
      const kpiValues = await db.kPIValue.findMany({
        where: {
          kpiId: kpi.id,
          date: {
            gte: thirtyDaysAgo,
          },
        },
        orderBy: { date: 'asc' },
      });

      for (const kpiValue of kpiValues) {
        // Récupère les counters pour ce jour
        const counters = await db.counter.findMany({
          where: {
            date: kpiValue.date,
            line: kpiValue.line,
          },
        });

        const counterMap: Record<string, number> = {};
        for (const c of counters) {
          if (c.id === counterId) {
            counterMap[c.name] = newValue; // Utilise la nouvelle valeur
          } else {
            counterMap[c.name] = parseFloat(c.value.toString());
          }
        }

        try {
          const simulatedValue = await this.evaluateFormula(
            kpi.formula,
            counterMap
          );

          results.push({
            kpiId: kpi.id,
            date: kpiValue.date,
            originalValue: Number(kpiValue.value),
            simulatedValue,
            difference: simulatedValue - Number(kpiValue.value),
            percentageChange:
              ((simulatedValue - Number(kpiValue.value)) /
                Number(kpiValue.value)) *
              100,
          });
        } catch (error) {
          console.error(`Error simulating KPI ${kpi.id}:`, error);
        }
      }
    }

    return results;
  }

  /**
   * Évalue une formule avec un contexte donné de manière sécurisée (MathJS)
   */
  private static async evaluateFormula(
    formula: string,
    context: Record<string, number>
  ): Promise<number> {
    try {
      const { evaluate } = await import('mathjs');
      const result = evaluate(formula, context);
      return typeof result === 'number' ? result : 0;
    } catch (error) {
      throw new Error(`Failed to evaluate formula: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Approuve une proposal
   */
  static async approveProposal(
    proposalId: number,
    approvedById: number,
    db: any
  ): Promise<void> {
    const proposal = await db.proposal.findUnique({
      where: { id: proposalId },
    });

    if (!proposal) {
      throw new Error(`Proposal ${proposalId} not found`);
    }

    if (proposal.status !== 'PENDING') {
      throw new Error(`Proposal ${proposalId} is not pending`);
    }

    const payload = JSON.parse(proposal.payload);

    // Applique les changements selon le type de proposal
    switch (payload.type) {
      case 'KPI_MODIFICATION':
        await this.applyKPIModification(payload.changes, db);
        break;
      case 'DATA_CORRECTION':
        await this.applyDataCorrection(payload.changes, db);
        break;
      case 'THRESHOLD_CHANGE':
        await this.applyThresholdChange(payload.changes, db);
        break;
    }

    // Met à jour la proposal
    await db.proposal.update({
      where: { id: proposalId },
      data: {
        status: 'APPROVED',
        approvedById,
        approvalDate: new Date(),
      },
    });

    // Crée un audit log
    await db.auditLog.create({
      data: {
        action: 'APPROVE',
        entityType: 'Proposal',
        entityId: proposalId,
        userId: approvedById,
        proposalId,
        description: `Proposal approved: ${payload.title}`,
        after: JSON.stringify(payload),
      },
    });
  }

  /**
   * Rejette une proposal
   */
  static async rejectProposal(
    proposalId: number,
    rejectedById: number,
    reason: string,
    db: any
  ): Promise<void> {
    const proposal = await db.proposal.findUnique({
      where: { id: proposalId },
    });

    if (!proposal) {
      throw new Error(`Proposal ${proposalId} not found`);
    }

    if (proposal.status !== 'PENDING') {
      throw new Error(`Proposal ${proposalId} is not pending`);
    }

    const payload = JSON.parse(proposal.payload);

    // Met à jour la proposal
    await db.proposal.update({
      where: { id: proposalId },
      data: {
        status: 'REJECTED',
        approvedById: rejectedById,
        rejectionReason: reason,
        approvalDate: new Date(),
      },
    });

    // Crée un audit log
    await db.auditLog.create({
      data: {
        action: 'REJECT',
        entityType: 'Proposal',
        entityId: proposalId,
        userId: rejectedById,
        proposalId,
        description: `Proposal rejected: ${payload.title} - Reason: ${reason}`,
      },
    });
  }

  /**
   * Applique une modification KPI
   */
  private static async applyKPIModification(
    changes: any,
    db: any
  ): Promise<void> {
    const { kpiId, formula, warningThreshold, criticalThreshold } = changes;

    await db.kPIDefinition.update({
      where: { id: kpiId },
      data: {
        formula,
        warningThreshold,
        criticalThreshold,
        version: { increment: 1 },
      },
    });
  }

  /**
   * Applique une correction de données
   */
  private static async applyDataCorrection(
    changes: any,
    db: any
  ): Promise<void> {
    const { counterId, newValue } = changes;

    await db.counter.update({
      where: { id: counterId },
      data: {
        value: newValue,
        version: { increment: 1 },
      },
    });
  }

  /**
   * Applique un changement de seuil
   */
  private static async applyThresholdChange(
    changes: any,
    db: any
  ): Promise<void> {
    const { kpiId, warningThreshold, criticalThreshold } = changes;

    await db.kPIDefinition.update({
      where: { id: kpiId },
      data: {
        warningThreshold,
        criticalThreshold,
      },
    });
  }
}
