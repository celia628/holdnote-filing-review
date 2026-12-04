$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$runtimeDir = Join-Path $PSScriptRoot '.runtime'
New-Item -ItemType Directory -Force -Path $runtimeDir | Out-Null
$modelPath = Join-Path $runtimeDir 'model.gguf'
if (!(Test-Path $modelPath)) {
    curl.exe -fLsS --retry 2 -o "$modelPath.part" "https://www.modelscope.cn/models/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/master/qwen2.5-0.5b-instruct-q4_k_m.gguf"
    if ($LASTEXITCODE) { throw 'Model download failed.' }
    $hash = (Get-FileHash -LiteralPath "$modelPath.part").Hash
    if ($hash -ne '74A4DA8C9FDBCD15BD1F6D01D621410D31C6FC00986F5EB687824E7B93D7A9DB') { throw 'Unexpected model checksum.' }
    Move-Item -LiteralPath "$modelPath.part" -Destination $modelPath
}
npm.cmd install --prefix $runtimeDir --omit=optional --ignore-scripts --no-audit --no-fund node-llama-cpp@3.22.4 @node-llama-cpp/win-x64@3.22.4
if ($LASTEXITCODE) { throw 'Runtime installation failed.' }
Write-Output 'Ready. Run npm start.'
