import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MetricCardProps {
  icon: LucideIcon;
  label: string;
  valueA: string;
  valueB: string;
  delay?: number;
}

export function MetricCard({ icon: Icon, label, valueA, valueB, delay = 0 }: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      className="bg-card rounded-xl border border-border p-4"
    >
      <div className="flex items-center gap-2 mb-3">
        <Icon className="w-4 h-4 text-muted-foreground" />
        <span className="text-xs text-muted-foreground font-medium">{label}</span>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center">
          <div className="w-2 h-2 rounded-full bg-primary mx-auto mb-1" />
          <p className="text-lg font-bold font-mono text-primary">{valueA}</p>
        </div>
        <div className="text-center">
          <div className="w-2 h-2 rounded-full bg-success mx-auto mb-1" />
          <p className="text-lg font-bold font-mono text-success">{valueB}</p>
        </div>
      </div>
    </motion.div>
  );
}
