import { buildYouTubeEmbedHtml, getYouTubeVideoId } from './youtube';

describe('youtube utils', () => {
  it('extracts ids from common YouTube link formats', () => {
    expect(
      getYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    ).toBe('dQw4w9WgXcQ');
    expect(
      getYouTubeVideoId(
        'https://m.youtube.com/watch?v=dQw4w9WgXcQ&list=abc&t=10s',
      ),
    ).toBe('dQw4w9WgXcQ');
    expect(getYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=5')).toBe(
      'dQw4w9WgXcQ',
    );
    expect(
      getYouTubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ'),
    ).toBe('dQw4w9WgXcQ');
    expect(
      getYouTubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ'),
    ).toBe('dQw4w9WgXcQ');
    expect(
      getYouTubeVideoId('https://www.youtube.com/live/dQw4w9WgXcQ?si=abc'),
    ).toBe('dQw4w9WgXcQ');
    expect(getYouTubeVideoId('youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    );
  });

  it('returns null for non-YouTube links or invalid ids', () => {
    expect(getYouTubeVideoId(null)).toBeNull();
    expect(getYouTubeVideoId('')).toBeNull();
    expect(
      getYouTubeVideoId('https://example.com/watch?v=dQw4w9WgXcQ'),
    ).toBeNull();
    expect(
      getYouTubeVideoId('https://www.youtube.com/watch?v=short'),
    ).toBeNull();
    expect(getYouTubeVideoId('not a url')).toBeNull();
  });

  it('builds a safe embed document', () => {
    const html = buildYouTubeEmbedHtml('dQw4w9WgXcQ');
    expect(html).toContain('https://www.youtube.com/embed/dQw4w9WgXcQ');
    expect(html).toContain('playsinline=1');
    expect(html).toContain('enablejsapi=1');
    expect(html).toContain(
      `origin=${encodeURIComponent('https://com.berohealthmobile20')}`,
    );
    expect(html).toContain('ReactNativeWebView.postMessage');
    expect(() => buildYouTubeEmbedHtml('bad"id')).toThrow();
  });
});
