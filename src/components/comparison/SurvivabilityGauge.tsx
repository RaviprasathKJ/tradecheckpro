import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface SurvivabilityGaugeProps {
  score: number;
  label: string;
  color: 'primary' | 'success';
}

export function SurvivabilityGauge({ score, label, color }: SurvivabilityGaugeProps) {
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const colorClasses = {
    primary: {
      stroke: 'stroke-primary',
      text: 'text-primary',
      glow: 'drop-shadow-[0_0_15px_hsl(var(--primary)/0.5)]',
    },
    success: {
      stroke: 'stroke-success',
      text: 'text-success',
      glow: 'drop-shadow-[0_0_15px_hsl(var(--success)/0.5)]',
    },
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Poor';
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, type: 'spring' }}
      className="flex flex-col items-center"
    >
      <div className="relative w-32 h-32">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          {/* Background circle */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="hsl(var(--border))"
            strokeWidth="8"
          />
          {/* Progress circle */}
          <motion.circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            className={cn(colorClasses[color].stroke, colorClasses[color].glow)}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.5, ease: 'easeOut', delay: 0.2 }}
            style={{
              strokeDasharray: circumference,
            }}
          />
        </svg>
        {/* Score text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className={cn('text-3xl font-bold font-mono', colorClasses[color].text)}
          >
            {score}
          </motion.span>
          <span className="text-xs text-muted-foreground">/100</span>
        </div>
      </div>
      <div className="mt-3 text-center">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className={cn('text-xs font-medium', colorClasses[color].text)}>
          {getScoreLabel(score)}
        </p>
      </div>
    </motion.div>
  );
}
