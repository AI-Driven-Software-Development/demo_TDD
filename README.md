# Demo TDD với Agent (`demo-dat-phong`)

Dự án mẫu minh họa đầy đủ quy trình **Test-Driven Development (Red → Green → Refactor)** cùng Agent trên Node.js (dùng test runner tích hợp sẵn `node:test`, không cần cài thêm package).

## Yêu cầu & cách chạy test

- **Node.js** phiên bản 22 trở lên (đã chạy thử với Node v24.19.0).
- Chạy toàn bộ test:

```bash
npm test
```

## Quy tắc nghiệp vụ & mã trạng thái HTTP

| API | Quy tắc | Mã HTTP |
| --- | --- | --- |
| `GET /bookings` | Lấy danh sách toàn bộ lịch đặt phòng (gồm cả `Đã đặt` và `Đã hủy`) | `200` |
| `POST /bookings` | Đặt phòng hợp lệ (từ thời điểm hiện tại trở đi, không trùng giờ cùng phòng) | `201` |
| `POST /bookings` | Thiếu thông tin (`room` rỗng, thiếu `date`/`start`/`end`) | `400` |
| `POST /bookings` | Giờ kết thúc nhỏ hơn hoặc bằng giờ bắt đầu (`start >= end`) | `400` |
| `POST /bookings` | Đặt lịch trong quá khứ (`date + 'T' + start < now`) | `400` |
| `POST /bookings` | Trùng khung giờ với lịch `Đã đặt` khác trong cùng một phòng | `409` |
| `POST /bookings/:id/cancel` | Hủy lịch chưa bắt đầu (đổi trạng thái sang `Đã hủy`, mở lại khung giờ) | `200` |
| `POST /bookings/:id/cancel` | Hủy lịch đã đến hoặc đã qua giờ bắt đầu | `400` |
| `POST /bookings/:id/cancel` | Không tìm thấy lịch theo `id` | `404` |
| `POST /bookings/:id/cancel` | Hủy lịch đã ở trạng thái `Đã hủy` trước đó | `409` |

> Lưu ý: Hai lịch **liền kề** (ví dụ `09:00–10:00` và `10:00–11:00`) hoặc **cùng giờ khác phòng** đều hợp lệ và được nhận.

## Lịch sử commit TDD & bằng chứng test

| Bước | Commit | Mô tả | Kết quả test | Bằng chứng |
| --- | --- | --- | --- | --- |
| Baseline | `943b54b` | Khởi tạo dự án mẫu ban đầu | 2 tests, 2 pass, 0 fail | [evidence/01-baseline.txt](evidence/01-baseline.txt) |
| Cycle 1 — Red | `588d5ac` | Thêm test kiểm tra giờ hợp lệ, lịch quá khứ, thiếu thông tin, đặt khác phòng (chỉ sửa `tests/`) | 7 tests, 4 pass, 3 fail | [evidence/02-cycle1-red.txt](evidence/02-cycle1-red.txt) |
| Cycle 1 — Green | `3da0957` | Bổ sung kiểm tra dữ liệu đầu vào, giờ hợp lệ và chặn đặt quá khứ (chỉ sửa `src/`) | 7 tests, 7 pass, 0 fail | [evidence/03-cycle1-green.txt](evidence/03-cycle1-green.txt) |
| Cycle 2 — Red | `1892f2c` | Thêm `setNow` trong helper và 4 test quy tắc hủy lịch (chỉ sửa `tests/`) | 11 tests, 9 pass, 2 fail | [evidence/04-cycle2-red.txt](evidence/04-cycle2-red.txt) |
| Cycle 2 — Green | `f2cc287` | Chặn hủy lịch đã bắt đầu và lịch đã hủy trước đó (chỉ sửa `src/`) | 11 tests, 11 pass, 0 fail | [evidence/05-cycle2-green.txt](evidence/05-cycle2-green.txt) |
| Refactor | `95c8615` | Tách `STATUS`, `readJson`, `validateBooking`, `hasTimeConflict`, `validateCancellation` (chỉ sửa `src/`) | 11 tests, 11 pass, 0 fail | [evidence/06-refactor-green.txt](evidence/06-refactor-green.txt) |

## Lệnh Git hữu ích để kiểm chứng TDD

```bash
# Xem lịch sử từng bước Red → Green → Refactor
git log --oneline

# Kiểm chứng test KHÔNG bị sửa trong bước Green/Refactor
git diff 588d5ac 3da0957 -- tests   # Cycle 1: rỗng
git diff 1892f2c f2cc287 -- tests   # Cycle 2: rỗng
git diff f2cc287 95c8615 -- tests   # Refactor: rỗng
```
