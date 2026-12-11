import { redirect } from 'next/navigation';
import { getCrmContext } from '@/lib/crm/context';
import { PageHeader } from '@/components/admin/crm/bits';
import { ImportClient } from '@/components/admin/crm/ImportClient';

export const metadata = { title: 'Import leads — Sales CRM' };
export const dynamic = 'force-dynamic';

export default async function ImportPage() {
    const ctx = await getCrmContext();
    if (!ctx.can('import_leads'))
        redirect('/admin/crm/leads');
    return (<div>
      <PageHeader title="Import your existing leads" subtitle="Bring in leads from Excel or the Meta lead Google Sheet. Tip: add your team in CRM settings first, so “Called by” can assign leads to them."/>
      <ImportClient serviceAccount={process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? ''}/>
    </div>);
}
