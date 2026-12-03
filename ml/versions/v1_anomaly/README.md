# v1 — Personalized anomaly

Mô hình hiện tại dự đoán khoảng tiền bình thường của từng giao dịch bằng LightGBM quantile:

- q50: mức tiền điển hình;
- q95: ngưỡng cảnh báo cá nhân;
- feature chỉ dùng dữ liệu có trước giao dịch hiện tại;
- chia train/validation/test theo thời gian, không random split;
- đánh giá thêm bằng giao dịch chi tiêu giả lập tăng 2×/3×/5× vì dataset không có nhãn anomaly thật.

Artifact sau khi chạy notebook nằm tại `artifacts/v1_anomaly/`. GRU/TCN chỉ được thử ở version sau nếu baseline này chưa đủ tốt.

## Kết quả lần chạy 2026-12-02

- 2.792 người dùng; 244.495 dòng train, 75.694 validation, 74.012 test.
- q95 coverage trên test: 95,82%.
- Tỷ lệ cảnh báo trên giao dịch chi tiêu thật: model 3,96%; baseline 4,68%.
- Recall với khoản chi giả lập 2× / 3× / 5×: model 27,39% / 51,91% / 79,43%; baseline 26,86% / 50,19% / 77,49%.
- q95 pinball skill so với baseline: +5,19%; q50 R² trên log-amount: 0,660.
- ROC-AUC model với perturbation 2× / 3× / 5×: 0,775 / 0,883 / 0,958.
- PR-AUC model với perturbation 2× / 3× / 5×: 0,776 / 0,889 / 0,962.
- Recall tại cùng FPR 5% cho 2× / 3× / 5×: model 30,94% / 55,78% / 81,86%; baseline 27,75% / 51,28% / 78,25%.
- Macro recall theo user cho 2× / 3× / 5×: 27,31% / 51,73% / 79,10%.
- Model-only latency p95 của lần chạy mới nhất: khoảng 15,27 ms cho batch 1.000 dòng; chưa gồm feature pipeline và I/O.

Precision/PR-AUC dùng tập perturbation cân bằng 1:1. Đây chưa phải precision/recall trên nhãn bất thường thật và không đại diện trực tiếp cho tỷ lệ anomaly ngoài production.

## v1.1 Adaptive Mondrian Conformal — 2026-12-03

Rolling-origin backtest gồm 5 fold từ tháng 08 đến 12/2023. Mỗi fold tách riêng train, internal validation, conformal calibration và test.

- Potential gate: **pass**.
- Alert-rate mục tiêu 5%: trung bình 4,98%; độ lệch chuẩn 0,16 điểm %; range 0,48 điểm %.
- Recall trung bình 2× / 3× / 5×: 29,66% / 54,50% / 81,48%.
- Recall 5× thấp nhất trong 5 fold: 80,34%.

Robustness gate: **pass** sau khi bổ sung fail-open:

- Giảm calibration còn 50%: recall 3× trung bình 55,15%, gần như không đổi.
- Calibration chứa thêm 1% extreme rows: recall 3× còn 54,93%.
- Thiếu profile ở 10% dòng: không cảnh báo và không cập nhật adaptive state; recall tổng còn 49,09%, gần giới hạn lý thuyết do 10% dòng bị bỏ qua.
- Amount drift +25%: static alert tăng lên 12,81%, adaptive alert giữ 5,21%.

Điều kiện triển khai: cần drift monitor riêng. Adaptive controller có thể giữ tỷ lệ cảnh báo ổn định trong khi phân phối toàn hệ thống đã thay đổi.

## v1.2 Tuning với holdout — 2026-12-03

Tuning trên fold 08–10/2023; holdout 11–12/2023 chỉ được mở sau khi chọn cấu hình. Đã thử rolling feature 5/10 giao dịch, thống kê theo loại, regularization, bagging đúng cách và chuẩn hoá residual với `width_power` 0,5.

Cấu hình thắng development: `enhanced_regularized_beta05`.

| Holdout metric | Baseline | Tuned |
| --- | ---: | ---: |
| Recall 2× | 30,62% | 30,80% |
| Recall 3× | 55,38% | 55,77% |
| Recall 5× | 81,49% | 81,74% |
| Alert-rate | 5,03% | 5,06% |

Weighted recall chỉ tăng 0,25 điểm %, thấp hơn promotion gate 1 điểm %. **Không promote**; bundle Adaptive Conformal hiện tại tiếp tục là model chính. Kết quả cho thấy giới hạn hiện tại nằm nhiều ở tín hiệu đầu vào/nhãn hơn là hyperparameter LightGBM.

## v1.3 Behavioral Difference theo production contract — 2026-12-03

Đã train lại chỉ với `direction=in/out`, vì API production không có `transaction type`.
`Transfer` không rõ chiều trong COFINFAD bị loại, không tự gán thành outflow.

- Potential gate và robustness gate: **pass**.
- Alert-rate 5 fold: trung bình 4,99%; range 0,46 điểm %.
- Recall trung bình 2× / 3× / 5×: 29,75% / 54,53% / 81,60%.
- Recall 5× thấp nhất: 80,23%.
- Khi thiếu 10% profile: fail-open; alert-rate còn 4,55% và không cảnh báo các dòng thiếu dữ liệu.

Contract output: `behavior_pvalue`, `personal_extremeness_percentile`, `behavior_level`,
`coverage_level`, `reason_code`, `behavior_status`. Model này mô tả mức khác biệt; nó không
phải policy quyết định cảnh báo cuối cùng.

