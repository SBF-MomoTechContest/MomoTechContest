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

