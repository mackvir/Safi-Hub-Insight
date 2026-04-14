import React, { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  Users, 
  Activity, 
  History, 
  Search, 
  Filter, 
  MoreVertical,
  Edit2,
  Trash2,
  ShieldCheck,
  UserCheck,
  AlertCircle,
  Layout,
  Database,
  Factory
} from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

// --- Sub-components (Tabs) ---
import KPIManagement from './admin/KPIManagement';
import UserManagement from './admin/UserManagement';
import AuditLogViewer from './admin/AuditLogViewer';
import PageManagement from './admin/PageManagement';
import ImportConfig from './admin/ImportConfig';
import LineManagement from './admin/LineManagement';

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('kpis');

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <motion.h1 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-3xl font-bold text-ocp-green-primary"
            >
              Administration Système
            </motion.h1>
            <p className="text-muted-foreground">Gestion des ressources, des accès et traçabilité OCP Safi</p>
          </div>
        </header>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-background/50 backdrop-blur-md border border-ocp-green-primary/10 p-1 rounded-xl flex flex-wrap h-auto">
            <TabsTrigger value="kpis" className="rounded-lg data-[state=active]:bg-ocp-green-primary data-[state=active]:text-white">
              <Activity className="w-4 h-4 mr-2" />
              Indicateurs KPI
            </TabsTrigger>
            <TabsTrigger value="pages" className="rounded-lg data-[state=active]:bg-ocp-green-primary data-[state=active]:text-white">
              <Layout className="w-4 h-4 mr-2" />
              Pages Dashboard
            </TabsTrigger>
            <TabsTrigger value="mappings" className="rounded-lg data-[state=active]:bg-ocp-green-primary data-[state=active]:text-white">
              <Database className="w-4 h-4 mr-2" />
              Mappings Excel
            </TabsTrigger>
            <TabsTrigger value="lines" className="rounded-lg data-[state=active]:bg-ocp-green-primary data-[state=active]:text-white">
              <Factory className="w-4 h-4 mr-2" />
              Unités de Prod.
            </TabsTrigger>
            <TabsTrigger value="users" className="rounded-lg data-[state=active]:bg-ocp-green-primary data-[state=active]:text-white">
              <Users className="w-4 h-4 mr-2" />
              Utilisateurs
            </TabsTrigger>
            <TabsTrigger value="audit" className="rounded-lg data-[state=active]:bg-ocp-green-primary data-[state=active]:text-white">
              <History className="w-4 h-4 mr-2" />
              Logs d'Audit
            </TabsTrigger>
          </TabsList>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="mt-6"
            >
              <TabsContent value="kpis" className="m-0">
                <KPIManagement />
              </TabsContent>
              <TabsContent value="pages" className="m-0">
                <PageManagement />
              </TabsContent>
              <TabsContent value="mappings" className="m-0">
                <ImportConfig />
              </TabsContent>
              <TabsContent value="lines" className="m-0">
                <LineManagement />
              </TabsContent>
              <TabsContent value="users" className="m-0">
                <UserManagement />
              </TabsContent>
              <TabsContent value="audit" className="m-0">
                <AuditLogViewer />
              </TabsContent>
            </motion.div>
          </AnimatePresence>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
