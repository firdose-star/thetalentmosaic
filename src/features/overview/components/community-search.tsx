"use client";

/**
 * The welcome band: greeting plus "Looking for Something / Someone?" global
 * search (spec §5). Results appear grouped by category as you type and
 * respect the viewer's permissions.
 */
import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";
import { useRef, useState } from "react";

import { BRAND_TAGLINE } from "@/components/layout/brand";
import { useAuth } from "@/hooks/use-auth";
import { SearchResults, useGlobalSearch } from "@/features/search";

export function CommunitySearch() {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const search = useGlobalSearch(query);
  const firstName = user?.name.split(" ")[0];
  const showResults = open && query.trim().length >= 2;

  return (
    <section className="relative z-20 rounded-xl bg-primary p-5 text-primary-foreground">
      <div className="relative max-w-2xl">
        <p className="text-sm font-medium opacity-80">
          {firstName ? `Welcome back, ${firstName}` : "Welcome to The Talent Mosaic Community"}
          <span className="hidden sm:inline"> · {BRAND_TAGLINE}</span>
        </p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">
          Looking for Something / Someone?
        </h2>

        <div
          ref={wrapperRef}
          className="relative mt-3"
          onBlur={(event) => {
            if (!wrapperRef.current?.contains(event.relatedTarget as Node)) setOpen(false);
          }}
        >
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
            placeholder="Name, startup, designation, city, hobby, vendor, role or event"
            aria-label="Search the community"
            className="h-10 w-full rounded-lg border-0 bg-background pr-3 pl-10 text-sm text-foreground shadow-sm outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-primary-foreground/40"
          />

          <AnimatePresence>
            {showResults && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="absolute inset-x-0 top-full mt-2 rounded-xl border bg-popover text-popover-foreground shadow-lg"
              >
                <SearchResults
                  groups={search.data}
                  isLoading={search.isFetching}
                  onNavigate={() => setOpen(false)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
