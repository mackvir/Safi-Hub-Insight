import React, { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { MetricCard } from '@/components/MetricCard';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { CalendarIcon, RefreshCcw } from 'lucide-react';
import { format } from 'date-fns';
import DashboardLayout from '@/components/DashboardLayout';

export default function OperationalDashboard() {
  const { data: lines, isLoading: linesLoading } = trpc.line.list.useQuery();
  const [line, setLine] = useState<string>('');
  const [date, setDate] = useState<Date>(new Date());

  // Set default line when data is loaded
  React.useEffect(() => {
    if (lines && lines.length > 0 && !line) {
      setLine(lines[0].code);
    }
  }, [lines, line]);

  const { data: kpis, isLoading: kpisLoading } = trpc.kpi.listKPIs.useQuery();
  
  // Get yesterday for trend calculation
  const yesterday = new Date(date);
  yesterday.setDate(yesterday.getDate() - 1);

  const activeLineName = lines?.find(l => l.code === line)?.name || line;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-ocp-green-primary">Tableau de Bord Opérationnel</h1>
            <p className="text-muted-foreground">Suivi temps réel de la production {activeLineName}</p>
          </div>

          <div className="flex items-center gap-3">
            <Tabs value={line} onValueChange={setLine} className="min-w-[120px]">
              <TabsList className="flex flex-wrap h-auto bg-background/50 border border-ocp-green-primary/5">
                {linesLoading ? [1,2].map(i => <div key={i} className="h-8 w-16 bg-muted animate-pulse rounded-md mx-1"/>) :
                 lines?.map(l => (
                  <TabsTrigger key={l.code} value={l.code} className="px-4 text-xs font-bold">{l.code}</TabsTrigger>
                 ))
                }
              </TabsList>
            </Tabs>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-[180px] justify-start text-left font-normal">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(date, "PPP")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => d && setDate(d)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <Button variant="ghost" size="icon" onClick={() => window.location.reload()}>
              <RefreshCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {kpisLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-muted animate-pulse rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis?.map((kpi) => (
              <KPIMetric key={kpi.id} kpi={kpi} line={line} date={date} yesterday={yesterday} />
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
             <div className="p-6 bg-card rounded-xl shadow-premium border-none min-h-[400px] flex items-center justify-center border-dashed border-2 text-muted-foreground">
                Graphique de tendance à venir (Recharts)
             </div>
          </div>
          <div className="space-y-4">
             <div className="p-6 bg-card rounded-xl shadow-premium border-none min-h-[400px]">
                <h3 className="font-semibold mb-4 text-ocp-green-primary uppercase text-xs tracking-wider">Alertes Récentes</h3>
                <div className="flex items-center justify-center h-full text-muted-foreground italic text-sm">
                   Aucune alerte critique pour {line}
                </div>
             </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function KPIMetric({ kpi, line, date, yesterday }: any) {
  const { data: currentValues } = trpc.kpi.getKPIValues.useQuery({
    kpiId: kpi.id,
    startDate: date,
    endDate: date,
    line
  });

  const { data: previousValues } = trpc.kpi.getKPIValues.useQuery({
    kpiId: kpi.id,
    startDate: yesterday,
    endDate: yesterday,
    line
  });

  const currentValue = currentValues?.[0]?.value ?? 0;
  const previousValue = previousValues?.[0]?.value;

  return (
    <MetricCard
      title={kpi.name}
      description={kpi.description}
      value={currentValue}
      unit={kpi.unit}
      previousValue={previousValue}
      warningThreshold={kpi.warningThreshold}
      criticalThreshold={kpi.criticalThreshold}
    />
  );
}
