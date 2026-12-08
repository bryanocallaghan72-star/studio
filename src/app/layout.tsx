// In app/layout.tsx

import type {Metadata, Viewport} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { DemoTimeProvider } from '@/context/DemoTimeContext';
import GodModeButton from '@/components/iykyk/GodModeButton';
import { BottomNav } from '@/components/layout/BottomNav';

export const metadata: Metadata = {
  title: 'iykyk: Your real-time cultural portal to Bondi.',
  description: 'A quirky, game-like travel buddy for tourists, a monetization funnel for creators, and a discovery engine for locals.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icons/icon-192x192.png',
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    title: 'iykyk',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport: Viewport = {
  themeColor: '#05014a',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-body antialiased">
        <FirebaseClientProvider>
          <DemoTimeProvider>
            <div className="flex min-h-screen w-full flex-col bg-background">
              <main className="flex-1 flex flex-col">
                {children}
              </main>
              <BottomNav />
            </div>
            <GodModeButton />
          </DemoTimeProvider>
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
