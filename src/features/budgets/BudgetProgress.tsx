import { Link } from 'react-router-dom';
import type { CategoryBudgetProgress } from '../../domain/budgets';
import { budgetPercentLabel } from '../../domain/budgets';
import { formatMoney } from '../../domain/money';

const STATUS: Record<CategoryBudgetProgress['status'], { label: string; icon: string }> = {
  unbudgeted: { label: 'Unbudgeted', icon: '○' },
  within: { label: 'Within budget', icon: '✓' },
  approaching: { label: 'Approaching limit', icon: '!' },
  'at-limit': { label: 'At limit', icon: '=' },
  over: { label: 'Over budget', icon: '↑' },
};

interface Props {
  item: CategoryBudgetProgress;
  currency: string;
  locale: string;
  onEdit: () => void;
  onDelete: () => void;
  onViewTransactions: () => void;
}

export function BudgetProgress({
  item,
  currency,
  locale,
  onEdit,
  onDelete,
  onViewTransactions,
}: Props) {
  const state = STATUS[item.status];
  const remainingLabel =
    item.status === 'over'
      ? `${formatMoney(item.overageMinor ?? BigInt('0'), currency, locale)} over`
      : item.budget
        ? `${formatMoney(item.remainingMinor ?? BigInt('0'), currency, locale)} remaining`
        : 'No budget set';
  const percentage =
    item.percentBasisPoints === undefined ? undefined : budgetPercentLabel(item.percentBasisPoints);
  const progressValue =
    item.percentBasisPoints === undefined
      ? undefined
      : Number(
          item.percentBasisPoints > BigInt('10000') ? BigInt('10000') : item.percentBasisPoints,
        ) / 100;

  return (
    <article
      className={`budget-card status-${item.status}`}
      aria-labelledby={`budget-${item.category.id}`}
    >
      <div className="budget-card-top">
        <div>
          <h3 id={`budget-${item.category.id}`}>{item.category.name}</h3>
          <span className={`budget-status status-${item.status}`}>
            <span aria-hidden="true">{state.icon}</span>
            {state.label}
          </span>
        </div>
        <Link
          className="budget-transaction-link"
          to="/transactions"
          aria-label={`View ${item.category.name} transactions for this month`}
          onClick={onViewTransactions}
        >
          View transactions
        </Link>
      </div>
      <div className="budget-values">
        <div>
          <span>Limit</span>
          <strong>
            {item.budget ? formatMoney(item.budget.amountMinor, currency, locale) : '—'}
          </strong>
        </div>
        <div>
          <span>Spent</span>
          <strong>{formatMoney(item.spentMinor, currency, locale)}</strong>
        </div>
        <div>
          <span>{item.status === 'over' ? 'Over by' : 'Remaining'}</span>
          <strong>{remainingLabel}</strong>
        </div>
        <div>
          <span>Progress</span>
          <strong>{percentage ?? '—'}</strong>
        </div>
      </div>
      {item.budget ? (
        <progress
          className="budget-progress-bar"
          aria-label={`${item.category.name} spending progress`}
          aria-valuetext={`${percentage} spent; ${state.label}`}
          max={100}
          value={progressValue}
        />
      ) : (
        <div className="budget-progress-empty" aria-hidden="true" />
      )}
      <div className="budget-card-actions">
        <button className="text-button" type="button" onClick={onEdit}>
          {item.budget ? 'Edit limit' : 'Set limit'}
        </button>
        {item.budget && (
          <button className="text-button danger-text" type="button" onClick={onDelete}>
            Delete budget
          </button>
        )}
      </div>
    </article>
  );
}
