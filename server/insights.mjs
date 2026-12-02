import { validateTransactions } from './validation.mjs';

/** Deterministic totals in minor units; never sends notes or transaction data to an AI. */
export function summarizeTransactions(transactions) {
  const validation = validateTransactions(transactions);
  if (!validation.ok) throw new TypeError(validation.error);
  let income = 0, expenses = 0;
  const categories = new Map();
  for (const t of transactions) {
    const cents = Math.round(t.amount * 100);
    if (t.type === 'income') income += cents;
    else { expenses += cents; categories.set(t.category, (categories.get(t.category) || 0) + cents); }
  }
  const ranked = [...categories].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]));
  return { income: income/100, expenses: expenses/100, balance:(income-expenses)/100,
    count: transactions.length,
    categories: ranked.map(([name,value])=>({name,amount:value/100,share:expenses?value/expenses:0})) };
}

export function formatInsights(transactions) {
  const s = summarizeTransactions(transactions);
  const f = n => new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(n);
  const top = s.categories[0];
  return ['**Calculated insights — not AI-generated**',
    'Based on '+s.count+' submitted transaction(s).',
    'Income: '+f(s.income)+' | Expenses: '+f(s.expenses)+' | Net balance: '+f(s.balance),
    top && s.expenses > 0 ? 'Largest spending category: '+top.name+' ('+f(top.amount)+', '+(top.share*100).toFixed(1)+'% of expenses).' : 'No positive expense amounts recorded.',
    s.expenses > s.income ? 'Recorded spending exceeds recorded income. Review recurring costs and check that all income is included.' : 'Recorded spending does not exceed recorded income. Review your largest categories against your budget.',
    'These totals cover only the submitted records and are not a forecast.'].join('\n\n');
}
