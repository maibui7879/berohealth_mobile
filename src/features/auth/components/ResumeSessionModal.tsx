import { AppModal, Button, spacing } from '../../../components';
import { useTranslation } from '../../../core/i18n/I18nProvider';

export interface ResumeSessionModalProps {
  visible: boolean;
  accountLabel: string;
  onContinue: () => void;
  onUseAnotherAccount: () => void;
}

export function ResumeSessionModal({
  visible,
  accountLabel,
  onContinue,
  onUseAnotherAccount,
}: ResumeSessionModalProps) {
  const { t } = useTranslation();
  return (
    <AppModal
      visible={visible}
      title={t('Tiếp tục đăng nhập?')}
      description={`${t(
        'Bạn muốn đăng nhập lại với tư cách',
      )} ${accountLabel}?`}
      dismissOnBackdrop={false}
      onRequestClose={onUseAnotherAccount}
      footer={
        <>
          <Button
            accessibilityLabel={t('Tiếp tục đăng nhập')}
            fullWidth
            onPress={onContinue}
          >
            {t('Tiếp tục')}
          </Button>
          <Button
            accessibilityLabel={t('Đăng nhập bằng tài khoản khác')}
            fullWidth
            onPress={onUseAnotherAccount}
            style={{ marginTop: spacing.sm }}
            variant="outline"
          >
            {t('Tài khoản khác')}
          </Button>
        </>
      }
    />
  );
}
