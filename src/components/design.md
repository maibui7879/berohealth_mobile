---
name: "BeroHealth — Design System"
description: "Hệ thống thiết kế cho ứng dụng di động theo dõi dinh dưỡng, lịch trình bữa ăn và tập luyện BeroHealth trên React Native + NativeWind."
---

## Overview

BeroHealth mang phong cách **Minimalism kết hợp Corporate / Modern** dành cho ứng dụng chăm sóc sức khỏe cá nhân trên di động (tham chiếu khung 390px). Giao diện ưu tiên sự rõ ràng, điềm tĩnh và đáng tin cậy: nền sáng dịu nhẹ, thẻ nội dung gọn gàng với viền mảnh thay vì đổ bóng nặng, phân cấp thông tin mạch lạc bằng tiếng Việt và các nút bấm đủ lớn (tối thiểu 44px) để thao tác một tay thoải mái.

## Colors

Bảng màu sử dụng chính xác các token từ `src/components/theme.ts`, giữ nguyên giá trị hex để đồng bộ trực tiếp với React Native và NativeWind. Mọi trạng thái đều đi kèm nhãn chữ hoặc biểu tượng giải thích, không chỉ dựa vào màu sắc.

- **Primary (`#226B4D`) & Primary Pressed (`#18573D`)**: Nút hành động chính, mục điều hướng đang chọn, thanh tiến độ và điểm nhấn tương tác.
- **Primary Tint (`#EEF6F0`)**: Nền nhấn nhẹ cho trạng thái đã chọn, thẻ tóm tắt nổi bật và nhãn trạng thái tích cực.
- **Text (`#24312B`) & Muted Text (`#667085`)**: Tiêu đề, nội dung chính (`text`) và chú thích, đơn vị, thông tin phụ (`mutedText`).
- **Surface (`#FFFFFF`) & Background (`#F8FAF8`)**: Nền thẻ, bảng nhập liệu (`surface`) trên nền màn hình tổng thể (`background`).
- **Border (`#E3E7E3`) & Track (`#DCE5F5`)**: Viền thẻ, đường phân cách (`border`) và nền thanh tiến độ (`track`).
- **Danger (`#B42318`) & Danger Tint (`#FDECEC`)**: Thao tác xóa, cảnh báo nghiêm trọng và trạng thái lỗi.

```yaml
colors:
  primary: "#226B4D"
  on-primary: "#FFFFFF"
  primary-pressed: "#18573D"
  primary-tint: "#EEF6F0"
  on-primary-tint: "#226B4D"
  text: "#24312B"
  muted-text: "#667085"
  surface: "#FFFFFF"
  on-surface: "#24312B"
  background: "#F8FAF8"
  border: "#E3E7E3"
  track: "#DCE5F5"
  danger: "#B42318"
  on-danger: "#FFFFFF"
  danger-tint: "#FDECEC"
  on-danger-tint: "#B42318"
```

## Typography

Hệ thống chữ ưu tiên khả năng đọc dấu tiếng Việt rõ ràng ở kích thước nhỏ trên màn hình di động 390px. **Plus Jakarta Sans** dùng cho tiêu đề và số liệu lớn; **Be Vietnam Pro** dùng cho toàn bộ nội dung chức năng, nhãn nút và biểu mẫu; **Fragment Mono** dùng cho mã hoặc số liệu cần căn thẳng cột.

Icons: Lucide

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Be Vietnam Pro"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Be Vietnam Pro"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Be Vietnam Pro"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Be Vietnam Pro"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Be Vietnam Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  mono-md:
    fontFamily: "Fragment Mono"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

Bố cục thiết kế theo khung tham chiếu di động rộng **390px**, chừa vùng an toàn trên dưới (`safe-area`), hỗ trợ cuộn dọc mượt mà khi nội dung dài và đảm bảo các nút hành động quan trọng không bị bàn phím hoặc thanh điều hướng đáy che khuất. Vùng bấm chính đạt chiều cao tối thiểu **44px**.

Khoảng cách bám sát 5 mức trong `theme.ts`: `xs` (4px), `sm` (8px), `md` (16px), `lg` (24px), `xl` (32px). Lề ngang màn hình chuẩn là `16px` (`md`), khoảng cách giữa các thẻ là `12px–16px`, và khoảng đệm trong thẻ là `16px` (`md`).

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
```

## Elevation & Depth

BeroHealth sử dụng chiến lược **Low-contrast outlines (viền mảnh độ tương phản thấp)** thay cho đổ bóng nặng:

- Thẻ (`surface`) tách biệt khỏi nền (`background`) bằng đường viền `1px` màu `border` (`#E3E7E3`), hạn chế tối đa bóng đổ.
- Chỉ các thành phần nổi tầng trên như nút **Quét món** ở giữa thanh điều hướng hoặc bảng mở từ đáy (Bottom Sheet) mới dùng bóng rất nhẹ để tạo phân tách lớp.

## Shapes

Ngôn ngữ bo góc nhất quán theo 4 giá trị trong `theme.ts`, áp dụng đồng bộ cho nút, thẻ, ô nhập và bảng mở từ đáy:

- **Small (`8px`)**: Nhãn trạng thái nhỏ, ô chọn ngày, nút phụ gọn.
- **Medium (`14px`)**: Nút bấm chính/phụ, ô nhập gram/thời lượng, thẻ con.
- **Large (`18px`)**: Thẻ bữa ăn, thẻ buổi tập, bảng mở từ đáy (bo góc trên).
- **Round (`999px`)**: Thanh tiến độ, chip lọc, nút camera Quét món nổi bật ở giữa thanh điều hướng.

```yaml
rounded:
  sm: 8px
  md: 14px
  lg: 18px
  round: 999px
```

## Motion & Micro-interaction

Chuyển động gọn, dứt khoát và tiết chế để giữ cảm giác mượt mà trên React Native:

- Phản hồi chạm nút (chuyển sang `primaryPressed` `#18573D`) diễn ra tức thì trong `100ms`.
- Bảng mở từ đáy (Bottom Sheet) và thông báo thành công trượt vào êm với đường cong giảm tốc `220ms`, thoát nhanh trong `150ms`.

```yaml
motion:
  press-feedback:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  sheet-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  sheet-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Giọng văn**: Thân thiện, rõ ràng, khích lệ nhưng không phán xét; viết hoàn toàn bằng tiếng Việt tự nhiên, dễ hiểu, không dùng thuật ngữ kỹ thuật hay tên biến/API trên giao diện.
- **Quy tắc viết hoa**: Viết hoa chữ cái đầu câu (sentence case) cho tiêu đề, nhãn nút và trạng thái.
- **Nhãn hành động**: Dùng động từ cụ thể nêu rõ kết quả (ví dụ: *Lưu kế hoạch*, *Ghi nhận bữa ăn*, *Thêm món*, *Xác nhận xóa*), tránh chung chung như *OK* hay *Gửi*.
- **Dữ liệu và nghiệp vụ**: Dữ liệu chưa biết hiển thị dấu `—` hoặc *“Chưa đủ dữ liệu”*. Phân biệt rạch ròi giữa *Kế hoạch* (dự định) và *Nhật ký* (thực tế đã xác nhận). Trạng thái trống hoặc lỗi luôn nêu rõ nguyên nhân ngắn gọn kèm hành động tiếp theo.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Toast** → `@components/toast.html` — `toast-success`
