param(
    [string]$BaseUrl = "http://127.0.0.1:8000"
)

$ErrorActionPreference = "Stop"

$live = Invoke-RestMethod -Uri "$BaseUrl/health/live"
$ready = Invoke-RestMethod -Uri "$BaseUrl/health/ready"
$scenarioBody = @{
    amount = 3000000
    direction = "out"
    occurred_at = [DateTimeOffset]::Now.ToString("o")
} | ConvertTo-Json
$scenario = Invoke-RestMethod `
    -Method Post `
    -Uri "$BaseUrl/v1/demo/users/docker-smoke/scenarios/evaluate" `
    -ContentType "application/json" `
    -Body $scenarioBody

if ($live.status -ne "ok") { throw "Liveness failed" }
if ($ready.status -ne "ready") { throw "Readiness failed" }
if ($scenario.status -ne "insufficient_data") {
    throw "Expected fail-open scenario without history"
}

[pscustomobject]@{
    live = $live.status
    ready = $ready.status
    adapter = $ready.ml
    scenario = $scenario.status
    model = $scenario.lineage.model_version
}
