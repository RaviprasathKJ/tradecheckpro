import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Repeat } from 'lucide-react';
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
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-center gap-4 p-4 bg-card rounded-xl border border-border"
    >
      {/* Strategy A Selector */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="min-w-[180px] justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-primary" />
              <span className="font-medium">{selectedA.name}</span>
            </div>
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[180px]">
          {strategies.map((strategy) => (
            <DropdownMenuItem
              key={strategy.id}
              onClick={() => onSelectA(strategy)}
              className={cn(
                'cursor-pointer',
                selectedA.id === strategy.id && 'bg-primary/10 text-primary'
              )}
            >
              {strategy.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Swap Button */}
      <motion.div whileHover={{ rotate: 180 }} transition={{ duration: 0.3 }}>
        <Button
          variant="ghost"
          size="icon"
          onClick={onSwap}
          className="rounded-full bg-secondary hover:bg-accent"
        >
          <Repeat className="w-4 h-4" />
        </Button>
      </motion.div>

      {/* Strategy B Selector */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="min-w-[180px] justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-success" />
              <span className="font-medium">{selectedB.name}</span>
            </div>
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[180px]">
          {strategies.map((strategy) => (
            <DropdownMenuItem
              key={strategy.id}
              onClick={() => onSelectB(strategy)}
              className={cn(
                'cursor-pointer',
                selectedB.id === strategy.id && 'bg-success/10 text-success'
              )}
            >
              {strategy.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </motion.div>
  );
}
