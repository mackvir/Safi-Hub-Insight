import React, { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { 
  History, 
  Search, 
  Filter, 
  Eye, 
  Database, 
  User, 
  Clock,
  ArrowRight
} from 'lucide-react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function AuditLogViewer() {
  const [entityType, setEntityType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const { data, isLoading } = trpc.audit.listLogs.useQuery({
    entityType: entityType === 'all' ? undefined : entityType,
  });

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'CREATE':
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20">CREATE</Badge>;
      case 'UPDATE':
        return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20">UPDATE</Badge>;
      case 'DELETE':
        return <Badge className="bg-red-500/10 text-red-500 border-red-500/20">DELETE</Badge>;
      default:
        return <Badge variant="outline">{action}</Badge>;
    }
  };

  const filteredLogs = data?.logs?.filter(log => 
    log.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.entityType.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Card className="bg-background/40 backdrop-blur-xl border-ocp-green-primary/10 shadow-premium">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <History className="w-5 h-5 text-ocp-green-primary" />
              Traçabilité & Audit
            </CardTitle>
            <CardDescription>Historique complet des modifications effectuées sur le système</CardDescription>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end">
               <span className="text-xs text-muted-foreground">Total des événements</span>
               <span className="text-lg font-bold">{data?.totalCount || 0}</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col md:flex-row items-center gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Rechercher dans les logs (description, utilisateur...)" 
              className="pl-10 bg-background/50 border-ocp-green-primary/10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Select value={entityType} onValueChange={setEntityType}>
              <SelectTrigger className="w-[180px] bg-background/50 border-ocp-green-primary/10">
                <SelectValue placeholder="Type d'entité" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les entités</SelectItem>
                <SelectItem value="User">Utilisateurs</SelectItem>
                <SelectItem value="KPIDefinition">KPI Definitions</SelectItem>
                <SelectItem value="Counter">Counters</SelectItem>
                <SelectItem value="Proposal">Proposals</SelectItem>
                <SelectItem value="ExcelImport">Imports</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="rounded-xl border border-ocp-green-primary/10 overflow-hidden">
          <Table>
            <TableHeader className="bg-ocp-green-primary/5">
              <TableRow>
                <TableHead className="w-[180px]">Date & Heure</TableHead>
                <TableHead>Utilisateur</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entité</TableHead>
                <TableHead className="max-w-[300px]">Description</TableHead>
                <TableHead className="text-right">Détails</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [1, 2, 3, 4, 5].map(i => (
                  <TableRow key={i}>
                    <TableCell colSpan={6} className="h-12 animate-pulse bg-muted/20" />
                  </TableRow>
                ))
              ) : filteredLogs?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">
                    Aucun log d'audit trouvé
                  </TableCell>
                </TableRow>
              ) : filteredLogs?.map((log) => (
                <TableRow key={log.id} className="hover:bg-ocp-green-primary/5 transition-colors group">
                  <TableCell>
                    <div className="flex items-center gap-2 text-xs">
                      <Clock className="w-3 h-3 text-muted-foreground" />
                      <div className="flex flex-col">
                        <span className="font-semibold">{format(new Date(log.createdAt), 'dd MMM yyyy', { locale: fr })}</span>
                        <span className="text-muted-foreground">{format(new Date(log.createdAt), 'HH:mm:ss')}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <User className="w-3 h-3 text-ocp-green-primary" />
                      <span className="text-sm font-medium">{log.user.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {getActionBadge(log.action)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Database className="w-3 h-3 text-ocp-orange-primary" />
                      <span className="text-xs uppercase tracking-tight font-bold text-muted-foreground">{log.entityType}</span>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[300px]">
                    <span className="text-xs leading-relaxed">{log.description}</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" className="h-8 px-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Eye className="w-4 h-4 mr-1" />
                      Visionner
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
