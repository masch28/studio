'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { generateQualityFeed } from '@/ai/flows/quality-feed-flow';
import { Loader2 } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';

export default function QualityFeedPage() {
  const [feed, setFeed] = useState<{ headline: string; body: string } | null>(
    null
  );
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    const result = await generateQualityFeed({ topic: 'calibration' });
    setFeed(result);
    setLoading(false);
  };

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <h1 className="text-xl font-semibold">Quality Feed</h1>
        </div>
        <Button onClick={handleGenerate} disabled={loading}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Generate Feed
        </Button>
      </header>
       <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
        <Card>
          <CardHeader>
            <CardTitle>AI-Generated Quality Feed</CardTitle>
          </CardHeader>
          <CardContent>
            {feed ? (
              <div>
                <h2 className="text-lg font-bold">{feed.headline}</h2>
                <p>{feed.body}</p>
              </div>
            ) : (
              <p>Click "Generate Feed" to see AI-generated content.</p>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
