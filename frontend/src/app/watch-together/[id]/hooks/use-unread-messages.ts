'use client';

import { useState, useEffect, useRef } from 'react';

export function useUnreadMessages(messages: any[], showChat: boolean) {
    const [hasUnread, setHasUnread] = useState(false);
    const [lastPreview, setLastPreview] = useState<string | null>(null);
    const [showPreview, setShowPreview] = useState(false);
    const lastMessageCount = useRef(messages.length);

    useEffect(() => {
        if (!showChat && messages.length > lastMessageCount.current) {
            setHasUnread(true);
            const lastMsg = messages[messages.length - 1];
            if (lastMsg?.content && lastMsg.type !== 'SYSTEM') {
                setLastPreview(lastMsg.content);
                setShowPreview(true);
                const timer = setTimeout(() => setShowPreview(false), 5000);
                return () => clearTimeout(timer);
            }
        }
        lastMessageCount.current = messages.length;
    }, [messages.length, showChat]);

    useEffect(() => {
        if (showChat) {
            setHasUnread(false);
            setShowPreview(false);
        }
    }, [showChat]);

    return { hasUnread, lastPreview, showPreview };
}