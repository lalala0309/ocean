$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "======================================="
Write-Host " OceanPay - SePay Development"
Write-Host "======================================="
Write-Host ""

# =========================================================
# PROJECT PATH
# =========================================================

$projectRoot = Split-Path -Parent $PSScriptRoot

$paymentEnvPath = Join-Path `
    $projectRoot `
    "backend\payment-service\.env"

# =========================================================
# CHECK PAYMENT .ENV
# =========================================================

if (-not (Test-Path $paymentEnvPath)) {

    Write-Host ""
    Write-Host "ERROR: Khong tim thay payment-service/.env"
    Write-Host $paymentEnvPath
    Write-Host ""

    Read-Host "Nhan Enter de thoat"
    exit 1
}

# =========================================================
# READ .ENV
# =========================================================

function Read-EnvFile {

    param(
        [string]$Path
    )

    $values = @{}

    Get-Content $Path | ForEach-Object {

        $line = $_.Trim()

        if (
            $line -eq "" `
            -or
            $line.StartsWith("#")
        ) {
            return
        }

        $parts = $line -split "=", 2

        if ($parts.Count -eq 2) {

            $key = $parts[0].Trim()
            $value = $parts[1].Trim()

            $values[$key] = $value
        }
    }

    return $values
}

$config = Read-EnvFile $paymentEnvPath

# =========================================================
# SEPAY CONFIG
# =========================================================

$sePayBaseUrl =
    $config["SEPAY_BANKHUB_BASE_URL"]

$clientId =
    $config["SEPAY_BANKHUB_CLIENT_ID"]

$clientSecret =
    $config["SEPAY_BANKHUB_CLIENT_SECRET"]

$webhookSecret =
    $config["SEPAY_BANKHUB_WEBHOOK_SECRET"]

$transactionWebhookApiKey =
    $config["SEPAY_TRANSACTION_WEBHOOK_API_KEY"]

# =========================================================
# DEFAULT SEPAY BANKHUB URL
# =========================================================

if (
    [string]::IsNullOrWhiteSpace(
        $sePayBaseUrl
    )
) {

    $sePayBaseUrl =
        "https://bankhub-api-sandbox.sepay.vn"
}

# =========================================================
# CHECK SEPAY BANKHUB CONFIG
# =========================================================

if (
    [string]::IsNullOrWhiteSpace($clientId) `
    -or
    [string]::IsNullOrWhiteSpace($clientSecret) `
    -or
    [string]::IsNullOrWhiteSpace($webhookSecret)
) {

    Write-Host ""
    Write-Host "ERROR: Thieu cau hinh SePay BankHub trong payment-service/.env"
    Write-Host ""
    Write-Host "Can co:"
    Write-Host "SEPAY_BANKHUB_CLIENT_ID"
    Write-Host "SEPAY_BANKHUB_CLIENT_SECRET"
    Write-Host "SEPAY_BANKHUB_WEBHOOK_SECRET"
    Write-Host ""

    Read-Host "Nhan Enter de thoat"
    exit 1
}

# =========================================================
# CHECK TOP-UP WEBHOOK API KEY
# =========================================================

if (
    [string]::IsNullOrWhiteSpace(
        $transactionWebhookApiKey
    )
) {

    Write-Host ""
    Write-Host "ERROR: Thieu SEPAY_TRANSACTION_WEBHOOK_API_KEY"
    Write-Host "trong payment-service/.env"
    Write-Host ""

    Read-Host "Nhan Enter de thoat"
    exit 1
}

# =========================================================
# CHECK NGROK
# =========================================================

$ngrokPath = $null

# =========================================================
# 1. TIM NGROK TRONG PATH
# =========================================================

$ngrokCommand =
    Get-Command ngrok `
        -ErrorAction SilentlyContinue

if ($ngrokCommand) {

    $ngrokPath =
        $ngrokCommand.Source
}

# =========================================================
# 2. TIM NGROK TRONG WINDOWS APPS
# =========================================================

if (
    [string]::IsNullOrWhiteSpace(
        $ngrokPath
    )
) {

    $windowsAppsNgrok =
        Join-Path `
            $env:LOCALAPPDATA `
            "Microsoft\WindowsApps\ngrok.exe"

    if (
        Test-Path $windowsAppsNgrok
    ) {

        $ngrokPath =
            $windowsAppsNgrok
    }
}

# =========================================================
# 3. TIM NGROK* TRONG WINDOWS APPS
# =========================================================

if (
    [string]::IsNullOrWhiteSpace(
        $ngrokPath
    )
) {

    $windowsAppsFolder =
        Join-Path `
            $env:LOCALAPPDATA `
            "Microsoft\WindowsApps"

    if (
        Test-Path $windowsAppsFolder
    ) {

        $ngrokFile =
            Get-ChildItem `
                $windowsAppsFolder `
                -Filter "ngrok*" `
                -Force `
                -ErrorAction SilentlyContinue |
            Select-Object -First 1

        if ($ngrokFile) {

            $ngrokPath =
                $ngrokFile.FullName
        }
    }
}

# =========================================================
# NGROK NOT FOUND
# =========================================================

if (
    [string]::IsNullOrWhiteSpace(
        $ngrokPath
    )
) {

    Write-Host ""
    Write-Host "ERROR: Khong tim thay ngrok."
    Write-Host ""
    Write-Host "Hay cai ngrok truoc."
    Write-Host ""

    Read-Host "Nhan Enter de thoat"
    exit 1
}

Write-Host "[OK] Ngrok:"
Write-Host $ngrokPath
Write-Host ""

# =========================================================
# CHECK NGROK CONFIG
# =========================================================

Write-Host "Dang kiem tra cau hinh ngrok..."

try {

    $ngrokConfigOutput =
        & $ngrokPath config check 2>&1

    if ($LASTEXITCODE -ne 0) {

        throw "Ngrok config check failed."
    }

    Write-Host "[OK] Ngrok config"
    Write-Host ""

} catch {

    Write-Host ""
    Write-Host "ERROR: Ngrok chua duoc cau hinh."
    Write-Host ""
    Write-Host "Tren may nay hay chay 1 lan:"
    Write-Host ""
    Write-Host "ngrok config add-authtoken YOUR_NGROK_AUTHTOKEN"
    Write-Host ""

    Read-Host "Nhan Enter de thoat"
    exit 1
}

# =========================================================
# CHECK API GATEWAY
# =========================================================

Write-Host "Dang kiem tra API Gateway..."

$gatewayAvailable = $false

try {

    Invoke-WebRequest `
        -Uri "http://localhost:8080" `
        -UseBasicParsing `
        -TimeoutSec 3 `
        -ErrorAction Stop |
        Out-Null

    $gatewayAvailable = $true

} catch {

    # Gateway co the tra 404 tai route "/".
    # Neu co HTTP response thi Gateway van dang chay.

    if ($null -ne $_.Exception.Response) {

        $gatewayAvailable = $true
    }
}

if (-not $gatewayAvailable) {

    Write-Host ""
    Write-Host "ERROR: Khong ket noi duoc API Gateway :8080"
    Write-Host ""
    Write-Host "Hay chay:"
    Write-Host "- Eureka"
    Write-Host "- PAYMENT-SERVICE"
    Write-Host "- Cac service can thiet"
    Write-Host "- API Gateway"
    Write-Host ""

    Read-Host "Nhan Enter de thoat"
    exit 1
}

Write-Host "[OK] API Gateway"
Write-Host ""

# =========================================================
# STOP OLD NGROK
# =========================================================

$oldNgrok =
    Get-Process ngrok `
        -ErrorAction SilentlyContinue

if ($oldNgrok) {

    Write-Host "Dang tat ngrok cu..."

    $oldNgrok |
        Stop-Process -Force

    Start-Sleep -Seconds 2
}

# =========================================================
# START NGROK FREE -> GATEWAY 8080
# =========================================================
#
# KHONG dung --url vi tai khoan ngrok Free
# khong duoc tao custom subdomain.
#
# Ngrok se tu cap public URL moi.
# =========================================================

Write-Host "Dang khoi dong ngrok Free cho Gateway :8080..."
Write-Host ""

Start-Process `
    -FilePath $ngrokPath `
    -ArgumentList @(
        "http",
        "8080"
    )

Start-Sleep -Seconds 4

# =========================================================
# GET PUBLIC URL FROM NGROK LOCAL API
# =========================================================

Write-Host "Dang lay public URL cua ngrok..."

$publicUrl = $null

for (
    $i = 0;
    $i -lt 15;
    $i++
) {

    try {

        $tunnels =
            Invoke-RestMethod `
                -Uri "http://127.0.0.1:4040/api/tunnels" `
                -Method GET `
                -TimeoutSec 3

        $httpsTunnel =
            $tunnels.tunnels |
            Where-Object {
                $_.public_url -like "https://*"
            } |
            Select-Object -First 1

        if ($httpsTunnel) {

            $publicUrl =
                $httpsTunnel.public_url

            break
        }

    } catch {

        # Ngrok co the chua khoi dong xong.
    }

    Start-Sleep -Seconds 1
}

# =========================================================
# CHECK PUBLIC URL
# =========================================================

if (
    [string]::IsNullOrWhiteSpace(
        $publicUrl
    )
) {

    Write-Host ""
    Write-Host "ERROR: Khong lay duoc URL ngrok."
    Write-Host ""
    Write-Host "Hay kiem tra cua so ngrok."
    Write-Host ""
    Write-Host "Hoac mo:"
    Write-Host "http://127.0.0.1:4040"
    Write-Host ""

    Read-Host "Nhan Enter de thoat"
    exit 1
}

$publicUrl =
    $publicUrl.TrimEnd("/")

Write-Host "[OK] Da lay duoc public URL"
Write-Host ""

# =========================================================
# WEBHOOK URLS
# =========================================================

$bankHubWebhookUrl =
    "$publicUrl/api/wallet/banks/webhook/sepay"

$topUpWebhookUrl =
    "$publicUrl/api/wallet/top-up/webhook/sepay"

Write-Host "Ngrok Public URL:"
Write-Host $publicUrl
Write-Host ""

Write-Host "BankHub Webhook URL:"
Write-Host $bankHubWebhookUrl
Write-Host ""

Write-Host "Top-up Webhook URL:"
Write-Host $topUpWebhookUrl
Write-Host ""

# =========================================================
# GET SEPAY BANKHUB ACCESS TOKEN
# =========================================================

Write-Host "Dang lay SePay BankHub access token..."

$credentials =
    "${clientId}:${clientSecret}"

$credentialsBytes =
    [Text.Encoding]::UTF8.GetBytes(
        $credentials
    )

$basicAuth =
    [Convert]::ToBase64String(
        $credentialsBytes
    )

try {

    $tokenResponse =
        Invoke-RestMethod `
            -Uri "$sePayBaseUrl/v1/token" `
            -Method POST `
            -Headers @{
                Authorization = "Basic $basicAuth"
            }

} catch {

    Write-Host ""
    Write-Host "ERROR: Khong lay duoc SePay BankHub access token."
    Write-Host $_.Exception.Message
    Write-Host ""

    Read-Host "Nhan Enter de thoat"
    exit 1
}

$accessToken =
    $tokenResponse.access_token

if (
    [string]::IsNullOrWhiteSpace(
        $accessToken
    )
) {

    Write-Host ""
    Write-Host "ERROR: SePay BankHub khong tra access_token."
    Write-Host ""

    Read-Host "Nhan Enter de thoat"
    exit 1
}

Write-Host "[OK] SePay BankHub access token"
Write-Host ""

# =========================================================
# BUILD BANKHUB WEBHOOK CONFIG
# =========================================================

$webhookData = @{

    webhook_url =
        $bankHubWebhookUrl

    auth_type =
        "SECRET_KEY"

    secret_key =
        $webhookSecret

    active =
        1

    allow_events =
        @(
            "*"
        )
}

$webhookBody =
    $webhookData |
    ConvertTo-Json -Depth 5

# =========================================================
# UPDATE SEPAY BANKHUB WEBHOOK
# =========================================================

Write-Host "Dang cap nhat BankHub webhook SePay..."

try {

    $webhookResponse =
        Invoke-RestMethod `
            -Uri "$sePayBaseUrl/v1/webhook" `
            -Method POST `
            -Headers @{
                Authorization = "Bearer $accessToken"
            } `
            -ContentType "application/json" `
            -Body $webhookBody

} catch {

    Write-Host ""
    Write-Host "ERROR: Cap nhat BankHub webhook SePay that bai."
    Write-Host $_.Exception.Message
    Write-Host ""

    Write-Host "Webhook URL:"
    Write-Host $bankHubWebhookUrl
    Write-Host ""

    Read-Host "Nhan Enter de thoat"
    exit 1
}

Write-Host "[OK] Da cap nhat BankHub webhook SePay"
Write-Host ""

# =========================================================
# VERIFY BANKHUB WEBHOOK CONFIG
# =========================================================

$webhookConfig = $null

try {

    $webhookConfig =
        Invoke-RestMethod `
            -Uri "$sePayBaseUrl/v1/webhook" `
            -Method GET `
            -Headers @{
                Authorization = "Bearer $accessToken"
            }

} catch {

    Write-Host ""
    Write-Host "WARNING: Khong doc lai duoc BankHub webhook config."
    Write-Host ""
}

# =========================================================
# COPY TOP-UP WEBHOOK URL TO CLIPBOARD
# =========================================================
#
# Tam thoi chua co SePay OAuth.
# Script se copy URL Top-up moi vao clipboard.
# Ban chi can vao SePay Test Mode va Ctrl + V.
#
# Khi SePay cap OAuth client_id/client_secret,
# phan nay se duoc thay bang PATCH webhook tu dong.
# =========================================================

try {

    Set-Clipboard `
        -Value $topUpWebhookUrl

    Write-Host "[OK] Da copy Top-up Webhook URL vao clipboard"
    Write-Host ""

} catch {

    Write-Host "WARNING: Khong copy duoc URL vao clipboard."
    Write-Host ""
}

# =========================================================
# SUCCESS
# =========================================================

Write-Host ""
Write-Host "======================================="
Write-Host " THANH CONG"
Write-Host "======================================="
Write-Host ""

Write-Host "Gateway:"
Write-Host "http://localhost:8080"
Write-Host ""

Write-Host "Ngrok:"
Write-Host $publicUrl
Write-Host ""

Write-Host "BankHub Webhook:"
Write-Host $bankHubWebhookUrl
Write-Host ""

Write-Host "BankHub webhook da duoc cap nhat tu dong."
Write-Host ""

Write-Host "Top-up Webhook:"
Write-Host $topUpWebhookUrl
Write-Host ""

Write-Host "Top-up Webhook API Key:"
Write-Host "[DA CAU HINH TRONG .env - KHONG HIEN THI SECRET]"
Write-Host ""

if (
    $null -ne $webhookConfig
) {

    if (
        $null -ne $webhookConfig.data
    ) {

        Write-Host "BankHub Webhook Status:"
        Write-Host "active = $($webhookConfig.data.active)"
        Write-Host ""
    }
}

Write-Host "======================================="
Write-Host " TOP-UP WEBHOOK - TAM THOI CAP NHAT TAY"
Write-Host "======================================="
Write-Host ""

Write-Host "SePay OAuth chua duoc cap."
Write-Host ""
Write-Host "Vi ngrok Free co the doi URL, hay:"
Write-Host ""
Write-Host "1. Vao SePay Test Mode"
Write-Host "2. Mo webhook OceanPay Top Up Test"
Write-Host "3. Sua Webhook URL"
Write-Host "4. Bam Ctrl + V"
Write-Host "5. Luu thay doi"
Write-Host ""
Write-Host "URL da duoc copy vao clipboard:"
Write-Host $topUpWebhookUrl
Write-Host ""

Write-Host "Sau khi SePay cap OAuth:"
Write-Host "- script se tu dong cap nhat Top-up webhook"
Write-Host "- khong can copy URL thu cong nua"
Write-Host ""

Write-Host "LUU Y:"
Write-Host "- Khong dong cua so ngrok khi dang test."
Write-Host "- Khong can NGROK_DOMAIN trong .env."
Write-Host "- Khong dung --url voi ngrok Free."
Write-Host "- Moi may co the dung tai khoan ngrok rieng."
Write-Host "- Neu 2 may cung test chung SePay, URL webhook cua may cap nhat sau se duoc su dung."
Write-Host ""

Write-Host "OceanPay + SePay san sang de test."
Write-Host ""

Read-Host "Nhan Enter de dong cua so nay"