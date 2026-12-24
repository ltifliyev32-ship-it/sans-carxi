import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Şans Çarxı',
  description: 'Canlı iştirakçı siyahısı və təsadüfi qalib seçimi.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="az"><body>{children}</body></html>;
}
