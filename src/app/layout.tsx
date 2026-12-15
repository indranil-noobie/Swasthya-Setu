import type { Metadata, Viewport } from 'next';
import './globals.css';
import './welcome.css';
import './auth/login/login.css';
import { AppShell } from '@/components/app-shell';

export const metadata: Metadata = {
  title: 'CareBridge AI | Better-informed care, everywhere',
  description: 'One continuous medical history for better-informed care.',
  manifest: '/manifest.webmanifest',
};
export const viewport: Viewport = { themeColor: '#f5f9fc' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AppShell>{children}</AppShell></body></html>;
}
