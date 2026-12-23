import { cache } from 'react';
import { cookies } from 'next/headers';
import { fetchServerSession, REFRESH_COOKIE, ServerSession } from './server-session';

/** For Server Components. One backend call per request however many components ask. */
export const getServerSession = cache(async (): Promise<ServerSession> => {
    const store = await cookies();
    return fetchServerSession(store.get(REFRESH_COOKIE)?.value);
});
