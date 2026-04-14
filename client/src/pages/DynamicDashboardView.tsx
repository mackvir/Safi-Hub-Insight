import React, { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { MetricCard } from '@/components/MetricCard';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { CalendarIcon, RefreshCcw, Layout, Info } from 'lucide-react';
import { format } from 'date-fns';
import DashboardLayout from '@/components/DashboardLayout';
import { useRoute } from 'wouter';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart as RePieChart,
  Pie
} from 'recharts';

export default function DynamicDashboardView() {
  const [, params] = useRoute('/dashboard/:slug');
  const slug = params?.slug;

  const { data: lines, isLoading: linesLoading } = trpc.line.list.useQuery();
  const [line, setLine] = useState<string>('');
  const [date, setDate] = useState<Date>(new Date());

  // Set default line when data is loaded
  React.useEffect(() => {
    if (lines && lines.length > 0 && !line) {
      setLine(lines[0].code);
    }
  }, [lines, line]);

  const { data: pages } = trpc.page.list.useQuery();
  const currentPage = pages?.find(p => p.slug === slug);

  const { data: kpis, isLoading: kpisLoading } = trpc.kpi.listKPIs.useQuery();
  
  // Filter KPIs for this page and selected line
  const pageKpis = kpis?.filter(kpi => {
    // 1. Filter by page
    if (kpi.pageId !== currentPage?.id) return false;
    
    // 2. Filter by target lines
    if (kpi.targetLines) {
      try {
        const targets = JSON.parse(kpi.targetLines) as string[];
        if (targets.length > 0 && !targets.includes(line)) return false;
      } catch (e) {
        console.error("Failed to parse targetLines for KPI", kpi.id);
      }
    }
    
    return true;
  });

  const yesterday = new Date(date);
  yesterday.setDate(yesterday.getDate() - 1);

  if (!currentPage && !kpisLoading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-card rounded-2xl border border-dashed border-ocp-green-primary/20">
          <Info className="w-12 h-12 text-muted-foreground mb-4" />
          <h2 className="text-xl font-bold">Page non trouvée</h2>
          <p className="text-muted-foreground mt-2">Cette page n'existe pas ou a été désactivée.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="bg-ocp-green-primary/10 p-2 rounded-xl text-ocp-green-primary">
                <Layout className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-ocp-green-primary tracking-tight">Vue {currentPage?.title}</h1>
                <p className="text-sm text-muted-foreground">Console de pilotage spécialisée</p>
              </div>
            </div>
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
                <Button variant="outline" className="w-[180px] justify-start text-left font-normal border-ocp-green-primary/10 bg-background/50">
                  <CalendarIcon className="mr-2 h-4 w-4 text-ocp-green-primary" />
                  {format(date, "PPP")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 border-none shadow-premium" align="end">
                <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus />
              </PopoverContent>
            </Popover>

            <Button variant="ghost" size="icon" onClick={() => window.location.reload()} className="hover:text-ocp-green-primary">
              <RefreshCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {kpisLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-32 bg-muted animate-pulse rounded-xl" />)}
          </div>
        ) : pageKpis?.length === 0 ? (
          <div className="p-20 text-center bg-card/40 backdrop-blur-xl border border-ocp-green-primary/10 rounded-2xl border-dashed">
             <p className="text-muted-foreground italic text-lg">Aucun indicateur n'a été assigné à cette page pour le moment.</p>
             <p className="text-sm text-muted-foreground mt-2">Utilisez le module Administration pour configurer cette vue.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-start">
            {pageKpis?.map((kpi) => (
              <KPI_Visualization 
                key={kpi.id} 
                kpi={kpi} 
                line={line} 
                date={date} 
                yesterday={yesterday} 
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

function KPI_Visualization({ kpi, line, date, yesterday }: any) {
  // Determine comparison series
  const comparisonMode = kpi.comparisonMode || 'NONE';
  const comparisonIds = kpi.comparisonIds ? JSON.parse(kpi.comparisonIds) : [];
  
  const seriesToFetch = [{ kpiId: kpi.id, line }];
  if (comparisonMode === 'LINES') {
    comparisonIds.forEach((l: string) => seriesToFetch.push({ kpiId: kpi.id, line: l }));
  } else if (comparisonMode === 'METRICS') {
    comparisonIds.forEach((id: string) => seriesToFetch.push({ kpiId: parseInt(id), line }));
  }

  const { data: currentValues } = trpc.kpi.getKPIValues.useQuery({
    kpiId: kpi.id,
    startDate: date,
    endDate: date,
    line
  });

  const { data: multiHistory, isLoading: historyLoading } = trpc.kpi.getMultiKPIHistory.useQuery({
    series: seriesToFetch,
    days: 15
  }, {
    enabled: kpi.visualizationType === 'CHART'
  });

  const { data: previousValues } = trpc.kpi.getKPIValues.useQuery({
    kpiId: kpi.id,
    startDate: yesterday,
    endDate: yesterday,
    line
  });

  const currentValue = currentValues?.[0]?.value ?? 0;
  const previousValue = previousValues?.[0]?.value;

  // Transform multi-series data for Recharts
  const chartData = React.useMemo(() => {
    if (!multiHistory) return [];
    
    // Group by date
    const dateMap = new Map<string, any>();
    multiHistory.forEach((s: any, sIdx: number) => {
      const seriesKey = comparisonMode === 'LINES' ? s.line : (sIdx === 0 ? kpi.name : `KPI_${s.kpiId}`);
      s.data.forEach((p: any) => {
        const dateStr = p.date.toString();
        if (!dateMap.has(dateStr)) {
          dateMap.set(dateStr, { date: dateStr });
        }
        dateMap.get(dateStr)[seriesKey] = p.value;
      });
    });
    
    return Array.from(dateMap.values()).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [multiHistory, comparisonMode, kpi.name]);

  const COLORS = ['#87B42D', '#F47920', '#007A33', '#F4A300', '#2E2E2E', '#3b82f6', '#ef4444'];
  const seriesKeys = multiHistory?.map((s: any, i: number) => 
    comparisonMode === 'LINES' ? s.line : (i === 0 ? kpi.name : `KPI_${s.kpiId}`)
  ) || [];

  if (kpi.visualizationType === 'CHART') {
    return (
      <Card className="bg-background/40 backdrop-blur-xl border-ocp-green-primary/10 shadow-premium overflow-hidden group hover:border-ocp-green-primary/50 transition-all duration-300 col-span-1 md:col-span-2">
        <CardHeader className="pb-2">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-sm font-bold text-ocp-green-primary uppercase tracking-wider">
                {comparisonMode !== 'NONE' ? `${kpi.name} (Analyse Comparative)` : kpi.name}
              </CardTitle>
              <CardDescription className="text-[10px] line-clamp-1">
                {comparisonMode === 'LINES' ? `Comparaison: ${seriesKeys.join(' vs ')}` : kpi.description}
              </CardDescription>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-foreground">{currentValue.toLocaleString()}</span>
              <span className="ml-1 text-[10px] font-bold text-muted-foreground">{kpi.unit}</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="h-48 pt-0">
          {historyLoading ? (
            <div className="w-full h-full flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ocp-green-primary" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {kpi.chartType === 'BAR' ? (
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                  <XAxis dataKey="date" hide />
                  <YAxis hide domain={['auto', 'auto']} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff95', backdropFilter: 'blur(8px)', borderRadius: '8px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                    labelFormatter={(val) => format(new Date(val), "dd MMM")}
                    itemStyle={{ fontSize: '10px', fontWeight: 'bold' }}
                  />
                  {seriesKeys.map((key, i) => (
                    <Bar key={key} dataKey={key} name={key} fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} />
                  ))}
                </BarChart>
              ) : kpi.chartType === 'AREA' ? (
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                  <XAxis dataKey="date" hide />
                  <YAxis hide domain={['auto', 'auto']} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff95', backdropFilter: 'blur(8px)', borderRadius: '8px', border: 'none' }}
                    labelFormatter={(val) => format(new Date(val), "dd MMM")}
                    itemStyle={{ fontSize: '10px', fontWeight: 'bold' }}
                  />
                  {seriesKeys.map((key, i) => (
                    <Area key={key} type="monotone" dataKey={key} name={key} stroke={COLORS[i % COLORS.length]} strokeWidth={3} fillOpacity={0.2} fill={COLORS[i % COLORS.length]} />
                  ))}
                </AreaChart>
              ) : kpi.chartType === 'PIE' ? (
                <RePieChart>
                  <Pie
                    data={chartData}
                    dataKey={seriesKeys[0]}
                    nameKey="date"
                    cx="50%"
                    cy="50%"
                    outerRadius={60}
                  >
                    {chartData?.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                     contentStyle={{ backgroundColor: '#ffffff95', backdropFilter: 'blur(8px)', borderRadius: '8px', border: 'none' }}
                     labelFormatter={(val) => format(new Date(val), "dd MMM")}
                  />
                </RePieChart>
              ) : (
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                  <XAxis dataKey="date" hide />
                  <YAxis hide domain={['auto', 'auto']} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff95', backdropFilter: 'blur(8px)', borderRadius: '8px', border: 'none' }}
                    labelFormatter={(val) => format(new Date(val), "dd MMM")}
                    itemStyle={{ fontSize: '10px', fontWeight: 'bold' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                  {seriesKeys.map((key, i) => (
                    <Line 
                      key={key} 
                      type="monotone" 
                      dataKey={key} 
                      name={key} 
                      stroke={COLORS[i % COLORS.length]} 
                      strokeWidth={3} 
                      dot={{ r: 3, fill: COLORS[i % COLORS.length], strokeWidth: 0 }} 
                      activeDot={{ r: 5, strokeWidth: 0 }} 
                    />
                  ))}
                </LineChart>
              )}
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    );
  }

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
