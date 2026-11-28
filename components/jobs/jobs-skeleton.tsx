"use client"

import * as React from "react"
import { Skeleton } from "@/components/ui/skeleton"

export function JobsSkeleton() {
  return (
    <div className="space-y-8 animate-in fade-in-50">
      {/* Banner Skeleton */}
      <div className="rounded-2xl border border-border/60 bg-card p-6 md:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div className="space-y-2 max-w-lg">
            <div className="flex gap-2">
              <Skeleton className="h-5 w-28 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-28 rounded-md" />
            <Skeleton className="h-9 w-32 rounded-md" />
          </div>
        </div>
        <div className="pt-4 border-t border-border/40 flex justify-between">
          <Skeleton className="h-10 w-72 rounded-md" />
          <Skeleton className="h-4 w-24 my-auto" />
        </div>
      </div>

      {/* Platform Cards Skeleton */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border border-border/60 bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-xl" />
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <Skeleton className="h-5 w-5 rounded-md" />
              </div>
              <div className="pt-2 border-t border-border/40 flex justify-between">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-4 w-14 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Grid: Jobs list & Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex justify-between items-center pb-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-8 w-36 rounded-md" />
          </div>

          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-border/60 bg-card p-6 space-y-4">
              <div className="flex justify-between gap-4">
                <div className="flex gap-3.5">
                  <Skeleton className="h-12 w-12 rounded-xl" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-5 w-56" />
                    <Skeleton className="h-4 w-36" />
                  </div>
                </div>
                <div className="space-y-1 text-right">
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-2 w-28 rounded-full" />
                </div>
              </div>

              <div className="flex gap-2">
                <Skeleton className="h-6 w-24 rounded-md" />
                <Skeleton className="h-6 w-20 rounded-md" />
                <Skeleton className="h-6 w-28 rounded-md" />
              </div>

              <Skeleton className="h-10 w-full" />

              <div className="pt-3 border-t border-border/40 flex justify-between items-center">
                <Skeleton className="h-8 w-20 rounded-md" />
                <Skeleton className="h-8 w-28 rounded-md" />
              </div>
            </div>
          ))}
        </div>

        {/* Sidebar Skeleton */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-border/60 bg-card p-5 space-y-4">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-2 w-full rounded-full" />
            <div className="space-y-3 pt-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex gap-2.5 items-center">
                  <Skeleton className="h-4 w-4 rounded-full" />
                  <div className="space-y-1 flex-1">
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-2.5 w-48" />
                  </div>
                </div>
              ))}
            </div>
            <Skeleton className="h-9 w-full rounded-md" />
          </div>

          <div className="rounded-2xl border border-border/60 bg-card p-5 space-y-4">
            <Skeleton className="h-5 w-32" />
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-7 w-7 rounded-lg" />
                  <div className="space-y-1 flex-1">
                    <Skeleton className="h-3 w-36" />
                    <Skeleton className="h-2.5 w-24" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
