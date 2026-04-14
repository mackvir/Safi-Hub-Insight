import React, { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileSpreadsheet, Plus, Trash2, Save, Info, CheckCircle2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { toast } from 'sonner';

export default function ImportConfig() {
  const [newHeader, setNewHeader] = useState('');
  const [newCounter, setNewCounter] = useState('');
  
  const utils = trpc.useUtils();
  const { data: mappings, isLoading } = trpc.mapping.list.useQuery();
  
  const upsertMutation = trpc.mapping.upsert.useMutation({
    onSuccess: () => {
      toast.success("Mapping mis à jour");
      setNewHeader('');
      setNewCounter('');
      utils.mapping.list.invalidate();
    }
  });

  const deleteMutation = trpc.mapping.delete.useMutation({
    onSuccess: () => {
      toast.success("Mapping supprimé");
      utils.mapping.list.invalidate();
    }
  });

  const handleAdd = () => {
    if (!newHeader || !newCounter) return;
    upsertMutation.mutate({ excelHeader: newHeader, counterName: newCounter });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-ocp-green-primary" />
            Configuration de l'Import Excel
          </h3>
          <p className="text-sm text-muted-foreground">Mappage des colonnes Excel vers les compteurs système</p>
        </div>
        <div className="flex gap-4 p-2 bg-ocp-green-primary/5 rounded-lg border border-ocp-green-primary/10 items-center px-4">
           <div className="flex items-center gap-2 text-[10px] font-bold text-ocp-green-primary">
              <CheckCircle2 className="w-3 h-3" />
              TEMPLATE ACTIF
           </div>
           <Button size="sm" variant="outline" className="h-7 text-[10px]">Télécharger Modèle</Button>
        </div>
      </div>

      <Card className="bg-background/40 border-ocp-green-primary/10 shadow-premium overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-ocp-green-primary/5">
              <TableRow>
                <TableHead className="w-1/3">Colonne Excel (EntêteExact)</TableHead>
                <TableHead className="w-1/3">Nom du Compteur (Système)</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right w-20">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow className="bg-muted/30">
                <TableCell>
                  <Input 
                    placeholder="ex: Production_PS3" 
                    value={newHeader} 
                    onChange={e => setNewHeader(e.target.value)}
                    className="h-8 text-xs font-mono"
                  />
                </TableCell>
                <TableCell>
                  <Input 
                    placeholder="ex: prod_ps3" 
                    value={newCounter} 
                    onChange={e => setNewCounter(e.target.value)}
                    className="h-8 text-xs font-mono"
                  />
                </TableCell>
                <TableCell colSpan={2} className="text-right">
                  <Button size="sm" onClick={handleAdd} disabled={upsertMutation.isPending} className="bg-ocp-green-primary h-8 px-4">
                    <Plus className="w-4 h-4 mr-1" /> Ajouter
                  </Button>
                </TableCell>
              </TableRow>
              
              {isLoading ? [1,2,3].map(i => <TableRow key={i}><TableCell colSpan={4} className="h-10 animate-pulse bg-muted/10"/></TableRow>) :
               mappings?.length === 0 ? (
                 <TableRow>
                   <TableCell colSpan={4} className="h-32 text-center text-muted-foreground italic">
                     Aucun mappage configuré. Ajoutez la première colonne de votre fichier Excel ci-dessus.
                   </TableCell>
                 </TableRow>
               ) :
               mappings?.map(mapping => (
                <TableRow key={mapping.id} className="hover:bg-ocp-green-primary/5 group transition-colors">
                  <TableCell className="font-mono text-xs font-bold">{mapping.excelHeader}</TableCell>
                  <TableCell className="font-mono text-xs text-ocp-orange-primary">{mapping.counterName}</TableCell>
                  <TableCell className="text-xs text-muted-foreground italic">{mapping.description || '-'}</TableCell>
                  <TableCell className="text-right">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => deleteMutation.mutate({id: mapping.id})}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
               ))
              }
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <div className="flex items-start gap-2 p-3 bg-blue-500/5 rounded-lg border border-blue-500/20 text-blue-500 text-[10px]">
        <Info className="w-4 h-4 shrink-0" />
        <p>
          <strong>Note Administrative :</strong> Définissez ici les correspondances pour votre fichier Excel. Le système ignorera les colonnes non listées ici. 
          Assurez-vous que les noms des compteurs correspondent à ceux utilisés dans vos formules KPI.
        </p>
      </div>
    </div>
  );
}
