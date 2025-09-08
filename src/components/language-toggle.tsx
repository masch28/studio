
'use client';

import { useLanguage } from '@/hooks/use-language';
import { Button } from '@/components/ui/button';

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();

  const toggleLanguage = () => {
    setLanguage(language === 'de' ? 'en' : 'de');
  };

  return (
    <Button variant="ghost" size="icon" onClick={toggleLanguage} className="h-9 w-9">
      <span className="text-sm font-bold">
        {language.toUpperCase()}
      </span>
      <span className="sr-only">Toggle language</span>
    </Button>
  );
}
