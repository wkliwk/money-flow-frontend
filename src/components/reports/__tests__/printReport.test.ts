import { renderPrintReport, PrintReportData } from '../printReport';

const PAYLOADS = [
  '<img src=x onerror=alert(1)>',
  '</script><script>alert(1)</script>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
];

const build = (p: string): PrintReportData => ({
  monthLabel: p,
  generatedLabel: p,
  income: p,
  expenses: p,
  net: p,
  netPositive: true,
  mom: { direction: 'up', percent: 5, prevMonthLabel: p },
  categories: [{ name: p, color: p, pct: 50, amount: p }],
  budgets: [{ name: p, pct: 90, over: false, amounts: p }],
});

describe('renderPrintReport XSS safety', () => {
  PAYLOADS.forEach((payload) => {
    it(`renders ${payload} as inert text in every field`, () => {
      const doc = document.implementation.createHTMLDocument('');
      renderPrintReport(doc, build(payload));

      expect(doc.body.querySelectorAll('img,script,svg,iframe,object,embed,link')).toHaveLength(0);
      expect(doc.head.querySelectorAll('script')).toHaveLength(0);
      doc.querySelectorAll('*').forEach((n) => {
        Array.from(n.attributes).forEach((a) => {
          expect(a.name.startsWith('on')).toBe(false);
        });
      });
      expect(doc.querySelector('.category-name')?.textContent).toBe(payload);
      expect(doc.querySelector('.budget-label')?.textContent).toBe(payload);
    });
  });

  it('falls back to a safe color when color is not a hex value', () => {
    const doc = document.implementation.createHTMLDocument('');
    renderPrintReport(doc, build('x'));
    expect((doc.querySelector('.category-dot') as HTMLElement).style.background).not.toContain('x');
  });
});
