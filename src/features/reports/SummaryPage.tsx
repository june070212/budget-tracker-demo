import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { budgetPercentLabel, type CategoryBudgetProgress } from '../../domain/budgets';
import { currentMonth, shiftMonth } from '../../domain/dates';
import { formatMoney } from '../../domain/money';
import { formatSavingsRate, type MonthlyReport } from '../../domain/reports';
import { getReportSnapshot } from '../../services/reports';
import { useUIStore } from '../../state/uiStore';
import { ErrorPanel, Loading } from '../../shared/Feedback';
import { CategoryPieChart, MonthlyBarsChart } from './SpendingCharts';

function monthText(month: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1),
  );
}
function MonthPicker({
  month,
  locale,
  onChange,
}: {
  month: string;
  locale: string;
  onChange: (month: string) => void;
}) {
  return (
    <div className="report-month-picker" role="group" aria-label="Selected report month">
      <button
        className="month-arrow"
        type="button"
        aria-label="Previous month"
        onClick={() => onChange(shiftMonth(month, -1))}
      >
        ‹
      </button>
      <h2 aria-live="polite">{monthText(month, locale)}</h2>
      <button
        className="month-arrow"
        type="button"
        aria-label="Next month"
        onClick={() => onChange(shiftMonth(month, 1))}
      >
        ›
      </button>
    </div>
  );
}
function MetricCards({
  report,
  currency,
  locale,
}: {
  report: MonthlyReport;
  currency: string;
  locale: string;
}) {
  const metrics = [
    ['Income', formatMoney(report.incomeMinor, currency, locale), 'Recorded income'],
    ['Expenses', formatMoney(report.expensesMinor, currency, locale), 'Recorded expenses'],
    ['Net savings', formatMoney(report.savingsMinor, currency, locale), 'Income minus expenses'],
    ['Savings rate', formatSavingsRate(report.savingsRateBasisPoints), 'Net savings ÷ income'],
  ];
  return (
    <section className="report-metrics" aria-label="Monthly financial summary">
      {metrics.map(([label, amount, hint]) => (
        <article key={label}>
          <span>{label}</span>
          <strong>{amount}</strong>
          <small>
            {hint}
            {label === 'Savings rate' && report.savingsRateBasisPoints === undefined
              ? ' — no income recorded'
              : ''}
          </small>
        </article>
      ))}
    </section>
  );
}
function transactionDate(value: string, locale: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(
    new Date(year, month - 1, day),
  );
}

export function SummaryPage() {
  const month = useUIStore((state) => state.selectedMonth);
  const setMonth = useUIStore((state) => state.setSelectedMonth);
  const [retry, setRetry] = useState(0);
  const settings = useLiveQuery(async () => {
    try {
      return (await db.settings.get('primary')) ?? null;
    } catch {
      return null;
    }
  }, [retry]);
  const snapshot = useLiveQuery(async () => {
    try {
      return await getReportSnapshot(month);
    } catch {
      return null;
    }
  }, [month, retry]);
  const categoryById = useMemo(
    () => new Map((snapshot?.categories ?? []).map((item) => [item.id, item.name])),
    [snapshot?.categories],
  );
  if (settings === null || snapshot === null)
    return (
      <ErrorPanel
        title="Local report data is unavailable"
        onRetry={() => setRetry((value) => value + 1)}
      >
        Saved data could not be read from this browser. Nothing was changed. Check browser storage
        and try again.
      </ErrorPanel>
    );
  if (!settings || !snapshot) return <Loading label="Calculating this month’s summary…" />;
  const monthName = monthText(month, settings.locale);
  const attention = snapshot.budgetProgress.filter((item) =>
    ['approaching', 'at-limit', 'over'].includes(item.status),
  );
  const recent = [...snapshot.transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
  return (
    <section className="report-page summary-page" aria-labelledby="page-title">
      <header className="report-header">
        <div>
          <p className="eyebrow">A clearer picture</p>
          <h1 id="page-title">Monthly overview</h1>
        </div>
        <div className="report-header-actions">
          <MonthPicker month={month} locale={settings.locale} onChange={setMonth} />
          <Link className="button button-primary" to="/transactions">
            ＋ Add transaction
          </Link>
        </div>
      </header>
      <MetricCards report={snapshot.report} currency={settings.currency} locale={settings.locale} />
      <div className="overview-grid">
        <section className="overview-panel" aria-labelledby="attention-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Monthly plan</p>
              <h2 id="attention-title">Budget attention</h2>
            </div>
            <Link to="/budgets">View budgets</Link>
          </div>
          {attention.length === 0 ? (
            <p className="panel-empty">No categories are near or over their budget limits.</p>
          ) : (
            <ul className="attention-list">
              {attention.map((item) => (
                <BudgetAttention key={item.category.id} item={item} month={month} />
              ))}
            </ul>
          )}
        </section>
        <CategoryPieChart
          categories={snapshot.report.categories}
          total={snapshot.report.expensesMinor}
          currency={settings.currency}
          locale={settings.locale}
          showReportLink
        />
      </div>
      <section className="overview-panel recent-panel" aria-labelledby="recent-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Latest activity</p>
            <h2 id="recent-title">Recent transactions</h2>
          </div>
          <Link to="/transactions">View transactions</Link>
        </div>
        {recent.length === 0 ? (
          <div className="panel-empty">
            <p>No transactions recorded for {monthName}.</p>
            <div className="empty-actions">
              <Link className="button button-primary" to="/transactions">
                Add your first transaction
              </Link>
              <Link className="button button-secondary" to="/budgets">
                Set budgets
              </Link>
            </div>
          </div>
        ) : (
          <ul className="recent-list">
            {recent.map((item) => (
              <li key={item.id}>
                <span className="recent-date">{transactionDate(item.date, settings.locale)}</span>
                <span className="recent-category">
                  {categoryById.get(item.categoryId) ?? 'Unavailable category'}
                  <small>{item.note || (item.kind === 'income' ? 'Income' : 'Expense')}</small>
                </span>
                <strong className={item.kind}>
                  {item.kind === 'expense' ? '−' : '+'}
                  {formatMoney(item.amountMinor, settings.currency, settings.locale)}
                </strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}

function BudgetAttention({ item, month }: { item: CategoryBudgetProgress; month: string }) {
  const setCategory = useUIStore((state) => state.setTransactionCategoryFilter);
  const navigate = useNavigate();
  const label =
    item.status === 'over' ? 'Over budget' : item.status === 'at-limit' ? 'At limit' : 'Near limit';
  return (
    <li>
      <span className={`attention-status ${item.status}`}>{label}</span>
      <span>{item.category.name}</span>
      <strong>{budgetPercentLabel(item.percentBasisPoints!)}</strong>
      <button
        className="text-button"
        type="button"
        onClick={() => {
          setCategory(item.category.id);
          navigate('/transactions');
        }}
      >
        Transactions
      </button>
      <span className="sr-only">for {month}</span>
    </li>
  );
}

export function ReportsPage() {
  const month = useUIStore((state) => state.selectedMonth);
  const setMonth = useUIStore((state) => state.setSelectedMonth);
  const setCategoryFilter = useUIStore((state) => state.setTransactionCategoryFilter);
  const navigate = useNavigate();
  const [retry, setRetry] = useState(0);
  const settings = useLiveQuery(async () => {
    try {
      return (await db.settings.get('primary')) ?? null;
    } catch {
      return null;
    }
  }, [retry]);
  const snapshot = useLiveQuery(async () => {
    try {
      return await getReportSnapshot(month);
    } catch {
      return null;
    }
  }, [month, retry]);
  if (settings === null || snapshot === null)
    return (
      <ErrorPanel
        title="Local report data is unavailable"
        onRetry={() => setRetry((value) => value + 1)}
      >
        Saved data could not be read from this browser. Nothing was changed. Check browser storage
        and try again.
      </ErrorPanel>
    );
  if (!settings || !snapshot) return <Loading label="Calculating monthly reports…" />;
  const largest = snapshot.report.topCategories[0];
  const partial = month === currentMonth();
  function viewCategory(categoryId: string) {
    setCategoryFilter(categoryId);
    navigate('/transactions');
  }
  return (
    <section className="report-page" aria-labelledby="page-title">
      <header className="report-header">
        <div>
          <p className="eyebrow">Understand your spending</p>
          <h1 id="page-title">Spending reports</h1>
          <p className="page-lede">Recorded activity for {monthText(month, settings.locale)}.</p>
        </div>
        <MonthPicker month={month} locale={settings.locale} onChange={setMonth} />
      </header>
      <MetricCards report={snapshot.report} currency={settings.currency} locale={settings.locale} />
      <p className="coverage-banner">
        Totals reflect recorded transactions only.{partial ? ' This current month is partial.' : ''}
      </p>
      <div className="charts-grid">
        <CategoryPieChart
          categories={snapshot.report.categories}
          total={snapshot.report.expensesMinor}
          currency={settings.currency}
          locale={settings.locale}
        />
        <MonthlyBarsChart
          points={snapshot.series}
          currency={settings.currency}
          locale={settings.locale}
        />
      </div>
      <section className="largest-callout" aria-labelledby="largest-title">
        <div>
          <p className="eyebrow">Category highlight</p>
          <h2 id="largest-title">Largest expense category</h2>
          {largest ? (
            <p>
              {largest.categoryName}:{' '}
              <strong>
                {formatMoney(largest.amountMinor, settings.currency, settings.locale)}
              </strong>{' '}
              (
              {`${largest.percentageBasisPoints / BigInt('100')}.${(largest.percentageBasisPoints % BigInt('100')).toString().padStart(2, '0')}%`}{' '}
              of expenses)
            </p>
          ) : (
            <p>No expenses recorded for this month.</p>
          )}
        </div>
        {largest && (
          <button
            className="button button-secondary"
            type="button"
            onClick={() => viewCategory(largest.categoryId)}
          >
            View {largest.categoryName} transactions
          </button>
        )}
      </section>
    </section>
  );
}
