import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CURRENCIES, formatMoney } from '../domain/money';
import { requestPersistentStorage } from '../services/initialize';
import { saveInitialCurrency } from '../services/settings';
import { useUIStore } from '../state/uiStore';
import { ErrorPanel } from './Feedback';

const LOCALES = [
  { code: 'en-US', name: 'English (United States)' },
  { code: 'en-GB', name: 'English (United Kingdom)' },
  { code: 'fr-FR', name: 'Français' },
  { code: 'es-ES', name: 'Español' },
];

export function SetupPage({ onCompleted }: { onCompleted: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [locale, setLocale] = useState('en-US');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const selected = useMemo(
    () =>
      CURRENCIES.find(
        (item) =>
          item.code === query.trim().toUpperCase() ||
          `${item.name} — ${item.code} (${item.symbol})`.toLowerCase() ===
            query.trim().toLowerCase(),
      ),
    [query],
  );
  const suggestions = CURRENCIES.filter((item) =>
    `${item.name} ${item.code}`.toLowerCase().includes(query.toLowerCase()),
  );
  const preview = selected ? formatMoney(BigInt('123456'), selected.code, locale) : '';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || saving) return;
    setSaving(true);
    setError('');
    try {
      const persistenceRequest = requestPersistentStorage();
      await saveInitialCurrency(selected.code, locale);
      void persistenceRequest.then((persistenceResult) => {
        const notice =
          persistenceResult === 'granted'
            ? 'Browser storage is marked persistent, but clearing browser data can still remove it.'
            : persistenceResult === 'declined'
              ? 'Your browser did not grant persistent storage. Browser data can be removed at any time.'
              : 'Persistent storage is unavailable. Browser data can be removed at any time.';
        useUIStore.getState().setPersistenceNotice(notice);
      });
      onCompleted();
      navigate('/', { replace: true });
    } catch {
      setError(
        'Your currency could not be saved. Nothing has been marked as set up. Check browser storage and try again.',
      );
      setSaving(false);
    }
  }

  return (
    <div className="setup-shell">
      <header className="setup-header">
        <a className="brand" href="/setup" aria-label="Budget Tracker home">
          <span className="brand-mark" aria-hidden="true">
            ▥
          </span>
          Budget Tracker
        </a>
        <span className="setup-step">
          <span>1</span> Welcome &amp; currency
        </span>
      </header>
      <main className="setup-main">
        <section className="setup-intro" aria-labelledby="welcome-title">
          <div className="eyebrow">A little clarity, every month</div>
          <h1 id="welcome-title">
            A clearer picture
            <br className="desktop-break" /> of your money.
          </h1>
          <p className="lede">
            Less guesswork. More peace of mind. Make room for what matters with a simple view of
            your monthly spending.
          </p>
          <ul className="feature-list">
            <li>
              <span aria-hidden="true">＋</span>Record income and everyday expenses
            </li>
            <li>
              <span aria-hidden="true">▤</span>Set budgets for each spending category
            </li>
            <li>
              <span aria-hidden="true">▥</span>See where your money goes each month
            </li>
          </ul>
          <aside className="privacy-callout">
            <span className="privacy-icon" aria-hidden="true">
              ✓
            </span>
            <div>
              <h2>
                Your records stay in this browser.
                <br />
                No account or bank connection needed.
              </h2>
              <p>
                Records are saved locally. Clearing browser data removes them, and they won’t appear
                on another device. Export a backup from Settings.
              </p>
            </div>
          </aside>
        </section>
        <section className="setup-card" aria-labelledby="setup-title">
          <p className="card-kicker">Your starting point</p>
          <h2 id="setup-title">First, choose your currency.</h2>
          <p className="card-description">
            Start with a clean slate. No accounts to connect, no transactions added for you.
          </p>
          <form onSubmit={submit}>
            <div className="field-label">
              <label htmlFor="currency">Currency</label>
              <span>Required</span>
            </div>
            <input
              id="currency"
              list="currency-list"
              type="search"
              aria-describedby="currency-help currency-policy"
              autoComplete="off"
              placeholder="Search currency name or code"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <datalist id="currency-list">
              {suggestions.map((item) => (
                <option key={item.code} value={`${item.name} — ${item.code} (${item.symbol})`} />
              ))}
            </datalist>
            <p className="field-help" id="currency-help">
              Search by name or ISO code. You choose; we don’t use your location.
            </p>
            <label className="locale-label" htmlFor="locale">
              Number and date format
            </label>
            <select id="locale" value={locale} onChange={(event) => setLocale(event.target.value)}>
              {LOCALES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
            {selected ? (
              <div className="money-preview" aria-label={`${selected.name} precision preview`}>
                <div>
                  <p>Your amounts will look like this</p>
                  <strong>{preview}</strong>
                </div>
                <div className="precision">
                  <strong>{selected.code}</strong>
                  {selected.fractionDigits} decimal places
                </div>
              </div>
            ) : (
              <p className="field-help selection-help">
                Choose a currency code to preview its amount precision.
              </p>
            )}
            <p className="currency-policy" id="currency-policy">
              One currency for all your records. Changing currency does not convert amounts; it can
              only be changed before adding financial records.
            </p>
            {error && <ErrorPanel title="Could not finish setup">{error}</ErrorPanel>}
            <button
              className="button button-primary full-width"
              type="submit"
              disabled={!selected || saving}
            >
              {saving ? 'Saving locally…' : 'Start tracking'} <span aria-hidden="true">→</span>
            </button>
            <p className="continue-note">Your records are saved in this browser profile only.</p>
          </form>
        </section>
      </main>
      <footer className="setup-footer">▣ &nbsp; Your money. Your records. Your control.</footer>
    </div>
  );
}
