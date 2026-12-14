"use client";

export default function AppError() {
  return (
    <div className="card text-center">
      <h1 className="font-display text-2xl font-semibold">Could not load this page.</h1>
      <p className="mt-2 text-sm text-muted">
        The database did not answer. Nothing was changed — try again.
      </p>
      <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-4">
        Try again
      </button>
    </div>
  );
}
