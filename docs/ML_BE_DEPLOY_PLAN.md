# ML → Backend → Deploy plan

## Mục tiêu bàn giao

Một API load model một lần khi khởi động, nhận transaction history, trả report schema v2,
fail-open khi thiếu dữ liệu và có thể đóng gói thành container có kiểm tra checksum.

## Tiến độ hiện tại

| Hạng mục | Trạng thái | Bằng chứng hoàn thành |
| --- | --- | --- |
| Behavioral Difference | Done | Potential + robustness gate pass |
| Forecast net/outflow 7/14/30 ngày | Done | Calibration + weekly robustness pass |
| Counterfactual Impact | Done | Holdout + bootstrap gate pass |
| Alert Policy và Action Plan | Done | Policy artifact, behavior không hard-gate |
| ML inference service | Done | Preload artifact, direction-only schema |
| Backend response v2 | Done | Tương thích ngược response v1 |
| Local artifact adapter | Done | `LocalArtifactModelClient` |
| API report end-to-end | Done | HTTP 200, `unusual/impact/action`, lineage v3 |
| Fail-open không có history | Done | HTTP 200 `insufficient_data`, không alert |
| Artifact packaging | Done | 2 joblib + SHA-256 manifest |
| Container + Compose definition | Done, chưa build | Compose config pass; Docker daemon trên máy hiện không chạy |
| Production database/auth | Chưa làm | SQLite và `/v1/demo` chưa phù hợp public production |
| Model registry/object storage | Chưa cấu hình | Cần nơi publish private bundle trong CI/CD |
| Production monitoring | Chưa nối | Đã có metric contract, chưa có telemetry backend |

## Phase 1 — ML/BE contract — hoàn tất

- `ModelResponse` hỗ trợ schema `2.0`: behavior, impact, alert decision, action plan và latency.
- Không map giả `affected_days`, `recovery_weeks`, buffer hoặc goal capacity.
- Response v1 vẫn được giữ để không phá test và dữ liệu demo cũ.
- Hypothetical transaction không bao giờ phát alert.

Definition of done: combined suite pass và report endpoint dùng artifact thật.

## Phase 2 — Artifact lifecycle — hoàn tất ở local

1. Train và chạy promotion gate.
2. Chạy `ml/scripts/export_deploy_artifacts.py`.
3. Publish `behavior.joblib`, `forecast.joblib`, `manifest.json` vào private release/object storage.
4. Deployment tải đúng bundle version, verify SHA-256 rồi mới start API.

Không commit binary model vào Git và không load joblib từ nguồn không tin cậy.

## Phase 3 — Container deploy — sẵn sàng build

1. Khởi động Docker Desktop hoặc dùng CI runner có Docker.
2. Tạo `deploy/model_artifacts` từ script export hoặc tải bundle từ registry.
3. `docker build -t finpath-api:<sha> .`
4. Mount persistent volume tại `/app/data` nếu còn dùng SQLite.
5. Probe `/health/live` và `/health/ready`.
6. Chỉ promote image khi readiness pass và smoke report trả lineage đúng version.

Container dùng một worker. Nhiều worker/multi-instance chỉ bật sau khi có Postgres adapter và
quyết định rõ memory budget cho mỗi bản model.

## Phase 4 — Việc BE/deploy phải hoàn tất trước public production

- Thay `/v1/demo` bằng route có authentication và user identity từ server-side session.
- Nối PostgreSQL adapter, migration, RLS và secret manager.
- Không log raw transaction, user ID hoặc model feature snapshot chứa dữ liệu cá nhân.
- Ghi metric aggregate: latency, coverage, alert rate, insufficient-data rate, model/policy version.
- Thêm timeout ở request layer; khi vượt ngân sách phải trả report pending/fail-open, không block giao dịch.
- Thiết lập rollback theo image tag + model bundle version.

## Verification đã chạy

- Combined ML + backend + deploy-verifier suite: **73 passed**.
- Live API với model bundle và checksum: `/health/live` và `/health/ready` pass.
- Scenario không history: HTTP 200, `insufficient_data`.
- Actual report với 45 giao dịch: HTTP 200, `ready`, section `unusual/impact/action`, latency model khoảng 210 ms.
- Docker build chưa chạy vì Docker Desktop daemon không hoạt động trên máy kiểm thử.
