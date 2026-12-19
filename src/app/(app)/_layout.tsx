import AppTabs from '@/components/app-tabs';

// Everything in (app) requires a session; the root layout guards this group.
export default function AppLayout() {
  return <AppTabs />;
}
