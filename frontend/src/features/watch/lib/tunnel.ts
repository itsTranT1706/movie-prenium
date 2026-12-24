const NGROK_HOST = /\.ngrok(-free)?\.(app|dev|io)$/;

/**
 * hls.js `xhrSetup`. A free ngrok tunnel answers browsers with a warning page instead of the file unless this header is
 * sent. Safari's own HLS player cannot send it, so iPhones need another host.
 */
export function openThroughTunnel(xhr: XMLHttpRequest, url: string) {
    xhr.open('GET', url, true);
    if (NGROK_HOST.test(new URL(url).hostname)) xhr.setRequestHeader('ngrok-skip-browser-warning', '1');
}
