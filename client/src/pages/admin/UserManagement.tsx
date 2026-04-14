import React, { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { 
  Users, 
  Search, 
  ShieldCheck, 
  UserCheck, 
  ShieldAlert, 
  MoreVertical,
  Activity,
  History,
  Trash2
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
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

export default function UserManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const utils = trpc.useUtils();

  const { data: users, isLoading } = trpc.user.list.useQuery();
  
  const updateRoleMutation = trpc.user.updateRole.useMutation({
    onSuccess: (user) => {
      toast.success(`Rôle de ${user.name} mis à jour en ${user.role}`);
      utils.user.list.invalidate();
    },
    onError: (err) => {
      toast.error(`Erreur: ${err.message}`);
    }
  });

  const filteredUsers = users?.filter(user => 
    user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return <Badge className="bg-purple-500/10 text-purple-500 border-purple-500/20"><ShieldAlert className="w-3 h-3 mr-1" /> Super Admin</Badge>;
      case 'ADMIN':
        return <Badge className="bg-ocp-green-primary/10 text-ocp-green-primary border-ocp-green-primary/20"><ShieldCheck className="w-3 h-3 mr-1" /> Admin</Badge>;
      case 'ADF':
        return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20"><Activity className="w-3 h-3 mr-1" /> ADF</Badge>;
      default:
        return <Badge className="bg-gray-500/10 text-gray-500 border-gray-500/20"><UserCheck className="w-3 h-3 mr-1" /> Visiteur</Badge>;
    }
  };

  return (
    <Card className="bg-background/40 backdrop-blur-xl border-ocp-green-primary/10 shadow-premium">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <Users className="w-5 h-5 text-ocp-green-primary" />
              Gestion des Utilisateurs
            </CardTitle>
            <CardDescription>Gérez les droits d'accès et les rôles de la plateforme</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Rechercher par nom, email ou rôle..." 
              className="pl-10 bg-background/50 border-ocp-green-primary/10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-xl border border-ocp-green-primary/10 overflow-hidden">
          <Table>
            <TableHeader className="bg-ocp-green-primary/5">
              <TableRow>
                <TableHead>Utilisateur</TableHead>
                <TableHead>Rôle</TableHead>
                <TableHead>Dernière Connexion</TableHead>
                <TableHead>Activité</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [1, 2, 3].map(i => (
                  <TableRow key={i}>
                    <TableCell colSpan={5} className="h-12 animate-pulse bg-muted/20" />
                  </TableRow>
                ))
              ) : filteredUsers?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground italic">
                    Aucun utilisateur trouvé
                  </TableCell>
                </TableRow>
              ) : filteredUsers?.map((user) => (
                <TableRow key={user.id} className="hover:bg-ocp-green-primary/5 transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8 border border-ocp-green-primary/10">
                        <AvatarFallback className="text-[10px] font-bold">
                          {user.name?.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold">{user.name}</span>
                        <span className="text-[10px] text-muted-foreground">{user.email}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {getRoleBadge(user.role)}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] font-medium">
                        {user.lastSignedIn ? format(new Date(user.lastSignedIn), 'PPP', { locale: fr }) : 'Jamais'}
                      </span>
                      <span className="text-[9px] text-muted-foreground">
                        {user.lastSignedIn ? format(new Date(user.lastSignedIn), 'HH:mm') : ''}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                       <Badge variant="outline" className="text-[9px] h-5">
                         {user._count?.proposals || 0} Propos.
                       </Badge>
                       <Badge variant="outline" className="text-[9px] h-5">
                         {user._count?.excelImports || 0} Imports
                       </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="hover:bg-ocp-green-primary/10">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56 border-ocp-green-primary/10 shadow-premium">
                        <DropdownMenuLabel>Changer le rôle</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => updateRoleMutation.mutate({ userId: user.id, role: 'ADF' })}>
                          <Activity className="w-4 h-4 mr-2 text-blue-500" />
                          Promouvoir ADF
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => updateRoleMutation.mutate({ userId: user.id, role: 'ADMIN' })}>
                          <ShieldCheck className="w-4 h-4 mr-2 text-ocp-green-primary" />
                          Promouvoir Admin
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => updateRoleMutation.mutate({ userId: user.id, role: 'VIEWER' })}>
                          <UserCheck className="w-4 h-4 mr-2 text-gray-500" />
                          Rétrograder Visiteur
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive focus:text-destructive">
                          <Trash2 className="w-4 h-4 mr-2" />
                          Désactiver l'accès
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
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
