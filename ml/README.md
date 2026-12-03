# FinPath ML

ML workspace cho bài toán phân tích tác động giao dịch từ dữ liệu COFINFAD.

## Version

| Version | Trạng thái | Mục tiêu |
| --- | --- | --- |
| `v0_data_audit` | Hoàn tất | Kiểm tra dữ liệu, hướng tiền, cohort và leakage. |
| `v1_anomaly` | Pass | Behavioral Difference theo `direction`, Adaptive Mondrian Conformal và fail-open. |
| `v2_forecast` | Pass | Dự báo phân vị net flow và outflow 7/14/30 ngày. |
| `v3_simulation` | Pass | Counterfactual spending-load và policy chọn alert. |
| `v4_serving` | Hoàn tất | Inference, plan, explanation, monitoring và feedback contract. |

## Cấu trúc

```text
ml/
├── data/                 # raw và processed không commit
├── artifacts/            # audit/model/report không commit
├── src/finpath_ml/       # code dùng lại giữa các notebook
├── tests/                # test bằng dữ liệu nhỏ tự tạo
└── versions/             # notebook và ghi chú theo version
```

## Chạy v0

```powershell
cd ml
python -m pip install -e .
python -m finpath_ml.audit
```

Hoặc mở `versions/v0_data_audit/00_cofinfad_data_audit.ipynb`.

## Chạy v1

```powershell
python -m pip install -e ".[dev,training]"
python -m pytest -q -p no:cacheprovider
python -m jupyter nbconvert --to notebook --execute --inplace versions/v1_anomaly/01_personalized_anomaly_baseline.ipynb
```

Model, metrics và sample kết quả được ghi vào `artifacts/v1_anomaly/`.

Notebook `02_conformal_backtest_and_robustness.ipynb` chạy rolling backtest và robustness; artifact nằm tại `artifacts/v1_conformal_backtest/`.

Notebook `03_tuning_with_holdout.ipynb` thử feature/hyperparameter tuning có holdout. Cấu hình mới không qua promotion gate nên không thay bundle chính.

## Chạy pipeline hiện tại

```powershell
python -m jupyter nbconvert --to notebook --execute --inplace versions/v2_forecast/02_probabilistic_cashflow_forecast.ipynb
python -m jupyter nbconvert --to notebook --execute --inplace versions/v3_simulation/03_counterfactual_impact_policy.ipynb
```

Model production-candidate không dùng `transaction type`; contract chỉ cần `direction=in/out`.
`Transfer` trong COFINFAD bị loại vì dataset không cho biết chiều. Alert dùng Impact score;
Behavioral Difference chỉ là bằng chứng để giải thích. Không suy ra số dư, vùng đệm hay khả năng
đạt mục tiêu tuyệt đối khi người dùng chưa cung cấp các dữ liệu đó.

Serving entry point: `finpath_ml.serving.FinPathModelService`. Model load một lần khi service
khởi động; smoke inference end-to-end đạt khoảng 144–171 ms. Chi tiết contract tại
`versions/v4_serving/README.md`.

Raw data được tải từ repository chính thức của
[`luisdavidtrejosrojas/cofinfad`](https://huggingface.co/datasets/luisdavidtrejosrojas/cofinfad)
và bị loại khỏi Git.

