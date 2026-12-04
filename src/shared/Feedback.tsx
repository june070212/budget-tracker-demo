import type { ReactNode } from 'react';

export function ErrorPanel({
  title,
  children,
  onRetry,
}: {
  title: string;
  children: ReactNode;
  onRetry?: () => void;
}) {
  return (
    <section className="error-panel" role="alert" aria-labelledby="error-title">
      <h2 id="error-title">{title}</h2>
      <div>{children}</div>
      {onRetry && (
        <button className="text-button" type="button" onClick={onRetry}>
          Retry storage check
        </button>
      )}
    </section>
  );
}

export function Loading({ label = 'Opening your local budget…' }: { label?: string }) {
  return (
    <div className="loading" role="status" aria-live="polite">
      {label}
    </div>
  );
}
