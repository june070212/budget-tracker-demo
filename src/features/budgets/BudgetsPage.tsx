import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { useUIStore } from '../../state/uiStore';
import { shiftMonth } from '../../domain/dates';
import { budgetInputValue, type CategoryBudgetProgress } from '../../domain/budgets';
import { currencyDefinition, formatMoney } from '../../domain/money';
import {
  deleteMonthlyBudget,
  getMonthlyBudgetProgress,
  saveMonthlyBudget,
} from '../../services/budgets';
import { ErrorPanel, Loading } from '../../shared/Feedback';
import { BudgetProgress } from './BudgetProgress';

export function BudgetsPage() {
  const month = useUIStore((state) => state.selectedMonth);
  const setMonth = useUIStore((state) => state.setSelectedMonth);
  const setTransactionCategory = useUIStore((state) => state.setTransactionCategoryFilter);
  const [retry, setRetry] = useState(0);
  const [editing, setEditing] = useState<CategoryBudgetProgress | null>(null);
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const settings = useLiveQuery(async () => {
    try {
      return (await db.settings.get('primary')) ?? null;
    } catch {
      return null;
    }
  }, [retry]);
  const progress = useLiveQuery(async () => {
    try {
      return await getMonthlyBudgetProgress(month);
    } catch {
      return null;
    }
  }, [month, retry]);

  const monthName = useMemo(
    () =>
      new Intl.DateTimeFormat(settings?.locale ?? 'en-US', {
        month: 'long',
        year: 'numeric',
      }).format(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1)),
    [month, settings?.locale],
  );
  if (settings === null || progress === null)
    return (
      <div className="budget-page">
        <ErrorPanel
          title="Local budget data is unavailable"
          onRetry={() => setRetry((value) => value + 1)}
        >
          Saved data could not be read from this browser. Nothing was changed. Check browser storage
          and try again.
        </ErrorPanel>
      </div>
    );
  if (!settings || !progress) return <Loading label="Loading monthly budgets…" />;

  const budgeted = progress.filter((item) => item.budget);
  const totalLimit = budgeted.reduce(
    (sum, item) => sum + (item.budget?.amountMinor ?? BigInt('0')),
    BigInt('0'),
  );
  const totalSpent = budgeted.reduce((sum, item) => sum + item.spentMinor, BigInt('0'));
  const totalRemaining = totalLimit - totalSpent;
  const currencyDigits = currencyDefinition(settings.currency).fractionDigits;

  function beginEdit(item: CategoryBudgetProgress) {
    setEditing(item);
    setAmount(item.budget ? budgetInputValue(item.budget.amountMinor, currencyDigits) : '');
    setFormError('');
  }
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    setFormError('');
    try {
      await saveMonthlyBudget(
        { month, categoryId: editing.category.id, amount },
        progress.map((item) => item.category),
        settings.currency,
      );
      setFeedback(`${editing.category.name} budget saved for ${monthName}.`);
      setEditing(null);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Budget could not be saved. Check browser storage and try again.',
      );
    } finally {
      setBusy(false);
    }
  };
  async function remove(item: CategoryBudgetProgress) {
    if (!window.confirm(`Delete the ${item.category.name} budget for ${monthName}?`)) return;
    try {
      await deleteMonthlyBudget(month, item.category.id);
      setFeedback(`${item.category.name} budget deleted.`);
      if (editing?.category.id === item.category.id) setEditing(null);
    } catch {
      setFeedback('Budget could not be deleted. Check browser storage and try again.');
    }
  }
  function viewTransactions(item: CategoryBudgetProgress) {
    setMonth(month);
    setTransactionCategory(item.category.id);
  }

  return (
    <section className="budget-page" aria-labelledby="budgets-title">
      <header className="budgets-header">
        <div>
          <p className="eyebrow">Plan this month</p>
          <h1 id="budgets-title">Category budgets</h1>
          <p className="page-lede">
            Budgets apply only to this month. Unused amounts do not carry over.
          </p>
        </div>
      </header>
      <section className="budget-month-control" aria-label="Budget month">
        <button
          className="month-arrow"
          type="button"
          aria-label="Previous month"
          onClick={() => {
            setEditing(null);
            setMonth(shiftMonth(month, -1));
          }}
        >
          ‹
        </button>
        <h2 aria-live="polite">{monthName}</h2>
        <button
          className="month-arrow"
          type="button"
          aria-label="Next month"
          onClick={() => {
            setEditing(null);
            setMonth(shiftMonth(month, 1));
          }}
        >
          ›
        </button>
      </section>
      <section className="budget-summary" aria-label={`${monthName} budget summary`}>
        <article>
          <span>Total budgeted</span>
          <strong>{formatMoney(totalLimit, settings.currency, settings.locale)}</strong>
          <small>
            {budgeted.length} {budgeted.length === 1 ? 'category' : 'categories'} with a limit
          </small>
        </article>
        <article>
          <span>Actual spending</span>
          <strong>{formatMoney(totalSpent, settings.currency, settings.locale)}</strong>
          <small>Across budgeted categories</small>
        </article>
        <article>
          <span>{totalRemaining < BigInt('0') ? 'Net over budget' : 'Net remaining'}</span>
          <strong>
            {formatMoney(
              totalRemaining < BigInt('0') ? -totalRemaining : totalRemaining,
              settings.currency,
              settings.locale,
            )}
            {totalRemaining < BigInt('0') ? ' over' : ''}
          </strong>
          <small>Remaining less overspending</small>
        </article>
      </section>
      {feedback && (
        <p className="budget-feedback" role="status">
          {feedback}
        </p>
      )}
      <div className="budget-list-heading">
        <h2>Expense categories</h2>
        <p>Warnings start at 80% of a category limit.</p>
      </div>
      <div className="budget-list">
        {progress.map((item) => (
          <div key={item.category.id} className="budget-row">
            <BudgetProgress
              item={item}
              currency={settings.currency}
              locale={settings.locale}
              onEdit={() => beginEdit(item)}
              onDelete={() => {
                void remove(item);
              }}
              onViewTransactions={() => viewTransactions(item)}
            />
            {editing?.category.id === item.category.id && (
              <form
                className="budget-editor"
                onSubmit={(event) => {
                  void save(event);
                }}
              >
                <label htmlFor={`budget-amount-${item.category.id}`}>
                  {item.budget ? 'New monthly limit' : 'Monthly limit'} ({settings.currency})
                </label>
                <input
                  id={`budget-amount-${item.category.id}`}
                  autoFocus
                  inputMode="decimal"
                  autoComplete="off"
                  value={amount}
                  aria-describedby={
                    formError
                      ? `budget-error-${item.category.id}`
                      : `budget-help-${item.category.id}`
                  }
                  aria-invalid={Boolean(formError)}
                  onChange={(event) => setAmount(event.target.value)}
                />
                <p id={`budget-help-${item.category.id}`} className="budget-editor-help">
                  Enter a positive amount using up to {currencyDigits} decimal places.
                </p>
                {formError && (
                  <p id={`budget-error-${item.category.id}`} className="field-error" role="alert">
                    {formError}
                  </p>
                )}
                <div className="budget-editor-actions">
                  <button className="button button-primary" type="submit" disabled={busy}>
                    {busy ? 'Saving…' : 'Save limit'}
                  </button>
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => {
                      setEditing(null);
                      setFormError('');
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
