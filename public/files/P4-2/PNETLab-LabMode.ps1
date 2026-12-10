<#
.SYNOPSIS
    Switch Windows 11 between SECURE MODE (VBS / Windows hypervisor running) and
    LAB MODE (no Windows hypervisor) so VMware Workstation can expose Intel VT-x
    to PNETLab for QEMU/KVM nodes - with a backup and a restore path.

.DESCRIPTION
    Actions:
      Status   Show the current state (hypervisor, VBS, boot settings, features).
      Backup   Save the current configuration to C:\VBS-Backup\<date-time>\.
      LabOn    Back up, then disable VBS / Memory Integrity / Secure Launch /
               Enhanced Sign-in Security / Windows hypervisor. Needs a full shutdown.
      Restore  Put the security configuration back:
                 - from the latest backup taken while VBS was running, or
                 - from -BackupPath <folder>, or
                 - from the original values of this laptop (-UseDefaults, or
                   automatically when no secure backup exists).

.EXAMPLE
    # In PowerShell opened with "Run as administrator":
    Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
    .\PNETLab-LabMode.ps1 -Action Status
    .\PNETLab-LabMode.ps1 -Action LabOn
    .\PNETLab-LabMode.ps1 -Action Restore
    .\PNETLab-LabMode.ps1 -Action Restore -BackupPath C:\VBS-Backup\20261210-181500
    .\PNETLab-LabMode.ps1 -Action Restore -UseDefaults

.NOTES
    Tested target: Windows 11 Pro 25H2 (build 26200), Dell Pro Max 16, VMware Workstation.
    Reads bcdedit output in English. Run from an elevated Windows PowerShell 5.1 or PowerShell 7.
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('Status', 'Backup', 'LabOn', 'Restore')]
    [string]$Action,

    [string]$BackupRoot = "$env:SystemDrive\VBS-Backup",

    [string]$BackupPath,

    [switch]$UseDefaults,

    [switch]$NoShutdown
)

$ErrorActionPreference = 'Continue'
$SysDrive = $env:SystemDrive

# ---------------------------------------------------------------------------
# What the script reads, changes and restores
# ---------------------------------------------------------------------------
$DG   = 'HKLM:\SYSTEM\CurrentControlSet\Control\DeviceGuard'
$SCN  = "$DG\Scenarios"
$POL  = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\DeviceGuard'
$LSA  = 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa'

# Every DWORD value tracked by Backup / LabOn / Restore
$RegValues = @(
    @{ Path = $DG;                                  Name = 'EnableVirtualizationBasedSecurity' },
    @{ Path = $DG;                                  Name = 'RequirePlatformSecurityFeatures' },
    @{ Path = $DG;                                  Name = 'RequireMicrosoftSignedBootChain' },
    @{ Path = $DG;                                  Name = 'HyperVVirtualizationBasedSecurityOptout' },
    @{ Path = $DG;                                  Name = 'WasEnabledBy' },
    @{ Path = $DG;                                  Name = 'Locked' },
    @{ Path = "$SCN\HypervisorEnforcedCodeIntegrity"; Name = 'Enabled' },
    @{ Path = "$SCN\HypervisorEnforcedCodeIntegrity"; Name = 'Locked' },
    @{ Path = "$SCN\HypervisorEnforcedCodeIntegrity"; Name = 'HVCIMATRequired' },
    @{ Path = "$SCN\SystemGuard";                   Name = 'Enabled' },
    @{ Path = "$SCN\SecureBiometrics";              Name = 'Enabled' },
    @{ Path = "$SCN\KernelShadowStacks";            Name = 'Enabled' },
    @{ Path = $POL;                                 Name = 'EnableVirtualizationBasedSecurity' },
    @{ Path = $POL;                                 Name = 'HVCIMATRequired' },
    @{ Path = $LSA;                                 Name = 'LsaCfgFlags' }
)

# LAB MODE values (the steps that made VMware nested VT-x work on this laptop)
$LabValues = @(
    @{ Path = $DG;                                  Name = 'EnableVirtualizationBasedSecurity'; Value = 0 },
    @{ Path = $DG;                                  Name = 'RequirePlatformSecurityFeatures';   Value = 0 },
    @{ Path = "$SCN\HypervisorEnforcedCodeIntegrity"; Name = 'Enabled';                         Value = 0 },
    @{ Path = "$SCN\SystemGuard";                   Name = 'Enabled';                           Value = 0 },
    @{ Path = "$SCN\SecureBiometrics";              Name = 'Enabled';                           Value = 0 },
    @{ Path = "$SCN\KernelShadowStacks";            Name = 'Enabled';                           Value = 0 },
    @{ Path = $POL;                                 Name = 'EnableVirtualizationBasedSecurity'; Value = 0 },
    @{ Path = $LSA;                                 Name = 'LsaCfgFlags';                       Value = 0 }
)

# ORIGINAL values of this laptop (Dell Pro Max 16, captured 2026-12-10 before lab mode).
# Used by Restore when no backup taken in secure mode exists, or with -UseDefaults.
$DefaultValues = @(
    @{ Path = $DG;                                  Name = 'EnableVirtualizationBasedSecurity';       Value = 1 },
    @{ Path = $DG;                                  Name = 'RequirePlatformSecurityFeatures';         Value = 3 },
    @{ Path = $DG;                                  Name = 'RequireMicrosoftSignedBootChain';         Value = 1 },
    @{ Path = $DG;                                  Name = 'HyperVVirtualizationBasedSecurityOptout'; Value = 0 },
    @{ Path = $DG;                                  Name = 'WasEnabledBy';                            Value = 1 },
    @{ Path = $DG;                                  Name = 'Locked';                                  Value = 0 },
    @{ Path = "$SCN\HypervisorEnforcedCodeIntegrity"; Name = 'Enabled';                               Value = 1 },
    @{ Path = "$SCN\HypervisorEnforcedCodeIntegrity"; Name = 'Locked';                                Value = 0 },
    @{ Path = "$SCN\HypervisorEnforcedCodeIntegrity"; Name = 'HVCIMATRequired';                       Value = 0 },
    @{ Path = "$SCN\SystemGuard";                   Name = 'Enabled';                                 Value = 1 },
    @{ Path = "$SCN\SecureBiometrics";              Name = 'Enabled';                                 Value = 1 },
    @{ Path = $POL;                                 Name = 'EnableVirtualizationBasedSecurity';       Value = 1 },
    @{ Path = $POL;                                 Name = 'HVCIMATRequired';                         Value = 0 },
    @{ Path = $LSA;                                 Name = 'LsaCfgFlags';                             Value = 0 }
)
$DefaultBcd = @{ hypervisorlaunchtype = 'Auto'; vsmlaunchtype = $null; hypervisordebug = $null }

# Windows features that load the hypervisor
$Features = @('Microsoft-Hyper-V-All', 'VirtualMachinePlatform', 'HypervisorPlatform', 'Containers-DisposableClientVM')
$BcdNames = @('hypervisorlaunchtype', 'vsmlaunchtype', 'hypervisordebug')

# ---------------------------------------------------------------------------
# Output helpers
# ---------------------------------------------------------------------------
function Write-Step([string]$m) { Write-Host "`n==> $m" -ForegroundColor Cyan }
function Write-Ok([string]$m)   { Write-Host "    [OK]   $m" -ForegroundColor Green }
function Write-Info([string]$m) { Write-Host "    [INFO] $m" -ForegroundColor Gray }
function Write-Warn([string]$m) { Write-Host "    [WARN] $m" -ForegroundColor Yellow }
function Write-Err([string]$m)  { Write-Host "    [FAIL] $m" -ForegroundColor Red }

# ---------------------------------------------------------------------------
# Low-level helpers
# ---------------------------------------------------------------------------
function Test-Admin {
    $id = [Security.Principal.WindowsIdentity]::GetCurrent()
    $p  = New-Object Security.Principal.WindowsPrincipal($id)
    return $p.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Get-Dword([string]$Path, [string]$Name) {
    $item = Get-ItemProperty -Path $Path -Name $Name -ErrorAction SilentlyContinue
    if ($null -eq $item) { return $null }
    return $item.$Name
}

function Set-Dword([string]$Path, [string]$Name, [int]$Value) {
    if (-not (Test-Path $Path)) { New-Item -Path $Path -Force | Out-Null }
    New-ItemProperty -Path $Path -Name $Name -PropertyType DWord -Value $Value -Force | Out-Null
    Write-Ok "$Path\$Name = $Value"
}

function Remove-Dword([string]$Path, [string]$Name) {
    if ((Test-Path $Path) -and ($null -ne (Get-Dword $Path $Name))) {
        Remove-ItemProperty -Path $Path -Name $Name -ErrorAction SilentlyContinue
        Write-Ok "$Path\$Name removed (did not exist originally)"
    }
}

function Get-BcdValues {
    $out = & bcdedit /enum '{current}' 2>$null
    $res = [ordered]@{}
    foreach ($n in $BcdNames) {
        $res[$n] = $null
        foreach ($line in $out) {
            if ($line -match "^\s*$n\s+(\S+)") { $res[$n] = $Matches[1]; break }
        }
    }
    return [pscustomobject]$res
}

function Set-BcdValue([string]$Name, $Value) {
    if ($null -eq $Value -or "$Value" -eq '') {
        & bcdedit /deletevalue '{current}' $Name 2>$null | Out-Null
        Write-Ok "bcdedit {current} $Name -> (not set, Windows default)"
    } else {
        $r = & bcdedit /set '{current}' $Name $Value 2>&1
        if ($LASTEXITCODE -eq 0) { Write-Ok "bcdedit {current} $Name = $Value" }
        else { Write-Err "bcdedit $Name : $r" }
    }
}

function Get-FeatureStates {
    foreach ($f in $Features) {
        $s = Get-WindowsOptionalFeature -Online -FeatureName $f -ErrorAction SilentlyContinue
        $state = if ($s) { "$($s.State)" } else { 'NotPresent' }
        [pscustomobject]@{ Name = $f; State = $state }
    }
}

function Get-VbsStatus {
    $dg = Get-CimInstance -Namespace 'root\Microsoft\Windows\DeviceGuard' -ClassName 'Win32_DeviceGuard' -ErrorAction SilentlyContinue
    $cs = Get-CimInstance -ClassName Win32_ComputerSystem
    [pscustomobject]@{
        HypervisorPresent  = [bool]$cs.HypervisorPresent
        VbsStatus          = if ($dg) { [int]$dg.VirtualizationBasedSecurityStatus } else { -1 }
        ServicesConfigured = if ($dg) { ($dg.SecurityServicesConfigured -join ',') } else { '' }
        ServicesRunning    = if ($dg) { ($dg.SecurityServicesRunning -join ',') } else { '' }
    }
}

function Test-LocalGpoHasVbs {
    $pol = Join-Path $env:SystemRoot 'System32\GroupPolicy\Machine\Registry.pol'
    if (-not (Test-Path $pol)) { return $false }
    $text = [Text.Encoding]::Unicode.GetString([IO.File]::ReadAllBytes($pol))
    return ($text -match 'EnableVirtualizationBasedSecurity')
}

function Suspend-BitLockerSafely {
    Write-Step "BitLocker safety (changing Secure Launch / VBS can trigger the recovery screen)"
    $bl = Get-BitLockerVolume -MountPoint $SysDrive -ErrorAction SilentlyContinue
    if (-not $bl -or "$($bl.ProtectionStatus)" -ne 'On') {
        Write-Info "BitLocker protection is not active on $SysDrive - nothing to suspend."
        return
    }
    $rp = @($bl.KeyProtector | Where-Object { "$($_.KeyProtectorType)" -eq 'RecoveryPassword' })
    if ($rp.Count -gt 0) {
        Write-Host "    BitLocker recovery password(s) for ${SysDrive}:" -ForegroundColor Yellow
        foreach ($k in $rp) { Write-Host "      ID $($k.KeyProtectorId)  ->  $($k.RecoveryPassword)" -ForegroundColor Yellow }
    } else {
        Write-Warn "No recovery password protector found. Check aka.ms/myrecoverykey before continuing."
    }
    $ans = Read-Host "    Saved this key OFF the laptop (phone, paper, aka.ms/myrecoverykey)? Type YES to continue"
    if ($ans -ne 'YES') { throw "Stopped: save the BitLocker recovery key first, then run the script again." }
    Suspend-BitLocker -MountPoint $SysDrive -RebootCount 2 | Out-Null
    Write-Ok "BitLocker suspended for the next 2 restarts (it resumes by itself)."
}

function Request-Shutdown([string]$Reason) {
    Write-Step "Full shutdown required ($Reason)"
    Write-Info "Use a real power-off: shutdown /s /t 0, wait 10 s, power on. Not the Start-menu 'Shut down' (Fast Startup)."
    if ($NoShutdown) { Write-Info "-NoShutdown given: shut down manually when ready."; return }
    $a = Read-Host "    Shut down now? (Y/N)"
    if ($a -match '^[Yy]') { & shutdown /s /t 5 }
    else { Write-Info "Remember: shutdown /s /t 0 before testing." }
}

# ---------------------------------------------------------------------------
# Actions
# ---------------------------------------------------------------------------
function Show-Status {
    Write-Step "Current state"
    $s = Get-VbsStatus
    $vbsText = switch ($s.VbsStatus) { 0 { 'Not enabled' } 1 { 'Enabled, not running' } 2 { 'Running' } default { 'Unknown' } }
    Write-Info "Hypervisor present        : $($s.HypervisorPresent)"
    Write-Info "VBS status                : $vbsText"
    Write-Info "VBS services configured   : $($s.ServicesConfigured)   (0=none 2=HVCI 3=Secure Launch)"
    Write-Info "VBS services running      : $($s.ServicesRunning)"
    $b = Get-BcdValues
    foreach ($n in $BcdNames) {
        $v = if ($null -eq $b.$n) { '(not set)' } else { $b.$n }
        Write-Info ("bcdedit {0,-22}: {1}" -f $n, $v)
    }
    foreach ($f in Get-FeatureStates) { Write-Info ("Feature {0,-30}: {1}" -f $f.Name, $f.State) }
    Write-Info "Local GPO sets VBS        : $(Test-LocalGpoHasVbs)"
    if (-not $s.HypervisorPresent) {
        Write-Ok "LAB MODE: no Windows hypervisor - VMware can expose VT-x to PNETLab."
    } else {
        Write-Warn "SECURE MODE: Windows hypervisor running - VMware nested VT-x is not available."
    }
    return $s
}

function Invoke-Backup {
    Write-Step "Backup of the current configuration"
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $dir   = Join-Path $BackupRoot $stamp
    New-Item -ItemType Directory -Path $dir -Force | Out-Null

    $status = Get-VbsStatus
    $reg = foreach ($r in $RegValues) {
        $v = Get-Dword $r.Path $r.Name
        [pscustomobject]@{ Path = $r.Path; Name = $r.Name; Exists = ($null -ne $v); Value = $v }
    }
    $state = [pscustomobject]@{
        Created  = (Get-Date).ToString('s')
        Computer = $env:COMPUTERNAME
        Mode     = if ($status.HypervisorPresent) { 'Secure' } else { 'Lab' }
        Status   = $status
        Registry = @($reg)
        Bcd      = Get-BcdValues
        Features = @(Get-FeatureStates)
    }
    $state | ConvertTo-Json -Depth 6 | Set-Content -Path (Join-Path $dir 'state.json') -Encoding UTF8
    Write-Ok "state.json (registry values, boot settings, features)"

    # Raw copies for manual recovery
    & bcdedit /export (Join-Path $dir 'bcd-store.bak') | Out-Null
    if ($LASTEXITCODE -eq 0) { Write-Ok "bcd-store.bak (full boot configuration)" }
    & reg export 'HKLM\SYSTEM\CurrentControlSet\Control\DeviceGuard' (Join-Path $dir 'DeviceGuard.reg') /y 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { Write-Ok "DeviceGuard.reg" }
    & reg export 'HKLM\SOFTWARE\Policies\Microsoft\Windows\DeviceGuard' (Join-Path $dir 'Policy-DeviceGuard.reg') /y 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { Write-Ok "Policy-DeviceGuard.reg" }
    $pol = Join-Path $env:SystemRoot 'System32\GroupPolicy\Machine\Registry.pol'
    if (Test-Path $pol) { Copy-Item $pol (Join-Path $dir 'Registry.pol') -Force; Write-Ok "Registry.pol (local Group Policy)" }
    & systeminfo | Out-File (Join-Path $dir 'systeminfo.txt') -Encoding UTF8
    Write-Ok "systeminfo.txt"

    Write-Info "Backup folder: $dir   (mode at backup time: $($state.Mode))"
    return $dir
}

function Invoke-LabOn {
    $s = Show-Status
    if (-not $s.HypervisorPresent) {
        Write-Warn "Already in LAB MODE. The settings will be applied again anyway."
    }
    $null = Invoke-Backup
    Suspend-BitLockerSafely

    Write-Step "1. Stop the Windows hypervisor at boot"
    Set-BcdValue 'hypervisorlaunchtype' 'Off'
    Set-BcdValue 'vsmlaunchtype' 'Off'
    & bcdedit /deletevalue '{current}' hypervisordebug 2>$null | Out-Null

    Write-Step "2. Disable VBS, Memory Integrity, Secure Launch, Enhanced Sign-in Security"
    foreach ($v in $LabValues) { Set-Dword $v.Path $v.Name $v.Value }

    Write-Step "3. Disable Windows features that load the hypervisor"
    foreach ($f in Get-FeatureStates) {
        if ($f.State -eq 'Enabled') {
            Disable-WindowsOptionalFeature -Online -FeatureName $f.Name -NoRestart -ErrorAction SilentlyContinue | Out-Null
            Write-Ok "$($f.Name) disabled"
        } else {
            Write-Info "$($f.Name): $($f.State)"
        }
    }

    Write-Step "4. Manual checks (GUI)"
    if (Test-LocalGpoHasVbs) {
        Write-Info "Local Group Policy already defines 'Turn On Virtualization Based Security' - make sure it is Disabled."
    }
    Write-Info "Windows Security > Device security > Core isolation: Memory integrity OFF, Firmware protection OFF."
    Write-Info "Kaspersky > Settings > 'Use hardware virtualization' OFF."
    & gpupdate /target:computer /force | Out-Null

    Request-Shutdown "to start Windows without the hypervisor"
    Write-Info "After power-on run:  .\PNETLab-LabMode.ps1 -Action Status   (expect Hypervisor present: False)"
}

function Find-SecureBackup {
    if (-not (Test-Path $BackupRoot)) { return $null }
    $dirs = Get-ChildItem -Path $BackupRoot -Directory | Sort-Object Name -Descending
    foreach ($d in $dirs) {
        $f = Join-Path $d.FullName 'state.json'
        if (Test-Path $f) {
            $j = Get-Content $f -Raw | ConvertFrom-Json
            if ($j.Mode -eq 'Secure') { return $d.FullName }
        }
    }
    return $null
}

function Invoke-Restore {
    $null = Show-Status

    # Choose the source
    $source = $null
    if ($UseDefaults) {
        Write-Info "Source: original values of this laptop (-UseDefaults)."
    } elseif ($BackupPath) {
        if (-not (Test-Path (Join-Path $BackupPath 'state.json'))) { throw "No state.json in $BackupPath" }
        $source = $BackupPath
    } else {
        $source = Find-SecureBackup
        if ($source) { Write-Info "Source: latest backup taken in SECURE MODE -> $source" }
        else { Write-Warn "No backup taken in SECURE MODE found - using the original values of this laptop." }
    }

    # Safety copy of the current (lab) state, so this restore can also be undone
    $null = Invoke-Backup

    Write-Step "1. Local Group Policy"
    if (Test-LocalGpoHasVbs) {
        Write-Warn "Local Group Policy still defines 'Turn On Virtualization Based Security' (set to Disabled for lab mode)."
        Write-Info "gpedit.msc opens now: Computer Configuration > Administrative Templates > System > Device Guard"
        Write-Info "> 'Turn On Virtualization Based Security' > set to NOT CONFIGURED > OK, then close gpedit."
        Start-Process gpedit.msc
        $null = Read-Host "    Press ENTER when done"
        & gpupdate /target:computer /force | Out-Null
        if (Test-LocalGpoHasVbs) { Write-Warn "Policy still present - Windows may keep VBS off. Re-check gpedit after restart." }
        else { Write-Ok "Local policy cleared." }
    } else {
        Write-Ok "No local Group Policy override for VBS."
    }

    Suspend-BitLockerSafely

    if ($source) {
        $j = Get-Content (Join-Path $source 'state.json') -Raw | ConvertFrom-Json

        Write-Step "2. Registry (from backup)"
        $dgReg = Join-Path $source 'DeviceGuard.reg'
        if (Test-Path $dgReg) { & reg import $dgReg 2>$null | Out-Null; Write-Ok "DeviceGuard.reg imported" }
        foreach ($r in $j.Registry) {
            if ($r.Exists) { Set-Dword $r.Path $r.Name ([int]$r.Value) }
            else { Remove-Dword $r.Path $r.Name }
        }

        Write-Step "3. Boot configuration (from backup)"
        foreach ($n in $BcdNames) { Set-BcdValue $n $j.Bcd.$n }

        Write-Step "4. Windows features (from backup)"
        foreach ($f in $j.Features) {
            if ($f.State -eq 'Enabled') {
                Enable-WindowsOptionalFeature -Online -FeatureName $f.Name -All -NoRestart -ErrorAction SilentlyContinue | Out-Null
                Write-Ok "$($f.Name) enabled"
            }
        }
    } else {
        Write-Step "2. Registry (original values of this laptop)"
        foreach ($v in $DefaultValues) { Set-Dword $v.Path $v.Name $v.Value }

        Write-Step "3. Boot configuration (Windows default)"
        foreach ($n in $BcdNames) { Set-BcdValue $n $DefaultBcd[$n] }

        Write-Step "4. Windows features"
        Write-Info "No features were enabled originally - nothing to re-enable."
    }

    Write-Step "5. Manual checks (GUI)"
    Write-Info "Windows Security > Device security > Core isolation: Memory integrity ON, Firmware protection ON."
    Write-Info "Settings > Accounts > Sign-in options: turn OFF 'Sign in with an external camera or fingerprint reader',"
    Write-Info "  then set up face / fingerprint again if Windows asks."
    Write-Info "Kaspersky > Settings > 'Use hardware virtualization' back ON (optional)."
    Write-Info "VMware: uncheck 'Virtualize Intel VT-x/EPT' on the PNETLab VM, or it will refuse to start."

    Request-Shutdown "to start Windows with VBS again"
    Write-Info "After power-on run:  .\PNETLab-LabMode.ps1 -Action Status   (expect Hypervisor present: True, VBS Running)"
}

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
if (-not (Test-Admin)) {
    Write-Err "Run this script from PowerShell opened with 'Run as administrator'."
    exit 1
}

try {
    switch ($Action) {
        'Status'  { $null = Show-Status }
        'Backup'  { $null = Invoke-Backup }
        'LabOn'   { Invoke-LabOn }
        'Restore' { Invoke-Restore }
    }
} catch {
    Write-Err $_.Exception.Message
    exit 1
}
