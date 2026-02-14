import { ChevronDown, ArrowLeftRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface Strategy {
  id: string;
  name: string;
  type: string;
}

interface StrategySelectorProps {
  strategies: Strategy[];
  selectedA: Strategy;
  selectedB: Strategy;
  onSelectA: (strategy: Strategy) => void;
  onSelectB: (strategy: Strategy) => void;
  onSwap: () => void;
}

export function StrategySelector({
  strategies,
  selectedA,
  selectedB,
  onSelectA,
  onSelectB,
  onSwap,
}: StrategySelectorProps) {
  return (
    <div className="flex items-center justify-center gap-4 p-5 rounded border border-border bg-card">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="min-w-[200px] justify-between gap-2 h-12 text-base">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-foreground" />
              <span className="font-medium">{selectedA.name}</span>
            </div>
            <ChevronDown className="w-5 h-5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[200px]">
          {strategies.map((strategy) => (
            <DropdownMenuItem
              key={strategy.id}
              onClick={() => onSelectA(strategy)}
              className={cn(
                'cursor-pointer text-base py-2.5',
                selectedA.id === strategy.id && 'bg-foreground text-background'
              )}
            >
              {strategy.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Button variant="outline" size="icon" onClick={onSwap} className="rounded h-12 w-12">
        <ArrowLeftRight className="w-5 h-5" />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="min-w-[200px] justify-between gap-2 h-12 text-base">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-muted-foreground" />
              <span className="font-medium">{selectedB.name}</span>
            </div>
            <ChevronDown className="w-5 h-5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[200px]">
          {strategies.map((strategy) => (
            <DropdownMenuItem
              key={strategy.id}
              onClick={() => onSelectB(strategy)}
              className={cn(
                'cursor-pointer text-base py-2.5',
                selectedB.id === strategy.id && 'bg-muted'
              )}
            >
              {strategy.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
