export function compareBrokerages(brokers = [], tradeValue = 0) {
  const tv = Number(tradeValue) || 0;
  return brokers.map((b) => {
    const name = b.name || 'Broker';
    const pct = Number(b.rate) || 0;
    const fees = tv * (pct / 100);
    return { name, rate: pct, fees };
  }).sort((a,b) => a.fees - b.fees);
}
