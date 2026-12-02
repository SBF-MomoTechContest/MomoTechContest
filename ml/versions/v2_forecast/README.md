# v2 — Probabilistic cash-flow forecast

1. Tổng hợp daily inflow, outflow và transfer riêng biệt.
2. Seasonal-naive và rolling median làm baseline.
3. LightGBM quantile dự báo q10/q50/q90 cho 7/14/30 ngày.
4. TCN là challenger nếu cải thiện calibration đủ rõ.

Không tính net flow bằng `Transfer` khi chưa biết chiều.

