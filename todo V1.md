# Safi Hub Insight — TODO

## Phase 1 : Initialisation et Configuration

- [ ] Créer le schéma Prisma complet (Users, Counters, KPIs, Proposals, AuditLogs, ExcelImports)
- [ ] Configurer les rôles RBAC (ADF, Admin, Super-Admin)
- [ ] Mettre en place les variables d'environnement et secrets
- [ ] Installer les dépendances (MathJS, xlsx, recharts, etc.)

## Phase 2 : Modèle de Données

- [ ] Implémenter la table `users` avec rôles RBAC
- [ ] Implémenter la table `counters` (données atomiques immutables)
- [ ] Implémenter la table `kpis` (formules dynamiques)
- [ ] Implémenter la table `proposals` (gouvernance ADF→Admin)
- [ ] Implémenter la table `auditLogs` (traçabilité complète)
- [ ] Implémenter la table `excelImports` (historique des imports S3)
- [ ] Implémenter la table `kpiAlerts` (seuils critiques et alertes)
- [ ] Implémenter la table `materializedKpis` (cache de performance)

## Phase 3 : Backend — API REST et Moteur KPI

- [ ] Créer le moteur KPI (MathJS) avec validation de formules
- [ ] Implémenter l'API d'ingestion Excel (validation, parsing, détection de gaps)
- [ ] Créer l'API de gouvernance (soumission ADF, approbation Admin)
- [ ] Implémenter l'API d'audit logs (traçabilité des modifications)
- [ ] Créer l'API de gestion des KPI (CRUD avec versioning)
- [ ] Implémenter l'API d'alertes et notifications
- [ ] Créer l'API d'export (CSV, Excel)
- [ ] Implémenter le stockage S3 (upload, historique, re-traitement)
- [ ] Créer les procédures tRPC pour tous les endpoints
- [ ] Implémenter les tests vitest pour le backend

## Phase 4 : Frontend — Interface Utilisateur

- [ ] Configurer le thème sombre (bleu marine #003366 / orange #FF6B35)
- [ ] Créer la structure de navigation (sidebar, header)
- [ ] Implémenter l'authentification RBAC (login, logout, gestion des rôles)
- [ ] Créer le dashboard opérationnel (KPI cards, tendances)
- [ ] Implémenter les graphiques Recharts (courbes, histogrammes, comparaisons)
- [ ] Créer la page d'import Excel (drag-drop, validation visuelle)
- [ ] Implémenter le workflow de gouvernance (soumission, approbation)
- [ ] Créer la page de gestion des KPI (création, modification, désactivation)
- [ ] Implémenter les filtres (ligne PS3/PS4, période)
- [ ] Créer la page d'alertes et notifications
- [ ] Implémenter l'export (CSV, Excel, PDF)
- [ ] Ajouter la responsivité mobile et écran géant

## Phase 5 : Intégration et Tests

- [ ] Tester le flux complet d'authentification RBAC
- [ ] Tester l'ingestion Excel (validation, gaps, doublons)
- [ ] Tester le moteur KPI (formules, dépendances circulaires)
- [ ] Tester le workflow de gouvernance (soumission, approbation, audit)
- [ ] Tester les notifications (email, in-app)
- [ ] Tester l'export (CSV, Excel, PDF)
- [ ] Tester la performance (KPI < 300ms, dashboard < 1s)
- [ ] Tester la responsivité (mobile, tablette, écran géant)
- [ ] Vérifier la sécurité (JWT, RBAC, audit logs)

## Phase 6 : Livraison

- [ ] Créer le checkpoint final
- [ ] Générer la documentation
- [ ] Préparer les instructions de déploiement
