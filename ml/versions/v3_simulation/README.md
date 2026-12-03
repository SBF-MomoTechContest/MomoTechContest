# v3 — Counterfactual impact và alert policy

Version này không giả định biết số dư. Nó đặt khoản chi vào forecast nhịp chi tiêu cá nhân:

- khoản chi chiếm bao nhiêu trong tổng mức chi dự kiến 7/14/30 ngày;
- tương đương bao nhiêu ngày chi tiêu điển hình;
- nếu muốn bù trong 30 ngày thì trung bình cần giảm bao nhiêu mỗi ngày;
- Behavioral Difference cho biết khoản chi khác lịch sử tới đâu, nhưng không tự quyết định alert.

Policy dùng nửa đầu test period để đặt threshold, đánh giá một lần trên nửa sau.

## Kết quả holdout

| Policy | Alert rate | Precision | Recall | Lift |
| --- | ---: | ---: | ---: | ---: |
| Chỉ nhìn số tiền | 5,72% | 20,65% | 11,81% | 2,06× |
| Behavioral Difference | 4,81% | 22,49% | 10,81% | 2,25× |
| Impact score | 5,55% | **29,49%** | **16,36%** | **2,95×** |
| Hybrid cố định | 5,68% | 28,57% | 16,22% | 2,85× |

Impact score được chọn. Hybrid không promote vì kém Impact-only. “Material” ở backtest là
giao dịch thuộc top 10% tỷ trọng so với mức chi thực tế 7/14/30 ngày sau đó; đây không phải
nhãn khó khăn tài chính hay bằng chứng nhân quả.

Bootstrap 300 lần trên holdout: precision 90% interval 25,28–33,25%, recall
13,78–18,96%, lift 2,55–3,29×. Cận dưới lift vẫn lớn hơn 1 nên robustness gate **pass**.

