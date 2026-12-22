// The last n months, oldest first, so charts always show a full range
export function lastMonths(n = 8) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
    return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, month: d.toLocaleString("en", { month: "short" }) };
  });
}
export const monthStart = (n = 8) => new Date(new Date().getFullYear(), new Date().getMonth() - (n - 1), 1);
export const fillMonths = (rows) => lastMonths().map((m) => ({ month: m.month, amount: rows.find((r) => r._id === m.key)?.amount || 0 }));
export const monthGroup = { $dateToString: { format: "%Y-%m", date: "$createdAt" } };
