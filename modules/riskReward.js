export function calculateRiskReward({ entryPrice = 0, stopLoss = 0, target = 0, quantity = 0 }) {
  const e = Number(entryPrice) || 0;
  const s = Number(stopLoss) || 0;
  const t = Number(target) || 0;
  const q = Number(quantity) || 0;

  const riskPerUnit = Math.abs(e - s);
  const rewardPerUnit = Math.abs(t - e);
  const risk = riskPerUnit * q;
  const reward = rewardPerUnit * q;
  const rrRatio = riskPerUnit === 0 ? 0 : (rewardPerUnit / riskPerUnit);

  return {
    riskPerUnit,
    rewardPerUnit,
    risk,
    reward,
    rrRatio,
  };
}
