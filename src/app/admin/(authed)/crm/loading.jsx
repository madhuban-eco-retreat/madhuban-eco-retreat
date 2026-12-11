/**
 * Placeholder for CRM screens while their data loads. Sits inside the CRM
 * layout, so the CRM tabs stay visible and only the screen below them changes.
 */
export default function CrmLoading() {
    return (<div className="animate-pulse space-y-4" role="status" aria-label="Loading">
      <div className="h-8 w-64 rounded-lg bg-charcoal/10"/>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (<div key={i} className="h-20 rounded-xl border border-admin-card-border bg-admin-card-bg"/>))}
      </div>
      {Array.from({ length: 6 }).map((_, i) => (<div key={i} className="h-14 rounded-xl border border-admin-card-border bg-admin-card-bg"/>))}
      <span className="sr-only">Loading…</span>
    </div>);
}
