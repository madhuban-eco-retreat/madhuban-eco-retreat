'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { Card, Button } from '@/components/admin/ui';
import { parseCsv, mapHeaders } from '@/lib/crm/core.mjs';
import { postJson } from './LeadActions';

const BATCH = 100;
const FIELD_LABELS = {
    name: 'Name', phone: 'Phone', email: 'Email', city: 'City', campaign: 'Campaign', interest: 'Package / interest',
    status: 'Status', calledBy: 'Called by', remark: 'Remark', followUp1: 'Follow up', date: 'Date', leadId: 'Lead ID',
};

/**
 * Two ways in: upload a CSV (Excel › Save as › CSV) or read straight from a
 * Google Sheet. Rows are sent in batches so a few thousand leads import
 * without timing out.
 */
export function ImportClient({ serviceAccount }) {
    const [source, setSource] = useState(null); // { label, headers, rows }
    const [sheetUrl, setSheetUrl] = useState('');
    const [tabs, setTabs] = useState([]);
    const [busy, setBusy] = useState(false);
    const [progress, setProgress] = useState(null);
    const [totals, setTotals] = useState(null);

    function onFile(e) {
        const file = e.target.files?.[0];
        if (!file)
            return;
        if (!/\.(csv|txt)$/i.test(file.name)) {
            toast.error('Save the Excel file as CSV first (File › Save as › CSV), then pick that file.');
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            const rows = parseCsv(String(reader.result ?? ''));
            if (rows.length < 2)
                return toast.error('The file has no rows');
            setSource({ label: file.name.replace(/\.(csv|txt)$/i, ''), headers: rows[0], rows: rows.slice(1) });
            setTotals(null);
        };
        reader.readAsText(file);
    }

    async function loadTabs() {
        setBusy(true);
        try {
            const res = await postJson('/api/admin/crm/import/sheet', { sheet: sheetUrl });
            setTabs(res.tabs);
            if (!res.tabs.length)
                toast.error('No visible tabs in that sheet');
        }
        catch (e) {
            toast.error(e.message);
        }
        finally {
            setBusy(false);
        }
    }

    async function loadTab(tab) {
        setBusy(true);
        try {
            const res = await postJson('/api/admin/crm/import/sheet', { sheet: sheetUrl, tab });
            if (!res.rows.length)
                return toast.error('That tab has no rows');
            setSource({ label: tab, headers: res.headers, rows: res.rows });
            setTotals(null);
        }
        catch (e) {
            toast.error(e.message);
        }
        finally {
            setBusy(false);
        }
    }

    async function runImport() {
        if (!source)
            return;
        setBusy(true);
        const sum = { created: 0, merged: 0, skipped: 0, noPhone: 0, errors: [] };
        try {
            for (let i = 0; i < source.rows.length; i += BATCH) {
                setProgress({ done: i, total: source.rows.length });
                const res = await postJson('/api/admin/crm/import', { headers: source.headers, rows: source.rows.slice(i, i + BATCH).map((r) => r.map((v) => String(v ?? '').slice(0, 5000))), label: source.label });
                for (const k of ['created', 'merged', 'skipped', 'noPhone'])
                    sum[k] += res[k];
                sum.errors.push(...res.errors);
            }
            setProgress({ done: source.rows.length, total: source.rows.length });
            setTotals(sum);
            toast.success('Import finished');
        }
        catch (e) {
            setTotals(sum);
            toast.error(`Stopped: ${e.message}. Run it again; rows already imported are skipped.`);
        }
        finally {
            setBusy(false);
        }
    }

    const map = source ? mapHeaders(source.headers) : {};
    const found = Object.keys(FIELD_LABELS).filter((k) => map[k] !== undefined);

    return (<div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl text-charcoal">1a. Upload a file</h2>
          <p className="mt-1 font-body text-sm text-charcoal/70">From Excel: File › Save as › CSV. From Google Sheets: File › Download › CSV.</p>
          <input type="file" accept=".csv,text/csv,.txt" onChange={onFile} aria-label="CSV file" className="mt-4 block w-full font-body text-sm"/>
        </Card>
        <Card>
          <h2 className="font-display text-xl text-charcoal">1b. Or read a Google Sheet</h2>
          <p className="mt-1 font-body text-sm text-charcoal/70">
            Share the sheet (Viewer) with <span className="break-all font-semibold">{serviceAccount || 'the website service account'}</span>, then paste its link.
          </p>
          <div className="mt-4 flex gap-2">
            <input value={sheetUrl} onChange={(e) => setSheetUrl(e.target.value)} placeholder="https://docs.google.com/spreadsheets/d/…" aria-label="Google Sheet link" className="h-10 min-w-0 flex-1 rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-body text-sm"/>
            <Button variant="secondary" onClick={loadTabs} loading={busy && !source} disabled={!sheetUrl}>Show tabs</Button>
          </div>
          {tabs.length > 0 && (<div className="mt-3 flex flex-wrap gap-2">
              {tabs.map((t) => (<button key={t.title} type="button" onClick={() => loadTab(t.title)} className="h-9 rounded-xl border border-admin-card-border px-3 font-body text-sm hover:bg-charcoal/5">{t.title}</button>))}
            </div>)}
        </Card>
      </div>

      {source && (<Card>
          <h2 className="font-display text-xl text-charcoal">2. Check and import “{source.label}”</h2>
          <p className="mt-1 font-body text-sm text-charcoal/70">{source.rows.length} rows. Columns we recognised:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {found.map((k) => <span key={k} className="rounded-full bg-admin-status-confirmed-bg px-2.5 py-0.5 font-body text-xs font-semibold text-admin-status-confirmed-fg">{FIELD_LABELS[k]} ← “{source.headers[map[k]]}”</span>)}
          </div>
          {map.phone === undefined && <p className="mt-3 font-body text-sm font-semibold text-[#B42318]">No phone column found. Rename the phone column to “Phone” and try again.</p>}
          <ul className="mt-3 list-disc pl-5 font-body text-sm text-charcoal/70">
            <li>The same phone number becomes one lead. Rows already imported are skipped, so running it twice is safe.</li>
            <li>“Status” becomes the stage (Talked → Contacted, Advance paid → Booked, Lost → Lost).</li>
            <li>“Called by” assigns the lead to the team member with that name. Remarks and follow-ups become notes.</li>
          </ul>
          <div className="mt-4 overflow-x-auto rounded-xl border border-admin-card-border">
            <table className="w-full font-body text-xs">
              <thead><tr className="bg-cream">{source.headers.map((h, i) => <th key={i} className="whitespace-nowrap px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-admin-card-border">
                {source.rows.slice(0, 5).map((r, i) => <tr key={i}>{source.headers.map((_, j) => <td key={j} className="max-w-[200px] truncate px-3 py-2">{r[j]}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={runImport} loading={busy} disabled={map.phone === undefined}>Import {source.rows.length} rows</Button>
            {progress && <span className="font-body text-sm text-charcoal/70">{progress.done} of {progress.total} done</span>}
          </div>
        </Card>)}

      {totals && (<Card>
          <h2 className="font-display text-xl text-charcoal">Result</h2>
          <ul className="mt-2 font-body text-sm text-charcoal">
            <li><strong>{totals.created}</strong> new leads</li>
            <li><strong>{totals.merged}</strong> added to leads that already existed (same phone)</li>
            <li><strong>{totals.skipped}</strong> skipped (imported before)</li>
            <li><strong>{totals.noPhone}</strong> rows without a usable phone number</li>
          </ul>
          {totals.errors.length > 0 && <pre className="mt-3 max-h-48 overflow-auto rounded-xl bg-charcoal/5 p-3 font-mono text-xs">{totals.errors.join('\n')}</pre>}
        </Card>)}
    </div>);
}
