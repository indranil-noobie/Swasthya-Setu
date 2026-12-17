import type { Metadata, Viewport } from 'next';
import './globals.css';
import '@fontsource/kalnia/200.css';
import '@fontsource/kalnia/300.css';
import '@fontsource/kalnia/400.css';
import '@fontsource/kalnia/700.css';
import '@fontsource/onest/300.css';
import '@fontsource/onest/400.css';
import '@fontsource/onest/500.css';
import '@fontsource/onest/600.css';
import './welcome.css';
import './hero.css';
import './buttons.css';
import './theme-navy.css';
import './bento.css';
import './bento-colors.css';
import { AppShell } from '@/components/app-shell';

export const metadata: Metadata = {
  title: 'Swasthya Setu | Better-informed care, everywhere',
  description: 'One continuous medical history for better-informed care.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg', shortcut: '/icon.svg', apple: '/icon.svg' },
};
export const viewport: Viewport = { themeColor: '#f5f9fc' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AppShell>{children}</AppShell></body></html>;
}
