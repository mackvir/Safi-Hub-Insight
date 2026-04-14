import React, { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, Home, Info, CheckCircle2, Factory } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogTrigger 
} from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

const lineSchema = z.object({
  name: z.string().min(2, "Le nom est trop court"),
  code: z.string().min(2, "Le code est trop court").max(10, "Code trop long"),
  description: z.string().optional(),
});

export default function LineManagement() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const utils = trpc.useUtils();
  const { data: lines, isLoading } = trpc.line.list.useQuery();

  const createMutation = trpc.line.create.useMutation({
    onSuccess: () => {
      toast.success("Ligne de production ajoutée");
      setIsAddOpen(false);
      utils.line.list.invalidate();
    },
    onError: (err) => toast.error(err.message)
  });

  const deleteMutation = trpc.line.delete.useMutation({
    onSuccess: () => {
      toast.success("Ligne supprimée");
      utils.line.list.invalidate();
    }
  });

  const form = useForm<z.infer<typeof lineSchema>>({
    resolver: zodResolver(lineSchema),
    defaultValues: { name: '', code: '', description: '' }
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Factory className="w-5 h-5 text-ocp-green-primary" />
            Lignes de Production
          </h3>
          <p className="text-sm text-muted-foreground">Gérez les unités industrielles suivies par la plateforme</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-ocp-green-primary">
              <Plus className="w-4 h-4 mr-2" /> Nouvelle Ligne
            </Button>
          </DialogTrigger>
          <DialogContent className="border-none shadow-premium bg-card/95 backdrop-blur-xl">
            <DialogHeader>
              <DialogTitle>Ajouter une Unité</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(v => createMutation.mutate(v))} className="space-y-4">
                <FormField control={form.control} name="name" render={({field}) => (
                  <FormItem><FormLabel>Nom de l'unité</FormLabel><FormControl><Input placeholder="ex: Sulfurique 5" {...field}/></FormControl></FormItem>
                )}/>
                <FormField control={form.control} name="code" render={({field}) => (
                  <FormItem><FormLabel>Code (ID)</FormLabel><FormControl><Input placeholder="ex: PS5" {...field}/></FormControl></FormItem>
                )}/>
                <FormField control={form.control} name="description" render={({field}) => (
                  <FormItem><FormLabel>Description</FormLabel><FormControl><Input placeholder="Optionnel" {...field}/></FormControl></FormItem>
                )}/>
                <DialogFooter><Button type="submit">Enregistrer</Button></DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3">
        {isLoading ? [1,2].map(i => <div key={i} className="h-16 bg-muted animate-pulse rounded-lg"/>) : 
         lines?.map(line => (
           <Card key={line.id} className="bg-background/40 border-ocp-green-primary/10 hover:border-ocp-green-primary/30 transition-all">
             <CardContent className="p-4 flex items-center gap-4">
               <div className="bg-ocp-green-primary/10 p-2 rounded-lg text-ocp-green-primary">
                 <Factory className="w-5 h-5" />
               </div>
               <div className="flex-1">
                 <h4 className="font-bold text-sm tracking-tight">{line.name}</h4>
                 <p className="text-[10px] text-muted-foreground font-mono uppercase">{line.code}</p>
               </div>
               <div className="flex items-center gap-2">
                 <Badge className="bg-green-500/10 text-green-500 border-green-500/20">ACTIF</Badge>
                 <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteMutation.mutate({id: line.id})}>
                   <Trash2 className="w-4 h-4" />
                 </Button>
               </div>
             </CardContent>
           </Card>
         ))
        }
      </div>
      
      <div className="flex items-start gap-2 p-3 bg-ocp-green-primary/5 rounded-lg border border-ocp-green-primary/10 text-[10px] text-muted-foreground">
        <Info className="w-4 h-4 text-ocp-green-primary shrink-0" />
        <p>
          <strong>Note :</strong> Les codes de ligne sont utilisés pour identifier les données dans les imports Excel et les calculs de KPI. 
          Assurez-vous que les codes correspondent à ceux présents dans vos fichiers sources.
        </p>
      </div>
    </div>
  );
}
