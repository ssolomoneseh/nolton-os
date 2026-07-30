import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  accent,
  hint,
}: {
  label: string;
  value: ReactNode;
  accent?: "gold" | "red" | "evergreen";
  hint?: string;
}) {
  const accentClass =
    accent === "red"
      ? "text-red-600"
      : accent === "gold"
      ? "text-gold-dark"
      : "text-evergreen";

  return (
    <div className="card p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-evergreen-dark/50">
        {label}
      </p>
      <p className={`text-3xl font-heading font-semibold mt-2 ${accentClass}`}>
        {value}
      </p>
      {hint && <p className="text-xs text-evergreen-dark/40 mt-1">{hint}</p>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card p-10 text-center">
      <p className="font-heading text-lg text-evergreen-dark">{title}</p>
      {description && (
        <p className="text-sm text-evergreen-dark/60 mt-1 max-w-md mx-auto">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="card p-6 border-red-200 bg-red-50/50">
      <p className="text-sm text-red-700 font-medium">
        Something went wrong loading this data.
      </p>
      <p className="text-xs text-red-600/80 mt-1">{message}</p>
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="card h-16 bg-evergreen/5" />
      ))}
    </div>
  );
}

export function ProgressBar({
  value,
  colorClass,
}: {
  value: number;
  colorClass?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="w-full h-2 rounded-full bg-evergreen/10 overflow-hidden">
      <div
        className={`h-full rounded-full ${colorClass ?? "bg-gold"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function goalProgressColor(pct: number): string {
  if (pct >= 75) return "bg-emerald-500";
  if (pct >= 40) return "bg-amber-500";
  return "bg-red-500";
}

export function Badge({
  children,
  color = "neutral",
}: {
  children: ReactNode;
  color?: "neutral" | "gold" | "green" | "red" | "amber" | "evergreen";
}) {
  const colors: Record<string, string> = {
    neutral: "bg-evergreen/8 text-evergreen-dark",
    gold: "bg-gold/15 text-gold-dark",
    green: "bg-emerald-100 text-emerald-700",
    red: "bg-red-100 text-red-700",
    amber: "bg-amber-100 text-amber-700",
    evergreen: "bg-evergreen text-white",
  };
  return <span className={`badge ${colors[color]}`}>{children}</span>;
}

export function priorityColor(priority: string): "neutral" | "amber" | "red" {
  if (priority === "High") return "red";
  if (priority === "Med") return "amber";
  return "neutral";
}

export function statusColor(status: string): "neutral" | "gold" | "green" {
  if (status === "Done") return "green";
  if (status === "In Progress") return "gold";
  return "neutral";
}

export function projectStatusColor(
  status: string
): "green" | "gold" | "neutral" | "red" {
  if (status === "Active") return "green";
  if (status === "Proposal") return "gold";
  if (status === "On Hold") return "red";
  return "neutral";
}
