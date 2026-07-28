'use client';

import { Button, Card, CardContent, Input } from '@shipshitdev/ui';
import { useCallback, useEffect, useState } from 'react';

type DnsRecord = {
  type: 'A' | 'CNAME' | 'TXT';
  name: string;
  value: string;
  purpose: 'routing' | 'ownership';
};

type PublicationDomain = {
  id: string;
  hostname: string;
  status: 'PENDING' | 'VERIFIED' | 'ERROR';
  isPrimary: boolean;
  verified: boolean;
  dnsRecords: DnsRecord[];
  error: string | null;
  lastCheckedAt: string | null;
};

type RequestState = 'idle' | 'loading' | 'working' | 'error';

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/publishops/v1/domains${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...init?.headers,
    },
  });
  const payload = (await response.json().catch(() => ({}))) as T & {
    message?: string | string[];
  };
  if (!response.ok) {
    const message = Array.isArray(payload.message) ? payload.message.join(', ') : payload.message;
    throw new Error(message || 'Domain operation failed');
  }
  return payload;
}

function Status({ domain }: { domain: PublicationDomain }) {
  const tone =
    domain.status === 'VERIFIED'
      ? 'border-success/25 bg-success/5 text-success'
      : domain.status === 'ERROR'
        ? 'border-danger/25 bg-danger/5 text-danger'
        : 'border-warning/25 bg-warning/5 text-warning';
  return (
    <span
      className={`border px-2 py-1 font-mono text-[8px] font-semibold uppercase tracking-[0.12em] ${tone}`}
    >
      {domain.status}
    </span>
  );
}

export default function DomainsPage() {
  const [domains, setDomains] = useState<PublicationDomain[]>([]);
  const [hostname, setHostname] = useState('');
  const [state, setState] = useState<RequestState>('loading');
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    try {
      setDomains(await api<PublicationDomain[]>(''));
      setMessage(null);
      setState('idle');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not load domains');
      setState('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState('working');
    setMessage(null);
    try {
      const domain = await api<PublicationDomain>('', {
        method: 'POST',
        body: JSON.stringify({ hostname }),
      });
      setDomains((current) => [...current.filter((item) => item.id !== domain.id), domain]);
      setHostname('');
      setState('idle');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not attach domain');
      setState('error');
    }
  }

  async function verifyDomain(id: string) {
    setState('working');
    setMessage(null);
    try {
      const domain = await api<PublicationDomain>(`/${id}/verify`, { method: 'POST' });
      setDomains((current) => current.map((item) => (item.id === id ? domain : item)));
      setState('idle');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'DNS is not verified yet');
      setState('error');
    }
  }

  async function removeDomain(id: string) {
    setState('working');
    setMessage(null);
    try {
      await api<{ removed: true }>(`/${id}`, { method: 'DELETE' });
      setDomains((current) => current.filter((item) => item.id !== id));
      setState('idle');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not remove domain');
      setState('error');
    }
  }

  return (
    <>
      <header className="flex min-h-16 items-center justify-between border-b border-border px-6">
        <div>
          <h1 className="text-sm font-semibold">Publication domains</h1>
          <p className="mt-0.5 text-[11px] text-muted">
            Customer-owned hostnames route to the public publication. The API remains on AWS.
          </p>
        </div>
        <span className="hidden font-mono text-[9px] uppercase tracking-[0.12em] text-muted sm:block">
          Vercel edge / AWS state
        </span>
      </header>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-5xl space-y-5">
          <Card className="border-border bg-elevated shadow-none">
            <CardContent className="p-5">
              <form
                onSubmit={addDomain}
                className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
              >
                <div>
                  <label
                    htmlFor="hostname"
                    className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-muted"
                  >
                    Customer hostname
                  </label>
                  <Input
                    id="hostname"
                    required
                    inputMode="url"
                    value={hostname}
                    onChange={(event) => setHostname(event.target.value.toLowerCase())}
                    placeholder="newsletter.example.com"
                    className="mt-2 h-11 border-border bg-secondary"
                  />
                </div>
                <Button type="submit" disabled={state === 'working'} className="h-11 px-5">
                  {state === 'working' ? 'Working…' : 'Attach domain'}
                </Button>
              </form>
              <p className="mt-3 text-[10px] leading-5 text-muted">
                PublishOps adds the hostname to the frontend project, then returns the exact records
                to create at your registrar. Domain registration stays with you.
              </p>
              {message ? (
                <p role="alert" className="mt-3 text-[10px] text-danger">
                  {message}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {state === 'loading' ? (
            <div className="border border-dashed border-border-strong py-16 text-center text-[11px] text-muted">
              Loading publication domains…
            </div>
          ) : domains.length === 0 ? (
            <div className="border border-dashed border-border-strong py-16 text-center">
              <p className="text-sm font-semibold">No domains attached</p>
              <p className="mt-2 text-[11px] text-muted">
                Add an apex domain or subdomain to get DNS instructions.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {domains.map((domain) => (
                <Card key={domain.id} className="border-border bg-elevated shadow-none">
                  <CardContent className="p-0">
                    <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h2 className="truncate text-[13px] font-semibold">{domain.hostname}</h2>
                          {domain.isPrimary ? (
                            <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-muted">
                              primary
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 font-mono text-[8px] text-muted">
                          {domain.lastCheckedAt
                            ? `checked ${new Date(domain.lastCheckedAt).toLocaleString()}`
                            : 'not checked'}
                        </p>
                      </div>
                      <Status domain={domain} />
                      {!domain.verified ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={state === 'working'}
                          onClick={() => void verifyDomain(domain.id)}
                        >
                          Verify DNS
                        </Button>
                      ) : null}
                      {!domain.isPrimary ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={state === 'working'}
                          onClick={() => void removeDomain(domain.id)}
                          className="text-danger"
                        >
                          Remove
                        </Button>
                      ) : null}
                    </div>

                    {domain.dnsRecords.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[620px] border-collapse text-left">
                          <thead>
                            <tr className="bg-secondary font-mono text-[8px] uppercase tracking-[0.12em] text-muted">
                              <th className="px-5 py-3 font-medium">Type</th>
                              <th className="px-5 py-3 font-medium">Name</th>
                              <th className="px-5 py-3 font-medium">Value</th>
                              <th className="px-5 py-3 font-medium">Purpose</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {domain.dnsRecords.map((record) => (
                              <tr key={`${record.type}:${record.name}:${record.value}`}>
                                <td className="px-5 py-3 font-mono text-[10px] font-semibold">
                                  {record.type}
                                </td>
                                <td className="px-5 py-3 font-mono text-[10px]">{record.name}</td>
                                <td className="max-w-md break-all px-5 py-3 font-mono text-[10px] text-secondary">
                                  {record.value}
                                </td>
                                <td className="px-5 py-3 font-mono text-[8px] uppercase text-muted">
                                  {record.purpose}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="px-5 py-5 text-[10px] text-muted">
                        This domain is already active; no DNS action is required.
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
