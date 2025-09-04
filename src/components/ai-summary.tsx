'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Sparkles, Loader2, AlertTriangle } from 'lucide-react';
import type { Gauge } from '@/lib/types';
import { summarizeCalibrationData } from '@/ai/flows/summarize-calibration-data';

export function AISummary({ gauge }: { gauge: Gauge }) {
  const [summary, setSummary] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSummarize = async () => {
    setIsLoading(true);
    setError('');
    setSummary('');
    try {
      const result = await summarizeCalibrationData({
        gaugeName: gauge.name,
        calibrationRecords: JSON.stringify(gauge.calibrationHistory),
      });
      setSummary(result.summary);
    } catch (e) {
      setError('Failed to generate summary. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="text-accent" />
          <span>AI-Powered Analysis</span>
        </CardTitle>
        <CardDescription>
          Get a quick summary of this gauge's calibration history and identify potential issues.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!summary && !isLoading && (
          <Button onClick={handleSummarize} disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            Analyze History
          </Button>
        )}
        {isLoading && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Generating summary...</span>
          </div>
        )}
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {summary && (
          <div className="space-y-4">
            <p className="text-sm text-foreground">{summary}</p>
            <Button variant="outline" onClick={() => setSummary('')}>
              Clear Summary
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
