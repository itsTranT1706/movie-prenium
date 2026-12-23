import BaseApiClient from './base-client';

const client = new BaseApiClient();

/** Raw text of an uploaded subtitle. Sends the access token, so the endpoint can be closed to anonymous callers. */
export async function fetchSubtitleText(id: string): Promise<string> {
    const token = client.getAccessToken();
    const res = await fetch(`/api/v1/subtitles/proxy/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error(`Subtitle ${id}: HTTP ${res.status}`);
    return res.text();
}
