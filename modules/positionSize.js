export function calculatePositionSize({ accountBalance = 0, riskPercent = 1, entryPrice = 0, stopLoss = 0 }) {
  const balance = Number(accountBalance) || 0;
  const riskPct = Number(riskPercent) || 0;
  const entry = Number(entryPrice) || 0;
  const stop = Number(stopLoss) || 0;

  const riskAmount = (balance * (riskPct / 100));
  const riskPerUnit = Math.abs(entry - stop);
  if (riskPerUnit === 0) return { positionSize: 0, riskAmount, riskPerUnit };

  const positionSize = Math.floor(riskAmount / riskPerUnit);
  return { positionSize, riskAmount, riskPerUnit };
}
