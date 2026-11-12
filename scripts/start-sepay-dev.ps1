
$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " OCEAN - SEPAY DEVELOPMENT"
Write-Host " OceanPay + Booking Payment"
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# =========================================================
# 1. PROJECT PATH
# =========================================================

$projectRoot = Split-Path -Parent $PSScriptRoot

$paymentEnvPath = Join-Path `
    $projectRoot `
    "backend\payment-service\.env"

$gatewayUrl = "http://localhost:8080"

Write-Host "Project:"
Write-Host $projectRoot
Write-Host ""

# =========================================================
# 2. CHECK PAYMENT .ENV
# =========================================================

if (-not (Test-Path $paymentEnvPath)) {

    Write-Host "[ERROR] Khong tim thay file:" `
        -ForegroundColor Red

    Write-Host $paymentEnvPath
    exit 1
}

Write-Host "[OK] Payment .env" -ForegroundColor Green

# =========================================================
# 3. READ .ENV
# =========================================================

function Read-EnvFile {

    param(
        [string]$Path
    )

    $values = @{}

    Get-Content -Path $Path | ForEach-Object {

        $line = $_.Trim()

        if (
            [string]::IsNullOrWhiteSpace($line) -or
            $line.StartsWith("#")
        ) {
            return
        }

        $parts = $line -split "=", 2

        if ($parts.Count -ne 2) {
            return
        }

        $key = $parts[0].Trim()
        $value = $parts[1].Trim()

        if ($value.Length -ge 2) {

            $startsWithDoubleQuote = $value.StartsWith('"')
            $endsWithDoubleQuote = $value.EndsWith('"')

            $startsWithSingleQuote = $value.StartsWith("'")
            $endsWithSingleQuote = $value.EndsWith("'")

            if (
                ($startsWithDoubleQuote -and $endsWithDoubleQuote) -or
                ($startsWithSingleQuote -and $endsWithSingleQuote)
            ) {
                $value = $value.Substring(
                    1,
                    $value.Length - 2
                )
            }
        }

        if (-not [string]::IsNullOrWhiteSpace($key)) {
            $values[$key] = $value
        }
    }

    return $values
}

$config = Read-EnvFile -Path $paymentEnvPath

# =========================================================
# 4. PAYMENT TEST MODE
# =========================================================

$paymentTestMode = $config["PAYMENT_TEST_MODE"]

if ($paymentTestMode -ne "true") {

    Write-Host ""
    Write-Host "[ERROR] PAYMENT_TEST_MODE phai la true." `
        -ForegroundColor Red

    Write-Host "Hay kiem tra payment-service/.env"
    exit 1
}

Write-Host "[OK] Payment Test Mode enabled" `
    -ForegroundColor Green

$transactionWebhookApiKey = 
    $config["SEPAY_TRANSACTION_WEBHOOK_API_KEY"]

if (
    [string]::IsNullOrWhiteSpace(
        $transactionWebhookApiKey
    )
) {

    Write-Host ""
    Write-Host "[ERROR] Thieu webhook API Key Test Mode." `
        -ForegroundColor Red

    Write-Host "SEPAY_TRANSACTION_WEBHOOK_API_KEY"
    exit 1
}

Write-Host "[OK] Payment webhook API Key configured" `
    -ForegroundColor Green

# =========================================================
# 5. SEPAY BANKHUB CONFIG
# =========================================================

$sePayBaseUrl = $config["SEPAY_BANKHUB_BASE_URL"]
$clientId = $config["SEPAY_BANKHUB_CLIENT_ID"]
$clientSecret = $config["SEPAY_BANKHUB_CLIENT_SECRET"]
$webhookSecret = $config["SEPAY_BANKHUB_WEBHOOK_SECRET"]

if (
    [string]::IsNullOrWhiteSpace($sePayBaseUrl)
) {

    $sePayBaseUrl =
        "https://bankhub-api-sandbox.sepay.vn"
}

$bankHubConfigured = (
    -not [string]::IsNullOrWhiteSpace($clientId) -and
    -not [string]::IsNullOrWhiteSpace($clientSecret) -and
    -not [string]::IsNullOrWhiteSpace($webhookSecret)
)

if ($bankHubConfigured) {

    Write-Host "[OK] BankHub config found" `
        -ForegroundColor Green

} else {

    Write-Host "[WARNING] BankHub config incomplete." `
        -ForegroundColor Yellow

    Write-Host "Se bo qua cap nhat BankHub webhook."
    Write-Host "Booking Payment van co the tiep tuc."
}

# =========================================================
# 6. FIND NGROK
# =========================================================

Write-Host ""
Write-Host "Dang tim ngrok..."

$ngrokPath = $null

$ngrokCommand = Get-Command ngrok `
    -ErrorAction SilentlyContinue

if ($ngrokCommand) {

    $ngrokPath = $ngrokCommand.Source
}

if (
    [string]::IsNullOrWhiteSpace($ngrokPath)
) {

    $windowsAppsNgrok = Join-Path `
        $env:LOCALAPPDATA `
        "Microsoft\WindowsApps\ngrok.exe"

    if (Test-Path $windowsAppsNgrok) {
        $ngrokPath = $windowsAppsNgrok
    }
}

if (
    [string]::IsNullOrWhiteSpace($ngrokPath)
) {

    Write-Host "[ERROR] Khong tim thay ngrok." `
        -ForegroundColor Red

    exit 1
}

Write-Host "[OK] Ngrok found" -ForegroundColor Green
Write-Host $ngrokPath

# =========================================================
# 7. CHECK NGROK CONFIG
# =========================================================

Write-Host ""
Write-Host "Dang kiem tra ngrok config..."

try {

    & $ngrokPath config check | Out-Null

    if ($LASTEXITCODE -ne 0) {
        throw "Ngrok config invalid"
    }

    Write-Host "[OK] Ngrok config" `
        -ForegroundColor Green

} catch {

    Write-Host "[ERROR] Ngrok config invalid." `
        -ForegroundColor Red

    Write-Host "Hay cau hinh authtoken ngrok truoc."
    exit 1
}

# =========================================================
# 8. CHECK API GATEWAY
# =========================================================

Write-Host ""
Write-Host "Dang kiem tra API Gateway :8080..."

$gatewayAvailable = $false

try {

    Invoke-WebRequest `
        -Uri $gatewayUrl `
        -UseBasicParsing `
        -TimeoutSec 4 `
        -ErrorAction Stop |
        Out-Null

    $gatewayAvailable = $true

} catch {

    # Gateway co the tra 404 tai root "/".
    # Neu nhan HTTP response thi server van co the dang chay.

    if ($null -ne $_.Exception.Response) {
        $gatewayAvailable = $true
    }
}

if (-not $gatewayAvailable) {

    Write-Host ""
    Write-Host "[ERROR] API Gateway chua san sang." `
        -ForegroundColor Red

    Write-Host "Hay khoi dong:"
    Write-Host "- Eureka"
    Write-Host "- API Gateway"
    Write-Host "- Payment Service"
    Write-Host "- Booking Service"
    exit 1
}

Write-Host "[OK] API Gateway responding" `
    -ForegroundColor Green

# =========================================================
# 9. NGROK HELPERS
# =========================================================

function Get-NgrokTunnels {

    try {

        $response = Invoke-RestMethod `
            -Uri "http://127.0.0.1:4040/api/tunnels" `
            -Method GET `
            -TimeoutSec 3

        return @($response.tunnels)

    } catch {

        return @()
    }
}

function Get-GatewayTunnel {

    $tunnels = @(Get-NgrokTunnels)

    foreach ($tunnel in $tunnels) {

        if (
            $tunnel.public_url -like "https://*" -and
            (
                $tunnel.config.addr -eq "http://localhost:8080" -or
                $tunnel.config.addr -eq "http://127.0.0.1:8080" -or
                $tunnel.config.addr -eq "localhost:8080" -or
                $tunnel.config.addr -eq "8080"
            )
        ) {
            return $tunnel
        }
    }

    return $null
}

# =========================================================
# 10. START OR REUSE NGROK
# =========================================================

Write-Host ""
Write-Host "Dang kiem tra ngrok tunnel..."

$gatewayTunnel = Get-GatewayTunnel

if ($null -eq $gatewayTunnel) {

    $existingTunnels = @(Get-NgrokTunnels)

    if ($existingTunnels.Count -gt 0) {

        Write-Host ""
        Write-Host "[ERROR] Ngrok dang co tunnel khac." `
            -ForegroundColor Red

        Write-Host "Hay kiem tra http://127.0.0.1:4040"
        Write-Host "Khong tu dong tat tunnel OceanPay."
        exit 1
    }

    Write-Host "Dang khoi dong ngrok -> Gateway :8080"

    Start-Process `
        -FilePath $ngrokPath `
        -ArgumentList @(
            "http",
            "8080"
        )

    $gatewayTunnel = $null

    for ($i = 0; $i -lt 20; $i++) {

        Start-Sleep -Seconds 1

        $gatewayTunnel = Get-GatewayTunnel

        if ($null -ne $gatewayTunnel) {
            break
        }
    }

} else {

    Write-Host "[OK] Reusing existing Gateway tunnel" `
        -ForegroundColor Green
}

if ($null -eq $gatewayTunnel) {

    Write-Host ""
    Write-Host "[ERROR] Khong tao duoc ngrok tunnel." `
        -ForegroundColor Red

    Write-Host "Kiem tra:"
    Write-Host "http://127.0.0.1:4040"
    exit 1
}

$publicUrl = $gatewayTunnel.public_url.TrimEnd("/")

Write-Host ""
Write-Host "[OK] Ngrok is online" -ForegroundColor Green

# =========================================================
# 11. BUILD WEBHOOK URLS
# =========================================================

$bankHubWebhookUrl =
    "$publicUrl/api/wallet/banks/webhook/sepay"

$topUpWebhookUrl =
    "$publicUrl/api/wallet/top-up/webhook/sepay"

$paymentWebhookUrl =
    "$publicUrl/api/payments/webhook/sepay"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " OCEAN WEBHOOK URLS"
Write-Host "========================================" -ForegroundColor Cyan

Write-Host ""
Write-Host "Public URL:"
Write-Host $publicUrl -ForegroundColor Cyan

Write-Host ""
Write-Host "BankHub Webhook:"
Write-Host $bankHubWebhookUrl

Write-Host ""
Write-Host "OceanPay Top-up Webhook:"
Write-Host $topUpWebhookUrl

Write-Host ""
Write-Host "Booking Payment Webhook:"
Write-Host $paymentWebhookUrl -ForegroundColor Green

Write-Host ""

# =========================================================
# 12. UPDATE BANKHUB WEBHOOK
# =========================================================

if ($bankHubConfigured) {

    Write-Host ""
    Write-Host "Dang cap nhat BankHub webhook..."

    try {

        # ---------------------------
        # Get access token
        # ---------------------------

        $credentials = "${clientId}:${clientSecret}"

        $credentialBytes =
            [Text.Encoding]::UTF8.GetBytes(
                $credentials
            )

        $basicAuth =
            [Convert]::ToBase64String(
                $credentialBytes
            )

        $tokenResponse = Invoke-RestMethod `
            -Uri "$sePayBaseUrl/v1/token" `
            -Method POST `
            -Headers @{
                Authorization = "Basic $basicAuth"
            } `
            -TimeoutSec 15

        $accessToken = $tokenResponse.access_token

        if (
            [string]::IsNullOrWhiteSpace($accessToken)
        ) {
            throw "BankHub did not return access_token"
        }

        # ---------------------------
        # Build webhook body
        # ---------------------------

        $webhookData = @{

            webhook_url = $bankHubWebhookUrl

            auth_type = "SECRET_KEY"

            secret_key = $webhookSecret

            active = 1

            allow_events = @("*")
        }

        $webhookBody =
            $webhookData |
            ConvertTo-Json -Depth 5

        # ---------------------------
        # Update webhook
        # ---------------------------

        Invoke-RestMethod `
            -Uri "$sePayBaseUrl/v1/webhook" `
            -Method POST `
            -Headers @{
                Authorization = "Bearer $accessToken"
            } `
            -ContentType "application/json" `
            -Body $webhookBody `
            -TimeoutSec 15 |
            Out-Null

        Write-Host "[OK] BankHub webhook updated" `
            -ForegroundColor Green

        # ---------------------------
        # Verify config
        # ---------------------------

        try {

            $webhookConfig = Invoke-RestMethod `
                -Uri "$sePayBaseUrl/v1/webhook" `
                -Method GET `
                -Headers @{
                    Authorization = "Bearer $accessToken"
                } `
                -TimeoutSec 10

            if ($null -ne $webhookConfig.data) {

                Write-Host "BankHub active:"
                Write-Host $webhookConfig.data.active
            }

        } catch {

            Write-Host "[WARNING] Khong doc lai duoc BankHub config." `
                -ForegroundColor Yellow
        }

    } catch {

        Write-Host ""
        Write-Host "[WARNING] BankHub update failed." `
            -ForegroundColor Yellow

        Write-Host "Chi tiet:"
        Write-Host $_.Exception.Message

        Write-Host ""
        Write-Host "Booking Payment URL van su dung duoc."
    }
}

# =========================================================
# 13. COPY WEBHOOK URL
# =========================================================

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " COPY WEBHOOK URL"
Write-Host "========================================" -ForegroundColor Cyan

Write-Host ""
Write-Host "1. Booking Payment - SePay Test Mode"
Write-Host "2. OceanPay Top-up"
Write-Host "3. OceanPay BankHub"
Write-Host ""

$choice = Read-Host "Chon URL (mac dinh 1)"

$selectedName = "BOOKING PAYMENT"
$selectedWebhookUrl = $paymentWebhookUrl

switch ($choice) {

    "2" {

        $selectedName = "OCEANPAY TOP-UP"
        $selectedWebhookUrl = $topUpWebhookUrl
    }

    "3" {

        $selectedName = "OCEANPAY BANKHUB"
        $selectedWebhookUrl = $bankHubWebhookUrl
    }

    default {

        $selectedName = "BOOKING PAYMENT"
        $selectedWebhookUrl = $paymentWebhookUrl
    }
}

try {

    Set-Clipboard -Value $selectedWebhookUrl

    Write-Host ""
    Write-Host "[OK] Da sao chep $selectedName" `
        -ForegroundColor Green

} catch {

    Write-Host ""
    Write-Host "[WARNING] Khong copy duoc URL." `
        -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Selected URL:"
Write-Host $selectedWebhookUrl
Write-Host ""

# =========================================================
# 14. FINAL INSTRUCTIONS
# =========================================================

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " OCEAN SEPAY READY"
Write-Host "========================================" -ForegroundColor Cyan

Write-Host ""
Write-Host "Gateway:"
Write-Host $gatewayUrl

Write-Host ""
Write-Host "Ngrok:"
Write-Host $publicUrl

Write-Host ""
Write-Host "Booking Payment Webhook:"
Write-Host $paymentWebhookUrl

Write-Host ""
Write-Host "OceanPay Top-up Webhook:"
Write-Host $topUpWebhookUrl

Write-Host ""
Write-Host "BankHub Webhook:"
Write-Host $bankHubWebhookUrl

Write-Host ""
Write-Host "Webhook API Key:"
Write-Host "[CONFIGURED - SECRET HIDDEN]"

Write-Host ""
Write-Host "========================================" -ForegroundColor Yellow
Write-Host " BOOKING PAYMENT TEST MODE"
Write-Host "========================================" -ForegroundColor Yellow

Write-Host ""
Write-Host "1. Mo SePay Dashboard va bat Test Mode."
Write-Host "2. Mo webhook OCEAN-PAYMENT-TEST."
Write-Host "3. Dan Booking Payment Webhook URL."
Write-Host "4. Chon tai khoan test va API Key."
Write-Host "5. Luu webhook."
Write-Host "6. Tao Booking SEPAY trong Ocean."
Write-Host "7. Mo phong giao dich tren SePay Test Mode."

Write-Host ""
Write-Host "LUU Y:"
Write-Host "- Ngrok phai dang chay khi test."
Write-Host "- Gateway phai route /api/payments/**."
Write-Host "- Webhook phai duoc bao ve bang API Key."
Write-Host "- Khong dung tai khoan ngan hang that."
Write-Host "- Khong can NGROK_DOMAIN trong .env."
Write-Host "- Webhook Booking can cap nhat tay neu URL thay doi."
Write-Host ""

Write-Host "Hoan tat." -ForegroundColor Green
Write-Host ""
