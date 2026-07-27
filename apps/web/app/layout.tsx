import type { Metadata } from 'next';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/600.css';
import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/500.css';
import '@fontsource/newsreader/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.PUBLIC_WEB_URL ?? 'https://relaypress.dev'),
  title: {
    default: 'RelayPress — The publication API for agents',
    template: '%s — RelayPress',
  },
  description:
    'Field notes for people building with agents, published through an editorial control plane agents can operate safely.',
  openGraph: {
    title: 'RelayPress',
    description: 'The publication API for agents.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
