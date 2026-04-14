import React, { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Info,
  Activity,
  CheckCircle2,
  XCircle,
  Database,
  ArrowRight,
  Layout,
  LineChart,
  BarChart,
  AreaChart,
  PieChart,
  Factory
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
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from '@/components/ui/form';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';

const kpiSchema = z.object({
  name: z.string().min(2, "Le nom est trop court"),
  description: z.string().optional(),
  unit: z.string().min(1, "L'unité est requise"),
  formula: z.string().min(1, "La formule est requise"),
  pageId: z.string().optional().transform(v => v ? parseInt(v) : undefined),
  visualizationType: z.enum(['CARD', 'CHART', 'MODAL']).default('CARD'),
  chartType: z.enum(['LINE', 'BAR', 'AREA', 'PIE']).optional(),
  inputMappings: z.array(z.object({
    alias: z.string().min(1, "L'alias est requis"),
    source: z.string().min(1, "La source est requise")
  })).optional(),
  targetLines: z.array(z.string()).min(1, "Sélectionnez au moins une ligne"),
  comparisonMode: z.enum(['NONE', 'LINES', 'METRICS']).default('NONE'),
  comparisonIds: z.array(z.string()).optional(),
});

export default function KPIManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const utils = trpc.useUtils();

  const { data: kpis, isLoading } = trpc.kpi.listKPIs.useQuery();
  const { data: counterNames } = trpc.kpi.listCounterNames.useQuery();
  const { data: pages } = trpc.page.list.useQuery();
  const { data: lines } = trpc.line.list.useQuery();
  
  const createMutation = trpc.kpi.createKPI.useMutation({
    onSuccess: () => {
      toast.success("Indicateur créé avec succès");
      setIsCreateOpen(false);
      utils.kpi.listKPIs.invalidate();
    },
    onError: (err) => {
      toast.error(`Erreur: ${err.message}`);
    }
  });

  const filteredKpis = kpis?.filter(kpi => 
    kpi.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    kpi.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const form = useForm<z.infer<typeof kpiSchema>>({
    resolver: zodResolver(kpiSchema),
    defaultValues: {
      name: '',
      description: '',
      unit: '',
      formula: '',
      inputMappings: [],
      targetLines: [],
      comparisonMode: 'NONE',
      comparisonIds: []
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "inputMappings"
  });

  function onSubmit(values: z.infer<typeof kpiSchema>) {
    createMutation.mutate(values as any);
  }

  return (
    <Card className="bg-background/40 backdrop-blur-xl border-ocp-green-primary/10 shadow-premium">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <Activity className="w-5 h-5 text-ocp-green-primary" />
            Gestion des KPI
          </CardTitle>
          <CardDescription>Configurez les formules et seuils des indicateurs de production</CardDescription>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="bg-ocp-green-primary hover:bg-ocp-green-secondary shadow-lg transition-all hover:scale-105">
              <Plus className="w-4 h-4 mr-2" />
              Nouveau KPI
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] border-none shadow-premium bg-card/95 backdrop-blur-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Créer un Indicateur</DialogTitle>
              <DialogDescription>Définissez un nouveau KPI et ses variables d'entrée</DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nom de l'indicateur</FormLabel>
                        <FormControl>
                          <Input placeholder="ex: TRG_Safi" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="unit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Unité</FormLabel>
                        <FormControl>
                          <Input placeholder="ex: %" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-3 p-4 bg-muted/30 rounded-xl border border-dashed border-ocp-green-primary/20">
                  <div className="flex items-center justify-between">
                    <FormLabel className="text-ocp-green-primary font-bold flex items-center gap-2">
                      <Database className="w-4 h-4" />
                      Variables d'Entrée
                    </FormLabel>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm" 
                      onClick={() => append({ alias: `input${fields.length + 1}`, source: '' })}
                      className="h-7 text-[11px]"
                    >
                      <Plus className="w-3 h-3 mr-1" /> Ajouter une variable
                    </Button>
                  </div>
                  
                  {fields.map((field, index) => (
                    <div key={field.id} className="flex gap-2 items-end group">
                      <FormField
                        control={form.control}
                        name={`inputMappings.${index}.alias`}
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormControl>
                              <Input placeholder="Alias (ex: input1)" {...field} className="h-9 text-xs" />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <ArrowRight className="w-4 h-4 mb-2.5 text-muted-foreground" />
                      <FormField
                        control={form.control}
                        name={`inputMappings.${index}.source`}
                        render={({ field }) => (
                          <FormItem className="flex-[2]">
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="h-9 text-xs">
                                  <SelectValue placeholder="Source (Compteur)" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {counterNames?.map(name => (
                                  <SelectItem key={name} value={name}>{name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )}
                      />
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => remove(index)}
                        className="h-9 w-9 text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}

                  {fields.length === 0 && (
                    <p className="text-[10px] text-muted-foreground italic text-center py-2">
                      Aucune variable définie. Utilisez les noms de compteurs directs dans la formule.
                    </p>
                  )}
                </div>
                
                <div className="space-y-3 p-4 bg-muted/20 rounded-xl border border-ocp-green-primary/5">
                  <FormField
                    control={form.control}
                    name="targetLines"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                          <Factory className="w-3 h-3" />
                          Lignes de Production Cibles
                        </FormLabel>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {lines?.map(l => (
                             <button
                               key={l.code}
                               type="button"
                               onClick={() => {
                                 const current = field.value || [];
                                 if (current.includes(l.code)) {
                                   field.onChange(current.filter(c => c !== l.code));
                                 } else {
                                   field.onChange([...current, l.code]);
                                 }
                               }}
                               className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all ${
                                 field.value?.includes(l.code)
                                   ? 'bg-ocp-green-primary text-white border-ocp-green-primary shadow-sm'
                                   : 'bg-background text-muted-foreground border-muted-foreground/20 hover:border-ocp-green-primary/50'
                               }`}
                             >
                               {l.code}
                             </button>
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="pageId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Page au Dashboard</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value?.toString()}>
                          <FormControl>
                            <SelectTrigger className="h-9">
                              <SelectValue placeholder="Aucune" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                             <SelectItem value="0">Aucune (Défaut)</SelectItem>
                             {pages?.map(page => (
                               <SelectItem key={page.id} value={page.id.toString()}>{page.title}</SelectItem>
                             ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="visualizationType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Mode d'affichage</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-9">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="CARD">Carte simple</SelectItem>
                            <SelectItem value="CHART">Graphique</SelectItem>
                            <SelectItem value="MODAL">Modal détaillé</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                </div>

                {form.watch('visualizationType') === 'CHART' && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                    <div className="p-3 bg-ocp-green-primary/5 rounded-lg border border-ocp-green-primary/10 flex items-center justify-around">
                      <FormField
                        control={form.control}
                        name="chartType"
                        render={({ field }) => (
                          <FormItem className="space-y-0 w-full">
                            <FormControl>
                              <div className="flex justify-around w-full">
                                {[
                                  { val: 'LINE', icon: LineChart, label: 'Ligne' },
                                  { val: 'BAR', icon: BarChart, label: 'Barre' },
                                  { val: 'AREA', icon: AreaChart, label: 'Aire' },
                                  { val: 'PIE', icon: PieChart, label: 'Camembert' }
                                ].map((item) => (
                                  <button
                                    key={item.val}
                                    type="button"
                                    onClick={() => field.onChange(item.val)}
                                    className={`flex flex-col items-center gap-1.5 p-2 rounded-md transition-all ${
                                      field.value === item.val 
                                        ? 'bg-ocp-green-primary text-white shadow-md' 
                                        : 'text-muted-foreground hover:bg-muted'
                                    }`}
                                  >
                                    <item.icon className="w-4 h-4" />
                                    <span className="text-[9px] uppercase font-bold tracking-tight">{item.label}</span>
                                  </button>
                                ))}
                              </div>
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="p-4 bg-muted/20 rounded-xl border border-ocp-green-primary/5 space-y-4">
                      <FormField
                        control={form.control}
                        name="comparisonMode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Configuration Multi-Séries</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="h-9 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="NONE" className="text-xs">Série unique (Standard)</SelectItem>
                                <SelectItem value="LINES" className="text-xs">Comparer entre lignes (ex: PS3 vs PS4)</SelectItem>
                                <SelectItem value="METRICS" className="text-xs">Combiner plusieurs indicateurs</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )}
                      />

                      {form.watch('comparisonMode') === 'LINES' && (
                        <FormField
                          control={form.control}
                          name="comparisonIds"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-[10px] text-muted-foreground italic">Sélectionnez les autres lignes à afficher</FormLabel>
                              <div className="flex flex-wrap gap-2">
                                {lines?.filter(l => !form.watch('targetLines')?.includes(l.code)).map(l => (
                                   <button
                                     key={l.code}
                                     type="button"
                                     onClick={() => {
                                       const current = field.value || [];
                                       if (current.includes(l.code)) {
                                         field.onChange(current.filter(c => c !== l.code));
                                       } else {
                                         field.onChange([...current, l.code]);
                                       }
                                     }}
                                     className={`px-3 py-1 rounded-full text-[10px] border transition-all ${
                                       field.value?.includes(l.code)
                                         ? 'bg-ocp-orange-primary text-white border-ocp-orange-primary'
                                         : 'bg-background text-muted-foreground border-muted-foreground/20'
                                     }`}
                                   >
                                     {l.code}
                                   </button>
                                ))}
                              </div>
                            </FormItem>
                          )}
                        />
                      )}

                      {form.watch('comparisonMode') === 'METRICS' && (
                        <FormField
                          control={form.control}
                          name="comparisonIds"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-[10px] text-muted-foreground italic">Sélectionnez les autres KPI à combiner</FormLabel>
                              <div className="flex flex-wrap gap-2">
                                {kpis?.filter(k => k.name !== form.watch('name')).map(k => (
                                   <button
                                     key={k.id}
                                     type="button"
                                     onClick={() => {
                                       const current = field.value || [];
                                       const idStr = k.id.toString();
                                       if (current.includes(idStr)) {
                                         field.onChange(current.filter(c => c !== idStr));
                                       } else {
                                         field.onChange([...current, idStr]);
                                       }
                                     }}
                                     className={`px-3 py-1 rounded-full text-[10px] border transition-all ${
                                       field.value?.includes(k.id.toString())
                                         ? 'bg-indigo-500 text-white border-indigo-500'
                                         : 'bg-background text-muted-foreground border-muted-foreground/20'
                                     }`}
                                   >
                                     {k.name}
                                   </button>
                                ))}
                              </div>
                            </FormItem>
                          )}
                        />
                      )}
                    </div>
                  </div>
                )}

                <FormField
                  control={form.control}
                  name="formula"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex justify-between items-center">
                        Formule de Calcul
                        <span className="text-[10px] text-muted-foreground font-normal">Ex: input1 / input2 * 100</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="ex: a / b * 100" {...field} className="font-mono text-ocp-orange-primary" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                   <FormField
                    control={form.control}
                    name="warningThreshold"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Seuil Alerte</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="criticalThreshold"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Seuil Critique</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Input placeholder="Objectif de l'indicateur..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter className="pt-4">
                  <Button type="submit" disabled={createMutation.isPending} className="w-full bg-ocp-green-primary">
                    {createMutation.isPending ? "Création..." : "Enregistrer l'indicateur"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Rechercher un KPI..." 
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
                <TableHead>Indicateur</TableHead>
                <TableHead>Formule</TableHead>
                <TableHead>Unité</TableHead>
                <TableHead>Seuils (W/C)</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [1, 2, 3].map(i => (
                  <TableRow key={i}>
                    <TableCell colSpan={6} className="h-12 animate-pulse bg-muted/20" />
                  </TableRow>
                ))
              ) : filteredKpis?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">
                    Aucun indicateur trouvé
                  </TableCell>
                </TableRow>
              ) : filteredKpis?.map((kpi) => (
                <TableRow key={kpi.id} className="hover:bg-ocp-green-primary/5 transition-colors">
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span>{kpi.name}</span>
                      <span className="text-[10px] text-muted-foreground truncate max-w-[200px]">{kpi.description}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <code className="text-[11px] bg-muted px-1.5 py-0.5 rounded font-mono text-ocp-orange-primary">{kpi.formula}</code>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal text-ocp-green-primary border-ocp-green-primary/20 bg-ocp-green-primary/5">
                      {kpi.unit}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                       <span className="text-[11px] text-yellow-600 font-semibold">{kpi.warningThreshold ?? '-'}</span>
                       <span className="text-[11px] text-red-600 font-semibold">{kpi.criticalThreshold ?? '-'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20 flex w-fit items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Actif
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="hover:text-ocp-green-primary">
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="hover:text-destructive text-muted-foreground">
                      <Trash2 className="w-4 h-4" />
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
