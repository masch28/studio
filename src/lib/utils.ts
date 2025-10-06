import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { differenceInDays, isPast } from 'date-fns';
import type { CertificateRelevance, SupplierCertificate } from "./types";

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


export const calculateCertificateScore = (relevance: CertificateRelevance, certificates: SupplierCertificate[]): number => {
    if (!relevance || certificates.length === 0) {
        return 10; // No relevance or no certs means no penalty
    }

    const statuses = certificates.map(c => getCertificateStatus(c.expiryDate).status);
    const hasExpired = statuses.includes('expired');
    const hasExpiringSoon = statuses.includes('expiringSoon');

    switch (relevance) {
        case 'High':
            if (hasExpired) return 0;
            if (hasExpiringSoon) return 5;
            return 10;
        case 'Medium':
            if (hasExpired) return 2;
            if (hasExpiringSoon) return 7;
            return 10;
        case 'Low':
            // No penalty for low relevance
            return 10;
        default:
            return 10;
    }
};
