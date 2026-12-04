# Prepara una máquina Windows en Azure para el verificador de Danny Ventas.
# Úsalo en el portal: tu VM > Operaciones > Ejecutar comando > RunPowerShellScript.
$ErrorActionPreference = 'Stop'

# 1) Instalar Google Chrome
$msi = "$env:TEMP\chrome.msi"
Invoke-WebRequest 'https://dl.google.com/dl/chrome/install/googlechromestandaloneenterprise64.msi' -OutFile $msi
Start-Process msiexec.exe -ArgumentList "/i `"$msi`" /qn /norestart" -Wait

# 2) Políticas de Chrome para esta máquina
$p = 'HKLM:\SOFTWARE\Policies\Google\Chrome'
New-Item -Path $p -Force | Out-Null
# Instalar Tampermonkey automáticamente
New-Item -Path "$p\ExtensionInstallForcelist" -Force | Out-Null
New-ItemProperty -Path "$p\ExtensionInstallForcelist" -Name '1' -PropertyType String -Force `
  -Value 'dhdgffkkebhmkfjojejmpbldmpobfkfo;https://clients2.google.com/service/update2/crx' | Out-Null
# Abrir PagoStore y el panel al iniciar Chrome
New-ItemProperty -Path $p -Name 'RestoreOnStartup' -PropertyType DWord -Value 4 -Force | Out-Null
New-Item -Path "$p\RestoreOnStartupURLs" -Force | Out-Null
New-ItemProperty -Path "$p\RestoreOnStartupURLs" -Name '1' -PropertyType String -Value 'https://pagostore.garena.com/' -Force | Out-Null
New-ItemProperty -Path "$p\RestoreOnStartupURLs" -Name '2' -PropertyType String -Value 'https://juanitoopi.github.io/recargas-ff/panel.html' -Force | Out-Null
# Que Chrome no frene el verificador cuando nadie mira la ventana
New-ItemProperty -Path $p -Name 'IntensiveWakeUpThrottlingEnabled' -PropertyType DWord -Value 0 -Force | Out-Null
# Que Chrome siga corriendo en segundo plano
New-ItemProperty -Path $p -Name 'BackgroundModeEnabled' -PropertyType DWord -Value 1 -Force | Out-Null

# 3) Que la máquina nunca se suspenda ni apague la pantalla
powercfg /change standby-timeout-ac 0
powercfg /change monitor-timeout-ac 0

Write-Output 'Listo: Chrome, Tampermonkey y PagoStore al iniciar quedaron configurados.'
