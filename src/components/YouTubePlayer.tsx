import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import {
  buildYouTubeEmbedHtml,
  getYouTubeVideoId,
  YOUTUBE_APP_ORIGIN,
} from '../core/utils/youtube';

export interface YouTubePlayerProps {
  url?: string | null;
  title?: string;
  onOpenExternal?: () => void;
}

export function YouTubePlayer({
  url,
  title,
  onOpenExternal,
}: YouTubePlayerProps) {
  const videoId = useMemo(() => getYouTubeVideoId(url), [url]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [videoId]);

  if (!videoId) return null;

  if (failed) {
    return (
      <View className="gap-ui-sm rounded-ui-md border border-brand-border bg-brand-background p-ui-md">
        <Text className="text-ui-bodySm text-brand-mutedText">
          Không phát được video trong ứng dụng.
        </Text>
        {onOpenExternal ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Mở video trên YouTube"
            onPress={onOpenExternal}
            className="min-h-ui-minTouchTarget items-center justify-center rounded-ui-sm bg-brand-primary px-ui-md active:opacity-80"
          >
            <Text className="text-ui-labelSm text-brand-onPrimary">
              Mở trên YouTube
            </Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  const html = buildYouTubeEmbedHtml(videoId);

  return (
    <View
      className="w-full overflow-hidden rounded-ui-md bg-black"
      style={styles.frame}
    >
      <WebView
        source={{ html, baseUrl: YOUTUBE_APP_ORIGIN }}
        style={styles.webview}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction={false}
        setSupportMultipleWindows={false}
        scrollEnabled={false}
        onError={() => setFailed(true)}
        onHttpError={() => setFailed(true)}
        onMessage={event => {
          try {
            const message = JSON.parse(event.nativeEvent.data) as {
              type?: string;
            };
            if (message.type === 'youtube-error') setFailed(true);
          } catch {
            // Bỏ qua message không phải từ player YouTube.
          }
        }}
        accessibilityLabel={
          title ? `Video hướng dẫn: ${title}` : 'Video hướng dẫn'
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    aspectRatio: 16 / 9,
  },
  webview: {
    flex: 1,
    backgroundColor: '#000',
  },
});
