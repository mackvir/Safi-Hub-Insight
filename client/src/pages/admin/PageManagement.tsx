import React, { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Layout, Edit2, Trash2, GripVertical, CheckCircle2, XCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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

const pageSchema = z.object({
  title: z.string().min(2, "Le titre est trop court"),
  slug: z.string().min(2, "Le slug est trop court"),
  icon: z.string().optional(),
  order: z.string().transform(v => parseInt(v) || 0),
});

export default function PageManagement() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const utils = trpc.useUtils();
  const { data: pages, isLoading } = trpc.page.list.useQuery();

  const createMutation = trpc.page.create.useMutation({
    onSuccess: () => {
      toast.success("Page créée avec succès");
      setIsAddOpen(false);
      utils.page.list.invalidate();
    },
    onError: (err) => toast.error(err.message)
  });

  const deleteMutation = trpc.page.delete.useMutation({
    onSuccess: () => {
      toast.success("Page supprimée");
      utils.page.list.invalidate();
    }
  });

  const form = useForm<z.infer<typeof pageSchema>>({
    resolver: zodResolver(pageSchema),
    defaultValues: { title: '', slug: '', order: '0' }
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Layout className="w-5 h-5 text-ocp-green-primary" />
            Structure du Dashboard
          </h3>
          <p className="text-sm text-muted-foreground">Gérez les pages dynamiques et leur ordre d'apparition</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-ocp-green-primary">
              <Plus className="w-4 h-4 mr-2" /> Nouvelle Page
            </Button>
          </DialogTrigger>
          <DialogContent className="border-none shadow-premium bg-card/95 backdrop-blur-xl">
            <DialogHeader>
              <DialogTitle>Ajouter une Page</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(v => createMutation.mutate(v as any))} className="space-y-4">
                <FormField control={form.control} name="title" render={({field}) => (
                  <FormItem><FormLabel>Titre</FormLabel><FormControl><Input placeholder="ex: Process" {...field}/></FormControl></FormItem>
                )}/>
                <FormField control={form.control} name="slug" render={({field}) => (
                  <FormItem><FormLabel>Slug (URL)</FormLabel><FormControl><Input placeholder="ex: process" {...field}/></FormControl></FormItem>
                )}/>
                <FormField control={form.control} name="order" render={({field}) => (
                  <FormItem><FormLabel>Ordre d'affichage</FormLabel><FormControl><Input type="number" {...field}/></FormControl></FormItem>
                )}/>
                <DialogFooter><Button type="submit">Créer la page</Button></DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3">
        {isLoading ? [1,2].map(i => <div key={i} className="h-16 bg-muted animate-pulse rounded-lg"/>) : 
         pages?.map(page => (
           <Card key={page.id} className="bg-background/40 border-ocp-green-primary/10 hover:border-ocp-green-primary/30 transition-all">
             <CardContent className="p-4 flex items-center gap-4">
               <GripVertical className="w-5 h-5 text-muted-foreground cursor-grab" />
               <div className="bg-ocp-green-primary/10 p-2 rounded-lg text-ocp-green-primary">
                 <Layout className="w-5 h-5" />
               </div>
               <div className="flex-1">
                 <h4 className="font-bold text-sm tracking-tight">{page.title}</h4>
                 <p className="text-[10px] text-muted-foreground font-mono">/dashboard/{page.slug}</p>
               </div>
               <div className="flex items-center gap-2">
                 <Badge variant="outline" className="text-[10px] uppercase font-bold text-ocp-green-primary">Ordre: {page.order}</Badge>
                 {page.isActive ? <Badge className="bg-green-500/10 text-green-500 border-green-500/20">Actif</Badge> : <Badge variant="secondary">Inactif</Badge>}
                 <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteMutation.mutate({id: page.id})}>
                   <Trash2 className="w-4 h-4" />
                 </Button>
               </div>
             </CardContent>
           </Card>
         ))
        }
      </div>
    </div>
  );
}
