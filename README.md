This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

## Quy ước màu thương hiệu

Bảng màu dùng chung của ứng dụng được khai báo tại [`src/components/theme.ts`](src/components/theme.ts):

```ts
primary: '#226B4D'
primaryPressed: '#18573D'
primaryTint: '#EEF6F0'
text: '#24312B'
mutedText: '#667085'
surface: '#FFFFFF'
background: '#F8FAF8'
border: '#E3E7E3'
danger: '#B42318'
dangerTint: '#FDECEC'
```

Khi xây dựng hoặc chỉnh sửa giao diện, ưu tiên import `colors` từ `src/components/theme.ts` thay vì khai báo mã màu trực tiếp trong màn hình/component. NativeWind hiện được cấu hình tại [`tailwind.config.js`](tailwind.config.js), nhưng palette thương hiệu chưa được khai báo riêng trong Tailwind.

Hiện một số màn hình vẫn còn sử dụng màu hardcode trong `className` như `#348568`, `#286B53` và `#EEF6F0`. Các màu này cần được gom dần về `theme.ts` để toàn bộ ứng dụng chỉ có một nguồn màu thống nhất.

## Áp dụng thiết kế Stitch

Tài liệu tham chiếu: [`src/components/design.md`](src/components/design.md).
App dùng **font hệ thống mặc định của React Native**, không tải hay nhúng font
ngoài. 10 kiểu chữ trong [`theme.ts`](src/components/theme.ts) giữ cỡ chữ,
độ đậm, chiều cao dòng và khoảng cách ký tự của Stitch; không đặt `fontFamily`.
`monoMd` giữ thông số cỡ chữ nhưng cũng dùng font hệ thống theo lựa chọn này.

Màu thương hiệu, khoảng cách, góc bo và kích thước điều khiển được lưu **một lần**
ở [`theme.ts`](src/components/theme.ts). [`tailwind.config.js`](tailwind.config.js)
đọc trực tiếp file này bằng bộ nạp cấu hình TypeScript có sẵn của Tailwind để thêm lớp NativeWind như `bg-brand-primary`, `text-brand-text`,
`p-ui-md`, `gap-ui-sm`, `rounded-ui-md`, `min-h-ui-minTouchTarget`.
Màu thông tin/cảnh báo cũ được gom vào `statusColors`, không đổi giá trị.
Các lớp mặc định của Tailwind, Babel và Metro được giữ nguyên. Kích thước mới
được khai báo bằng `px` trong Tailwind để NativeWind nhận đúng đơn vị bố cục
React Native, không phụ thuộc cỡ chữ cơ sở của Tailwind.

Component giữ các thuộc tính, sự kiện và `className` hiện có; `style`/`inputStyle`
ở nơi gọi được ưu tiên hơn kiểu mặc định. Không khóa chiều rộng app theo khung
390 của tài liệu. Không tạo các file HTML được tài liệu nhắc đến.
Giữ bóng và chuyển động hiện có; thông số chuyển động trong theme chưa đồng
nghĩa với việc đã thêm hiệu ứng trượt cho bảng mở từ đáy hay toast.

### Build Android khi máy ít bộ nhớ

Nếu log có `LLVM ERROR: out of memory`, công cụ biên dịch C++ đã hết bộ nhớ.
`android/gradle.properties` giới hạn Gradle ở 2 tác vụ; `android/build.gradle`
giới hạn Ninja ở 2 tác vụ biên dịch và 1 tác vụ liên kết cho mỗi module.
Build có thể lâu hơn nhưng giảm mức dùng RAM. Không cần xóa bộ nhớ đệm hay
đổi phiên bản thư viện để thử lại. Đóng bớt ứng dụng nặng nếu máy vẫn thiếu RAM.

### Kiểm thử

`npm test -- --runInBand` chạy toàn bộ nhóm test. Cấu hình Jest giữ bộ chuyển
đổi tài nguyên của React Native và thêm xử lý `.mjs` cho Lucide. Các test màn
hình dùng biểu tượng Lucide thật; riêng test App giả lập API thông báo của
Firebase/Notifee vì Jest không có các dịch vụ native trên điện thoại.

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
