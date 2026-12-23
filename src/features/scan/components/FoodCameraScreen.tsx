import { Camera, CameraType, type CameraApi } from 'react-native-camera-kit';
import { BookOpen, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type FoodCameraScreenProps = {
  onClose: () => void;
  onCaptured: (uri: string) => void;
  onSelectFromGallery: () => void;
};

export function FoodCameraScreen({
  onClose,
  onCaptured,
  onSelectFromGallery,
}: FoodCameraScreenProps) {
  const cameraRef = useRef<CameraApi>(null);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState('');
  const { width } = useWindowDimensions();
  const frameSize = Math.min(280, Math.max(220, width - 64));

  const takePhoto = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    setError('');
    let photoUri: string | undefined;
    try {
      photoUri = (await cameraRef.current.capture()).uri;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể chụp ảnh.');
    } finally {
      setCapturing(false);
    }
    if (photoUri) onCaptured(photoUri);
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <Camera
        ref={cameraRef}
        cameraType={facing === 'back' ? CameraType.Back : CameraType.Front}
        flashMode={flashEnabled ? 'on' : 'off'}
        torchMode="off"
        focusMode="on"
        resizeMode="cover"
        shutterPhotoSound={false}
        onError={event =>
          setError(
            event.nativeEvent.errorMessage || 'Không thể khởi động camera.',
          )
        }
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.content}>
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng camera"
              onPress={onClose}
              style={styles.topButton}
            >
              <X size={22} color="white" />
            </Pressable>
            <Text style={styles.title}>Quét món ăn</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                flashEnabled ? 'Tắt đèn flash' : 'Bật đèn flash'
              }
              accessibilityState={{ selected: flashEnabled }}
              onPress={() => setFlashEnabled(value => !value)}
              style={[
                styles.topButton,
                flashEnabled ? styles.activeButton : null,
              ]}
            >
              <Text style={styles.flashGlyph}>⚡</Text>
            </Pressable>
          </View>

          <View style={styles.previewControls}>
            <View
              pointerEvents="none"
              style={[styles.frame, { width: frameSize, height: frameSize }]}
            />
            <Text style={styles.instruction}>Căn món ăn vào trong khung</Text>
            <Text style={styles.subInstruction}>
              Giữ máy ổn định để nhận diện tốt hơn
            </Text>
          </View>

          <View style={styles.bottomControls}>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.actionBar}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Chọn ảnh từ thư viện"
                onPress={onSelectFromGallery}
                style={styles.sideButton}
              >
                <BookOpen size={24} color="white" />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Chụp ảnh món ăn"
                accessibilityState={{ disabled: capturing, busy: capturing }}
                disabled={capturing}
                onPress={takePhoto}
                style={styles.shutterButton}
              >
                {capturing ? (
                  <ActivityIndicator color="#348568" />
                ) : (
                  <View style={styles.shutterCore} />
                )}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Đổi camera trước sau"
                onPress={() =>
                  setFacing(value => (value === 'back' ? 'front' : 'back'))
                }
                style={styles.sideButton}
              >
                <Text style={styles.switchGlyph}>↻</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
  },
  safeArea: {
    flex: 1,
    zIndex: 1,
    elevation: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  topBar: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  activeButton: {
    backgroundColor: '#348568',
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  flashGlyph: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  previewControls: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    borderRadius: 28,
    borderWidth: 3,
    borderColor: '#fff',
  },
  instruction: {
    marginTop: 12,
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  subInstruction: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
  },
  bottomControls: {
    width: '100%',
    alignItems: 'center',
  },
  error: {
    marginBottom: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.6)',
    color: '#fff',
    textAlign: 'center',
    fontSize: 13,
  },
  actionBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  sideButton: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  shutterButton: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  shutterCore: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    borderColor: '#348568',
  },
  switchGlyph: {
    color: '#fff',
    fontSize: 28,
  },
});
