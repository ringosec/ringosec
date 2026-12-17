'use client';
import * as React from 'react';
import posthog from 'posthog-js';

type TrackedLinkProps = React.ComponentProps<'a'> & {
  /** Where on the page the link sits, e.g. "hero", "pricing", "topbar". */
  location: string;
  /** Pricing tier the link belongs to, when it sits in a tier card. */
  plan?: string;
};

/** An anchor that records a `get_started_clicked` event when followed. */
export function TrackedLink({ location, plan, onClick, ...props }: TrackedLinkProps) {
  return (
    <a
      {...props}
      onClick={(e) => {
        posthog.capture('get_started_clicked', { location, ...(plan ? { plan } : {}) });
        onClick?.(e);
      }}
    />
  );
}
