import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';

// ponytail: public client token (safe in the page). Empty = analytics off.
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY ?? '';

// JSON alone may still hold "</script>" or a line separator; both would break out of the script text.
const scriptValue = (v: string) =>
  JSON.stringify(v).replace(/[<>\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

// Funnel: subscribe_clicked -> checkout_completed (Stripe's success_url adds ?subscribed=<org>), plus install_clicked and command_copied.
// sendBeacon: both clicks leave the page, so the event must survive the unload.
// The private /admin page sends nothing: no init there.
// ponytail: no identify; the site has no sign-in. The org is a group once checkout completes.
const FUNNEL = `document.addEventListener('submit',function(e){var f=e.target;if(f.action&&f.action.endsWith('/api/checkout'))posthog.capture('subscribe_clicked',{org:f.org&&f.org.value,repos:f.repos&&Number(f.repos.value)},{transport:'sendBeacon'})});document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-event]');if(a)posthog.capture(a.dataset.event,{href:a.href},{transport:'sendBeacon'})});var o=new URLSearchParams(location.search).get('subscribed');if(o){posthog.group('organization',o);posthog.capture('checkout_completed',{org:o});history.replaceState(null,'',location.pathname+location.hash)}`;

export const metadata: Metadata = {
  title: 'Ringo Security: one tested dependency fix PR a week',
  description:
    'One grouped dependency fix PR a week, with your tests run before it opens. Plus a scan that finds injection, eval and unsafe MCP tool handlers in JavaScript and TypeScript.',
  // Pages set only their own title and description, so they all share this card.
  metadataBase: new URL('https://ringosec.com'),
  openGraph: { images: ['/og.png'] },
  twitter: { card: 'summary_large_image' },
  icons: { icon: ['/favicon.svg', { url: '/favicon-32.png', sizes: '32x32' }], apple: '/apple-touch-icon.png' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" data-scheme="dark">
      <body className="bg-background text-foreground antialiased">
        {/* For the keyboard: past the menu in one step. Hidden until it has focus. */}
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-lg focus:bg-foreground focus:px-4 focus:py-3 focus:text-background">
          Skip to content
        </a>
        {children}
        {POSTHOG_KEY && (
          <Script id="posthog" strategy="afterInteractive">{`if(!location.pathname.startsWith('/admin')){!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);posthog.init(${scriptValue(POSTHOG_KEY)},{api_host:'/ingest',ui_host:'https://us.posthog.com',person_profiles:'identified_only',disable_session_recording:true,capture_heatmaps:false,capture_exceptions:false,capture_performance:false,capture_dead_clicks:false});${FUNNEL}}`}</Script>
        )}
      </body>
    </html>
  );
}
