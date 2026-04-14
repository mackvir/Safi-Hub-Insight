import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowUpIcon, ArrowDownIcon, MinusIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MetricCardProps {
  title: string;
  value: number;
  unit: string;
  previousValue?: number;
  warningThreshold?: number;
  criticalThreshold?: number;
  description?: string;
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  unit,
  previousValue,
  warningThreshold,
  criticalThreshold,
  description,
  className,
}) => {
  const diff = previousValue !== undefined ? value - previousValue : 0;
  const trend = diff > 0 ? 'up' : diff < 0 ? 'down' : 'stable';

  // OCP Status logic
  let statusColor = 'text-ocp-green-primary';
  let bgColor = 'bg-ocp-green-primary/10';

  if (criticalThreshold !== undefined && value <= criticalThreshold) {
    statusColor = 'text-red-600';
    bgColor = 'bg-red-50';
  } else if (warningThreshold !== undefined && value <= warningThreshold) {
    statusColor = 'text-ocp-accent-gold';
    bgColor = 'bg-ocp-accent-gold/10';
  }

  return (
    <Card className={cn('overflow-hidden border-none shadow-premium', className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className={cn('p-1.5 rounded-full', bgColor)}>
          {trend === 'up' ? (
            <ArrowUpIcon className={cn('h-3.5 w-3.5', statusColor)} />
          ) : trend === 'down' ? (
            <ArrowDownIcon className={cn('h-3.5 w-3.5', statusColor)} />
          ) : (
            <MinusIcon className={cn('h-3.5 w-3.5', statusColor)} />
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline space-x-1">
          <div className="text-2xl font-bold tracking-tight">
            {value.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs font-semibold text-muted-foreground uppercase">
            {unit}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
          {description || (trend !== 'stable' 
            ? `${Math.abs(diff).toLocaleString()} ${unit} compared to last period`
            : 'Stable compared to last period')}
        </p>
        
        {/* Status Indicator Bar */}
        <div className="mt-3 h-1.5 w-full bg-secondary rounded-full overflow-hidden">
          <div 
            className={cn('h-full transition-all duration-500', 
              statusColor === 'text-ocp-green-primary' ? 'bg-ocp-green-primary' :
              statusColor === 'text-ocp-accent-gold' ? 'bg-ocp-accent-gold' : 'bg-red-600'
            )}
            style={{ width: `${Math.min(100, (value / (criticalThreshold || 100)) * 100)}%` }}
          />
        </div>
      </CardContent>
    </Card>
  );
};
