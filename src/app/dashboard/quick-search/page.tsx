

'use client';

// This page is no longer in use as the quick search functionality
// has been moved directly into the sidebar.
// This file is kept to prevent 404 errors from old links but can be removed later.

import { redirect } from "next/navigation";
import { useEffect } from "react";

export default function QuickSearchPage() {
    useEffect(() => {
        redirect('/dashboard/overview');
    }, []);

    return null;
}

