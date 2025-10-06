import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { differenceInDays, isPast } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getCertificateStatus(expiryDate: string): { status: 'expired' | 'expiringSoon' | 'valid', days: number } {
  const now = new Date();
  const expiry = new Date(expiryDate);
  const daysUntilExpiry = differenceInDays(expiry, now);

  if (isPast(expiry)) {
    return { status: 'expired', days: Math.abs(daysUntilExpiry) };
  }
  if (daysUntilExpiry < 30) {
    return { status: 'expiringSoon', days: daysUntilExpiry };
  }
  return { status: 'valid', days: daysUntilExpiry };
}
