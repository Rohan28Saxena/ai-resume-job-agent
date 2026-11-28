"use client"

import * as React from "react"
import { Receipt, Download, ExternalLink, Calendar, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BillingHistoryItem } from "@/lib/subscriptions/service"

interface BillingHistoryCardProps {
  history: BillingHistoryItem[]
}

export function BillingHistoryCard({ history }: BillingHistoryCardProps) {
  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return "—"
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    } catch {
      return dateStr
    }
  }

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Receipt className="size-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-foreground">Billing History</h3>
          <p className="text-xs text-muted-foreground">
            Invoices, payment receipts, and billing transaction log
          </p>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/80 p-8 text-center space-y-2">
          <Receipt className="size-8 text-muted-foreground/50 mx-auto" />
          <h4 className="text-sm font-semibold text-foreground">No Billing History Yet</h4>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Once you upgrade to Pro or Unlimited, your monthly subscription invoices and receipts will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border/60 text-muted-foreground font-medium">
                <th className="pb-3 font-semibold">Date</th>
                <th className="pb-3 font-semibold">Plan Description</th>
                <th className="pb-3 font-semibold">Amount</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Receipt / Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {history.map((item) => (
                <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                  <td className="py-3.5 font-medium text-foreground">
                    {formatDate(item.paid_at)}
                  </td>
                  <td className="py-3.5 text-muted-foreground font-medium">
                    {item.plan_name} Subscription
                  </td>
                  <td className="py-3.5 font-mono font-bold text-foreground">
                    ${(item.amount_paid / 100).toFixed(2)}{" "}
                    <span className="text-[10px] text-muted-foreground uppercase">
                      {item.currency}
                    </span>
                  </td>
                  <td className="py-3.5">
                    <Badge
                      variant="outline"
                      className="text-[10px] uppercase font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                    >
                      <CheckCircle2 className="mr-1 size-2.5" />
                      {item.status}
                    </Badge>
                  </td>
                  <td className="py-3.5 text-right">
                    {item.hosted_invoice_url ? (
                      <a
                        href={item.hosted_invoice_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
                      >
                        View Invoice
                        <ExternalLink className="size-3" />
                      </a>
                    ) : item.invoice_pdf ? (
                      <a
                        href={item.invoice_pdf}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
                      >
                        <Download className="size-3" />
                        PDF
                      </a>
                    ) : (
                      <span className="text-muted-foreground text-[11px]">Paid via Stripe</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
