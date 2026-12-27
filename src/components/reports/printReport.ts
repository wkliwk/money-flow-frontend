export interface PrintReportData {
  monthLabel: string;
  generatedLabel: string;
  income: string;
  expenses: string;
  net: string;
  netPositive: boolean;
  mom: { direction: 'up' | 'down' | 'flat'; percent: number; prevMonthLabel: string } | null;
  categories: Array<{ name: string; color: string; pct: number; amount: string }>;
  budgets: Array<{ name: string; pct: number; over: boolean; amounts: string }>;
}

const STYLES = `
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin: 0; padding: 24px; color: #1e293b; background: #fff; }
  h1 { font-size: 22px; font-weight: 700; margin-bottom: 4px; color: #1e293b; }
  .subtitle { font-size: 13px; color: #64748b; margin-bottom: 24px; }
  .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
  .summary-card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; }
  .summary-card .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8; font-weight: 700; margin-bottom: 6px; }
  .summary-card .value { font-size: 22px; font-weight: 700; }
  .income-val { color: #10b981; }
  .expense-val { color: #ef4444; }
  .net-pos { color: #6366f1; }
  .net-neg { color: #ef4444; }
  .section-title { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8; margin: 24px 0 12px; }
  .category-row { display: flex; align-items: center; margin-bottom: 10px; gap: 10px; }
  .category-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
  .category-name { flex: 1; font-size: 14px; }
  .category-bar-wrap { width: 100px; background: #f1f5f9; border-radius: 4px; height: 6px; }
  .category-bar { background: #6366f1; height: 6px; border-radius: 4px; }
  .category-amount { font-size: 14px; font-weight: 600; min-width: 80px; text-align: right; }
  .category-pct { font-size: 12px; color: #94a3b8; min-width: 36px; text-align: right; }
  .mom-banner { border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; font-size: 14px; font-weight: 600; }
  .mom-up { background: #fef2f2; color: #ef4444; }
  .mom-down { background: #f0fdf4; color: #10b981; }
  .mom-flat { background: #f8fafc; color: #64748b; }
  .budget-row { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
  .budget-label { flex: 1; font-size: 13px; }
  .budget-progress { width: 120px; background: #f1f5f9; border-radius: 4px; height: 6px; }
  .budget-fill-ok { background: #10b981; height: 6px; border-radius: 4px; }
  .budget-fill-warn { background: #f59e0b; height: 6px; border-radius: 4px; }
  .budget-fill-over { background: #ef4444; height: 6px; border-radius: 4px; }
  .budget-amounts { font-size: 12px; color: #64748b; min-width: 120px; text-align: right; }
  @media print { body { padding: 0; } }
`;

const COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

/**
 * Builds the printable report using DOM APIs only. Every user-controlled value is
 * assigned through textContent, never parsed as HTML.
 */
export function renderPrintReport(doc: Document, data: PrintReportData): void {
  const el = (tag: string, className?: string, text?: string): HTMLElement => {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  doc.title = `Money Flow — ${data.monthLabel}`;
  const style = doc.createElement('style');
  style.textContent = STYLES;
  doc.head.appendChild(style);

  const body = doc.body;
  body.appendChild(el('h1', undefined, 'Monthly Report'));
  body.appendChild(el('div', 'subtitle', `${data.monthLabel} · Generated ${data.generatedLabel}`));

  const grid = el('div', 'summary-grid');
  const card = (label: string, value: string, cls: string) => {
    const c = el('div', 'summary-card');
    c.appendChild(el('div', 'label', label));
    c.appendChild(el('div', `value ${cls}`, value));
    grid.appendChild(c);
  };
  card('Income', data.income, 'income-val');
  card('Expenses', data.expenses, 'expense-val');
  card('Net Savings', data.net, data.netPositive ? 'net-pos' : 'net-neg');
  body.appendChild(grid);

  if (data.mom) {
    const arrow = data.mom.direction === 'up' ? '↑' : data.mom.direction === 'down' ? '↓' : '→';
    body.appendChild(
      el(
        'div',
        `mom-banner mom-${data.mom.direction}`,
        `${arrow} Spending ${data.mom.direction} ${data.mom.percent}% vs ${data.mom.prevMonthLabel}`
      )
    );
  }

  if (data.categories.length > 0) {
    body.appendChild(el('div', 'section-title', 'Top Categories'));
    data.categories.forEach((c) => {
      const color = COLOR_RE.test(c.color) ? c.color : '#6366f1';
      const pct = Number.isFinite(c.pct) ? Math.max(0, Math.min(100, c.pct)) : 0;
      const row = el('div', 'category-row');
      const dot = el('div', 'category-dot');
      dot.style.background = color;
      row.appendChild(dot);
      row.appendChild(el('div', 'category-name', c.name));
      const wrap = el('div', 'category-bar-wrap');
      const bar = el('div', 'category-bar');
      bar.style.width = `${pct}%`;
      bar.style.background = color;
      wrap.appendChild(bar);
      row.appendChild(wrap);
      row.appendChild(el('div', 'category-amount', c.amount));
      row.appendChild(el('div', 'category-pct', `${pct}%`));
      body.appendChild(row);
    });
  }

  if (data.budgets.length > 0) {
    body.appendChild(el('div', 'section-title', 'Budget vs Actual'));
    data.budgets.forEach((b) => {
      const cls = b.over ? 'budget-fill-over' : b.pct >= 80 ? 'budget-fill-warn' : 'budget-fill-ok';
      const row = el('div', 'budget-row');
      row.appendChild(el('div', 'budget-label', b.name));
      const progress = el('div', 'budget-progress');
      const fill = el('div', cls);
      fill.style.width = `${Math.max(0, Math.min(100, b.pct))}%`;
      progress.appendChild(fill);
      row.appendChild(progress);
      row.appendChild(el('div', 'budget-amounts', b.amounts));
      body.appendChild(row);
    });
  }
}
