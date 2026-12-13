param(
  [Parameter(Mandatory=$true)][string]$Scene,
  [Parameter(Mandatory=$true)][string]$Out
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$json = Get-Content -Raw -Encoding UTF8 $Scene | ConvertFrom-Json
$W = [int]$json.w; $H = [int]$json.h

$bmp = New-Object System.Drawing.Bitmap($W, $H)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$g.Clear([System.Drawing.Color]::White)

function ToColor([string]$hex) {
  if (-not $hex) { return $null }
  $h = $hex.TrimStart('#')
  if ($h.Length -eq 3) { $h = "" + $h[0] + $h[0] + $h[1] + $h[1] + $h[2] + $h[2] }
  $r = [Convert]::ToInt32($h.Substring(0,2),16)
  $gg = [Convert]::ToInt32($h.Substring(2,2),16)
  $b = [Convert]::ToInt32($h.Substring(4,2),16)
  return [System.Drawing.Color]::FromArgb(255,$r,$gg,$b)
}

$fontCache = @{}
function GetFont([double]$size, [bool]$bold, [bool]$italic) {
  $key = "{0}_{1}_{2}" -f [int]$size, $bold, $italic
  if ($fontCache.ContainsKey($key)) { return $fontCache[$key] }
  $style = [System.Drawing.FontStyle]::Regular
  if ($bold) { $style = $style -bor [System.Drawing.FontStyle]::Bold }
  if ($italic) { $style = $style -bor [System.Drawing.FontStyle]::Italic }
  $f = $null
  foreach ($name in @('Leelawadee UI','Tahoma','Sarabun')) {
    try {
      $f = New-Object System.Drawing.Font($name, [float]$size, $style, [System.Drawing.GraphicsUnit]::Pixel)
      if ($f.Name -eq $name -or $f.Name -like "*$name*") { break }
    } catch { $f = $null }
  }
  if (-not $f) { $f = New-Object System.Drawing.Font('Tahoma', [float]$size, $style, [System.Drawing.GraphicsUnit]::Pixel) }
  $fontCache[$key] = $f
  return $f
}

$fmt = New-Object System.Drawing.StringFormat
$fmt.Alignment = [System.Drawing.StringAlignment]::Center
$fmt.LineAlignment = [System.Drawing.StringAlignment]::Near

foreach ($it in $json.items) {
  switch ($it.t) {
    'rect' {
      $x=[float]$it.x; $y=[float]$it.y; $w=[float]$it.w; $h=[float]$it.h
      if ($it.fill) {
        $br = New-Object System.Drawing.SolidBrush((ToColor $it.fill))
        $g.FillRectangle($br, $x, $y, $w, $h); $br.Dispose()
      }
      if ($it.stroke) {
        $pen = New-Object System.Drawing.Pen((ToColor $it.stroke), [float]$it.sw)
        $g.DrawRectangle($pen, $x, $y, $w, $h); $pen.Dispose()
      }
    }
    'poly' {
      $pts = New-Object 'System.Drawing.PointF[]' ($it.pts.Count)
      for ($i=0; $i -lt $it.pts.Count; $i++) {
        $pts[$i] = New-Object System.Drawing.PointF([float]$it.pts[$i][0], [float]$it.pts[$i][1])
      }
      if ($it.fill) {
        $br = New-Object System.Drawing.SolidBrush((ToColor $it.fill))
        $g.FillPolygon($br, $pts); $br.Dispose()
      }
      if ($it.stroke) {
        $pen = New-Object System.Drawing.Pen((ToColor $it.stroke), [float]$it.sw)
        $g.DrawPolygon($pen, $pts); $pen.Dispose()
      }
    }
    'circle' {
      $cx=[float]$it.cx; $cy=[float]$it.cy; $r=[float]$it.r
      if ($it.fill) {
        $br = New-Object System.Drawing.SolidBrush((ToColor $it.fill))
        $g.FillEllipse($br, $cx-$r, $cy-$r, 2*$r, 2*$r); $br.Dispose()
      }
      $pen = New-Object System.Drawing.Pen((ToColor $it.stroke), [float]$it.sw)
      $g.DrawEllipse($pen, $cx-$r, $cy-$r, 2*$r, 2*$r); $pen.Dispose()
    }
    'path' {
      $col = ToColor $it.stroke
      $pen = New-Object System.Drawing.Pen($col, [float]$it.sw)
      $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
      $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
      if ($it.dash) { $pen.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash }
      $pts = $it.pts
      $last = $pts.Count - 1
      # ถ้ามีหัวลูกศร ให้หยุดเส้นก่อนปลายเพื่อไม่ให้ทับหัว
      $endIdx = $last
      if ($it.arrow) { $endIdx = $last - 1 }
      if ($endIdx -ge 1) {
        for ($i=0; $i -lt $endIdx; $i++) {
          $g.DrawLine($pen, [float]$pts[$i][0], [float]$pts[$i][1], [float]$pts[$i+1][0], [float]$pts[$i+1][1])
        }
      }
      if ($it.arrow -and $last -ge 1) {
        $tip = $pts[$last]; $prev = $pts[$last-1]
        $dx = $tip[0]-$prev[0]; $dy = $tip[1]-$prev[1]
        $len = [Math]::Sqrt($dx*$dx+$dy*$dy)
        if ($len -gt 0.1) {
          $ux = $dx/$len; $uy = $dy/$len
          $sz = 13.0; $hw = 5.2
          $bx = $tip[0]-$ux*$sz; $by = $tip[1]-$uy*$sz
          $p1 = New-Object System.Drawing.PointF($tip[0], $tip[1])
          $p2 = New-Object System.Drawing.PointF(($bx - $uy*$hw), ($by + $ux*$hw))
          $p3 = New-Object System.Drawing.PointF(($bx + $uy*$hw), ($by - $ux*$hw))
          $tri = @($p1,$p2,$p3)
          $br = New-Object System.Drawing.SolidBrush($col)
          $g.FillPolygon($br, $tri); $br.Dispose()
          # เส้นต่อถึงโคนหัว
          if ($it.dash) {
            $pen2 = New-Object System.Drawing.Pen($col, [float]$it.sw)
            $pen2.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash
            $g.DrawLine($pen2, [float]$prev[0], [float]$prev[1], [float]$bx, [float]$by)
            $pen2.Dispose()
          }
        }
      }
      $pen.Dispose()
    }
    'text' {
      $f = GetFont ([double]$it.size) ([bool]$it.bold) ([bool]$it.italic)
      $col = ToColor $it.fill
      if (-not $col) { $col = [System.Drawing.Color]::Black }
      $br = New-Object System.Drawing.SolidBrush($col)
      $fmt2 = New-Object System.Drawing.StringFormat
      $fmt2.LineAlignment = [System.Drawing.StringAlignment]::Center
      $x = [float]$it.x
      $cyv = [float]$it.cy
      $hh = [float]$it.size * 2.4
      if ($it.anchor -eq 'middle') {
        $fmt2.Alignment = [System.Drawing.StringAlignment]::Center
        $rect = New-Object System.Drawing.RectangleF(($x-1200), ($cyv-$hh/2), 2400, $hh)
      } elseif ($it.anchor -eq 'end') {
        $fmt2.Alignment = [System.Drawing.StringAlignment]::Far
        $rect = New-Object System.Drawing.RectangleF(($x-2400), ($cyv-$hh/2), 2400, $hh)
      } else {
        $fmt2.Alignment = [System.Drawing.StringAlignment]::Near
        $rect = New-Object System.Drawing.RectangleF($x, ($cyv-$hh/2), 2400, $hh)
      }
      $g.DrawString([string]$it.text, $f, $br, $rect, $fmt2)
      $fmt2.Dispose(); $br.Dispose()
    }
  }
}

$bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Output "saved $Out"
