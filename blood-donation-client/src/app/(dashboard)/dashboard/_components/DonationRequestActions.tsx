"use client";

import Link from "next/link";
import { Eye, Pencil, Trash2 } from "lucide-react";

import type { BloodRequest } from "../../../../../types/blood-request";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Pending/in-progress requests can be edited or deleted; done/canceled are view-only. */
export function isModifiableRequest(request: BloodRequest) {
  return request.status === "pending" || request.status === "inprogress";
}

interface DonationRequestActionsProps {
  request: BloodRequest;
  onEdit: (request: BloodRequest) => void;
  onDelete: (request: BloodRequest) => void;
}

/**
 * Row actions shared by the donor overview and My Donation Requests list:
 * View (always), Edit + Delete (pending/in-progress only).
 */
export function DonationRequestActions({
  request,
  onEdit,
  onDelete,
}: DonationRequestActionsProps) {
  return (
    <div className="flex items-center justify-end gap-1.5">
      <Link
        href={`/donations/${request._id}`}
        aria-label={`View details for ${request.recipientName}`}
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "h-8 rounded-lg px-3",
        )}
      >
        <Eye aria-hidden="true" className="size-3.5" />
        View
      </Link>

      {isModifiableRequest(request) && (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEdit(request)}
            aria-label={`Edit request for ${request.recipientName}`}
            className="h-8 rounded-lg px-3"
          >
            <Pencil aria-hidden="true" className="size-3.5" />
            Edit
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onDelete(request)}
            aria-label={`Delete request for ${request.recipientName}`}
            className="h-8 rounded-lg border-red-200 px-3 text-red-700 hover:bg-red-50 hover:text-red-800 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
          >
            <Trash2 aria-hidden="true" className="size-3.5" />
            Delete
          </Button>
        </>
      )}
    </div>
  );
}
