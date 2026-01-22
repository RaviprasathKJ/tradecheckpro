import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, TrendingUp, Activity, Shield, Target, Percent, BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { StrategySelector } from '@/components/comparison/StrategySelector';
import { SurvivabilityGauge } from '@/components/comparison/SurvivabilityGauge';
import { PerformanceTable } from '@/components/comparison/PerformanceTable';
import { EquityCurveChart } from '@/components/comparison/EquityCurveChart';
import { MetricCard } from '@/components/comparison/MetricCard';

// Placeholder data
const strategies = [
  { id: '1', name: 'Momentum Alpha', type: 'momentum' },
  { id: '2', name: 'Mean Reversion', type: 'mean-reversion' },
  { id: '3', name: 'Breakout Hunter', type: 'breakout' },
  { id: '4', name: 'Vol Harvester', type: 'volatility' },
];

const generateEquityData = (startValue: number, volatility: number) => {
  let value = startValue;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months.map((month) => {
    value += (Math.random() - 0.4) * volatility;
    return { date: month, value: Math.round(value) };
  });
};

const performanceMetrics = [
  { label: 'Total Return', strategyA: 42.8, strategyB: 38.2, unit: '%', higherIsBetter: true },
  { label: 'Annualized Return', strategyA: 28.5, strategyB: 31.2, unit: '%', higherIsBetter: true },
  { label: 'Sharpe Ratio', strategyA: 1.84, strategyB: 2.12, higherIsBetter: true },
  { label: 'Sortino Ratio', strategyA: 2.45, strategyB: 2.18, higherIsBetter: true },
  { label: 'Max Drawdown', strategyA: -12.3, strategyB: -8.7, unit: '%', higherIsBetter: false },
  { label: 'Win Rate', strategyA: 67, strategyB: 72, unit: '%', higherIsBetter: true },
  { label: 'Profit Factor', strategyA: 2.1, strategyB: 1.95, higherIsBetter: true },
  { label: 'Avg Trade Duration', strategyA: '4.2d', strategyB: '2.8d', higherIsBetter: false },
];

export default function Comparison() {
  const [selectedA, setSelectedA] = useState(strategies[0]);
  const [selectedB, setSelectedB] = useState(strategies[1]);

  const handleSwap = () => {
    const tempA = selectedA;
    setSelectedA(selectedB);
    setSelectedB(tempA);
  };

  const equityDataA = generateEquityData(100, 15);
  const equityDataB = generateEquityData(100, 12);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link to="/">
                <Button variant="ghost" size="icon" className="rounded-full">
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </Link>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <span className="text-primary-foreground font-bold text-sm">TC</span>
                </div>
                <div>
                  <span className="font-semibold text-foreground">TradeCheck</span>
                  <span className="text-muted-foreground ml-2 text-sm">Strategy Comparison</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Strategy Selector */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <StrategySelector
            strategies={strategies}
            selectedA={selectedA}
            selectedB={selectedB}
            onSelectA={setSelectedA}
            onSelectB={setSelectedB}
            onSwap={handleSwap}
          />
        </motion.div>

        {/* Quick Metrics Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <MetricCard
            icon={TrendingUp}
            label="Total Return"
            valueA="+42.8%"
            valueB="+38.2%"
            delay={0}
          />
          <MetricCard
            icon={Target}
            label="Sharpe Ratio"
            valueA="1.84"
            valueB="2.12"
            delay={0.1}
          />
          <MetricCard
            icon={Activity}
            label="Max Drawdown"
            valueA="-12.3%"
            valueB="-8.7%"
            delay={0.2}
          />
          <MetricCard
            icon={Percent}
            label="Win Rate"
            valueA="67%"
            valueB="72%"
            delay={0.3}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column - Survivability Gauges */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-card rounded-xl border border-border p-6"
          >
            <h3 className="text-sm font-semibold text-foreground mb-6 flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              Survivability Scores
            </h3>
            <div className="flex flex-col items-center gap-8">
              <SurvivabilityGauge
                score={87}
                label={selectedA.name}
                color="primary"
              />
              <div className="w-full h-px bg-border" />
              <SurvivabilityGauge
                score={79}
                label={selectedB.name}
                color="success"
              />
            </div>
          </motion.div>

          {/* Right Column - Charts & Table */}
          <div className="lg:col-span-2 space-y-6">
            {/* Equity Curves */}
            <EquityCurveChart
              dataA={equityDataA}
              dataB={equityDataB}
              strategyAName={selectedA.name}
              strategyBName={selectedB.name}
            />

            {/* Performance Table */}
            <PerformanceTable
              metrics={performanceMetrics}
              strategyAName={selectedA.name}
              strategyBName={selectedB.name}
            />
          </div>
        </div>

        {/* Summary Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-8 bg-gradient-to-r from-primary/10 via-card to-success/10 border border-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <BarChart3 className="w-5 h-5 text-primary" />
              <div>
                <p className="font-semibold text-foreground">Comparison Summary</p>
                <p className="text-sm text-muted-foreground">
                  {selectedA.name} shows higher returns while {selectedB.name} has better risk-adjusted metrics
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Recommendation</p>
                <p className="font-mono font-bold text-success">Both Viable</p>
              </div>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
