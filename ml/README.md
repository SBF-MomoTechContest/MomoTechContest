# FinPath ML

ML workspace cho bài toán phân tích tác động giao dịch từ dữ liệu COFINFAD.

## Version

| Version | Trạng thái | Mục tiêu |
| --- | --- | --- |
| `v0_data_audit` | Hoàn tất | Kiểm tra dữ liệu, hướng tiền, cohort và leakage. |
| `v1_anomaly` | Đã train baseline | LightGBM quantile phát hiện khoản tiền khác thường theo từng người. |
| `v2_forecast` | Khởi tạo | Dự báo phân vị tiền vào–ra 7/14/30 ngày. |
| `v3_simulation` | Khởi tạo | So sánh có/không có giao dịch và sinh impact metrics. |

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
python -m pip install -e ".[dev]"
python -m pytest -q -p no:cacheprovider
python -m jupyter nbconvert --to notebook --execute --inplace versions/v1_anomaly/01_personalized_anomaly_baseline.ipynb
```

Model, metrics và sample kết quả được ghi vào `artifacts/v1_anomaly/`.

Raw data được tải từ repository chính thức của
[`luisdavidtrejosrojas/cofinfad`](https://huggingface.co/datasets/luisdavidtrejosrojas/cofinfad)
và bị loại khỏi Git.

