"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";

import type { BloodRequest } from "../../../../../types/blood-request";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";

interface DeleteDonationRequestDialogProps {
  request: BloodRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requesterEmail: string;
  onDeleted?: () => void;
}

/** Reusable delete-confirmation dialog for donation requests (DELETE /donations/:id). */
export function DeleteDonationRequestDialog({
  request,
  open,
  onOpenChange,
  requesterEmail,
  onDeleted,
}: DeleteDonationRequestDialogProps) {
  const [isDeleting, setIsDeleting] = React.useState(false);

  const handleDelete = async () => {
    if (!request || isDeleting) return;
    setIsDeleting(true);
    try {
      const payload = await apiFetch<{ message?: string }>(
        `/api/v1/donations/${encodeURIComponent(request._id)}`,
        {
          method: "DELETE",
          body: { requesterEmail },
        },
      );

      toast.success(payload.message ?? "Donation request deleted successfully");
      onOpenChange(false);
      onDeleted?.();
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Failed to delete donation request.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isDeleting) onOpenChange(nextOpen);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete donation request?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes the request for {request?.recipientName}{" "}
            at {request?.hospitalName}. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}
            className="rounded-xl"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isDeleting}
            aria-busy={isDeleting}
            onClick={handleDelete}
            className="rounded-xl bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500"
          >
            {isDeleting ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <Trash2 aria-hidden="true" />
            )}
            {isDeleting ? "Deleting…" : "Delete Request"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
