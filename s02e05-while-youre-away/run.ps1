param(
    [Parameter(Mandatory)]
    [string] $RoundStart
)

$ErrorActionPreference = 'Stop'
$challengeSecrets = Join-Path (Split-Path -Parent $PSScriptRoot) '.s02e02-local/.env'
$challengeLaunch = [System.Diagnostics.ProcessStartInfo]::new()
$challengeLaunch.FileName = (Get-Command node.exe).Source
$challengeLaunch.UseShellExecute = $false
foreach ($challengeLine in Get-Content -LiteralPath $challengeSecrets) {
    if ($challengeLine -match '^(AGENTMAIL_INBOX|AGENTMAIL_API_KEY)=(.*)$') {
        $challengeLaunch.EnvironmentVariables[$Matches[1]] = $Matches[2].Trim().Trim('"').Trim("'")
    }
}
$challengeWorker = Join-Path $PSScriptRoot 'worker.mjs'
if ($RoundStart -notmatch '^\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:\d{2})$') {
    throw 'RoundStart must be an ISO timestamp with an offset.'
}
$challengeLaunch.Arguments = "--permission --allow-net `"--allow-fs-read=$PSScriptRoot`" `"--allow-fs-write=$PSScriptRoot`" `"$challengeWorker`" $RoundStart"
$challengeProcess = [System.Diagnostics.Process]::Start($challengeLaunch)
try {
    $challengeProcess.WaitForExit()
    exit $challengeProcess.ExitCode
} finally {
    if (!$challengeProcess.HasExited) { $challengeProcess.Kill() }
    $challengeProcess.Dispose()
}
