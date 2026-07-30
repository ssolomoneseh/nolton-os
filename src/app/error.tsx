"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-paper px-4">
      <div className="card p-8 max-w-md text-center">
        <h1 className="text-lg font-heading font-semibold text-evergreen-dark">
          Something went wrong
        </h1>
        <p className="text-sm text-evergreen-dark/60 mt-2">
          {error.message || "An unexpected error occurred. Please try again."}
        </p>
        <button onClick={reset} className="btn-primary mt-5">
          Try again
        </button>
      </div>
    </div>
  );
}
