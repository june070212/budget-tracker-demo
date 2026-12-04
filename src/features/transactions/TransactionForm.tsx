import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { Category, Transaction, TransactionKind } from '../../domain/models';
import {
  TRANSACTION_NOTE_LIMIT,
  validateTransactionInput,
  type TransactionFieldErrors,
  type TransactionInput,
} from '../../domain/transactionValidation';
import { saveTransaction, StaleTransactionError } from '../../services/finance';

interface Props {
  categories: Category[];
  currency: string;
  locale: string;
  record?: Transaction;
  onClose: () => void;
  onSaved: (record: Transaction) => void;
}

function initialInput(record: Transaction | undefined, categories: Category[]): TransactionInput {
  const today = new Date();
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  if (!record)
    return {
      kind: 'expense',
      amount: '',
      categoryId: categories.find((category) => category.kind === 'expense')?.id ?? '',
      date: localToday,
      note: '',
    };
  const digits = new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions()
    .maximumFractionDigits;
  const scale = BigInt(`1${'0'.repeat(digits)}`);
  const whole = record.amountMinor / scale;
  const fraction = (record.amountMinor % scale).toString().padStart(digits, '0');
  return {
    kind: record.kind,
    amount: digits ? `${whole}.${fraction}` : whole.toString(),
    categoryId: record.categoryId,
    date: record.date,
    note: record.note,
  };
}

export function TransactionForm({ categories, currency, locale, record, onClose, onSaved }: Props) {
  const [values, setValues] = useState<TransactionInput>(() => initialInput(record, categories));
  const originalValues = useRef(values);
  const [errors, setErrors] = useState<TransactionFieldErrors>({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const amountRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const relevantCategories = useMemo(
    () => categories.filter((category) => category.kind === values.kind),
    [categories, values.kind],
  );
  const precision = new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions()
    .maximumFractionDigits;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);
  useEffect(() => {
    amountRef.current?.focus();
  }, []);
  useEffect(() => {
    if (attempted) errorSummaryRef.current?.focus();
  }, [errors, attempted]);

  const setField = <K extends keyof TransactionInput>(key: K, value: TransactionInput[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setSaveError('');
  };

  function requestClose() {
    const pristine = JSON.stringify(values) === JSON.stringify(originalValues.current);
    if (!pristine && !window.confirm('Discard your unsaved transaction changes?')) return;
    onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    const validation = validateTransactionInput(values, categories, currency);
    setErrors(validation);
    if (Object.keys(validation).length) return;
    setSaving(true);
    setSaveError('');
    try {
      const saved = await saveTransaction(values, categories, currency, record);
      onSaved(saved);
    } catch (error) {
      setSaveError(
        error instanceof StaleTransactionError
          ? `${error.message} Your unsaved form values are still here.`
          : `Could not save this transaction. Your entries are still here. ${error instanceof Error ? error.message : 'Check browser storage and try again.'}`,
      );
    } finally {
      setSaving(false);
    }
  }

  const amountHelp =
    precision === 0
      ? 'Enter a whole amount with no decimal places.'
      : `Enter up to ${precision} decimal ${precision === 1 ? 'place' : 'places'}; amounts are never rounded.`;
  const errorItems = Object.entries(errors).filter(
    (entry): entry is [keyof TransactionInput, string] => Boolean(entry[1]),
  );

  return (
    <dialog
      ref={dialogRef}
      className="transaction-dialog"
      aria-labelledby="transaction-dialog-title"
      onClick={(event) => {
        if (event.target === dialogRef.current) requestClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
    >
      <div className="dialog-heading">
        <div>
          <p className="eyebrow">{record ? 'Edit entry' : 'Manual entry'}</p>
          <h2 id="transaction-dialog-title">{record ? 'Edit transaction' : 'Add transaction'}</h2>
        </div>
        <button
          className="icon-button"
          type="button"
          aria-label="Close transaction form"
          onClick={requestClose}
        >
          ×
        </button>
      </div>
      <form
        noValidate
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        {errorItems.length > 0 && (
          <div
            className="validation-summary"
            role="alert"
            tabIndex={-1}
            ref={errorSummaryRef}
            aria-labelledby="validation-title"
          >
            <h3 id="validation-title">There’s a problem with this transaction</h3>
            <ul>
              {errorItems.map(([field, message]) => (
                <li key={field}>
                  <a href={`#transaction-${field}`}>{message}</a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <fieldset className="kind-selector">
          <legend>
            Transaction type <span aria-hidden="true">*</span>
          </legend>
          <div className="segmented-control">
            {(['expense', 'income'] as TransactionKind[]).map((kind) => (
              <button
                key={kind}
                type="button"
                aria-pressed={values.kind === kind}
                onClick={() => {
                  const next = categories.find((category) => category.kind === kind);
                  setValues((current) => ({ ...current, kind, categoryId: next?.id ?? '' }));
                  setErrors((current) => ({ ...current, categoryId: undefined }));
                }}
              >
                {kind === 'expense' ? 'Expense' : 'Income'}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="form-field">
          <label htmlFor="transaction-amount">
            Amount <span aria-hidden="true">*</span>
          </label>
          <div className="amount-input-wrap">
            <span aria-hidden="true">
              {
                new Intl.NumberFormat(locale, {
                  style: 'currency',
                  currency,
                  currencyDisplay: 'narrowSymbol',
                })
                  .formatToParts(0)
                  .find((part) => part.type === 'currency')?.value
              }
            </span>
            <input
              ref={amountRef}
              id="transaction-amount"
              name="amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              required
              placeholder={precision ? `0.${'0'.repeat(precision)}` : '0'}
              value={values.amount}
              aria-required="true"
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={`amount-help${errors.amount ? ' amount-error' : ''}`}
              onChange={(event) => setField('amount', event.target.value)}
            />
          </div>
          <p className="field-help" id="amount-help">
            {amountHelp}
          </p>
          {errors.amount && (
            <p className="field-error" id="amount-error">
              {errors.amount}
            </p>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="transaction-category">
            Category <span aria-hidden="true">*</span>
          </label>
          <select
            id="transaction-category"
            value={values.categoryId}
            required
            aria-required="true"
            aria-invalid={Boolean(errors.categoryId)}
            aria-describedby={errors.categoryId ? 'category-error' : undefined}
            onChange={(event) => setField('categoryId', event.target.value)}
          >
            <option value="">Choose a category</option>
            {relevantCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {errors.categoryId && (
            <p className="field-error" id="category-error">
              {errors.categoryId}
            </p>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="transaction-date">
            Date <span aria-hidden="true">*</span>
          </label>
          <input
            id="transaction-date"
            type="date"
            value={values.date}
            required
            aria-required="true"
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? 'date-error' : undefined}
            onChange={(event) => setField('date', event.target.value)}
          />
          {errors.date && (
            <p className="field-error" id="date-error">
              {errors.date}
            </p>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="transaction-note">
            Note <span className="label-optional">Optional</span>
          </label>
          <textarea
            id="transaction-note"
            rows={3}
            maxLength={TRANSACTION_NOTE_LIMIT}
            value={values.note}
            aria-invalid={Boolean(errors.note)}
            aria-describedby={`note-count${errors.note ? ' note-error' : ''}`}
            onChange={(event) => setField('note', event.target.value)}
          />
          <div className="note-meta">
            <span>
              {errors.note && (
                <span className="field-error" id="note-error">
                  {errors.note}
                </span>
              )}
            </span>
            <span id="note-count">
              {values.note.length}/{TRANSACTION_NOTE_LIMIT}
            </span>
          </div>
        </div>
        {saveError && (
          <p className="save-error" role="alert">
            {saveError}
          </p>
        )}
        <p className="form-storage-note">Saved only in this browser when you choose to save.</p>
        <div className="dialog-actions">
          <button
            className="button button-secondary"
            type="button"
            onClick={requestClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button className="button button-primary" type="submit" disabled={saving}>
            {saving ? 'Saving…' : record ? 'Save changes' : 'Save transaction'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
