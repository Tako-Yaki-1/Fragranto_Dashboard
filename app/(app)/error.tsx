"use client";

export default function AppError() {
  return (
    <div className="card text-center">
      <h1 className="font-display text-2xl font-semibold">Something went wrong.</h1>
      <p className="mt-2 text-sm text-muted">
        This page could not load. If the site has been idle, the database may still be waking up, so
        try again in a few seconds.
      </p>
      <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-4">
        Try again
      </button>
    </div>
  );
}
