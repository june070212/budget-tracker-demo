import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { CURRENCIES, currencyDefinition } from '../../domain/money';
import { downloadJsonExport, eraseAllLocalData } from '../../services/data';
import { updateCurrency } from '../../services/settings';
import { ErrorPanel, Loading } from '../../shared/Feedback';
import './settings.css';

export function SettingsPage() {
  const [retry, setRetry] = useState(0);
  const [exportStatus, setExportStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [eraseOpen, setEraseOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [eraseError, setEraseError] = useState('');
  const [currencyError, setCurrencyError] = useState('');
  const [erasing, setErasing] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const data = useLiveQuery(async () => {
    try {
      const [settings, transactionCount, budgetCount] = await Promise.all([
        db.settings.get('primary'),
        db.transactions.count(),
        db.budgets.count(),
      ]);
      if (!settings) return null;
      return { settings, hasRecords: transactionCount > 0 || budgetCount > 0 };
    } catch {
      return undefined;
    }
  }, [retry]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (eraseOpen && !dialog.open) dialog.showModal();
    if (!eraseOpen && dialog.open) dialog.close();
  }, [eraseOpen]);

  if (data === undefined)
    return (
      <ErrorPanel title="Settings could not be read" onRetry={() => setRetry((value) => value + 1)}>
        Your local data has not been changed. Check browser storage and try again.
      </ErrorPanel>
    );
  if (!data) return <Loading label="Loading privacy and data settings…" />;
  const currency = currencyDefinition(data.settings.currency);

  const changeCurrency = async (value: string) => {
    if (value === data.settings.currency) return;
    setCurrencyError('');
    try {
      await updateCurrency(value);
    } catch (error) {
      setCurrencyError(error instanceof Error ? error.message : 'Currency could not be changed.');
    }
  };

  async function exportData() {
    setExportStatus('idle');
    try {
      await downloadJsonExport();
      setExportStatus('success');
    } catch {
      setExportStatus('error');
    }
  }

  async function eraseData() {
    if (confirmation !== 'DELETE' || erasing) return;
    setErasing(true);
    setEraseError('');
    try {
      await eraseAllLocalData();
      window.location.assign('/setup');
    } catch {
      setEraseError(
        'Local data could not be erased. The storage transaction was not completed; your records should remain unchanged. Check browser storage and try again.',
      );
      setErasing(false);
    }
  }

  return (
    <section className="settings-page" aria-labelledby="page-title">
      <header className="settings-heading">
        <p className="eyebrow">Your workspace / Settings</p>
        <h1 id="page-title">Settings and backup</h1>
        <p>A few essentials to keep your budget yours.</p>
      </header>
      <div className="settings-cards">
        <section className="settings-card" aria-labelledby="currency-title">
          <div className="settings-card-body">
            <div className="settings-section-heading">
              <span aria-hidden="true">◉</span>
              <h2 id="currency-title">Currency</h2>
              <span className="settings-badge">{data.hasRecords ? 'Locked' : 'Can change'}</span>
            </div>
            <div className="currency-fields">
              <div>
                <label className="settings-label" htmlFor="settings-currency">
                  Budget currency
                </label>
                <select
                  id="settings-currency"
                  value={currency.code}
                  disabled={data.hasRecords}
                  onChange={(event) => void changeCurrency(event.target.value)}
                  aria-describedby="currency-help"
                >
                  {CURRENCIES.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.code} — {item.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="settings-label">Symbol</span>
                <strong className="settings-value">{currency.symbol}</strong>
              </div>
              <div>
                <span className="settings-label">Precision</span>
                <strong className="settings-value">{currency.fractionDigits} decimal places</strong>
              </div>
            </div>
            <p className="settings-help" id="currency-help">
              {data.hasRecords
                ? 'Currency is locked after a transaction or monthly budget exists. No conversion is performed.'
                : 'You can change currency until you save a transaction or budget. No conversion is performed.'}
            </p>
            {currencyError && (
              <p className="settings-error" role="alert">
                {currencyError}
              </p>
            )}
          </div>
        </section>

        <section className="settings-card" aria-labelledby="local-title">
          <div className="settings-card-body">
            <div className="settings-section-heading">
              <span aria-hidden="true">▣</span>
              <h2 id="local-title">Local storage</h2>
            </div>
            <h3>Saved in this browser only</h3>
            <p>
              Other devices, browser profiles and household members do not share these records.
              There are no accounts or cloud sync.
            </p>
            <p className="settings-reminder">
              Clearing site data or losing access to this browser profile can permanently remove
              your records. Persistent storage may be requested, but it does not guarantee
              retention.
            </p>
            <p>
              Budget Tracker does not guarantee offline operation. Your records are stored in this
              browser’s IndexedDB; they are not sent to a financial-data server.
            </p>
          </div>
        </section>

        <section className="settings-card settings-backup" aria-labelledby="backup-title">
          <div className="settings-card-body">
            <div className="settings-section-heading">
              <span aria-hidden="true">⇩</span>
              <h2 id="backup-title">Back up your budget</h2>
              <span className="settings-optional">Optional</span>
            </div>
            <p>
              Export settings, categories, transactions and monthly budgets as a versioned JSON
              file. Monetary amounts are stored as decimal integer strings.
            </p>
            <button
              type="button"
              className="button button-primary settings-export"
              onClick={() => void exportData()}
            >
              Export JSON
            </button>
            <p className="settings-privacy">
              This file contains private financial information. Store it somewhere safe.
            </p>
            <p className="settings-export-note">
              Your browser may download the file or show a save sheet. “Export prepared” only means
              the browser download was requested; the file has not been independently verified.
            </p>
            {exportStatus === 'success' && (
              <p className="settings-status" role="status" aria-live="polite">
                Export prepared. Check your browser’s downloads or save sheet.
              </p>
            )}
            {exportStatus === 'error' && (
              <div className="settings-error" role="alert">
                <strong>Export could not be prepared.</strong> Your records remain in this browser.{' '}
                <button className="settings-retry" type="button" onClick={() => void exportData()}>
                  Retry export
                </button>
              </div>
            )}
          </div>
          <footer className="settings-card-footer">
            Export does not add cloud sync. Importing or restoring backups is not available in this
            version.
          </footer>
        </section>

        <section className="settings-card settings-danger-card" aria-labelledby="erase-title">
          <div className="settings-card-body">
            <h2 id="erase-title">Erase local data</h2>
            <p>
              Permanently erase this browser profile’s settings, categories, transactions and
              monthly budgets. This cannot be undone. Export a copy first if you may need one;
              exports cannot be restored in this version.
            </p>
            <button
              className="button settings-erase-button"
              type="button"
              onClick={() => {
                setConfirmation('');
                setEraseError('');
                setEraseOpen(true);
              }}
            >
              Erase all local data
            </button>
          </div>
        </section>

        <details className="settings-help-section">
          <summary>Help and data questions</summary>
          <div>
            <h2>Where is my data stored?</h2>
            <p>
              Financial records stay in IndexedDB in this browser profile on this device. They are
              not shared with another profile or device. Clearing browser/site data can remove them.
            </p>
            <h3>Does this work offline?</h3>
            <p>
              Offline operation is not guaranteed. Budget Tracker does not send financial records to
              a server.
            </p>
            <h3>What does Export JSON contain?</h3>
            <p>
              The versioned JSON file includes settings, categories, transactions and monthly
              budgets. Amounts use decimal integer strings. Treat the file as private financial
              information.
            </p>
            <h3>Can I import a backup or restore it here?</h3>
            <p>
              No. Import and restore are not available in this version, and export does not create
              cloud backup or cross-device sync.
            </p>
            <h3>Can I change my currency?</h3>
            <p>
              Currency can change only before any transaction or budget is saved. Changing it never
              converts existing amounts.
            </p>
          </div>
        </details>
      </div>
      <p className="settings-footnote">
        Your financial data stays on this device. Export files are prepared in your browser.
      </p>

      <dialog
        ref={dialogRef}
        className="erase-dialog"
        aria-labelledby="erase-dialog-title"
        onCancel={() => setEraseOpen(false)}
        onClose={() => setEraseOpen(false)}
      >
        <form
          method="dialog"
          className="erase-dialog-content"
          onSubmit={(event) => event.preventDefault()}
        >
          <p className="eyebrow">Irreversible action</p>
          <h2 id="erase-dialog-title">Erase all local data?</h2>
          <p>
            This permanently removes all settings, categories, transactions and monthly budgets from
            this browser. There is no import or restore.
          </p>
          <label htmlFor="erase-confirmation">
            Type <strong>DELETE</strong> to confirm
          </label>
          <input
            id="erase-confirmation"
            autoFocus
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
          />
          {eraseError && (
            <p className="settings-error" role="alert">
              {eraseError}
            </p>
          )}
          <div className="erase-actions">
            <button
              className="button button-secondary"
              type="button"
              disabled={erasing}
              onClick={() => setEraseOpen(false)}
            >
              Cancel
            </button>
            <button
              className="button settings-erase-button"
              type="button"
              disabled={confirmation !== 'DELETE' || erasing}
              onClick={() => void eraseData()}
            >
              {erasing ? 'Erasing…' : 'Permanently erase'}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
