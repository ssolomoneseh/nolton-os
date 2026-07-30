"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { updateInvoiceStatus } from "@/lib/actions/finances";
import type { InvoiceStatus } from "@/lib/types";

const STATUSES: InvoiceStatus[] = ["Draft", "Sent", "Paid", "Overdue"];

export function InvoiceStatusSelect({ invoiceId, status }: { invoiceId: string; status: InvoiceStatus }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleChange(next: InvoiceStatus) {
    startTransition(async () => {
      await updateInvoiceStatus(invoiceId, next);
      router.refresh();
    });
  }

  return (
    <select
      className="input !py-1 !text-xs !w-auto"
      value={status}
      disabled={pending}
      onChange={(e) => handleChange(e.target.value as InvoiceStatus)}
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>{s}</option>
      ))}
    </select>
  );
}
