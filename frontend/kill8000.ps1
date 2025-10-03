# Kill process on port 8000 if any
try {
    $connection = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction Stop
    if ($connection) {
        $pid = $connection.OwningProcess
        Stop-Process -Id $pid -Force
        Write-Host "Killed process $pid listening on port 8000"
    }
} catch {
    Write-Host "No process found listening on port 8000"
}