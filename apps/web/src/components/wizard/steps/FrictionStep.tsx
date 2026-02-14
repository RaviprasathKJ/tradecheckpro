import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useWizardStore } from "@/store/wizardStore";
import { AlertTriangle, IndianRupee, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * FrictionStep - Configure transaction costs per research paper Table I.
 * Indian market friction components:
 * - Brokerage (commission)
 * - STT (Securities Transaction Tax)
 * - Stamp Duty
 * - GST (on brokerage)
 * - Exchange Fees
 * - Slippage (price spread)
 */
export function FrictionStep() {
  const { frictionData, setFrictionData } = useWizardStore();
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Calculate total friction per trade
  // GST is 18% of brokerage, not of trade value
  const gstAmount = (frictionData.gst / 100) * frictionData.commission;
  const totalFriction = 
    frictionData.slippage + 
    frictionData.commission + 
    frictionData.stt + 
    frictionData.stampDuty + 
    gstAmount + 
    frictionData.exchangeFees;

  return (
    <div className="space-y-8 flex-1">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Trading Friction</h2>
        <p className="text-base text-muted-foreground mt-2">
          Configure transaction costs for realistic backtests in Indian markets
        </p>
      </div>

      <div className="space-y-6">
        {/* Primary Frictions */}
        <div className="rounded-xl border border-border p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-base font-medium">Slippage</Label>
              <p className="text-sm text-muted-foreground mt-0.5">Price movement during execution</p>
            </div>
            <span className="text-xl font-semibold text-foreground font-mono">
              {frictionData.slippage.toFixed(3)}%
            </span>
          </div>

          <Slider
            value={[frictionData.slippage * 1000]}
            onValueChange={([v]) => setFrictionData({ slippage: v / 1000 })}
            max={500}
            min={0}
            step={10}
          />

          <div className="flex justify-between text-sm text-muted-foreground">
            <span>0%</span>
            <span>0.25%</span>
            <span>0.50%</span>
          </div>
        </div>

        <div className="rounded-xl border border-border p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-base font-medium">Brokerage (Commission)</Label>
              <p className="text-sm text-muted-foreground mt-0.5">Per-trade broker fee</p>
            </div>
            <span className="text-xl font-semibold text-foreground font-mono">
              {frictionData.commission.toFixed(3)}%
            </span>
          </div>

          <Slider
            value={[frictionData.commission * 1000]}
            onValueChange={([v]) => setFrictionData({ commission: v / 1000 })}
            max={200}
            min={0}
            step={5}
          />

          <div className="flex justify-between text-sm text-muted-foreground">
            <span>0%</span>
            <span>0.10%</span>
            <span>0.20%</span>
          </div>
        </div>

        {/* Indian Market Frictions Toggle */}
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="w-full flex items-center justify-between p-4 rounded-xl border border-border hover:bg-muted/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <IndianRupee className="w-5 h-5 text-muted-foreground" />
            <div className="text-left">
              <p className="text-base font-medium">Indian Market Frictions</p>
              <p className="text-sm text-muted-foreground">STT, Stamp Duty, GST, Exchange Fees</p>
            </div>
          </div>
          {showAdvanced ? (
            <ChevronUp className="w-5 h-5 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-5 h-5 text-muted-foreground" />
          )}
        </button>

        {/* Indian Market Specific Frictions */}
        {showAdvanced && (
          <div className="space-y-4 pl-4 border-l-2 border-border">
            {/* STT */}
            <div className="rounded-xl border border-border p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">STT (Securities Transaction Tax)</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">0.1% delivery, 0.025% intraday</p>
                </div>
                <span className="text-lg font-semibold text-foreground font-mono">
                  {frictionData.stt.toFixed(3)}%
                </span>
              </div>
              <Slider
                value={[frictionData.stt * 1000]}
                onValueChange={([v]) => setFrictionData({ stt: v / 1000 })}
                max={150}
                min={0}
                step={5}
              />
            </div>

            {/* Stamp Duty */}
            <div className="rounded-xl border border-border p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">Stamp Duty</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">Varies by state (0.003% - 0.015%)</p>
                </div>
                <span className="text-lg font-semibold text-foreground font-mono">
                  {frictionData.stampDuty.toFixed(4)}%
                </span>
              </div>
              <Slider
                value={[frictionData.stampDuty * 10000]}
                onValueChange={([v]) => setFrictionData({ stampDuty: v / 10000 })}
                max={200}
                min={0}
                step={5}
              />
            </div>

            {/* GST */}
            <div className="rounded-xl border border-border p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">GST on Brokerage</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">18% of brokerage amount</p>
                </div>
                <span className="text-lg font-semibold text-foreground font-mono">
                  {frictionData.gst.toFixed(0)}%
                </span>
              </div>
              <Slider
                value={[frictionData.gst]}
                onValueChange={([v]) => setFrictionData({ gst: v })}
                max={28}
                min={0}
                step={1}
              />
            </div>

            {/* Exchange Fees */}
            <div className="rounded-xl border border-border p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">Exchange Fees (NSE/BSE)</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">Transaction charges ~0.00325%</p>
                </div>
                <span className="text-lg font-semibold text-foreground font-mono">
                  {frictionData.exchangeFees.toFixed(5)}%
                </span>
              </div>
              <Slider
                value={[frictionData.exchangeFees * 100000]}
                onValueChange={([v]) => setFrictionData({ exchangeFees: v / 100000 })}
                max={1000}
                min={0}
                step={25}
              />
            </div>
          </div>
        )}

        {/* Total Friction Summary */}
        <div className="rounded-xl border border-foreground bg-foreground p-5">
          <div className="flex items-center gap-4">
            <AlertTriangle className="w-5 h-5 text-background" />
            <div className="flex-1">
              <p className="text-base text-background">
                Total friction per trade
              </p>
              <p className="text-xs text-background/70 mt-1">
                Slippage + Brokerage + STT + Stamp Duty + GST + Exchange
              </p>
            </div>
            <span className="text-xl font-semibold text-background font-mono">
              {totalFriction.toFixed(4)}%
            </span>
          </div>
        </div>

        {/* Breakdown Table */}
        <div className="rounded-xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Component</th>
                <th className="px-4 py-2 text-right font-medium text-muted-foreground">Type</th>
                <th className="px-4 py-2 text-right font-medium text-muted-foreground">Value</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-border">
                <td className="px-4 py-2">Slippage</td>
                <td className="px-4 py-2 text-right text-muted-foreground">Price Spread</td>
                <td className="px-4 py-2 text-right font-mono">{frictionData.slippage.toFixed(4)}%</td>
              </tr>
              <tr className="border-t border-border">
                <td className="px-4 py-2">Brokerage</td>
                <td className="px-4 py-2 text-right text-muted-foreground">Fixed/Variable</td>
                <td className="px-4 py-2 text-right font-mono">{frictionData.commission.toFixed(4)}%</td>
              </tr>
              <tr className="border-t border-border">
                <td className="px-4 py-2">STT</td>
                <td className="px-4 py-2 text-right text-muted-foreground">Turnover Tax</td>
                <td className="px-4 py-2 text-right font-mono">{frictionData.stt.toFixed(4)}%</td>
              </tr>
              <tr className="border-t border-border">
                <td className="px-4 py-2">Stamp Duty</td>
                <td className="px-4 py-2 text-right text-muted-foreground">Transaction Tax</td>
                <td className="px-4 py-2 text-right font-mono">{frictionData.stampDuty.toFixed(5)}%</td>
              </tr>
              <tr className="border-t border-border">
                <td className="px-4 py-2">GST (on brokerage)</td>
                <td className="px-4 py-2 text-right text-muted-foreground">Brokerage Tax</td>
                <td className="px-4 py-2 text-right font-mono">{gstAmount.toFixed(5)}%</td>
              </tr>
              <tr className="border-t border-border">
                <td className="px-4 py-2">Exchange Fees</td>
                <td className="px-4 py-2 text-right text-muted-foreground">NSE/BSE Charges</td>
                <td className="px-4 py-2 text-right font-mono">{frictionData.exchangeFees.toFixed(5)}%</td>
              </tr>
              <tr className="border-t border-border bg-muted/30">
                <td className="px-4 py-2 font-medium">Total</td>
                <td className="px-4 py-2 text-right text-muted-foreground">All Components</td>
                <td className="px-4 py-2 text-right font-mono font-semibold">{totalFriction.toFixed(4)}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
