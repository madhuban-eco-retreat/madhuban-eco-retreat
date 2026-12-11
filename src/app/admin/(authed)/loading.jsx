/**
 * Shown the moment an admin link is clicked, while the next page's data loads.
 *
 * Without this, Next keeps the old page on screen until the new one has fully
 * rendered on the server, so every click looked like nothing was happening for
 * a second or two. The sidebar and top bar stay put; only the content area is
 * swapped for this placeholder.
 */
export default function AdminLoading() {
    return (<div className="animate-pulse space-y-6" role="status" aria-label="Loading">
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-lg bg-charcoal/10"/>
        <div className="h-4 w-80 max-w-full rounded bg-charcoal/5"/>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (<div key={i} className="h-24 rounded-xl border border-admin-card-border bg-admin-card-bg"/>))}
      </div>
      <div className="h-80 rounded-xl border border-admin-card-border bg-admin-card-bg"/>
      <span className="sr-only">Loading…</span>
    </div>);
}
