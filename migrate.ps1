# Migration script to restructure BRNNO apps
# Run from brnno-platform directory

Write-Host "Starting migration..." -ForegroundColor Green

# 1. Copy customer app
Write-Host "Copying customer app..." -ForegroundColor Yellow
if (Test-Path "..\brnno-mobile") {
    Copy-Item -Path "..\brnno-mobile\*" -Destination "customer-app\" -Recurse -Exclude "node_modules", ".expo", ".git"
    Write-Host "✓ Customer app copied" -ForegroundColor Green
} else {
    Write-Host "✗ brnno-mobile not found" -ForegroundColor Red
}

# 2. Copy detailer app
Write-Host "Copying detailer app..." -ForegroundColor Yellow
if (Test-Path "..\brnno-detailer") {
    Copy-Item -Path "..\brnno-detailer\*" -Destination "detailer-app\" -Recurse -Exclude "node_modules", ".expo", ".git"
    Write-Host "✓ Detailer app copied" -ForegroundColor Green
} else {
    Write-Host "✗ brnno-detailer not found" -ForegroundColor Red
}

# 3. Move functions to shared
Write-Host "Moving functions to shared..." -ForegroundColor Yellow
if (Test-Path "customer-app\functions") {
    Copy-Item -Path "customer-app\functions\*" -Destination "shared\functions\" -Recurse
    Write-Host "✓ Functions moved to shared" -ForegroundColor Green
} else {
    Write-Host "✗ Functions not found" -ForegroundColor Red
}

# 4. Update firebase.json
Write-Host "Updating firebase.json..." -ForegroundColor Yellow
if (Test-Path "shared\functions\firebase.json") {
    $firebaseJson = Get-Content "shared\functions\firebase.json" | ConvertFrom-Json
    $firebaseJson.functions[0].source = "shared/functions"
    $firebaseJson | ConvertTo-Json -Depth 10 | Set-Content "shared\functions\firebase.json"
    Write-Host "✓ firebase.json updated" -ForegroundColor Green
}

Write-Host "`nMigration complete!" -ForegroundColor Green
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. cd customer-app && npm install" -ForegroundColor White
Write-Host "2. cd detailer-app && npm install" -ForegroundColor White
Write-Host "3. cd shared/functions && npm install" -ForegroundColor White
