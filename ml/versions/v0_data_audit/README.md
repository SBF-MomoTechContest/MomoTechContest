# v0 — COFINFAD data audit

Mục tiêu của v0 là quyết định dữ liệu có đủ điều kiện để train hay không, chưa tối ưu model.

Gate bắt buộc:

- Schema đúng bốn trường transaction.
- Không có amount âm/0 ngoài quy ước đã giải thích.
- Direction của `Transfer` được giữ là `unknown` nếu source không chứng minh được chiều.
- Có cohort 100–300 giao dịch và ít nhất 300 ngày.
- Không sử dụng aggregate tính từ tương lai làm feature.

Artifact:

- `artifacts/v0_data_audit/cofinfad_audit.json`
- `artifacts/v0_data_audit/cofinfad_user_stats.csv`
- `artifacts/v0_data_audit/cofinfad_eligible_users.csv`

## Kết quả audit 2026-12-02

| Kiểm tra | Kết quả |
| --- | ---: |
| Transaction | 3.159.157 |
| User | 48.723 |
| Khoảng thời gian | 2023-01-04 → 2023-12-29 |
| Missing ở bốn cột bắt buộc | 0 |
| Amount không dương | 0 |
| Dòng giống hệt nhau | 102 |
| User đạt 100–300 giao dịch và ≥300 ngày | 2.792 |
| User trên 1.000 giao dịch | 308 |
| Direction coverage chắc chắn | 54,61% |

102 dòng giống hệt nhau không tự động bị xóa vì dataset không có transaction ID hoặc
timestamp trong ngày; chúng có thể là giao dịch lặp thật.

### Quyết định gate

- **PASS cho v1 anomaly:** amount, date, type và lịch sử theo user đủ dùng.
- **BLOCK net cash-flow đầy đủ:** `Transfer` chiếm 1.433.963 dòng nhưng schema không cho
  biết chuyển vào hay chuyển ra.
- v2 chỉ được dự báo riêng `Deposit`, `Payment`, `Withdrawal`, `Transfer` hoặc phải có
  bằng chứng nguồn để map chiều `Transfer`.

