"use client";

import { useRouter } from "next/navigation";
import { deleteInvoice, deleteExpense } from "@/lib/actions/finances";
import { ConfirmModal } from "@/components/ConfirmModal";
import { TrashIcon } from "@/components/icons";

export function DeleteInvoiceButton({ invoiceId, number }: { invoiceId: string; number: string }) {
  const router = useRouter();
  return (
    <ConfirmModal
      title="Delete this invoice?"
      description={`Invoice ${number} will be permanently removed.`}
      confirmLabel="Delete"
      onConfirm={async () => {
        await deleteInvoice(invoiceId);
        router.refresh();
      }}
      trigger={(open) => (
        <button onClick={open} className="text-evergreen-dark/30 hover:text-red-600">
          <TrashIcon className="w-4 h-4" />
        </button>
      )}
    />
  );
}

export function DeleteExpenseButton({ expenseId, description }: { expenseId: string; description: string }) {
  const router = useRouter();
  return (
    <ConfirmModal
      title="Delete this expense?"
      description={`"${description}" will be permanently removed.`}
      confirmLabel="Delete"
      onConfirm={async () => {
        await deleteExpense(expenseId);
        router.refresh();
      }}
      trigger={(open) => (
        <button onClick={open} className="text-evergreen-dark/30 hover:text-red-600">
          <TrashIcon className="w-4 h-4" />
        </button>
      )}
    />
  );
}
