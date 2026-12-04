import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { CategorySpend, MonthlySeriesPoint } from '../../domain/reports';
import { boundedRatio } from '../../domain/reports';
import { formatMoney } from '../../domain/money';

const COLORS = [
  '#166534',
  '#1d4ed8',
  '#b45309',
  '#7c3aed',
  '#b42318',
  '#0f766e',
  '#a21caf',
  '#475569',
];
const percentLabel = (basisPoints: bigint) =>
  `${basisPoints / BigInt('100')}.${(basisPoints % BigInt('100')).toString().padStart(2, '0')}%`;

function DataTable({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="chart-table-disclosure">
      <button
        className="text-button"
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? 'Hide' : 'View'} data table: {label}
      </button>
      <div id={id} className="chart-table-wrap" hidden={!open}>
        {children}
      </div>
    </section>
  );
}

export function CategoryPieChart({
  categories,
  total,
  currency,
  locale,
  showReportLink = false,
}: {
  categories: CategorySpend[];
  total: bigint;
  currency: string;
  locale: string;
  showReportLink?: boolean;
}) {
  const circumference = 2 * Math.PI * 40;
  let offset = 0;
  return (
    <section className="chart-card category-chart" aria-labelledby="category-chart-title">
      <div className="chart-heading">
        <div>
          <p className="eyebrow">Spending breakdown</p>
          <h2 id="category-chart-title">Expenses by category</h2>
        </div>
        {showReportLink && <Link to="/reports">View reports</Link>}
      </div>
      {total === BigInt('0') || categories.length === 0 ? (
        <p className="chart-empty">
          No expenses recorded this month. Category spending will appear here after an expense is
          recorded.
        </p>
      ) : (
        <>
          <div className="pie-layout">
            <div className="pie-visual">
              <svg
                viewBox="0 0 120 120"
                role="img"
                aria-label={`${categories.length} expense categories totaling ${formatMoney(total, currency, locale)}`}
              >
                <circle cx="60" cy="60" r="40" fill="none" stroke="#e8ede9" strokeWidth="20" />
                {categories.map((category, index) => {
                  const fraction = boundedRatio(category.amountMinor, total);
                  const length = circumference * fraction;
                  const circle = (
                    <circle
                      key={category.categoryId}
                      cx="60"
                      cy="60"
                      r="40"
                      fill="none"
                      stroke={COLORS[index % COLORS.length]}
                      strokeWidth="20"
                      strokeDasharray={`${length} ${Math.max(0, circumference - length)}`}
                      strokeDashoffset={-offset}
                      transform="rotate(-90 60 60)"
                    />
                  );
                  offset += length;
                  return circle;
                })}
              </svg>
              <div className="pie-center">
                <span>Total expenses</span>
                <strong>{formatMoney(total, currency, locale)}</strong>
              </div>
            </div>
            <ul className="chart-legend">
              {categories.map((item, index) => (
                <li key={item.categoryId}>
                  <span className="legend-name">
                    <i className={`chart-swatch-${index % COLORS.length}`} aria-hidden="true" />
                    {item.categoryName}
                  </span>
                  <strong>{formatMoney(item.amountMinor, currency, locale)}</strong>
                  <span className="legend-percent">{percentLabel(item.percentageBasisPoints)}</span>
                </li>
              ))}
            </ul>
          </div>
          <DataTable id="category-chart-table" label="category spending">
            <table>
              <caption>Expenses by category for the selected month</caption>
              <thead>
                <tr>
                  <th scope="col">Category</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Share</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((item) => (
                  <tr key={item.categoryId}>
                    <th scope="row">{item.categoryName}</th>
                    <td>{formatMoney(item.amountMinor, currency, locale)}</td>
                    <td>{percentLabel(item.percentageBasisPoints)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total expenses</th>
                  <td>{formatMoney(total, currency, locale)}</td>
                  <td>100.00%</td>
                </tr>
              </tfoot>
            </table>
          </DataTable>
        </>
      )}
    </section>
  );
}

export function MonthlyBarsChart({
  points,
  currency,
  locale,
}: {
  points: MonthlySeriesPoint[];
  currency: string;
  locale: string;
}) {
  const values = points.flatMap((point) => [point.incomeMinor, point.expensesMinor]);
  const maximum = values.reduce((a, b) => (a > b ? a : b), BigInt('0'));
  const safeMaximum = maximum || BigInt('1');
  const baseline = 190;
  const chartHeight = 142;
  const money = (value: bigint) => formatMoney(value, currency, locale);
  const monthLabel = (month: string) =>
    new Intl.DateTimeFormat(locale, { month: 'short' }).format(
      new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1),
    );
  return (
    <section className="chart-card monthly-chart" aria-labelledby="monthly-chart-title">
      <div className="chart-heading">
        <div>
          <p className="eyebrow">Recent months</p>
          <h2 id="monthly-chart-title">Income and expenses</h2>
        </div>
      </div>
      <p className="coverage-note">Totals reflect recorded transactions only.</p>
      <div className="bar-legend">
        <span>
          <i className="income-key" aria-hidden="true" />
          Income
        </span>
        <span>
          <i className="expense-key" aria-hidden="true" />
          Expenses
        </span>
      </div>
      <div className="bar-chart-wrap">
        <svg
          viewBox="0 0 660 250"
          role="img"
          aria-label={`Six month chart of income and expenses, from ${monthLabel(points[0].month)} to ${monthLabel(points.at(-1)!.month)}. Exact values are available in the data table.`}
        >
          {[0, 1, 2].map((line) => (
            <line
              key={line}
              x1="50"
              x2="650"
              y1={baseline - (line * chartHeight) / 2}
              y2={baseline - (line * chartHeight) / 2}
              className="chart-gridline"
            />
          ))}
          {[maximum, maximum / BigInt('2'), BigInt('0')].map((value, index) => (
            <text
              key={index}
              x="45"
              y={52 + index * 71}
              textAnchor="end"
              className="chart-axis-value"
            >
              {money(value)}
            </text>
          ))}
          {points.map((point, index) => {
            const groupX = 53 + index * 100;
            const incomeHeight = chartHeight * boundedRatio(point.incomeMinor, safeMaximum);
            const expenseHeight = chartHeight * boundedRatio(point.expensesMinor, safeMaximum);
            const label = monthLabel(point.month);
            return (
              <g key={point.month}>
                <rect
                  x={groupX + 13}
                  y={baseline - incomeHeight}
                  width="25"
                  height={incomeHeight}
                  rx="3"
                  className="income-bar"
                >
                  <title>
                    {label} income: {money(point.incomeMinor)}
                  </title>
                </rect>
                <rect
                  x={groupX + 43}
                  y={baseline - expenseHeight}
                  width="25"
                  height={expenseHeight}
                  rx="3"
                  className="expense-bar"
                >
                  <title>
                    {label} expenses: {money(point.expensesMinor)}
                  </title>
                </rect>
                <text x={groupX + 40} y="214" textAnchor="middle" className="chart-axis-label">
                  {label}
                </text>
                <text x={groupX + 40} y="232" textAnchor="middle" className="chart-total-label">
                  {labelTotal(point.incomeMinor, point.expensesMinor, money)}
                </text>
              </g>
            );
          })}
          <line x1="50" x2="650" y1={baseline} y2={baseline} className="chart-baseline" />
        </svg>
      </div>
      <DataTable id="monthly-chart-table" label="six month income and expenses">
        <table>
          <caption>Monthly income and expenses ending in the selected month</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Income</th>
              <th scope="col">Expenses</th>
            </tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={point.month}>
                <th scope="row">
                  {new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
                    new Date(
                      Number(point.month.slice(0, 4)),
                      Number(point.month.slice(5, 7)) - 1,
                      1,
                    ),
                  )}
                </th>
                <td>{money(point.incomeMinor)}</td>
                <td>{money(point.expensesMinor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>
    </section>
  );
}

function labelTotal(income: bigint, expenses: bigint, money: (value: bigint) => string): string {
  if (income === BigInt('0') && expenses === BigInt('0')) return '—';
  return `${money(income)} / ${money(expenses)}`;
}
