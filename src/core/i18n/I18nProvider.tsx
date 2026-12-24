import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

export type AppLocale = 'vi' | 'en';

const english: Record<string, string> = {
  'Bắt đầu': 'Get started',
  'Chào mừng bạn đến với ứng dụng chăm sóc sức khỏe.':
    'Welcome to your health and wellness app.',
  'Đang chuẩn bị không gian của bạn': 'Preparing your space',
  'Đăng nhập': 'Sign in',
  'Mật khẩu': 'Password',
  'Nhập email của bạn': 'Enter your email',
  'Nhập mật khẩu của bạn': 'Enter your password',
  'Tạo tài khoản': 'Create account',
  'Bắt đầu hành trình chăm sóc sức khỏe cùng BeroHealth.':
    'Start your health journey with BeroHealth.',
  'Họ và tên': 'Full name',
  'Nhập họ và tên của bạn': 'Enter your full name',
  'Ít nhất 6 ký tự': 'At least 6 characters',
  'Xác nhận mật khẩu': 'Confirm password',
  'Nhập lại mật khẩu': 'Re-enter your password',
  'Vui lòng nhập họ và tên.': 'Please enter your full name.',
  'Email không đúng định dạng.': 'Please enter a valid email.',
  'Mật khẩu phải có ít nhất 6 ký tự.':
    'Password must be at least 6 characters.',
  'Mật khẩu xác nhận không khớp.': 'Passwords do not match.',
  'Đăng ký thất bại. Vui lòng thử lại.':
    'Registration failed. Please try again.',
  'Hoặc đăng ký với': 'Or sign up with',
  'Xác thực OTP': 'Verify OTP',
  'Mã xác nhận 6 số đã được gửi về email của bạn.':
    'A 6-digit code was sent to your email.',
  'Mã xác nhận OTP': 'OTP verification code',
  'Không nhận được mã OTP? Gửi lại': "Didn't receive the OTP? Resend",
  'Gửi lại mã OTP': 'Resend OTP',
  'Không thể gửi mã OTP. Vui lòng thử lại.':
    'Could not send OTP. Please try again.',
  'Không thể đặt lại mật khẩu. Vui lòng thử lại.':
    'Could not reset password. Please try again.',
  'Đổi mật khẩu': 'Change password',
  'Mật khẩu hiện tại': 'Current password',
  'Mật khẩu mới': 'New password',
  'Mật khẩu mới phải có ít nhất 6 ký tự.':
    'New password must be at least 6 characters.',
  'Không thể đổi mật khẩu. Vui lòng thử lại.':
    'Could not change password. Please try again.',
  'Lỗi đăng ký': 'Registration error',
  'Bằng cách đăng ký, bạn đồng ý với các điều khoản sử dụng của BeroHealth.':
    'By registering, you agree to BeroHealth terms of use.',
  'Quên mật khẩu?': 'Forgot password?',
  'Quên mật khẩu': 'Forgot password',
  'Quy trình đặt lại mật khẩu sẽ được triển khai tiếp.':
    'Password reset will be available soon.',
  'Bạn chưa có tài khoản? ': "Don't have an account? ",
  'Đăng ký ngay': 'Sign up',
  'Đăng ký': 'Sign up',
  'Màn hình đăng ký sẽ được triển khai tiếp.':
    'Registration will be available soon.',
  'Đăng nhập nhanh với': 'Or continue with',
  'Tiếp tục với Google': 'Continue with Google',
  'Lỗi đăng nhập': 'Sign-in error',
  'Lỗi đăng nhập Google': 'Google sign-in error',
  Lỗi: 'Error',
  'Đóng hộp thoại': 'Close dialog',
  'Đóng thông báo': 'Dismiss notification',
  'Tiếp tục đăng nhập?': 'Continue signing in?',
  'Bạn muốn đăng nhập lại với tư cách': 'Sign in again as',
  'Tiếp tục': 'Continue',
  'Tài khoản khác': 'Another account',
  'Tiếp tục đăng nhập': 'Continue signing in',
  'Đăng nhập bằng tài khoản khác': 'Sign in with another account',
  'Trang chủ': 'Home',
  'Nhật ký': 'Diary',
  'Quét món ăn': 'Scan a meal',
  'Quét món': 'Scan meal',
  'Thống kê': 'Statistics',
  'Hồ sơ': 'Profile',
  'Cài đặt': 'Settings',
  'Thông tin cá nhân': 'Personal information',
  'Người dùng Bero': 'Bero user',
  'Chỉnh sửa thông tin': 'Edit information',
  'Chỉnh sửa hồ sơ': 'Edit profile',
  'Tên hiển thị': 'Display name',
  Email: 'Email',
  'Ngày sinh': 'Date of birth',
  'Giới tính': 'Gender',
  'Chiều cao': 'Height',
  'Cân nặng': 'Weight',
  'Mục tiêu': 'Goal',
  'Chế độ ăn': 'Diet',
  'Dị ứng': 'Allergies',
  'Chọn dị ứng': 'Select allergies',
  'Chỉnh sửa dị ứng đã chọn': 'Edit selected allergies',
  'Chưa chọn dị ứng': 'No allergies selected',
  'Chọn thực phẩm gây dị ứng hoặc tìm và thêm tên tùy chỉnh.':
    'Select an allergenic food or search and add a custom name.',
  'Tìm dị ứng trong danh sách': 'Search for allergies',
  'Ví dụ: đậu phộng, sữa, tôm': 'E.g. peanuts, milk, shrimp',
  'Đã chọn': 'Selected',
  'Xóa dị ứng': 'Remove allergy',
  'Đang tìm thực phẩm...': 'Searching foods...',
  'Không thể tải danh sách thực phẩm. Vui lòng thử lại.':
    'Could not load the food list. Please try again.',
  'Không tìm thấy? Thêm tên dị ứng tùy chỉnh.':
    'Not found? Add a custom allergy name.',
  'Lưu lựa chọn': 'Save selection',
  Thêm: 'Add',
  'Chọn thực phẩm gây dị ứng để hồ sơ của bạn được cá nhân hóa phù hợp hơn.':
    'Select allergenic foods to personalize your profile.',
  'dị ứng đã chọn': 'allergies selected',
  'Không có': 'None',
  'Chưa cập nhật': 'Not set',
  'Lưu thay đổi': 'Save changes',
  Hủy: 'Cancel',
  Đóng: 'Close',
  'Thông tin chỉ được lưu trên thiết bị và không cập nhật lên hồ sơ máy chủ.':
    'These changes are saved on this device only and are not sent to your server profile.',
  'Tên hiển thị không được để trống.': 'Display name cannot be empty.',
  'Cài đặt cá nhân hóa': 'Personalization',
  'Tùy chỉnh thông tin hiển thị và lời nhắc sức khỏe.':
    'Choose what you see and configure wellness reminders.',
  'Hiển thị trên trang chủ': 'Show on Home',
  'Dinh dưỡng': 'Nutrition',
  'Năng lượng và nhật ký ăn uống': 'Calories and food diary',
  'Nước uống': 'Water',
  'Lượng nước và nhắc nhở uống nước': 'Water intake and hydration reminders',
  'Vận động': 'Activity',
  'Thời gian tập và danh sách bài tập': 'Workout time and exercise list',
  'Nhắc nhở': 'Reminders',
  'Nhắc uống nước': 'Water reminders',
  'Nhắc bữa ăn': 'Meal reminders',
  'Khoảng cách nhắc uống nước': 'Water reminder interval',
  Phút: 'min',
  'Giờ nhắc nước': 'Water reminder hours',
  'Kết thúc': 'End',
  'Giờ ăn': 'Meal times',
  'Bữa sáng': 'Breakfast',
  'Bữa trưa': 'Lunch',
  'Bữa tối': 'Dinner',
  'Lưu cài đặt': 'Save settings',
  'Không thể tải cài đặt. Vui lòng thử lại.':
    'Could not load settings. Please try again.',
  'Không thể lưu cài đặt. Vui lòng thử lại.':
    'Could not save settings. Please try again.',
  'Giờ bắt đầu phải trước giờ kết thúc.':
    'The start time must be earlier than the end time.',
  'Ngôn ngữ': 'Language',
  'Ngôn ngữ ứng dụng': 'App language',
  'Thay đổi ngôn ngữ cho toàn bộ ứng dụng.':
    'Change the language throughout the app.',
  'Tiếng Việt': 'Vietnamese',
  'Tiếng Anh': 'English',
  'Không thể đổi ngôn ngữ. Vui lòng thử lại.':
    'Could not change language. Please try again.',
  'Đăng xuất': 'Sign out',
  'Bạn có chắc muốn đăng xuất?': 'Are you sure you want to sign out?',
  'Đăng xuất khỏi tài khoản này?': 'Sign out of this account?',
  'Thiết lập': 'Setup',
  'Chưa thể tải thiết lập': 'Could not load setup',
  'Vui lòng kiểm tra kết nối và thử lại.':
    'Check your connection and try again.',
  'Thử lại': 'Try again',
  'Về đăng nhập': 'Back to sign in',
  'Điều khoản sử dụng': 'Terms of service',
  'Quyền riêng tư': 'Privacy',
  'Lưu ý y tế': 'Medical notice',
  'Phiên bản điều khoản:': 'Terms version:',
  'Tôi đã đọc và đồng ý với các nội dung trên.':
    'I have read and agree to the information above.',
  'Đồng ý điều khoản, quyền riêng tư và lưu ý y tế':
    'Agree to the terms, privacy policy, and medical notice',
  'Chọn ngày sinh': 'Choose date of birth',
  'Xác nhận': 'Confirm',
  Ngày: 'Day',
  Tháng: 'Month',
  Năm: 'Year',
  'Quay lại hồ sơ': 'Back to profile',
  'Mức độ vận động': 'Activity level',
  'Cộng đồng': 'Community',
  'Không tải được điều khoản hiện hành.': 'Could not load the current terms.',
  'Máy chủ chưa ghi nhận đồng ý điều khoản.':
    'The server has not recorded your agreement yet.',
  'Vui lòng nhập ngày sinh hợp lệ.': 'Please enter a valid date of birth.',
  'Vui lòng chọn giới tính.': 'Please choose a gender.',
  'Chiều cao phải trong khoảng 30–300 cm.':
    'Height must be between 30 and 300 cm.',
  'Cân nặng phải trong khoảng 1–500 kg.':
    'Weight must be between 1 and 500 kg.',
  'Vui lòng chọn mức độ vận động.': 'Please choose your activity level.',
  'Vui lòng chọn mục tiêu.': 'Please choose a goal.',
  'Không thể lưu thông tin. Vui lòng thử lại.':
    'Could not save your information. Please try again.',
  'Backend yêu cầu các trường chưa được ứng dụng hỗ trợ:':
    'The backend requires fields not supported by this app version:',
  'Backend yêu cầu các trường chưa được phiên bản ứng dụng này hỗ trợ:':
    'The backend requires fields not supported by this app version:',
  'Tiến độ thiết lập': 'Setup progress',
  trên: 'of',
  'Quay lại chọn tính năng': 'Back to feature selection',
  'Điều chỉnh tính năng': 'Edit features',
  'tài khoản này': 'this account',
  Nữ: 'Female',
  Nam: 'Male',
  Khác: 'Other',
  'Ít vận động': 'Sedentary',
  'Vận động nhẹ': 'Lightly active',
  'Vận động vừa': 'Moderately active',
  'Rất năng động': 'Very active',
  'Giảm cân': 'Lose weight',
  'Duy trì': 'Maintain',
  'Tăng cơ': 'Build muscle',
  'Cân bằng': 'Balanced',
  'Thuần chay': 'Vegan',
  'Ăn chay': 'Vegetarian',
  'Thông tin và quyền riêng tư': 'Information and privacy',
  'Chọn tính năng bạn cần': 'Choose your features',
  'Hoàn thiện hồ sơ sức khỏe': 'Complete your health profile',
  'Thiết lập đã sẵn sàng': 'Setup complete',
  'Vui lòng xem các thông tin do máy chủ cung cấp trước khi tiếp tục.':
    'Please review the information provided by the server before continuing.',
  'Lựa chọn này quyết định những thông tin hồ sơ cần thiết.':
    'Your choices determine which profile details are required.',
  'Các mục bên dưới đang được yêu cầu bởi tính năng bạn đã bật.':
    'The enabled features require the details below.',
  'Các chỉ số dưới đây được máy chủ tính từ hồ sơ của bạn.':
    'The server calculated these metrics from your profile.',
  'Chưa tải được nội dung pháp lý hiện hành.':
    'Could not load the current legal information.',
  'Nhật ký bữa ăn, calo và gợi ý dinh dưỡng.':
    'Meal diary, calories, and nutrition suggestions.',
  'Theo dõi lượng nước và nhận nhắc nhở.':
    'Track water intake and receive reminders.',
  'Theo dõi bài tập và mục tiêu vận động.':
    'Track workouts and activity goals.',
  'Bật các tính năng cộng đồng khi khả dụng.':
    'Enable community features when available.',
  'Chế độ ăn (không bắt buộc)': 'Diet (optional)',
  'Tôi có hạn chế nước theo chỉ định chuyên môn':
    'I have a professionally advised fluid restriction',
  'Tôi có hạn chế nước theo chỉ định chuyên môn hoặc tình trạng sức khỏe cần tư vấn riêng.':
    'I have a professionally advised fluid restriction or a health condition that needs individual guidance.',
  'Chiều cao (cm)': 'Height (cm)',
  'Cân nặng (kg)': 'Weight (kg)',
  'Chiều cao tính bằng centimet': 'Height in centimeters',
  'Cân nặng tính bằng kilogram': 'Weight in kilograms',
  'Năng lượng cơ bản (BMR)': 'Basal metabolic rate (BMR)',
  'Nhu cầu năng lượng (TDEE)': 'Daily energy expenditure (TDEE)',
  'Mục tiêu calo mỗi ngày': 'Daily calorie target',
  'Mục tiêu nước mỗi ngày': 'Daily water target',
  'Chưa thể tính': 'Not available',
  'Bạn đã khai báo cần tư vấn chuyên môn về lượng nước. Ứng dụng sẽ không tự tính mục tiêu nước.':
    'You indicated that you need professional guidance about fluid intake. The app will not calculate a water target.',
  'Đồng ý và tiếp tục': 'Agree and continue',
  'Không đồng ý': 'Decline',
  'Lưu hồ sơ': 'Save profile',
  'Bắt đầu sử dụng': 'Get started',
};

interface I18nContextValue {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
  t: (source: string) => string;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

export function I18nProvider({ children }: PropsWithChildren) {
  const [locale, setLocale] = useState<AppLocale>('vi');

  const t = useCallback(
    (source: string) => (locale === 'en' ? english[source] ?? source : source),
    [locale],
  );
  const value = useMemo(() => ({ locale, setLocale, t }), [locale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useTranslation() {
  const context = useContext(I18nContext);
  return (
    context ?? {
      locale: 'vi',
      setLocale: () => undefined,
      t: (source: string) => source,
    }
  );
}
