"use client";

import * as React from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { toast } from "sonner";
import {
  Ban,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Crown,
  Inbox,
  Loader2,
  Search,
  ShieldCheck,
  UserRound,
  UserX,
  Users,
  type LucideIcon,
} from "lucide-react";

import {
  type TUser,
  type TUserUpdate,
  type UserStatus,
} from "../../../../../types/user";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { getInitials } from "@/components/shared/UserMenu";
import { buildPageNumbers } from "@/lib/pagination";
import { cn } from "@/lib/utils";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

type Role = TUser["role"];
type StatusFilter = UserStatus | "all";

interface AllUsersResponse {
  users: TUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  counts: { all: number; active: number; blocked: number; volunteers: number };
}

const ROLE_OPTIONS: { value: Role; label: string; Icon: LucideIcon; classes: string }[] = [
  {
    value: "donor",
    label: "Donor",
    Icon: UserRound,
    classes: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300",
  },
  {
    value: "volunteer",
    label: "Volunteer",
    Icon: ShieldCheck,
    classes: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300",
  },
  {
    value: "admin",
    label: "Admin",
    Icon: Crown,
    classes: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  },
];

const STATUS_OPTIONS: { value: UserStatus; label: string; Icon: LucideIcon; classes: string }[] = [
  {
    value: "active",
    label: "Active",
    Icon: CheckCircle2,
    classes: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300",
  },
  {
    value: "blocked",
    label: "Blocked",
    Icon: Ban,
    classes: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  },
];

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

function userStatus(user: TUser): UserStatus {
  return user.status === "blocked" ? "blocked" : "active";
}

function StatCard({
  label,
  value,
  Icon,
  iconClasses,
  valueClassName,
}: {
  label: string;
  value: number;
  Icon: LucideIcon;
  iconClasses: string;
  valueClassName?: string;
}) {
  return (
    <motion.div
      variants={fadeUpVariants}
      className="rounded-3xl border border-border bg-card p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full",
            iconClasses,
          )}
        >
          <Icon aria-hidden="true" className="size-4.5" />
        </span>
      </div>
      <p
        className={cn(
          "mt-2 text-2xl font-bold tracking-tight tabular-nums text-foreground",
          valueClassName,
        )}
      >
        {value}
      </p>
    </motion.div>
  );
}

export function AllUsersList() {
  const reduceMotion = useReducedMotion();

  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [activeStatus, setActiveStatus] = React.useState<StatusFilter>("all");
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(5);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  const [users, setUsers] = React.useState<TUser[]>([]);
  const [counts, setCounts] = React.useState<AllUsersResponse["counts"]>({
    all: 0,
    active: 0,
    blocked: 0,
    volunteers: 0,
  });
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [updatingKey, setUpdatingKey] = React.useState<string | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchInput), 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      status: activeStatus,
      page: String(page),
      limit: String(perPage),
    });
    if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());

    fetch(`${API_BASE_URL}/api/v1/users/all-users?${params}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message =
            payload &&
            typeof payload === "object" &&
            "message" in payload &&
            typeof payload.message === "string"
              ? payload.message
              : "Failed to load users.";
          throw new Error(message);
        }
        const data = (payload as { data?: AllUsersResponse }).data;
        if (!data) throw new Error("Failed to load users.");
        setUsers(data.users ?? []);
        setCounts(
          data.counts ?? { all: 0, active: 0, blocked: 0, volunteers: 0 },
        );
        setTotal(data.total ?? 0);
        setTotalPages(Math.max(1, data.totalPages ?? 1));
      })
      .catch((caught) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(
          caught instanceof Error ? caught.message : "Failed to load users.",
        );
        setUsers([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [activeStatus, debouncedSearch, page, perPage, reloadNonce]);

  const refetchList = () => {
    setIsLoading(true);
    setError(null);
    setReloadNonce((nonce) => nonce + 1);
  };

  const handleUpdateField = async (
    targetUser: TUser,
    payload: Partial<Pick<TUserUpdate, "role" | "status">>,
    successMessage: string,
  ) => {
    const key = `${targetUser.email}:${Object.keys(payload)[0]}`;
    if (updatingKey) return;
    setUpdatingKey(key);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/users/${encodeURIComponent(targetUser.email)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data: unknown = await response.json().catch(() => null);
      const message =
        data &&
        typeof data === "object" &&
        "message" in data &&
        typeof data.message === "string"
          ? data.message
          : undefined;

      if (!response.ok) {
        throw new Error(message ?? "Failed to update user.");
      }

      toast.success(successMessage);
      refetchList();
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Failed to update user.",
      );
    } finally {
      setUpdatingKey(null);
    }
  };

  const listState = isLoading ? "loading" : total === 0 ? "empty" : "live";
  const showingFrom = total === 0 ? 0 : (page - 1) * perPage + 1;
  const showingTo = Math.min(page * perPage, total);
  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <motion.div
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div
        variants={fadeUpVariants}
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            All Users
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Manage registered donors, volunteers, and administrators.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 tabular-nums dark:bg-red-950 dark:text-red-300">
          {isLoading ? "…" : counts.all} Users
        </span>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total Users"
          value={counts.all}
          Icon={Users}
          iconClasses="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
        />
        <StatCard
          label="Active Users"
          value={counts.active}
          Icon={CheckCircle2}
          iconClasses="bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300"
        />
        <StatCard
          label="Blocked Users"
          value={counts.blocked}
          Icon={UserX}
          iconClasses="bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400"
          valueClassName="text-red-600 dark:text-red-400"
        />
        <StatCard
          label="Volunteers"
          value={counts.volunteers}
          Icon={ShieldCheck}
          iconClasses="bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400"
        />
      </div>

      {/* Table card */}
      <motion.section
        variants={fadeUpVariants}
        aria-label="All users"
        className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-5">
          <div className="relative w-full max-w-md">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value);
                setIsLoading(true);
                setError(null);
                setPage(1);
              }}
              placeholder="Search by name or email..."
              aria-label="Search by name or email"
              className="h-11 rounded-xl pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Filter by status"
              className="flex gap-2 overflow-x-auto pb-1"
            >
              {(
                [
                  { value: "all", label: "All" },
                  { value: "active", label: "Active" },
                  { value: "blocked", label: "Blocked" },
                ] as { value: StatusFilter; label: string }[]
              ).map((tab) => {
                const isActive = activeStatus === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setIsLoading(true);
                      setError(null);
                      setActiveStatus(tab.value);
                      setPage(1);
                    }}
                    className={cn(
                      "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      isActive
                        ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900"
                        : "border-border bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div
              aria-live="polite"
              className="hidden items-center rounded-full border border-border bg-muted/50 p-1 text-xs font-medium md:inline-flex"
            >
              {(
                [
                  { value: "live", label: "Live List" },
                  { value: "loading", label: "Loading" },
                  { value: "empty", label: "Empty" },
                ] as const
              ).map((segment) => (
                <span
                  key={segment.value}
                  className={cn(
                    "rounded-full px-2.5 py-1",
                    listState === segment.value
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                      : "text-muted-foreground",
                  )}
                >
                  {segment.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800/60">
                {["User", "Email", "Role", "Status"].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="px-4 py-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase first:pl-5 last:pr-5"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: perPage }).map((_, rowIndex) => (
                  <tr key={`skeleton-${rowIndex}`} aria-hidden="true">
                    {Array.from({ length: 4 }).map((__, cellIndex) => (
                      <td key={cellIndex} className="px-4 py-4 first:pl-5 last:pr-5">
                        <div className="h-4 animate-pulse rounded bg-muted" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan={4} className="px-5 py-14">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <CircleAlert aria-hidden="true" className="size-10 text-red-500" />
                      <p role="alert" className="text-sm font-medium text-foreground">
                        {error}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={refetchList}
                        className="rounded-lg"
                      >
                        Retry
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-14">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <span className="flex size-14 items-center justify-center rounded-full bg-muted">
                        <Inbox aria-hidden="true" className="size-7 text-muted-foreground" />
                      </span>
                      <p className="text-base font-semibold text-foreground">
                        No users found
                      </p>
                      <p className="max-w-sm text-sm text-muted-foreground">
                        {debouncedSearch.trim() || activeStatus !== "all"
                          ? "Try a different search term or status filter."
                          : "There are no registered users yet."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((user, index) => {
                  const roleOption =
                    ROLE_OPTIONS.find((option) => option.value === user.role) ??
                    ROLE_OPTIONS[0];
                  const statusValue = userStatus(user);
                  const statusOption =
                    STATUS_OPTIONS.find((option) => option.value === statusValue) ??
                    STATUS_OPTIONS[0];
                  const isUpdatingRole = updatingKey === `${user.email}:role`;
                  const isUpdatingStatus = updatingKey === `${user.email}:status`;

                  return (
                    <motion.tr
                      key={user._id}
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        delay: reduceMotion ? 0 : index * 0.05,
                        ease: "easeOut",
                      }}
                      className="transition-colors hover:bg-muted/40"
                    >
                      <td className="px-4 py-4 pl-5">
                        <div className="flex items-center gap-3">
                          <Avatar className="size-10 shrink-0">
                            {user.image ? (
                              <AvatarImage src={user.image} alt={user.name} />
                            ) : null}
                            <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
                              {getInitials(user)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="max-w-44 truncate text-sm font-semibold text-foreground">
                            {user.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="block max-w-56 truncate text-sm text-muted-foreground">
                          {user.email}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            disabled={isUpdatingRole}
                            aria-label={`Change role for ${user.name}`}
                            className={cn(
                              "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap transition-transform outline-none hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                              roleOption.classes,
                            )}
                          >
                            {isUpdatingRole ? (
                              <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                            ) : (
                              <roleOption.Icon aria-hidden="true" className="size-3.5" />
                            )}
                            {roleOption.label}
                            <ChevronDown aria-hidden="true" className="size-3.5 opacity-70" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="w-44">
                            {ROLE_OPTIONS.map((option) => {
                              const isCurrent = option.value === user.role;
                              return (
                                <DropdownMenuItem
                                  key={option.value}
                                  disabled={isCurrent || isUpdatingRole}
                                  onClick={() =>
                                    void handleUpdateField(
                                      user,
                                      { role: option.value },
                                      "User role updated successfully",
                                    )
                                  }
                                  className="cursor-pointer"
                                >
                                  <option.Icon aria-hidden="true" className="size-4" />
                                  {option.label}
                                  {isCurrent && (
                                    <Check aria-hidden="true" className="ml-auto size-4" />
                                  )}
                                </DropdownMenuItem>
                              );
                            })}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                      <td className="px-4 py-4 pr-5">
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            disabled={isUpdatingStatus}
                            aria-label={`Change status for ${user.name}`}
                            className={cn(
                              "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap transition-transform outline-none hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                              statusOption.classes,
                            )}
                          >
                            {isUpdatingStatus ? (
                              <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                            ) : (
                              <statusOption.Icon aria-hidden="true" className="size-3.5" />
                            )}
                            {statusOption.label}
                            <ChevronDown aria-hidden="true" className="size-3.5 opacity-70" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="w-40">
                            {STATUS_OPTIONS.map((option) => {
                              const isCurrent = option.value === statusValue;
                              return (
                                <DropdownMenuItem
                                  key={option.value}
                                  disabled={isCurrent || isUpdatingStatus}
                                  onClick={() =>
                                    void handleUpdateField(
                                      user,
                                      { status: option.value },
                                      "User status updated successfully",
                                    )
                                  }
                                  className="cursor-pointer"
                                >
                                  <option.Icon aria-hidden="true" className="size-4" />
                                  {option.label}
                                  {isCurrent && (
                                    <Check aria-hidden="true" className="ml-auto size-4" />
                                  )}
                                </DropdownMenuItem>
                              );
                            })}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span aria-live="polite">
              Showing{" "}
              <span className="font-medium text-foreground tabular-nums">
                {showingFrom}–{showingTo}
              </span>{" "}
              of{" "}
              <span className="font-medium text-foreground tabular-nums">
                {total}
              </span>
            </span>
            <label className="flex items-center gap-2">
              Per page
              <span className="relative inline-flex">
                <select
                  value={perPage}
                  onChange={(event) => {
                    setIsLoading(true);
                    setError(null);
                    setPerPage(Number(event.target.value));
                    setPage(1);
                  }}
                  aria-label="Users per page"
                  className="h-8 appearance-none rounded-lg border border-input bg-background pr-7 pl-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {[5, 10, 20].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-muted-foreground"
                />
              </span>
            </label>
          </div>

          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  text="Prev"
                  href="#"
                  aria-disabled={page <= 1}
                  onClick={(event) => {
                    event.preventDefault();
                    if (page > 1) {
                      setIsLoading(true);
                      setError(null);
                      setPage((current) => current - 1);
                    }
                  }}
                  className={cn(page <= 1 && "pointer-events-none opacity-40")}
                />
              </PaginationItem>

              {pageNumbers.map((entry, index) =>
                entry === "ellipsis" ? (
                  <PaginationItem key={`ellipsis-${index}`}>
                    <PaginationEllipsis />
                  </PaginationItem>
                ) : (
                  <PaginationItem key={entry}>
                    <PaginationLink
                      href="#"
                      isActive={entry === page}
                      aria-label={`Page ${entry}`}
                      onClick={(event) => {
                        event.preventDefault();
                        setIsLoading(true);
                        setError(null);
                        setPage(entry);
                      }}
                      className={cn(
                        entry === page &&
                          "border-slate-900 bg-slate-900 text-white hover:bg-slate-800 hover:text-white dark:border-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200",
                      )}
                    >
                      {entry}
                    </PaginationLink>
                  </PaginationItem>
                ),
              )}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  aria-disabled={page >= totalPages}
                  onClick={(event) => {
                    event.preventDefault();
                    if (page < totalPages) {
                      setIsLoading(true);
                      setError(null);
                      setPage((current) => current + 1);
                    }
                  }}
                  className={cn(page >= totalPages && "pointer-events-none opacity-40")}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </motion.section>
    </motion.div>
  );
}
