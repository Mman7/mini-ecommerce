"use client";

import {
  Download,
  Crown,
  RotateCcw,
  Repeat2,
  Search,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useDebouncedCallback } from "use-debounce";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "@/components/ui/toast";
import {
  customerApi,
  type CustomerListResponse,
} from "../../../api/customer.api";
import {
  DashboardHeading,
  DashboardPanel,
  PanelHeading,
  StatCard,
  DataTable,
  TableAction,
} from "../../../components/dashboard";
import { yenCurrency as money } from "@/src/lib/currency";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const sortValues = [
  "newest",
  "oldest",
  "nameAsc",
  "nameDesc",
  "orders",
  "spending",
  "latestOrder",
] as const;
const statusValues = ["regular", "vip", "inactive"] as const;
type SortValue = (typeof sortValues)[number];
type StatusValue = (typeof statusValues)[number];

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();
}

export default function DashboardCustomersPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);
  const search = searchParams.get("search") ?? "";
  const [searchInput, setSearchInput] = useState(search);
  const [previousSearch, setPreviousSearch] = useState(search);
  if (previousSearch !== search) {
    setPreviousSearch(search);
    setSearchInput(search);
  }
  const status = searchParams.get("status") ?? "";
  const sort = searchParams.get("sort") ?? "newest";
  const page = Number(searchParams.get("page") ?? 1);

  const customerQuery = useQuery({
    queryKey: ["admin-customers", { page, search, status, sort }],
    queryFn: () =>
      customerApi.admin.list({
        page,
        limit: 20,
        search,
        status: statusValues.includes(status as StatusValue)
          ? (status as StatusValue)
          : undefined,
        sort: sortValues.includes(sort as SortValue)
          ? (sort as SortValue)
          : "newest",
      }),
  });

  const data = customerQuery.data;
  const loading = customerQuery.isPending;
  const error =
    exportError ||
    (customerQuery.error instanceof Error
      ? customerQuery.error.message
      : customerQuery.error
        ? "Unable to load customers. Please try again."
        : "");

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    router.push(`${pathname}?${next.toString()}`);
  }

  const debouncedSearch = useDebouncedCallback(
    (value: string) => updateParam("search", value),
    300,
  );

  async function exportCustomers() {
    setExporting(true);
    setExportError("");
    try {
      const blob = await customerApi.admin.export({
        search,
        status: statusValues.includes(status as StatusValue)
          ? (status as StatusValue)
          : undefined,
        sort: sortValues.includes(sort as SortValue)
          ? (sort as SortValue)
          : "newest",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "customers.csv";
      anchor.click();
      URL.revokeObjectURL(url);
      toast.add({
        title: "Export ready",
        description: "Customer data was downloaded as customers.csv.",
        type: "success",
      });
    } catch {
      setExportError("Unable to export customers. Please try again.");
      toast.add({
        title: "Export failed",
        description: "Unable to export customers. Please try again.",
        type: "error",
      });
    } finally {
      setExporting(false);
    }
  }

  const stats = data?.stats;
  const columns: ColumnDef<CustomerListResponse["items"][number]>[] = [
    {
      id: "customer",
      header: "Customer",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="bg-primary text-primary-foreground flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold"
          >
            {initials(row.original.name)}
          </span>
          <Link
            href={`/dashboard/customers/${row.original.userId}`}
            className="text-foreground hover:text-primary-soft! text-sm"
          >
            {row.original.name}
          </Link>
        </div>
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => (
        <span className="text-xs text-(--outline)">{row.original.email}</span>
      ),
    },
    {
      accessorKey: "orders",
      header: "Orders",
      cell: ({ row }) => (
        <span className="text-text-muted text-xs">{row.original.orders}</span>
      ),
    },
    {
      accessorKey: "totalSpent",
      header: "Total Spent",
      cell: ({ row }) => (
        <span className="text-text-muted text-xs">
          {money.format(row.original.totalSpent)}
        </span>
      ),
    },
    {
      accessorKey: "lastOrder",
      header: "Last Order",
      cell: ({ row }) => (
        <span className="text-xs text-(--outline)">
          {row.original.lastOrder
            ? new Date(row.original.lastOrder).toLocaleDateString()
            : "No orders"}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="block text-right">Action</span>,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <TableAction
            label={`View customer ${row.original.name}`}
            href={`/dashboard/customers/${row.original.userId}`}
          />
        </div>
      ),
    },
  ];
  return (
    <>
      <DashboardHeading
        eyebrow="Customer operations"
        title="Customers"
        description="Track your collectors, identify loyal customers, and keep the atelier community close."
        action={
          <button
            type="button"
            onClick={exportCustomers}
            disabled={exporting}
            className="meta-font bg-primary text-primary-foreground hover:bg-primary-soft flex h-9 items-center gap-2 rounded-md px-3 text-xs font-semibold transition disabled:opacity-50"
          >
            <Download size={14} /> {exporting ? "Exporting..." : "Export CSV"}
          </button>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Customers"
          value={String(stats?.total ?? 0)}
          detail="All registered collectors"
          icon={<Users size={18} />}
        />
        <StatCard
          label="New Customers"
          value={String(stats?.newThisMonth ?? 0)}
          detail={`${stats?.newGrowth && stats.newGrowth > 0 ? "+" : ""}${(stats?.newGrowth ?? 0).toFixed(1)}% this month`}
          accent="pink"
          icon={<UserPlus size={18} />}
        />
        <StatCard
          label="Repeat Customers"
          value={String(stats?.repeat ?? 0)}
          detail={`${(stats?.repeatRate ?? 0).toFixed(1)}% of total`}
          accent="cyan"
          icon={<Repeat2 size={18} />}
        />
        <StatCard
          label="VIP Customers"
          value={String(stats?.vip ?? 0)}
          detail={`${(stats?.vipRate ?? 0).toFixed(1)}% of total`}
          icon={<Crown size={18} />}
        />
      </div>
      <DashboardPanel className="mt-4 overflow-hidden">
        <PanelHeading
          title="Customer registry"
          action={
            <span className="meta-font text-xs text-(--outline)">
              {data?.pagination.total ?? 0} records
            </span>
          }
        />
        <div className="p-4">
          <div className="flex flex-col gap-2.5 xl:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="absolute top-1/2 left-3 -translate-y-1/2 text-(--outline)"
                size={14}
              />
              <input
                aria-label="Search customers"
                value={searchInput}
                onChange={(event) => {
                  const value = event.target.value;
                  setSearchInput(value);
                  debouncedSearch(value);
                }}
                placeholder="Search by name, email, or phone..."
                className="meta-font bg-surface-2 text-foreground focus:border-primary h-9 w-full rounded-md border border-(--glass-border) pr-3 pl-9 text-xs transition outline-none placeholder:text-(--outline)"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select
                value={status || null}
                items={[
                  { value: "regular", label: "Regular" },
                  { value: "vip", label: "VIP" },
                  { value: "inactive", label: "Inactive" },
                ]}
                onValueChange={(value) => updateParam("status", value ?? "")}
              >
                <SelectTrigger
                  aria-label="Customer status"
                  className="meta-font bg-surface-2 text-text-muted h-9 min-w-32 rounded-md border-(--glass-border) px-2.5 text-xs"
                >
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="regular">Regular</SelectItem>
                  <SelectItem value="vip">VIP</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={sort}
                items={[
                  { value: "newest", label: "Newest Customers" },
                  { value: "oldest", label: "Oldest Customers" },
                  { value: "nameAsc", label: "Name A-Z" },
                  { value: "nameDesc", label: "Name Z-A" },
                  { value: "orders", label: "Most Orders" },
                  { value: "spending", label: "Highest Spending" },
                  { value: "latestOrder", label: "Latest Order" },
                ]}
                onValueChange={(value) => updateParam("sort", value ?? "")}
              >
                <SelectTrigger
                  aria-label="Customer sort"
                  className="meta-font bg-surface-2 text-text-muted h-9 min-w-40 rounded-md border-(--glass-border) px-2.5 text-xs"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="newest">Newest Customers</SelectItem>
                  <SelectItem value="oldest">Oldest Customers</SelectItem>
                  <SelectItem value="nameAsc">Name A-Z</SelectItem>
                  <SelectItem value="nameDesc">Name Z-A</SelectItem>
                  <SelectItem value="orders">Most Orders</SelectItem>
                  <SelectItem value="spending">Highest Spending</SelectItem>
                  <SelectItem value="latestOrder">Latest Order</SelectItem>
                </SelectContent>
              </Select>
              <button
                type="button"
                aria-label="Reset customer filters"
                onClick={() => router.push(pathname)}
                className="text-text-muted hover:border-primary hover:text-primary-soft flex h-9 w-9 items-center justify-center rounded-md border border-(--glass-border) transition"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>
          <div className="meta-font mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-(--outline)">
            <span className="tracking-widest uppercase">Active view</span>
            <span className="text-primary-soft border-primary/20 bg-primary/10 rounded border px-2 py-0.5">
              {status ? `${status} customers` : "all customers"}
            </span>
            <span>
              Showing {data?.items.length ?? 0} of {data?.pagination.total ?? 0}{" "}
              customers
            </span>
          </div>
        </div>
        {error ? (
          <p role="alert" className="text-primary-soft p-5 text-sm">
            {error}
          </p>
        ) : loading ? (
          <div aria-busy="true" className="space-y-3 p-5">
            <div className="bg-surface-2 h-8 animate-pulse rounded" />
            <div className="bg-surface-2 h-8 animate-pulse rounded" />
            <div className="bg-surface-2 h-8 animate-pulse rounded" />
          </div>
        ) : !data?.items.length ? (
          <div className="text-text-muted p-8 text-center text-sm">
            <p>
              {search || status ? "No customers found." : "No customers yet."}
            </p>
            <p className="mt-1 text-xs">
              {search || status
                ? "Try adjusting your search or filters."
                : "Customers will appear here when they create an account."}
            </p>
            {search || status ? (
              <button
                type="button"
                onClick={() => router.push(pathname)}
                className="text-primary-soft mt-3 text-xs underline"
              >
                Clear Filters
              </button>
            ) : null}
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={data.items}
            className="min-w-190"
          />
        )}
        <div className="meta-font flex items-center justify-between px-4 py-3 text-xs text-(--outline)">
          <span>
            Showing {data?.items.length ?? 0} of {data?.pagination.total ?? 0}{" "}
            customers
          </span>
          <div className="flex gap-1">
            {Array.from(
              { length: Math.min(data?.pagination.totalPages ?? 0, 8) },
              (_, index) => index + 1,
            ).map((value) => (
              <button
                key={value}
                type="button"
                aria-label={`Go to page ${value}`}
                onClick={() => updateParam("page", String(value))}
                className={
                  value === page
                    ? "border-primary bg-primary/15 text-primary-soft h-6 w-6 rounded border"
                    : "h-6 w-6 rounded text-(--outline)"
                }
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      </DashboardPanel>
    </>
  );
}
