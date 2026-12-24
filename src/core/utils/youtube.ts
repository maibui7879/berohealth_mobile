const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

// YouTube yêu cầu Referer định danh client khi nhúng player. Với app mobile,
// giá trị hợp lệ là `https://<applicationId>` (xem android/app/build.gradle).
// Nếu đổi applicationId thì cập nhật hằng số này theo.
export const YOUTUBE_APP_ORIGIN = 'https://com.berohealthmobile20';

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
  'www.youtu.be',
]);

function normalizeYouTubeUrl(value: string) {
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  return `https://${trimmed}`;
}

export function getYouTubeVideoId(input?: string | null): string | null {
  if (!input) return null;
  const value = normalizeYouTubeUrl(input);
  const match = value.match(/^https?:\/\/([^/?#]+)([^?#]*)(?:\?([^#]*))?/i);
  if (!match) return null;

  const host = match[1].toLowerCase().replace(/^www\./, 'www.');
  if (!YOUTUBE_HOSTS.has(host)) return null;

  const path = match[2] || '';
  const query = match[3] || '';

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const shortMatch = path.match(/^\/([A-Za-z0-9_-]{11})(?:\/|$)/);
    return shortMatch ? shortMatch[1] : null;
  }

  const pathMatch = path.match(
    /^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})(?:\/|$)/,
  );
  if (pathMatch) return pathMatch[1];

  const queryMatch = query.match(/(?:^|&)v=([A-Za-z0-9_-]{11})(?:&|$)/);
  if (queryMatch) return queryMatch[1];

  return null;
}

export function buildYouTubeEmbedHtml(
  videoId: string,
  origin: string = YOUTUBE_APP_ORIGIN,
): string {
  if (!YOUTUBE_ID_PATTERN.test(videoId)) {
    throw new Error('Invalid YouTube video id');
  }
  const embedUrl =
    `https://www.youtube.com/embed/${videoId}` +
    `?playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(origin)}`;
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <style>
      html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #000; overflow: hidden; }
      iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
    </style>
  </head>
  <body>
    <iframe
      id="ytplayer"
      src="${embedUrl}"
      title="YouTube video player"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
    ></iframe>
    <script>
      window.addEventListener('message', function (event) {
        if (event.origin !== 'https://www.youtube.com') return;
        var data;
        try {
          data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        } catch (error) {
          return;
        }
        if (!data || typeof data !== 'object') return;
        if (data.event === 'onError' && window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(
            JSON.stringify({ type: 'youtube-error', code: data.info })
          );
        }
      });
    </script>
  </body>
</html>`;
}
