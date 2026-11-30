$ErrorActionPreference = 'Stop'
$qaRoot = $PSScriptRoot
$androidJar = 'D:\Tools\Android\platforms\android-37.0\android.jar'
$buildTools = 'D:\Tools\Android\build-tools\36.0.0'
$jdkBin = 'C:\Tools\jdk-21\bin'
$classes = Join-Path $qaRoot 'classes'
$dex = Join-Path $qaRoot 'dex'
New-Item -ItemType Directory -Force -Path $classes,$dex | Out-Null
& (Join-Path $jdkBin 'javac.exe') -source 8 -target 8 -classpath $androidJar -d $classes (Join-Path $qaRoot 'BannerProbe.java')
if ($LASTEXITCODE) { throw 'javac failed' }
& (Join-Path $buildTools 'd8.bat') --lib $androidJar --min-api 29 --output $dex (Join-Path $classes 'com\mominc\hive\bannerprobe\BannerProbe.class')
if ($LASTEXITCODE) { throw 'd8 failed' }
$unsigned = Join-Path $qaRoot 'probe-unsigned.apk'
& (Join-Path $buildTools 'aapt2.exe') link -I $androidJar --manifest (Join-Path $qaRoot 'AndroidManifest.xml') --min-sdk-version 29 --target-sdk-version 37 -o $unsigned
if ($LASTEXITCODE) { throw 'aapt2 failed' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::Open($unsigned, 'Update')
try { [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Join-Path $dex 'classes.dex'), 'classes.dex') | Out-Null } finally { $archive.Dispose() }
$signed = Join-Path $qaRoot 'hive-banner-probe.apk'
$env:JAVA_HOME = 'C:\Tools\jdk-21'
$androidUserRoot = if ($env:ANDROID_USER_HOME) { $env:ANDROID_USER_HOME } else { Join-Path $env:USERPROFILE '.android' }
& (Join-Path $buildTools 'apksigner.bat') sign --ks (Join-Path $androidUserRoot 'debug.keystore') --ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android --out $signed $unsigned
if ($LASTEXITCODE) { throw 'apksigner failed' }
Get-Item -LiteralPath $signed | Select-Object FullName,Length
Get-FileHash -LiteralPath $signed -Algorithm SHA256 | Select-Object Hash
