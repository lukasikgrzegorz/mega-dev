param([string]$Tool, [string]$ArgumentsFile)
$ErrorActionPreference = 'Stop'
$directory = $PSScriptRoot
$url = $env:MEGA_VOICE_WORKER_URL
$headers = @{ Accept = 'application/json, text/event-stream' }

function Invoke-JobRpc {
    param([string]$Method, $Parameters, [int]$Id)
    $request = @{ jsonrpc = '2.0'; method = $Method }
    if ($null -ne $Parameters) { $request.params = $Parameters }
    if ($Id) { $request.id = $Id }
    try {
        $reply = Invoke-WebRequest -UseBasicParsing -Uri $url -Method Post -ContentType 'application/json' -Headers $headers -Body ($request | ConvertTo-Json -Depth 20 -Compress) -TimeoutSec 45
    } catch {
        throw "Job MCP call failed: $Method ($($_.Exception.GetType().Name))"
    }
    if ($reply.Headers['Mcp-Session-Id']) { $headers['Mcp-Session-Id'] = $reply.Headers['Mcp-Session-Id'] }
    if (!$Id) { return }
    $content = $reply.Content
    if ($content -is [byte[]]) { $content = [Text.Encoding]::UTF8.GetString($content) }
    if ($reply.Headers['Content-Type'] -match 'text/event-stream') {
        $content = ($content -split "\r?\n" | Where-Object { $_ -like 'data:*' } | Select-Object -Last 1).Substring(5)
    }
    $message = $content | ConvertFrom-Json
    if ($message.error) { throw "Job MCP error: $($message.error.code)" }
    $message.result
}

$session = Invoke-JobRpc 'initialize' @{ protocolVersion = '2025-03-26'; capabilities = @{}; clientInfo = @{ name = 'mega-voice-worker'; version = '1' } } 1
$headers['MCP-Protocol-Version'] = $session.protocolVersion
Invoke-JobRpc 'notifications/initialized' $null 0
if ($Tool -eq 'complete') {
    $current = ((Get-Content -Raw (Join-Path $directory 'voice-reply.json') | ConvertFrom-Json).content[0].text | ConvertFrom-Json)
    $notes = Get-Content -LiteralPath $ArgumentsFile
    foreach ($note in $notes) {
        $reply = Invoke-JobRpc 'tools/call' @{ name = 'memo_write'; arguments = @{ text = $note; step = $current.step } } 2
        $current = $reply.content[0].text | ConvertFrom-Json
        if ($reply.isError -or !$current.step) { throw "memo_write did not return a step for $note" }
    }
    $reply = Invoke-JobRpc 'tools/call' @{ name = 'memo_search'; arguments = @{ step = $current.step } } 3
    $current = $reply.content[0].text | ConvertFrom-Json
    foreach ($note in $notes) {
        if (!$reply.content[0].text.Contains($note)) { throw "Memo search did not return $note" }
    }
    $reply = Invoke-JobRpc 'tools/call' @{ name = 'submit'; arguments = @{ result = ($notes -join "`n"); step = $current.step; skillVersion = '1' } } 4
    $current = $reply.content[0].text | ConvertFrom-Json
    $current | ConvertTo-Json -Depth 20 | Set-Content -Encoding UTF8 (Join-Path $directory 'voice-result.json')
    if (!$current.receipt) { throw "Submit did not return a receipt" }
    Write-Output 'Voice notes accepted, receipt saved locally.'
} elseif ($Tool) {
    $arguments = Get-Content -Raw -LiteralPath $ArgumentsFile | ConvertFrom-Json
    Invoke-JobRpc 'tools/call' @{ name = $Tool; arguments = $arguments } 2 | ConvertTo-Json -Depth 30 | Set-Content -Encoding UTF8 (Join-Path $directory 'voice-reply.json')
} else {
    Invoke-JobRpc 'tools/list' @{} 2 | ConvertTo-Json -Depth 30
}
