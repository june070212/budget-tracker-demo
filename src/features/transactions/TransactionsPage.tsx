import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { decodeTransaction } from '../../data/records';
import type { Transaction, TransactionKind } from '../../domain/models';
import { monthForDate, shiftMonth } from '../../domain/dates';
import { formatMoney } from '../../domain/money';
import { downloadJsonExport } from '../../services/data';
import {
  deleteTransaction,
  StaleTransactionError,
  TRANSACTION_PAGE_SIZE,
} from '../../services/finance';
import { useUIStore } from '../../state/uiStore';
import { ErrorPanel, Loading } from '../../shared/Feedback';
import { TransactionForm } from './TransactionForm';

const dateLabel = (value: string, locale: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
};

export function TransactionsPage() {
  const month = useUIStore((state) => state.selectedMonth);
  const setMonth = useUIStore((state) => state.setSelectedMonth);
  const initialCategoryFilter = useUIStore((state) => state.transactionCategoryFilter);
  const setStoredCategoryFilter = useUIStore((state) => state.setTransactionCategoryFilter);
  const [retry, setRetry] = useState(0);
  const settings = useLiveQuery(async () => {
    try {
      return (await db.settings.get('primary')) ?? null;
    } catch {
      return null;
    }
  }, [retry]);
  const categories = useLiveQuery(async () => {
    try {
      return await db.categories.orderBy('sortOrder').toArray();
    } catch {
      return null;
    }
  }, [retry]);
  const transactions = useLiveQuery(async () => {
    try {
      return (await db.transactions.toArray()).map(decodeTransaction);
    } catch {
      return null;
    }
  }, [retry]);
  const [kind, setKind] = useState<'all' | TransactionKind>('all');
  const [categoryId, setCategoryId] = useState(initialCategoryFilter);
  const [page, setPage] = useState(0);
  const [formRecord, setFormRecord] = useState<Transaction | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [outsideMonth, setOutsideMonth] = useState('');
  const [exporting, setExporting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (wasOpen.current && !formOpen) {
      if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus();
      else addButtonRef.current?.focus();
    }
    wasOpen.current = formOpen;
  }, [formOpen]);

  const filtered = useMemo(
    () =>
      (transactions ?? [])
        .filter(
          (item) =>
            item.date.startsWith(month) &&
            (kind === 'all' || item.kind === kind) &&
            (categoryId === 'all' || item.categoryId === categoryId),
        )
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [transactions, month, kind, categoryId],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / TRANSACTION_PAGE_SIZE));
  const visible = filtered.slice(page * TRANSACTION_PAGE_SIZE, (page + 1) * TRANSACTION_PAGE_SIZE);
  useEffect(() => {
    if (page >= pageCount) setPage(Math.max(0, pageCount - 1));
  }, [page, pageCount]);
  const categoryById = useMemo(
    () => new Map((categories ?? []).map((category) => [category.id, category])),
    [categories],
  );

  if (settings === null || categories === null || transactions === null)
    return (
      <div className="transactions-storage-error">
        <ErrorPanel
          title="Local transaction data is unavailable"
          onRetry={() => setRetry((value) => value + 1)}
        >
          Budget Tracker could not read this browser’s saved data. Nothing was changed. Check
          browser storage and try again.
        </ErrorPanel>
      </div>
    );
  if (!settings || !categories || !transactions)
    return <Loading label="Loading local transactions…" />;
  const monthName = new Intl.DateTimeFormat(settings.locale, {
    month: 'long',
    year: 'numeric',
  }).format(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1));

  function openCreate() {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : addButtonRef.current;
    setFormRecord(undefined);
    setFormOpen(true);
    setMessage('');
    setOutsideMonth('');
  }
  function openEdit(record: Transaction) {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : addButtonRef.current;
    setFormRecord(record);
    setFormOpen(true);
    setMessage('');
  }
  function saved(record: Transaction) {
    setFormOpen(false);
    setMessage('Transaction saved on this device.');
    setOutsideMonth(monthForDate(record.date) === month ? '' : monthForDate(record.date));
  }
  async function remove(record: Transaction) {
    const name = categoryById.get(record.categoryId)?.name ?? 'transaction';
    if (!window.confirm(`Delete this ${name} transaction? This cannot be undone.`)) return;
    try {
      await deleteTransaction(record.id, record.revision ?? 1);
      setDeleteError('');
      setMessage('Transaction deleted.');
    } catch (error) {
      setDeleteError(
        error instanceof StaleTransactionError
          ? error.message
          : 'Could not delete this transaction. Your data has not been changed.',
      );
    }
  }
  async function exportData() {
    setExporting(true);
    try {
      await downloadJsonExport();
      setMessage('Your JSON export is ready. It contains private financial information.');
    } catch {
      setMessage('Export could not be prepared. Check browser storage and try again.');
    } finally {
      setExporting(false);
    }
  }
  const clearFilters = () => {
    setKind('all');
    setCategoryId('all');
    setStoredCategoryFilter('all');
    setPage(0);
  };

  return (
    <section className="transactions-page" aria-labelledby="transactions-title">
      <header className="transactions-header">
        <div>
          <p className="eyebrow">Your records</p>
          <h1 id="transactions-title">Transactions</h1>
          <p className="page-lede">Record income and expenses privately in this browser.</p>
        </div>
        <div className="header-actions">
          <button
            className="button button-secondary"
            type="button"
            onClick={() => {
              void exportData();
            }}
            disabled={exporting}
          >
            {exporting ? 'Preparing export…' : 'Export JSON'}
          </button>
          <button
            ref={addButtonRef}
            className="button button-primary"
            type="button"
            onClick={openCreate}
          >
            ＋ Add transaction
          </button>
        </div>
      </header>
      <p className="export-note">
        Export creates a JSON copy of your local data. This file contains private financial
        information; store it somewhere safe.
      </p>
      <section className="transaction-controls" aria-label="Transaction month and filters">
        <div className="month-control">
          <button
            type="button"
            className="month-arrow"
            aria-label="Previous month"
            onClick={() => {
              setMonth(shiftMonth(month, -1));
              setPage(0);
            }}
          >
            ‹
          </button>
          <h2 aria-live="polite">{monthName}</h2>
          <button
            type="button"
            className="month-arrow"
            aria-label="Next month"
            onClick={() => {
              setMonth(shiftMonth(month, 1));
              setPage(0);
            }}
          >
            ›
          </button>
        </div>
        <div className="filter-fields">
          <div>
            <label htmlFor="transaction-kind-filter">Type</label>
            <select
              id="transaction-kind-filter"
              value={kind}
              onChange={(event) => {
                setKind(event.target.value as 'all' | TransactionKind);
                setPage(0);
              }}
            >
              <option value="all">All types</option>
              <option value="expense">Expenses</option>
              <option value="income">Income</option>
            </select>
          </div>
          <div>
            <label htmlFor="transaction-category-filter">Category</label>
            <select
              id="transaction-category-filter"
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                setStoredCategoryFilter(event.target.value);
                setPage(0);
              }}
            >
              <option value="all">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="text-button clear-filter"
            onClick={clearFilters}
            disabled={kind === 'all' && categoryId === 'all'}
          >
            Clear filters
          </button>
        </div>
      </section>
      <div className="result-line">
        <p aria-live="polite">
          {filtered.length} {filtered.length === 1 ? 'transaction' : 'transactions'} in {monthName}
        </p>
        <p className="privacy-inline">Saved on this device</p>
      </div>
      {message && (
        <div className="transaction-message" role="status">
          {message}
          {outsideMonth && (
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setMonth(outsideMonth);
                setPage(0);
                setOutsideMonth('');
              }}
            >
              View that month
            </button>
          )}
        </div>
      )}
      {deleteError && (
        <p className="save-error" role="alert">
          {deleteError}
        </p>
      )}
      {filtered.length ? (
        <>
          <div className="transaction-table-wrap">
            <table className="transaction-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Category</th>
                  <th scope="col">Note</th>
                  <th scope="col">Type</th>
                  <th scope="col" className="amount-cell">
                    Amount
                  </th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((record) => (
                  <tr key={record.id}>
                    <td data-label="Date">{dateLabel(record.date, settings.locale)}</td>
                    <td data-label="Category">
                      {categoryById.get(record.categoryId)?.name ?? 'Unavailable category'}
                    </td>
                    <td data-label="Note" className="transaction-note-cell">
                      {record.note || <span className="muted-value">—</span>}
                    </td>
                    <td data-label="Type">
                      <span className={`kind-pill ${record.kind}`}>
                        {record.kind === 'income' ? 'Income' : 'Expense'}
                      </span>
                    </td>
                    <td data-label="Amount" className={`amount-cell ${record.kind}`}>
                      {record.kind === 'expense' ? '−' : '+'}
                      {formatMoney(record.amountMinor, settings.currency, settings.locale)}
                    </td>
                    <td className="row-actions">
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => openEdit(record)}
                        aria-label={`Edit ${categoryById.get(record.categoryId)?.name ?? ''} transaction on ${record.date}`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="text-button danger-text"
                        onClick={() => {
                          void remove(record);
                        }}
                        aria-label={`Delete ${categoryById.get(record.categoryId)?.name ?? ''} transaction on ${record.date}`}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav className="pagination" aria-label="Transaction pages">
            <span>
              Page {page + 1} of {pageCount}
            </span>
            <button
              className="button button-secondary"
              type="button"
              disabled={page === 0}
              onClick={() => setPage((value) => value - 1)}
            >
              Previous
            </button>
            <button
              className="button button-secondary"
              type="button"
              disabled={page + 1 >= pageCount}
              onClick={() => setPage((value) => value + 1)}
            >
              Next
            </button>
          </nav>
        </>
      ) : (
        <div className="transactions-empty">
          <div className="empty-icon" aria-hidden="true">
            ↕
          </div>
          <h2>
            {transactions.length ? 'No transactions match these filters' : 'No transactions yet'}
          </h2>
          <p>
            {transactions.length
              ? 'Try another category or clear your filters.'
              : `No transactions have been recorded for ${monthName}. Add one when you’re ready.`}
          </p>
          <div className="empty-actions">
            {transactions.length ? (
              <button className="button button-secondary" type="button" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <button className="button button-primary" type="button" onClick={openCreate}>
                Add your first transaction
              </button>
            )}
          </div>
        </div>
      )}
      {formOpen && (
        <TransactionForm
          record={formRecord}
          categories={categories}
          currency={settings.currency}
          locale={settings.locale}
          onClose={() => setFormOpen(false)}
          onSaved={saved}
        />
      )}
    </section>
  );
}
