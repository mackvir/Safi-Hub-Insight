/**
 * Notification Service
 * Responsabilités:
 * - Création de notifications in-app
 * - Envoi d'alertes (email, in-app)
 * - Gestion des seuils critiques
 */

export interface NotificationPayload {
  title: string;
  content: string;
  type:
    | 'PROPOSAL_PENDING'
    | 'PROPOSAL_APPROVED'
    | 'PROPOSAL_REJECTED'
    | 'ALERT_WARNING'
    | 'ALERT_CRITICAL'
    | 'IMPORT_COMPLETED'
    | 'IMPORT_FAILED';
  relatedId?: number;
  relatedType?: string;
}

export class NotificationService {
  /**
   * Crée une notification in-app
   */
  static async createNotification(
    userId: number,
    payload: NotificationPayload,
    db: any
  ): Promise<void> {
    await db.notification.create({
      data: {
        userId,
        title: payload.title,
        content: payload.content,
        type: payload.type,
        relatedId: payload.relatedId,
        relatedType: payload.relatedType,
      },
    });
  }

  /**
   * Notifie les admins d'une nouvelle proposal
   */
  static async notifyAdminsOfProposal(
    proposalId: number,
    proposalTitle: string,
    proposerId: number,
    db: any
  ): Promise<void> {
    // Récupère tous les admins
    const admins = await db.user.findMany({
      where: {
        role: { in: ['ADMIN', 'SUPER_ADMIN'] },
      },
    });

    for (const admin of admins) {
      if (admin.id !== proposerId) {
        await this.createNotification(
          admin.id,
          {
            title: 'New Proposal Pending',
            content: `A new proposal "${proposalTitle}" is waiting for your approval.`,
            type: 'PROPOSAL_PENDING',
            relatedId: proposalId,
            relatedType: 'Proposal',
          },
          db
        );
      }
    }
  }

  /**
   * Notifie le proposeur de l'approbation
   */
  static async notifyProposalApproved(
    proposalId: number,
    proposalTitle: string,
    proposerId: number,
    db: any
  ): Promise<void> {
    await this.createNotification(
      proposerId,
      {
        title: 'Proposal Approved',
        content: `Your proposal "${proposalTitle}" has been approved.`,
        type: 'PROPOSAL_APPROVED',
        relatedId: proposalId,
        relatedType: 'Proposal',
      },
      db
    );
  }

  /**
   * Notifie le proposeur du rejet
   */
  static async notifyProposalRejected(
    proposalId: number,
    proposalTitle: string,
    proposerId: number,
    reason: string,
    db: any
  ): Promise<void> {
    await this.createNotification(
      proposerId,
      {
        title: 'Proposal Rejected',
        content: `Your proposal "${proposalTitle}" has been rejected. Reason: ${reason}`,
        type: 'PROPOSAL_REJECTED',
        relatedId: proposalId,
        relatedType: 'Proposal',
      },
      db
    );
  }

  /**
   * Notifie les admins d'une alerte KPI
   */
  static async notifyKPIAlert(
    kpiName: string,
    line: string,
    value: number,
    threshold: number,
    level: 'WARNING' | 'CRITICAL',
    db: any
  ): Promise<void> {
    // Récupère tous les admins
    const admins = await db.user.findMany({
      where: {
        role: { in: ['ADMIN', 'SUPER_ADMIN'] },
      },
    });

    const notificationType =
      level === 'CRITICAL' ? 'ALERT_CRITICAL' : 'ALERT_WARNING';
    const title =
      level === 'CRITICAL'
        ? `🚨 CRITICAL ALERT: ${kpiName}`
        : `⚠️ WARNING: ${kpiName}`;
    const content = `${kpiName} on line ${line} has reached ${value} (threshold: ${threshold})`;

    for (const admin of admins) {
      await this.createNotification(
        admin.id,
        {
          title,
          content,
          type: notificationType as any,
        },
        db
      );
    }
  }

  /**
   * Notifie de la completion d'un import Excel
   */
  static async notifyImportCompleted(
    userId: number,
    fileName: string,
    recordsCount: number,
    db: any
  ): Promise<void> {
    await this.createNotification(
      userId,
      {
        title: 'Excel Import Completed',
        content: `Your Excel file "${fileName}" has been successfully imported with ${recordsCount} records.`,
        type: 'IMPORT_COMPLETED',
      },
      db
    );
  }

  /**
   * Notifie de l'échec d'un import Excel
   */
  static async notifyImportFailed(
    userId: number,
    fileName: string,
    error: string,
    db: any
  ): Promise<void> {
    await this.createNotification(
      userId,
      {
        title: 'Excel Import Failed',
        content: `Your Excel file "${fileName}" failed to import. Error: ${error}`,
        type: 'IMPORT_FAILED',
      },
      db
    );
  }

  /**
   * Marque une notification comme lue
   */
  static async markAsRead(notificationId: number, db: any): Promise<void> {
    await db.notification.update({
      where: { id: notificationId },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  /**
   * Récupère les notifications non lues d'un utilisateur
   */
  static async getUnreadNotifications(userId: number, db: any): Promise<any[]> {
    return db.notification.findMany({
      where: {
        userId,
        isRead: false,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Récupère toutes les notifications d'un utilisateur
   */
  static async getAllNotifications(
    userId: number,
    limit: number = 50,
    db: any
  ): Promise<any[]> {
    return db.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
