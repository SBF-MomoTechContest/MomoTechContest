# v3 — Counterfactual simulation

So sánh hai path `không có giao dịch` và `có giao dịch`. Version này không tự huấn luyện
một model mới; nó sử dụng output của v1 và v2 để tính affected-days, recovery range và
goal-capacity change có điều kiện.

