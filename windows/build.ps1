$ErrorActionPreference = 'Stop'
dotnet publish windows/GuildSwarmAI.csproj -c Release -r win-x64 --self-contained true -o dist
if ($LASTEXITCODE -ne 0) { throw 'Publish failed' }
Copy-Item LICENSE,NOTICES.md -Destination dist
$client = Join-Path $PWD 'dist/web/beta.js'
$text = [IO.File]::ReadAllText($client).Replace('Android','Windows').Replace('your phone','your PC')
[IO.File]::WriteAllText($client,$text)
$process = Start-Process -FilePath "$PWD/dist/GuildSwarmAI.exe" -ArgumentList '--smoke' -PassThru -WindowStyle Hidden
if (!$process.WaitForExit(60000)) { $process.Kill(); throw 'Startup timed out' }
if ($process.ExitCode -ne 0) { throw "Startup test failed $($process.ExitCode)" }
Compress-Archive -Path dist/* -DestinationPath GuildSwarmAI-Windows-x64.zip
Get-FileHash GuildSwarmAI-Windows-x64.zip
