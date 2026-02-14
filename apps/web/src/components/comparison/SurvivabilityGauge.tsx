import { cn } from '@/lib/utils';

interface SurvivabilityGaugeProps {
  score: number;
  label: string;
  variant: 'primary' | 'secondary';
}

export function SurvivabilityGauge({ score, label, variant }: SurvivabilityGaugeProps) {
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Poor';
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-32 h-32">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="hsl(var(--border))"
            strokeWidth="6"
          />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            stroke={variant === 'primary' ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))'}
            style={{
              strokeDasharray: circumference,
              strokeDashoffset,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn(
            'text-3xl font-semibold font-mono',
            variant === 'primary' ? 'text-foreground' : 'text-muted-foreground'
          )}>
            {score}
          </span>
          <span className="text-sm text-muted-foreground">/100</span>
        </div>
      </div>
      <div className="mt-3 text-center">
        <p className="text-base font-medium text-foreground">{label}</p>
        <p className={cn(
          'text-sm font-medium',
          variant === 'primary' ? 'text-foreground' : 'text-muted-foreground'
        )}>
          {getScoreLabel(score)}
        </p>
      </div>
    </div>
  );
}
