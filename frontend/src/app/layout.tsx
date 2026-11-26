import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TripSphere | Premium Travel Search, Inventory & Reservation Platform',
  description: 'Book extraordinary hotels worldwide with real-time inventory locks, dynamic pricing, and seamless itineraries.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-50 text-slate-900 min-h-screen">
        {children}
      </body>
    </html>
  );
}
