import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper px-4">
      <div className="card p-8 max-w-md text-center">
        <h1 className="text-lg font-heading font-semibold text-evergreen-dark">Page not found</h1>
        <p className="text-sm text-evergreen-dark/60 mt-2">
          The page you're looking for doesn't exist or may have been moved.
        </p>
        <Link href="/" className="btn-primary mt-5 inline-flex">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
