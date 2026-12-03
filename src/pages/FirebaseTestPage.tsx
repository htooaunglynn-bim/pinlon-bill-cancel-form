import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ClayButton } from '@/components/ClayButton';
import { ClayCard } from '@/components/ClayCard';
import { ClayInput } from '@/components/ClayInput';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui';
import { useCustomerSession } from '@/context/CustomerSessionContext';
import { useTenant } from '@/context/TenantContext';
import { customerApi } from '@/lib/api';
import type { Status } from '@/hooks/useStatus';

export function FirebaseTestPage() {
    const { tenant } = useTenant();
    const { session } = useCustomerSession();

    return (
        <div className="space-y-7">
            <PageHeader title="Firebase test" subtitle="Validate the hospital’s Firebase key without sending a notification." />
            <ClayCard title="Validate Firebase key" icon="preview" tone="lav">
                {session ? <ValidationForm key={tenant.key} /> : <Link to="/mobile">Sign in through Customer app</Link>}
            </ClayCard>
        </div>
    );
}

function ValidationForm() {
    const { tenant } = useTenant();
    const { session } = useCustomerSession();
    const [token, setToken] = useState('');
    const [status, setStatus] = useState<Status>({ state: 'idle', text: '', logs: [] });
    const busy = status.state === 'busy';

    async function validate(event: FormEvent) {
        event.preventDefault();
        if (!session || !token.trim() || busy) return;

        setStatus({ state: 'busy', text: 'Validating with Firebase…', logs: [] });
        const reply = await customerApi<{ project_id: string }>(tenant, '/firebase/validate', {
            method: 'POST', token: session.token, json: { device_token: token.trim() },
        });

        if (reply.ok && reply.payload.data) {
            setToken('');
            setStatus({ state: 'success', text: `Firebase accepted validation for ${reply.payload.data.project_id}.`, logs: [] });
        } else {
            const error = reply.payload.errors?.device_token;
            setStatus({ state: 'error', text: (Array.isArray(error) ? error[0] : undefined)
                ?? reply.payload.message ?? 'Firebase validation failed.', logs: [] });
        }
    }

    return (
        <form className="space-y-4" onSubmit={validate}>
            <p>Enter an active FCM token registered to this customer in the selected hospital.</p>
            <label htmlFor="firebase-device-token">FCM device token</label>
            <ClayInput id="firebase-device-token" type="password" autoComplete="off" maxLength={4096}
                value={token} onChange={(event) => setToken(event.currentTarget.value)} disabled={busy} required />
            <ClayButton type="submit" disabled={busy || !token.trim()}>Validate Firebase key</ClayButton>
            <StatusMessage status={status} />
        </form>
    );
}
