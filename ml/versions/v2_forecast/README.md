# v2 — Probabilistic transaction forecast

- Input: lịch sử giao dịch có `direction=in/out`; `Transfer` không rõ chiều bị loại.
- Feature tại cutoff chỉ dùng các ngày trước đó, không dùng giao dịch đang chấm điểm.
- LightGBM quantile + conformal offset dự báo q10/q50/q90 cho 7/14/30 ngày.
- Hai target: observed net flow và observed outflow. Outflow là target chính cho Impact.
- Split: train trước 09/2023, validation 09, calibration 10, test từ 11.

## Kết quả

Gate **pass** trên 2.792 người dùng, 15.452 test rows.

| Target | 7 ngày | 14 ngày | 30 ngày |
| --- | ---: | ---: | ---: |
| Net skill so với rolling baseline | +1,64% | +3,78% | +8,77% |
| Outflow skill so với rolling baseline | +0,93% | +1,84% | +5,15% |
| Net interval coverage | 78,38% | 78,31% | 78,04% |
| Outflow interval coverage | 86,06% | 78,61% | 78,70% |

Net flow chỉ phản ánh phần giao dịch có chiều đã biết, không đại diện tổng tài sản hay số dư.

Robustness theo từng tuần trong test period: **pass**. Coverage min–max:

- Net 7/14/30 ngày: 76,7–79,3% / 76,9–79,6% / 72,6–79,0%.
- Outflow 7/14/30 ngày: 83,3–86,7% / 77,3–79,8% / 77,7–79,4%.

