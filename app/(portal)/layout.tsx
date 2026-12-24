import { PortalHeader } from '@/components/portal-header';

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <><PortalHeader />{children}</>;
}
