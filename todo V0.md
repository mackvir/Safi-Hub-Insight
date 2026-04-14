# Safi Hub Insight - TODO List

## Phase 1: Architecture & Database Schema
- [ ] Design and implement Drizzle schema (users, counters, kpis, proposals, audit_logs, equipment, alerts)
- [ ] Configure PostgreSQL database connection and migrations
- [ ] Implement role-based access control (RBAC) system
- [ ] Set up JWT authentication and session management

## Phase 2: Backend Core Infrastructure
- [ ] Create tRPC routers structure and API endpoints
- [ ] Implement authentication procedures (login, logout, user management)
- [ ] Build database query helpers in server/db.ts
- [ ] Set up error handling and validation middleware
- [ ] Create audit logging system for all data modifications

## Phase 3: KPI Engine & Data Management
- [ ] Implement dynamic KPI formula engine (MathJS-based)
- [ ] Create counter ingestion system for Excel data
- [ ] Build KPI calculation and materialization procedures
- [ ] Implement alert threshold system (3-level: green/orange/red)
- [ ] Create temporal aggregation logic (day, week, month, year)
- [ ] Build circular dependency detection for KPI formulas

## Phase 4: Excel Ingestion & Validation
- [ ] Implement Excel file upload handler (.xlsx)
- [ ] Create column mapping and auto-detection logic
- [ ] Build data validation rules (production >= 0, soufre > 0, etc.)
- [ ] Implement duplicate detection and date gap validation
- [ ] Create ingestion history and rollback capabilities

## Phase 5: Governance & Workflow System
- [ ] Build proposal submission system (ADF → Admin)
- [ ] Implement approval/rejection workflow
- [ ] Create 30-day impact simulation engine
- [ ] Build comprehensive audit trail for all changes
- [ ] Implement comment system for proposals
- [ ] Create change history visualization

## Phase 6: Equipment & Incident Management
- [ ] Create equipment registry and management
- [ ] Implement incident/downtime logging system
- [ ] Build impact calculation on production
- [ ] Create equipment maintenance history tracking

## Phase 7: Frontend Infrastructure & Authentication
- [ ] Set up React/Vite frontend with TypeScript
- [ ] Implement Tailwind CSS 4 + Shadcn UI theming with OCP colors
- [ ] Create authentication pages (login, logout)
- [ ] Build role-based route protection
- [ ] Implement user profile and settings pages
- [ ] Create responsive layout system (mobile + large screens)

## Phase 8: Dashboard & KPI Visualization
- [ ] Design and build operational dashboard (daily level)
- [ ] Create managerial dashboard (aggregated level)
- [ ] Build advanced analysis dashboard
- [ ] Implement real-time KPI cards with status indicators
- [ ] Create trend charts using Recharts
- [ ] Build period filters (day, week, month, quarter, year, cumulative)
- [ ] Implement line-based filters (PS3, PS4, multi-select)
- [ ] Add mobile-optimized and large-screen display modes

## Phase 9: Graphical Visualizations
- [ ] Create trend line charts (production over time)
- [ ] Build production histograms (PS3 vs PS4)
- [ ] Implement period comparison charts
- [ ] Create KPI performance heatmaps
- [ ] Build equipment downtime Gantt charts
- [ ] Implement real-time alert indicators

## Phase 10: Admin Panel & Configuration
- [ ] Build user management interface
- [ ] Create KPI formula editor with validation
- [ ] Implement threshold configuration UI
- [ ] Build refresh interval configuration
- [ ] Create system settings dashboard
- [ ] Implement configuration history and rollback

## Phase 11: Report Generation & Export
- [ ] Implement PDF export for dashboards
- [ ] Create Excel export functionality
- [ ] Build report templates (daily, weekly, monthly)
- [ ] Implement graph embedding in exports
- [ ] Create scheduled report generation system
- [ ] Build email delivery system for reports

## Phase 12: Automated Scheduling & Email
- [ ] Implement report scheduling engine
- [ ] Create email template system
- [ ] Build recipient management
- [ ] Implement email delivery with retry logic
- [ ] Create scheduling UI in admin panel
- [ ] Build email preview functionality

## Phase 13: LLM Integration & Anomaly Detection
- [ ] Integrate LLM for anomaly detection
- [ ] Build production deviation analysis
- [ ] Create KPI drift detection
- [ ] Implement natural language recommendations generation
- [ ] Build anomaly alert system
- [ ] Create contextual insights display in dashboard

## Phase 14: Notifications & Alerts System
- [ ] Implement in-app notification system
- [ ] Create alert notification triggers
- [ ] Build notification preferences UI
- [ ] Implement email notification for critical alerts
- [ ] Create notification history and archive
- [ ] Build notification dashboard widget

## Phase 15: Testing & Quality Assurance
- [ ] Write Vitest unit tests for KPI engine
- [ ] Create tests for data validation logic
- [ ] Implement tests for governance workflow
- [ ] Write integration tests for API endpoints
- [ ] Create frontend component tests
- [ ] Build end-to-end test scenarios

## Phase 16: Performance Optimization & Deployment
- [ ] Implement KPI caching strategy (< 300ms target)
- [ ] Optimize dashboard queries (< 1s target)
- [ ] Create database indexing strategy
- [ ] Implement query result materialization
- [ ] Build performance monitoring
- [ ] Prepare deployment configuration

## Design & Styling
- [ ] Define OCP color palette in Tailwind config
- [ ] Create typography system with Google Fonts
- [ ] Build component library with consistent spacing
- [ ] Implement shadow and border systems
- [ ] Create animation/transition guidelines
- [ ] Ensure WCAG accessibility compliance

## Documentation & Handover
- [ ] Create API documentation
- [ ] Write user guide for each role
- [ ] Document KPI formula syntax
- [ ] Create admin configuration guide
- [ ] Build troubleshooting guide
- [ ] Create deployment and maintenance runbook
