param(
    [string]$DatabaseUrl,
    [string]$TelegramBotToken,
    [string]$TelegramChatId,
    [string]$BackupDir = "$PSScriptRoot\data",
    [int]$RetentionDays = 7
)

function Read-EnvFile($path) {
    if (!(Test-Path $path)) { return @{} }
    $envVars = @{}
    Get-Content $path | ForEach-Object {
        if ($_ -match '^\s*([^#=]+)=(.*)\s*$') {
            $name = $matches[1].Trim()
            $value = $matches[2].Trim().Trim('"')
            $envVars[$name] = $value
        }
    }
    return $envVars
}

# Load from scripts/backup/.env if present
$scriptEnvFile = Join-Path $PSScriptRoot ".env"
if (Test-Path $scriptEnvFile) {
    $vars = Read-EnvFile $scriptEnvFile
    if (-not $TelegramBotToken) { $TelegramBotToken = $vars['TELEGRAM_BOT_TOKEN'] }
    if (-not $TelegramChatId) { $TelegramChatId = $vars['TELEGRAM_CHAT_ID'] }
    if (-not $DatabaseUrl) { $DatabaseUrl = $vars['DATABASE_URL'] }
    if (-not $env:BACKUP_ENCRYPTION_KEY) { $env:BACKUP_ENCRYPTION_KEY = $vars['BACKUP_ENCRYPTION_KEY'] }
}

# Fallback DATABASE_URL from backend/.env or backend/.env.production if not set
if (-not $DatabaseUrl) {
    $rootDir = (Get-Item $PSScriptRoot).Parent.Parent.FullName
    foreach ($envPath in @("backend\.env", "backend\.env.production", "backend\.env.local")) {
        $backendEnvFile = Join-Path $rootDir $envPath
        if (Test-Path $backendEnvFile) {
            $bVars = Read-EnvFile $backendEnvFile
            if ($bVars['DATABASE_URL']) {
                $DatabaseUrl = $bVars['DATABASE_URL']
                break
            }
        }
    }
}

if (-not $DatabaseUrl -or -not $TelegramBotToken -or -not $TelegramChatId) {
    Write-Error "Missing required params. Set DATABASE_URL, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID"
    exit 1
}

if (-not $env:BACKUP_ENCRYPTION_KEY) {
    Write-Error "BACKUP_ENCRYPTION_KEY is not set, refusing to upload a readable backup"
    exit 1
}

if (!(Test-Path $BackupDir)) { New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null }

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$dumpFile = "$BackupDir\movie_app_db_$timestamp.sql"
$archiveFile = "$dumpFile.gz.enc"

Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Starting DB dump..."

pg_dump $DatabaseUrl --no-owner --no-acl --exclude-table-data=public.refresh_tokens -f $dumpFile 2>&1
if ($LASTEXITCODE -ne 0) { Write-Error "pg_dump failed"; exit 1 }

gzip -f $dumpFile
if ($LASTEXITCODE -ne 0) { Write-Error "gzip failed"; exit 1 }

openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -pass env:BACKUP_ENCRYPTION_KEY -in "$dumpFile.gz" -out $archiveFile
if ($LASTEXITCODE -ne 0) { Write-Error "openssl failed"; exit 1 }
Remove-Item "$dumpFile.gz" -Force

$fileSize = (Get-Item $archiveFile).Length
$sizeMB = [math]::Round($fileSize / 1MB, 2)
Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Dump compressed: $archiveFile (${sizeMB} MB)"

# Upload via Telegram Bot API
$uri = "https://api.telegram.org/bot${TelegramBotToken}/sendDocument"
$caption = [System.Web.HttpUtility]::UrlEncode("Backup $timestamp | ${sizeMB} MB")
Add-Type -AssemblyName System.Net.Http

$client = New-Object System.Net.Http.HttpClient
$content = New-Object System.Net.Http.MultipartFormDataContent

$chatField = New-Object System.Net.Http.StringContent $TelegramChatId
$content.Add($chatField, "chat_id")

$captionField = New-Object System.Net.Http.StringContent "Backup $timestamp | ${sizeMB} MB"
$content.Add($captionField, "caption")

$fileStream = [System.IO.File]::OpenRead($archiveFile)
$fileContent = New-Object System.Net.Http.StreamContent $fileStream
$fileContent.Headers.ContentDisposition = New-Object System.Net.Http.Headers.ContentDispositionHeaderValue "form-data"
$fileContent.Headers.ContentDisposition.Name = "document"
$fileContent.Headers.ContentDisposition.FileName = [System.IO.Path]::GetFileName($archiveFile)
$content.Add($fileContent)

try {
    $response = $client.PostAsync($uri, $content).Result
    $body = $response.Content.ReadAsStringAsync().Result
    if ($response.IsSuccessStatusCode) {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Uploaded to Telegram: OK"
    } else {
        Write-Error "Telegram upload failed: $body"
    }
}
catch {
    Write-Error "Telegram upload error: $_"
}
finally {
    $client.Dispose()
    $fileStream.Dispose()
}

# Cleanup old backups
Get-ChildItem $BackupDir -Filter "*.gz*" | Where-Object {
    $_.LastWriteTime -lt (Get-Date).AddDays(-$RetentionDays)
} | Remove-Item -Force

Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Done"
