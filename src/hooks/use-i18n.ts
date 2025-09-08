
import { useLanguage } from './use-language';
import { translations } from '@/lib/i18n';

export function useI18n() {
  const { language } = useLanguage();
  const i18n = translations[language];
  return { i18n, language };
}
