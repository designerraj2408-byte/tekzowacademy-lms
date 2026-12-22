import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { FilterForm, FilterInput, FilterSelect, Pager, Pill, TableWrap, td, th } from "@/features/admin/components/admin-parts";
import { listOrdersAdmin, ORDERS_PAGE_SIZE } from "@/features/commerce/queries";
import { STATUS_LABEL } from "@/features/commerce/status";
import { requirePortal } from "@/lib/auth/session";
import { formatMoney } from "@/lib/money";
import { razorpayConfig } from "@/lib/razorpay";

export const metadata: Metadata = { title: "Orders" };

const STATUSES = ["paid", "created", "failed", "refunded", "partially_refunded", "cancelled"] as const;

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  const access = await requirePortal("admin", "/admin/orders");
  if (!access.ok) return null;
  const sp = await searchParams;
  const status = typeof sp.status === "string" && (STATUSES as readonly string[]).includes(sp.status) ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q.slice(0, 40) : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total } = await listOrdersAdmin({ status, q, page });
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
  const qs = (p: number) => `/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <>
      <PageHeader title="Orders" description="Every purchase, its payment status and refunds." />
      {!razorpayConfig() ? (
        <p className="mb-4 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
          Razorpay keys aren&apos;t set, so paid checkout is off. Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET in Vercel.
        </p>
      ) : null}
      <FilterForm action="/admin/orders">
        <FilterInput label="Order number" name="q" defaultValue={q} placeholder="TZA-1001" />
        <FilterSelect label="Status" name="status" defaultValue={status} options={[{ value: "", label: "All" }, ...STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s].label }))]} />
      </FilterForm>
      {rows.length === 0 ? (
        <EmptyState title="No orders yet" />
      ) : (
        <>
          <TableWrap label="Orders">
            <thead>
              <tr>
                <th className={th}>Order</th>
                <th className={th}>Student</th>
                <th className={th}>Course</th>
                <th className={th}>Status</th>
                <th className={`${th} text-right`}>Total</th>
                <th className={th}>Date</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => {
                const st = STATUS_LABEL[o.status];
                return (
                  <tr key={o.id}>
                    <td className={td}><Link href={`/admin/orders/${o.id}`} className="font-medium text-brand-blue-deep hover:underline">{o.order_number}</Link></td>
                    <td className={td}>{o.profiles?.full_name || "—"}</td>
                    <td className={td}>{o.order_items.map((i) => i.title).join(", ")}</td>
                    <td className={td}><Pill tone={st.tone}>{st.label}</Pill></td>
                    <td className={`${td} text-right tabular-nums`}>{formatMoney(o.total_minor, o.currency)}</td>
                    <td className={`${td} whitespace-nowrap`}>{dt.format(new Date(o.created_at))}</td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
          <Pager page={page} pageCount={Math.max(1, Math.ceil(total / ORDERS_PAGE_SIZE))} href={qs} />
        </>
      )}
    </>
  );
}
