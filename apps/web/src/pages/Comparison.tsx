import { useState } from 'react';
import { ArrowLeft, TrendingUp, Activity, Shield, Target, Percent, BarChart2, BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { StrategySelector } from '@/components/comparison/StrategySelector';
import { SurvivabilityGauge } from '@/components/comparison/SurvivabilityGauge';
import { PerformanceTable } from '@/components/comparison/PerformanceTable';
import { EquityCurveChart } from '@/components/comparison/EquityCurveChart';
import { MetricCard } from '@/components/comparison/MetricCard';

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
      <header className="border-b border-border bg-card sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link to="/">
                <Button variant="ghost" size="icon" className="rounded h-10 w-10">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div className="w-9 h-9 bg-foreground rounded flex items-center justify-center">
                <BarChart2 className="w-5 h-5 text-background" />
              </div>
              <div>
                <span className="font-semibold text-foreground tracking-tight text-lg">TradeCheck</span>
                <span className="text-muted-foreground ml-2">Strategy Comparison</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-8">
        {/* Strategy Selector */}
        <div className="mb-8">
          <StrategySelector
            strategies={strategies}
            selectedA={selectedA}
            selectedB={selectedB}
            onSelectA={setSelectedA}
            onSelectB={setSelectedB}
            onSwap={handleSwap}
          />
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <MetricCard icon={TrendingUp} label="Total Return" valueA="+42.8%" valueB="+38.2%" />
          <MetricCard icon={Target} label="Sharpe Ratio" valueA="1.84" valueB="2.12" />
          <MetricCard icon={Activity} label="Max Drawdown" valueA="-12.3%" valueB="-8.7%" />
          <MetricCard icon={Percent} label="Win Rate" valueA="67%" valueB="72%" />
        </div>

        {/* Main Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Survivability */}
          <div className="rounded border border-border p-6 bg-card">
            <h3 className="text-sm font-medium text-muted-foreground mb-6 flex items-center gap-2 uppercase tracking-wide">
              <Shield className="w-4 h-4" />
              Survivability Scores
            </h3>
            <div className="flex flex-col items-center gap-8">
              <SurvivabilityGauge score={87} label={selectedA.name} variant="primary" />
              <div className="w-full h-px bg-border" />
              <SurvivabilityGauge score={79} label={selectedB.name} variant="secondary" />
            </div>
          </div>

          {/* Charts and Table */}
          <div className="lg:col-span-2 space-y-6">
            <EquityCurveChart
              dataA={equityDataA}
              dataB={equityDataB}
              strategyAName={selectedA.name}
              strategyBName={selectedB.name}
            />

            <PerformanceTable
              metrics={performanceMetrics}
              strategyAName={selectedA.name}
              strategyBName={selectedB.name}
            />
          </div>
        </div>

        {/* Summary */}
        <div className="mt-8 rounded border border-border p-6 bg-card">
          <div className="flex items-center justify-between flex-wrap gap-6">
            <div className="flex items-center gap-4">
              <BarChart3 className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="font-medium text-foreground text-base">Comparison Summary</p>
                <p className="text-base text-muted-foreground">
                  {selectedA.name} shows higher returns while {selectedB.name} has better risk-adjusted metrics
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground uppercase tracking-wide">Recommendation</p>
              <p className="font-semibold text-success text-lg">Both Viable</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
