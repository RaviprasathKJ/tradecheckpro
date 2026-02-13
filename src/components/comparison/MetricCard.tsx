import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  icon: LucideIcon;
  label: string;
  valueA: string;
  valueB: string;
}

export function MetricCard({ icon: Icon, label, valueA, valueB }: MetricCardProps) {
  return (
    <div className="rounded border border-border p-4 bg-card">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground font-medium">{label}</span>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center">
          <div className="w-2.5 h-2.5 rounded-full bg-foreground mx-auto mb-2" />
          <p className="text-xl font-semibold font-mono text-foreground">{valueA}</p>
        </div>
        <div className="text-center">
          <div className="w-2.5 h-2.5 rounded-full bg-muted-foreground mx-auto mb-2" />
          <p className="text-xl font-semibold font-mono text-muted-foreground">{valueB}</p>
        </div>
      </div>
    </div>
  );
}
