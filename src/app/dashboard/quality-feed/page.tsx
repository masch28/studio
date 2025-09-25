
'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Loader2, Rss, ExternalLink } from 'lucide-react';
import { getQualityFeed, type QualityFeedItem } from '@/ai/flows/quality-feed-flow';
import { Button } from '@/components/ui/button';
import { format, parseISO } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { useI18n } from '@/hooks/use-i18n';

export default function QualityFeedPage() {
    const [feedItems, setFeedItems] = useState<QualityFeedItem[]>([]);
    const [loading, setLoading] = useState(true);
    const { language } = useI18n();
    const locale = language === 'de' ? de : enUS;

    const fetchFeed = async () => {
        setLoading(true);
        try {
            const feedData = await getQualityFeed();
            setFeedItems(feedData.articles);
        } catch (error) {
            console.error("Failed to fetch quality feed:", error);
            // Optionally, set an error state here to show in the UI
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFeed();
    }, []);

    return (
        <div className="flex h-full flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
                <div className="flex items-center gap-4">
                    <SidebarTrigger />
                    <Rss />
                    <h1 className="text-xl font-semibold">Quality Feed</h1>
                </div>
                <Button variant="ghost" onClick={fetchFeed} disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Refresh'}
                </Button>
            </header>
            <main className="flex-1 overflow-auto p-4 sm:p-6">
                <div className="grid gap-6">
                    {loading ? (
                        Array.from({ length: 5 }).map((_, index) => (
                            <Card key={index} className="animate-pulse">
                                <CardHeader>
                                    <div className="h-6 bg-muted rounded w-3/4"></div>
                                    <div className="h-4 bg-muted rounded w-1/2 mt-2"></div>
                                </CardHeader>
                                <CardContent>
                                    <div className="h-4 bg-muted rounded w-full"></div>
                                    <div className="h-4 bg-muted rounded w-full mt-2"></div>
                                    <div className="h-4 bg-muted rounded w-5/6 mt-2"></div>
                                </CardContent>
                                <CardFooter>
                                     <div className="h-8 bg-muted rounded w-24"></div>
                                </CardFooter>
                            </Card>
                        ))
                    ) : feedItems.length > 0 ? (
                        feedItems.map((item, index) => (
                            <Card key={index}>
                                <CardHeader>
                                    <CardTitle>{item.title}</CardTitle>
                                    <CardDescription>
                                        From: {item.source} | Published: {format(parseISO(item.pubDate), 'PP', { locale })}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">{item.summary}</p>
                                </CardContent>
                                <CardFooter>
                                    <Button asChild variant="outline" size="sm">
                                        <a href={item.link} target="_blank" rel="noopener noreferrer">
                                            Read More <ExternalLink className="ml-2 h-4 w-4" />
                                        </a>
                                    </Button>
                                </CardFooter>
                            </Card>
                        ))
                    ) : (
                         <Card>
                             <CardContent className="p-8 text-center text-muted-foreground">
                                No articles found. Try refreshing the feed.
                             </CardContent>
                         </Card>
                    )}
                </div>
            </main>
        </div>
    );
}
