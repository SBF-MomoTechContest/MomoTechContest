# v4 — Serving, explanation và monitoring

## Model stack đã chốt

| Khối | Cách làm | Vai trò production |
| --- | --- | --- |
| Behavioral Difference | LightGBM quantile + Adaptive Mondrian Conformal | Bằng chứng giải thích, không hard-gate alert |
| Forecast | 18 LightGBM quantile models: 2 target × 3 horizon × 3 quantile | Dự báo observed net/outflow 7/14/30 ngày |
| Counterfactual Impact | Phép tính trên outflow quantiles | Score chính để quyết định alert |
| Alert Policy | Threshold khóa từ development period | Alert actual transaction; hypothetical chỉ report |
| Action Plan | Phép tính 14/30 ngày có thể kiểm lại | Mức tự cân đối tham chiếu |
| Explanation | Template fact-only; LLM chỉ được paraphrase | Nội dung đời thường, không tạo số mới |

## Input tối thiểu

- Candidate: `amount`, `direction`, `occurred_at`, `parse_confidence`.
- History: các transaction trước candidate, chỉ cần `amount`, `direction`, `occurred_at`.
- Behavioral cần ít nhất 20 giao dịch.
- Forecast cần ít nhất 20 giao dịch và span 60 ngày; khuyến nghị cửa sổ 90 ngày.

## Output v2

```json
{
  "behavior": {
    "personal_extremeness_percentile": 82,
    "level": "usual_range"
  },
  "impact": {
    "score": 0.456,
    "spending_load_share": {"7": 0.573, "14": 0.414, "30": 0.227},
    "equivalent_spending_days": 8.8,
    "reference_adjustment_per_day_30": 320563
  },
  "alert_decision": {"delivery": "report_only", "should_alert": false},
  "coverage_level": "high"
}
```

Không xuất `affected_days`, `recovery_weeks`, vùng đệm, số dư hay goal capacity từ dataset
hiện tại. Những trường đó cần balance/opening progress hoặc transaction direction đầy đủ.

## Kiểm tra tích hợp

- Raw history → behavior → 18 forecasts → impact → policy → plan: khoảng **144–171 ms**
  trên hai smoke request đã chạy, không tính thời gian load artifact.
- ML-only test suite: 34 tests pass. Combined ML + backend/deploy suite: 73 tests pass.
- Monitoring theo dõi alert rate, coverage, latency p95 và PSI của behavior/impact.
- Feedback chỉ dùng cho timing/wording/alert-budget experiment; không dùng trực tiếp làm nhãn anomaly.

## Khoảng trống backend

`backend/finpath/ml.py` hiện vẫn dùng response v1 gồm `affected_days_range`,
`recovery_weeks_range` và `monthly_goal_capacity_*`. Dev backend cần tạo adapter/schema v2
theo output trên; không map giả các trường v1 từ score mới.
