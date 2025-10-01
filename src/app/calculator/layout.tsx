
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Label Roll Calculator | QontrolX',
  description: 'Calculate the remaining number of labels on a partial roll.',
};

export default function CalculatorLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
