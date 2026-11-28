# PharmOfCourse demo - local launcher for Windows. Needs nothing installed and no internet.
# It serves this folder on this computer only (http://localhost) and opens it in the default browser.
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
  '.json' = 'application/json'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'
  '.jpeg' = 'image/jpeg'; '.webp' = 'image/webp'; '.woff2' = 'font/woff2'; '.ico' = 'image/x-icon'
}

# Use port 4190, or the next free one.
$listener = $null
for ($port = 4190; $port -lt 4200; $port++) {
  try {
    $try = New-Object System.Net.HttpListener
    $try.Prefixes.Add("http://localhost:$port/")
    $try.Start()
    $listener = $try
    break
  } catch { }
}
if ($null -eq $listener) {
  Write-Host 'Could not start the demo: ports 4190-4199 are all in use. Close other programs and try again.'
  Read-Host 'Press Enter to close'
  exit 1
}

$url = "http://localhost:$port/"
Write-Host ''
Write-Host '  PharmOfCourse demo is running.'
Write-Host "  It is open in your browser at $url"
Write-Host ''
Write-Host '  Keep this window open while you present.'
Write-Host '  Close this window to stop the demo.'
Write-Host ''
Start-Process $url

while ($listener.IsListening) {
  try {
    $context = $listener.GetContext()
    $response = $context.Response
    $path = [System.Uri]::UnescapeDataString($context.Request.Url.AbsolutePath)
    if ($path.EndsWith('/')) { $path += 'index.html' }
    $file = [System.IO.Path]::GetFullPath((Join-Path $root $path.TrimStart('/')))
    if ($file.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $file -PathType Leaf)) {
      $bytes = [System.IO.File]::ReadAllBytes($file)
      $type = $types[[System.IO.Path]::GetExtension($file).ToLower()]
      if ($null -eq $type) { $type = 'application/octet-stream' }
      $response.ContentType = $type
      $response.Headers.Add('Cache-Control', 'no-store')
      $response.ContentLength64 = $bytes.Length
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $response.StatusCode = 404
    }
    $response.Close()
  } catch {
    # A browser that drops a connection must not stop the demo.
  }
}
