#Requires -Version 7.0
[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidateSet('Backup', 'Restore')]
    [string]$Action,
    [string]$Archive
)

$ErrorActionPreference = 'Stop'

function Invoke-Docker {
    param([string[]]$Arguments)
    $result = & docker @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Falló docker $($Arguments[0])" }
    $result
}

function Invoke-ArchiveStream {
    param([string[]]$Arguments, [System.IO.Stream]$File, [bool]$ReadFromMongo)
    $startInfo = [System.Diagnostics.ProcessStartInfo]::new()
    $startInfo.FileName = (Get-Command docker.exe -CommandType Application | Select-Object -First 1).Source
    $startInfo.UseShellExecute = $false
    $startInfo.RedirectStandardOutput = $ReadFromMongo
    $startInfo.RedirectStandardInput = -not $ReadFromMongo
    foreach ($argument in $Arguments) { $startInfo.ArgumentList.Add($argument) }

    $process = [System.Diagnostics.Process]::Start($startInfo)
    try {
        if ($ReadFromMongo) {
            $process.StandardOutput.BaseStream.CopyTo($File)
        } else {
            try { $File.CopyTo($process.StandardInput.BaseStream) }
            finally { $process.StandardInput.Close() }
        }
        $process.WaitForExit()
        if ($process.ExitCode -ne 0) { throw 'MongoDB rechazó la operación de archivo' }
    } finally {
        if (-not $process.HasExited) { $process.Kill(); $process.WaitForExit() }
        $process.Dispose()
    }
}

if ($Action -eq 'Backup') {
    if ($Archive) { throw 'Backup genera su propia ruta privada' }
    $type = Invoke-Docker -Arguments @('inspect', '--format', '{{index .Config.Labels "com.docker.compose.project"}}|{{index .Config.Labels "com.docker.compose.service"}}|{{.State.Running}}', 'fixgo-mongodb')
    if ($type -ne 'fixgo|mongodb|true') { throw 'El contenedor de desarrollo no coincide con Compose' }

    $dir = Join-Path $env:LOCALAPPDATA ('FixGo\backups\' + [guid]::NewGuid().ToString('N'))
    $sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
    New-Item -ItemType Directory -Path $dir | Out-Null
    $acl = Get-Acl -LiteralPath $dir
    $acl.SetAccessRuleProtection($true, $false)
    $inheritance = [System.Security.AccessControl.InheritanceFlags]'ContainerInherit, ObjectInherit'
    $rule = [System.Security.AccessControl.FileSystemAccessRule]::new(
        $sid, 'FullControl', $inheritance, 'None', 'Allow'
    )
    $acl.SetAccessRule($rule)
    Set-Acl -LiteralPath $dir -AclObject $acl
    $privateAcl = Get-Acl -LiteralPath $dir
    $rules = $privateAcl.GetAccessRules($true, $true, [System.Security.Principal.SecurityIdentifier])
    if (-not $privateAcl.AreAccessRulesProtected -or @($rules | Where-Object IdentityReference -NE $sid).Count) {
        throw 'No se pudo confirmar el acceso privado a la carpeta'
    }

    $Archive = Join-Path $dir 'fixgo.archive.gz'
    $file = [System.IO.File]::Open($Archive, 'CreateNew', 'Write', 'None')
    try {
        Invoke-ArchiveStream -Arguments @('exec', 'fixgo-mongodb', 'mongodump', '--db', 'fixgo', '--archive', '--gzip', '--quiet') -File $file -ReadFromMongo $true
        if ($file.Length -lt 20) { throw 'El respaldo está vacío o incompleto' }
    } catch {
        $file.Dispose()
        [System.IO.File]::Delete($Archive)
        throw
    } finally {
        $file.Dispose()
    }
    $hash = (Get-FileHash -LiteralPath $Archive -Algorithm SHA256).Hash
    Set-Content -LiteralPath "$Archive.sha256" -Value $hash -Encoding ascii
    [pscustomobject]@{ Archive = $Archive; SHA256 = $hash }
    return
}

if (-not $Archive) { throw 'Proporciona la ruta del respaldo con -Archive' }
$Archive = (Resolve-Path -LiteralPath $Archive).Path
$expected = (Get-Content -LiteralPath "$Archive.sha256" -Raw).Trim()
$actual = (Get-FileHash -LiteralPath $Archive -Algorithm SHA256).Hash
if ($expected -notmatch '^[A-Fa-f0-9]{64}$' -or $expected -ne $actual) {
    throw 'El SHA-256 del respaldo no coincide'
}

$name = 'fixgo-restore-' + [guid]::NewGuid().ToString('N')
Invoke-Docker -Arguments @('image', 'inspect', 'mongo:7', '--format', '{{.Id}}') | Out-Null
if (@(Invoke-Docker -Arguments @('volume', 'ls', '--format', '{{.Name}}')) -contains $name) {
    throw 'El volumen de restauración ya existe'
}
Invoke-Docker -Arguments @('volume', 'create', '--label', "fixgo.restore=$name", $name) | Out-Null
$id = Invoke-Docker -Arguments @(
    'run', '-d', '--pull', 'never', '--network', 'none', '--read-only', '--tmpfs', '/tmp',
    '--tmpfs', '/data/configdb', '-e', 'HOME=/tmp', '-e', 'MONGOSH_DISABLE_TELEMETRY=1',
    '--label', "fixgo.restore=$name", '--mount', "type=volume,source=$name,target=/data/db,volume-nocopy",
    '--entrypoint', 'mongod', 'mongo:7', '--bind_ip', '127.0.0.1', '--port', '27131', '--quiet'
)
try {
    $ready = $false
    for ($attempt = 0; $attempt -lt 10; $attempt++) {
        $pong = & docker exec $id mongosh --norc --quiet --port 27131 --eval 'db.adminCommand({ping:1}).ok' 2>$null
        if ($LASTEXITCODE -eq 0 -and $pong -eq '1') { $ready = $true; break }
        Start-Sleep -Milliseconds 500
    }
    if (-not $ready) { throw "MongoDB aislado no arrancó en $name" }

    $file = [System.IO.File]::OpenRead($Archive)
    try {
        Invoke-ArchiveStream -Arguments @('exec', '-i', $id, 'mongorestore', '--port', '27131', '--archive', '--gzip', '--nsInclude', 'fixgo.*', '--stopOnError', '--quiet') -File $file -ReadFromMongo $false
    } finally { $file.Dispose() }

    $query = 'print(JSON.stringify(db.getCollectionNames().sort().map(n=>({collection:n,count:db.getCollection(n).countDocuments({}),indexes:db.getCollection(n).getIndexes().map(i=>i.name).sort()}))))'
    $catalog = Invoke-Docker -Arguments @('exec', $id, 'mongosh', '--norc', '--quiet', '--port', '27131', 'fixgo', '--eval', $query)
    $collections = @($catalog | ConvertFrom-Json)
    if (-not $collections.Count) { throw 'La restauración no contiene colecciones de FixGo' }
    [pscustomobject]@{ Volume = $name; SHA256 = $actual; Collections = $collections }
} finally {
    if ((Invoke-Docker -Arguments @('inspect', '--format', '{{index .Config.Labels "fixgo.restore"}}', $id)) -eq $name) {
        Invoke-Docker -Arguments @('stop', $id) | Out-Null
        Invoke-Docker -Arguments @('rm', $id) | Out-Null
    }
}
