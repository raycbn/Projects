<#
  Despliegue del Worker y de las Firestore Rules de PedalMap DESDE GITHUB, ejecutado en PCRAY.
  Usa la sesión ya iniciada de wrangler y firebase-tools en este PC (no guarda credenciales).
  Trabaja siempre en una copia aparte (E:\Projects\_deploy\Projects) sincronizada con origin/master:
  nunca toca E:\Projects\Projects ni ninguna otra carpeta de trabajo.

  Uso:  powershell -NoProfile -ExecutionPolicy Bypass -File deploy-from-pc.ps1 -Target worker|rules|check [-DryRun]
#>
param(
  [ValidateSet('worker', 'rules', 'check')][string]$Target = 'check',
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$root = 'E:\Projects\_deploy'
$dir = Join-Path $root 'Projects'
$log = Join-Path $root 'last-deploy.log'
New-Item -ItemType Directory -Force -Path $root | Out-Null
Start-Transcript -Path $log -Force | Out-Null
try {
  if (-not (Test-Path (Join-Path $dir '.git'))) {
    git clone --depth 50 https://github.com/raycbn/Projects.git $dir
  }
  git -C $dir fetch --depth 50 origin master
  git -C $dir checkout --force -B master origin/master
  git -C $dir clean -fdx -e node_modules
  $sha = git -C $dir rev-parse --short HEAD
  Write-Output "Copia de despliegue en origin/master $sha"

  $pm = Join-Path $dir 'pedalmap'
  switch ($Target) {
    'check' {
      Push-Location (Join-Path $pm 'workers\api'); npm ci --no-audit --no-fund; npx wrangler deploy --dry-run --outdir "$root\dryrun"; Pop-Location
      Push-Location $pm; npx -y firebase-tools@15.26.0 deploy --only firestore:rules --project pedalmap-79b3a --dry-run --non-interactive; Pop-Location
    }
    'worker' {
      Push-Location (Join-Path $pm 'workers\api')
      npm ci --no-audit --no-fund
      if ($DryRun) { npx wrangler deploy --dry-run --outdir "$root\dryrun" } else { npx wrangler deploy }
      Pop-Location
      if (-not $DryRun) {
        Start-Sleep -Seconds 5
        $r = Invoke-WebRequest -UseBasicParsing -Uri 'https://pedalmap-api.broken-dietician.workers.dev/health'
        Write-Output "Worker /health -> $($r.StatusCode)"
      }
    }
    'rules' {
      Push-Location $pm
      $extra = @(); if ($DryRun) { $extra = @('--dry-run') }
      npx -y firebase-tools@15.26.0 deploy --only 'firestore:rules,firestore:indexes' --project pedalmap-79b3a --non-interactive @extra
      Pop-Location
    }
  }
  Write-Output "OK $Target $sha"
} catch {
  Write-Output "ERROR $Target : $($_.Exception.Message)"
  exit 1
} finally {
  Stop-Transcript | Out-Null
}
