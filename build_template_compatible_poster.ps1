Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = "Stop"

$W = 3500
$H = 5000
$Out = Join-Path (Get-Location) "Zaman_Sayar_Sablon_Uyumlu_Gorsel_Poster.png"

function C($hex) {
    $hex = $hex.TrimStart("#")
    return [System.Drawing.Color]::FromArgb(
        [Convert]::ToInt32($hex.Substring(0,2),16),
        [Convert]::ToInt32($hex.Substring(2,2),16),
        [Convert]::ToInt32($hex.Substring(4,2),16)
    )
}
function Brush($hex) { return New-Object System.Drawing.SolidBrush (C $hex) }
function PenC($hex, $w) { return New-Object System.Drawing.Pen (C $hex), $w }
function FontP($name, $size, $style = [System.Drawing.FontStyle]::Regular) {
    return New-Object System.Drawing.Font($name, $size, $style, [System.Drawing.GraphicsUnit]::Pixel)
}
function RoundedPath($x, $y, $w, $h, $r) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $path.AddArc($x, $y, $d, $d, 180, 90)
    $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}
function FillRound($g, $x, $y, $w, $h, $r, $fillHex, $strokeHex = $null, $strokeW = 2) {
    if ($r -le 0) {
        $b = Brush $fillHex
        $g.FillRectangle($b, $x, $y, $w, $h)
        $b.Dispose()
        if ($strokeHex) {
            $pen = PenC $strokeHex $strokeW
            $g.DrawRectangle($pen, $x, $y, $w, $h)
            $pen.Dispose()
        }
        return
    }
    $p = RoundedPath $x $y $w $h $r
    $b = Brush $fillHex
    $g.FillPath($b, $p)
    $b.Dispose()
    if ($strokeHex) {
        $pen = PenC $strokeHex $strokeW
        $g.DrawPath($pen, $p)
        $pen.Dispose()
    }
    $p.Dispose()
}
function DrawText($g, $text, $x, $y, $w, $h, $font, $hex, $align = "Near", $valign = "Near") {
    $brush = Brush $hex
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::$align
    $sf.LineAlignment = [System.Drawing.StringAlignment]::$valign
    $sf.Trimming = [System.Drawing.StringTrimming]::EllipsisWord
    $rect = New-Object System.Drawing.RectangleF($x, $y, $w, $h)
    $g.DrawString($text, $font, $brush, $rect, $sf)
    $brush.Dispose(); $sf.Dispose()
}
function DrawImageCover($g, $path, $x, $y, $w, $h) {
    if (!(Test-Path $path)) { return }
    $img = [System.Drawing.Image]::FromFile((Resolve-Path $path))
    $srcAspect = $img.Width / $img.Height
    $dstAspect = $w / $h
    if ($srcAspect -gt $dstAspect) {
        $srcH = $img.Height; $srcW = [int]($srcH * $dstAspect)
        $srcX = [int](($img.Width - $srcW) / 2); $srcY = 0
    } else {
        $srcW = $img.Width; $srcH = [int]($srcW / $dstAspect)
        $srcX = 0; $srcY = [int](($img.Height - $srcH) / 2)
    }
    $src = New-Object System.Drawing.Rectangle($srcX, $srcY, $srcW, $srcH)
    $dst = New-Object System.Drawing.Rectangle($x, $y, $w, $h)
    $g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
    $img.Dispose()
}
function DrawImageContain($g, $path, $x, $y, $w, $h) {
    if (!(Test-Path $path)) { return }
    $img = [System.Drawing.Image]::FromFile((Resolve-Path $path))
    $scale = [Math]::Min($w / $img.Width, $h / $img.Height)
    $dw = [int]($img.Width * $scale); $dh = [int]($img.Height * $scale)
    $dx = [int]($x + ($w - $dw) / 2); $dy = [int]($y + ($h - $dh) / 2)
    $g.DrawImage($img, $dx, $dy, $dw, $dh)
    $img.Dispose()
}
function DrawCirclePhoto($g, $path, $x, $y, $d, $borderHex) {
    if (!(Test-Path $path)) { return }
    $clip = New-Object System.Drawing.Drawing2D.GraphicsPath
    $clip.AddEllipse($x, $y, $d, $d)
    $old = $g.Clip
    $g.SetClip($clip)
    DrawImageCover $g $path $x $y $d $d
    $g.Clip = $old
    $pen = PenC $borderHex 7
    $g.DrawEllipse($pen, $x, $y, $d, $d)
    $pen.Dispose(); $clip.Dispose()
}
function DrawArrow($g, $x1, $y1, $x2, $y2, $hex, $width = 5) {
    $pen = PenC $hex $width
    $cap = New-Object System.Drawing.Drawing2D.AdjustableArrowCap(7, 9)
    $pen.CustomEndCap = $cap
    $g.DrawLine($pen, $x1, $y1, $x2, $y2)
    $cap.Dispose(); $pen.Dispose()
}
function DrawBlock($g, $text, $x, $y, $w, $h, $fill, $stroke, $fontSize = 28) {
    FillRound $g $x $y $w $h 26 $fill $stroke 3
    $font = FontP "Arial" $fontSize ([System.Drawing.FontStyle]::Bold)
    DrawText $g $text ($x+12) ($y+7) ($w-24) ($h-14) $font "#11233A" "Center" "Center"
    $font.Dispose()
}
function DrawThumb($g, $imgPath, $label, $x, $y, $w, $h) {
    FillRound $g $x $y $w $h 18 "#FFFFFF" "#B7CADB" 2
    DrawImageCover $g $imgPath ($x+8) ($y+8) ($w-16) ($h-44)
    $font = FontP "Arial" 18 ([System.Drawing.FontStyle]::Bold)
    DrawText $g $label ($x+8) ($y+$h-36) ($w-16) 28 $font "#0D3458" "Center" "Center"
    $font.Dispose()
}
function DrawChip($g, $text, $x, $y, $w, $fill, $textHex = "#0B1B2E") {
    FillRound $g $x $y $w 54 24 $fill "#FFFFFF" 2
    $font = FontP "Arial" 21 ([System.Drawing.FontStyle]::Bold)
    DrawText $g $text ($x+8) ($y+5) ($w-16) 42 $font $textHex "Center" "Center"
    $font.Dispose()
}
function DrawLogoBadge($g, $abbr, $name, $x, $y, $w, $h, $fill, $txt = "#FFFFFF") {
    FillRound $g $x $y $w $h 18 "#FFFFFF" "#C3D2E1" 2
    FillRound $g ($x+12) ($y+13) 54 54 14 $fill $fill 1
    $abbrFont = FontP "Arial" 23 ([System.Drawing.FontStyle]::Bold)
    $nameFont = FontP "Arial" 18 ([System.Drawing.FontStyle]::Bold)
    DrawText $g $abbr ($x+12) ($y+14) 54 52 $abbrFont $txt "Center" "Center"
    DrawText $g $name ($x+76) ($y+13) ($w-88) 54 $nameFont "#13263B" "Near" "Center"
    $abbrFont.Dispose(); $nameFont.Dispose()
}
function DrawLogoCard($g, $logoPath, $name, $x, $y, $w, $h, $fallback, $fill) {
    FillRound $g $x $y $w $h 18 "#FFFFFF" "#C3D2E1" 2
    $logoSize = [Math]::Min(92, [Math]::Max(58, $h - 34))
    $logoX = $x + 24
    $logoY = $y + [Math]::Round(($h - $logoSize) / 2)
    if (Test-Path $logoPath) {
        DrawImageContain $g $logoPath $logoX $logoY $logoSize $logoSize
    } else {
        FillRound $g $logoX $logoY $logoSize $logoSize 16 $fill $fill 1
        $abbrFont = FontP "Arial" 24 ([System.Drawing.FontStyle]::Bold)
        DrawText $g $fallback $logoX $logoY $logoSize $logoSize $abbrFont "#FFFFFF" "Center" "Center"
        $abbrFont.Dispose()
    }
    $nameFont = FontP "Arial" 23 ([System.Drawing.FontStyle]::Bold)
    DrawText $g $name ($x+130) ($y+18) ($w-150) ($h-36) $nameFont "#13263B" "Near" "Center"
    $nameFont.Dispose()
}

$bmp = New-Object System.Drawing.Bitmap($W, $H)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit

$rect = New-Object System.Drawing.Rectangle(0,0,$W,$H)
$grad = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, (C "#7B5CFF"), (C "#35D3C8"), 25)
$g.FillRectangle($grad, $rect); $grad.Dispose()
$soft = Brush "#EAF7FA"; $g.FillRectangle($soft, 70, 70, 3360, 4860); $soft.Dispose()

$fontTop = FontP "Arial" 37 ([System.Drawing.FontStyle]::Bold)
$fontTitle = FontP "Arial" 38 ([System.Drawing.FontStyle]::Bold)
$fontBand = FontP "Arial" 58 ([System.Drawing.FontStyle]::Bold)
$fontSmall = FontP "Arial" 20 ([System.Drawing.FontStyle]::Regular)
$fontMid = FontP "Arial" 27 ([System.Drawing.FontStyle]::Regular)
$fontMidB = FontP "Arial" 28 ([System.Drawing.FontStyle]::Bold)
$fontHead = FontP "Arial" 35 ([System.Drawing.FontStyle]::Bold)

# Template-like top university area
$logoPath = ".\Ostim_Teknik_Üniversitesi_Mühendislik_Fakülte_Bitirme_Proje_Şablonu\Figures\Logo\ostim_logo.png"
FillRound $g 115 95 260 245 0 "#FFFFFF" "#E4E7EF" 2
DrawImageContain $g $logoPath 135 115 220 205
DrawText $g "OSTİM TEKNİK ÜNİVERSİTESİ`nMÜHENDİSLİK FAKÜLTESİ`nYAZILIM MÜHENDİSLİĞİ BÖLÜMÜ" 520 90 2500 170 $fontTop "#10223A" "Center" "Center"
FillRound $g 115 360 3270 80 0 "#8A1538" "#8A1538" 1
DrawText $g "Zaman Sayar: Bütünleşik Takvim, Görev, Not, RACI ve OCR Destekli Planlama Sistemi" 145 372 3210 58 $fontTitle "#FFFFFF" "Center" "Center"

# Author/advisor area in same upper zone logic as examples
FillRound $g 115 465 3270 260 0 "#D8F2F6" "#8A1538" 2
DrawCirclePhoto $g ".\SamedAlpArslanFoto.jpeg" 580 490 140 "#1A9BD7"
DrawCirclePhoto $g ".\Dr. Öğr. Üyesi Ramin Abbaszadi .jpg" 2745 490 140 "#F5D76E"
DrawText $g "Hazırlayan" 330 505 260 30 $fontSmall "#10223A" "Center" "Center"
DrawText $g "Samed Alp Arslan" 320 540 260 38 $fontMidB "#10223A" "Center" "Center"
DrawText $g "220205012" 320 582 260 30 $fontSmall "#8A1538" "Center" "Center"
DrawText $g "Danışman" 2885 505 260 30 $fontSmall "#10223A" "Center" "Center"
DrawText $g "Dr. Öğr. Üyesi" 2875 540 280 30 $fontSmall "#10223A" "Center" "Center"
DrawText $g "Ramin Abbaszadi" 2875 575 280 38 $fontMidB "#10223A" "Center" "Center"
DrawText $g "Bu poster, Zaman Sayar uygulamasının mimari yapısını, temel modüllerini ve ekran çıktılarının proje akışı içindeki rolünü görsel olarak özetlemektedir." 1010 505 1480 115 $fontMid "#10223A" "Center" "Center"

# Main columns following original section feeling
FillRound $g 115 775 1010 920 0 "#FFFFFF" "#8A1538" 3
DrawText $g "PROJE AMACI" 150 805 450 45 $fontHead "#8A1538"
DrawText $g "Dağınık dijital araç kullanımını azaltan; takvim, görev, not, RACI, OCR ve analiz bileşenlerini tek çalışma alanında birleştiren web tabanlı bir planlama sistemi geliştirmek." 150 875 920 160 $fontMid "#10223A"
DrawText $g "TEMEL KATKILAR" 150 1075 500 45 $fontHead "#8A1538"
DrawChip $g "Tek panel" 150 1150 210 "#D9F3FF"
DrawChip $g "Görev + Takvim" 390 1150 300 "#FFF2CC"
DrawChip $g "RACI" 720 1150 150 "#FBE7EF"
DrawChip $g "OCR" 150 1230 150 "#E7F7E7"
DrawChip $g "ZamanChat" 330 1230 260 "#E8F8F5"
DrawChip $g "İstatistik" 620 1230 230 "#E9E5FF"
DrawText $g "Çalışma mantığı: planla → ata → takip et → otomatikleştir → yorumla." 150 1340 900 90 $fontMidB "#0D3458"
DrawText $g "Hedef kullanıcı: bireysel çalışma süreçlerini ve küçük ekip görev akışlarını tek sistemden yönetmek isteyen kullanıcılar." 150 1450 900 105 $fontMid "#10223A"

FillRound $g 1185 775 1135 1505 0 "#FFFFFF" "#8A1538" 3
DrawText $g "YAZILIM MİMARİSİ" 1225 805 620 50 $fontHead "#8A1538"
DrawBlock $g "KULLANICI" 1350 900 790 84 "#E6F6FF" "#35A7FF" 28
DrawArrow $g 1745 987 1745 1048 "#0D3458" 6
DrawBlock $g "WEB ARAYÜZÜ`nRazor + JavaScript + Bootstrap" 1350 1048 790 126 "#EAF7EF" "#24A148" 25
DrawArrow $g 1745 1177 1745 1240 "#0D3458" 6
DrawBlock $g "ASP.NET CORE MVC`nController + Servisler" 1350 1240 790 126 "#FFF2CC" "#F4B400" 25
DrawArrow $g 1745 1369 1745 1432 "#0D3458" 6
DrawBlock $g "VERİ KATMANI`nEF Core + SQL Server" 1350 1432 790 126 "#FBE7EF" "#8A1538" 25
DrawBlock $g "Python OCR`nTesseract + EasyOCR" 1245 1710 320 112 "#EEF2FF" "#6B5DD3" 22
DrawBlock $g "Node.js`nSocket.IO" 1630 1710 270 112 "#E8F8F5" "#00A6A6" 22
DrawBlock $g "Chart.js`nAnaliz" 1965 1710 260 112 "#FFF5E1" "#F2994A" 22
DrawArrow $g 1405 1710 1595 1366 "#6B5DD3" 5
DrawArrow $g 1765 1710 1765 1366 "#00A6A6" 5
DrawArrow $g 2090 1710 1905 1366 "#F2994A" 5
DrawText $g "Çekirdek veri: görev, takvim, not, RACI, dinamik tablo ve OCR kayıtları" 1260 1915 1000 70 $fontMid "#10223A" "Center" "Center"
DrawText $g "Tasarım ilkesi: modüler yapı + izlenebilir veri akışı + kontrollü yardımcı servisler" 1260 2025 1000 90 $fontMidB "#0D3458" "Center" "Center"

FillRound $g 2380 775 1005 1505 0 "#FFFFFF" "#8A1538" 3
DrawText $g "UYGULAMA EKRANLARI" 2415 805 650 50 $fontHead "#8A1538"
$thumbs = @(
    @("ANASAYFA1.png","Ana Sayfa"),
    @("GOREVLISTESI1.png","Görev Listesi"),
    @("YeniGörevOluştur.png","Yeni Görev"),
    @("GorevGorevler.png","Görev/Görevler"),
    @("Takvim.png","Takvim"),
    @("Takvim1.png","Takvim Görünümü"),
    @("Not.png","Not"),
    @("OCRAnaekran.png","OCR"),
    @("RACI.png","RACI"),
    @("DinamikTablo.png","Dinamik Tablo"),
    @("HazirTabloYukle1.png","Hazır Tablo"),
    @("İstatistik.png","İstatistik"),
    @("Chatbot.png","ZamanChat"),
    @("Takvim2.png","Takvim Detay")
)
$tw = 210; $th = 146
$startX = 2420; $startY = 880
for ($i=0; $i -lt $thumbs.Count; $i++) {
    $col = $i % 2
    $row = [Math]::Floor($i / 2)
    DrawThumb $g (".\" + $thumbs[$i][0]) $thumbs[$i][1] ($startX + $col*455) ($startY + $row*182) 425 160
}

FillRound $g 115 1760 1010 920 0 "#FFFFFF" "#8A1538" 3
DrawText $g "SİSTEM AKIŞI" 150 1790 500 45 $fontHead "#8A1538"
$flow = @(
    @("1","Planlama","Takvim ve tarih seçimi"),
    @("2","Görev oluşturma","Atama, durum ve öncelik"),
    @("3","Bağlam ekleme","Not, yorum ve RACI"),
    @("4","Veri işleme","OCR ve hazır tablo"),
    @("5","Yorumlama","İstatistik ve sohbet")
)
for ($i=0; $i -lt $flow.Count; $i++) {
    $y = 1880 + $i*135
    FillRound $g 160 $y 70 70 35 "#0D3458" "#35D3C8" 3
    $numFont = FontP "Arial" 24 ([System.Drawing.FontStyle]::Bold)
    DrawText $g $flow[$i][0] 160 $y 70 70 $numFont "#FFFFFF" "Center" "Center"
    $numFont.Dispose()
    DrawText $g $flow[$i][1] 260 ($y-4) 650 36 $fontMidB "#10223A"
    DrawText $g $flow[$i][2] 260 ($y+37) 720 34 $fontMid "#536172"
    if ($i -lt 4) { DrawArrow $g 195 ($y+73) 195 ($y+112) "#35D3C8" 4 }
}

FillRound $g 1185 2335 2200 720 0 "#FFFFFF" "#8A1538" 3
DrawText $g "KULLANILAN TEKNOLOJİLER" 1225 2370 850 50 $fontHead "#8A1538"
$lx = 1225; $ly = 2450; $lw = 495; $lh = 122; $gx = 525; $gy = 148
DrawLogoCard $g ".\TechnologyLogos\dotnet.png" "ASP.NET Core MVC" $lx $ly $lw $lh ".NET" "#67217A"
DrawLogoCard $g ".\TechnologyLogos\entity-framework.png" "Entity Framework" ($lx+$gx) $ly $lw $lh "EF" "#2E7D32"
DrawLogoCard $g ".\TechnologyLogos\sql-server.png" "SQL Server" ($lx+2*$gx) $ly $lw $lh "SQL" "#D83B01"
DrawLogoCard $g ".\TechnologyLogos\python.png" "Python OCR" ($lx+3*$gx) $ly $lw $lh "Py" "#2B5B84"
DrawLogoCard $g ".\TechnologyLogos\ocr.png" "Tesseract / EasyOCR" $lx ($ly+$gy) $lw $lh "OCR" "#6B5DD3"
DrawLogoCard $g ".\TechnologyLogos\nodejs.png" "Node.js" ($lx+$gx) ($ly+$gy) $lw $lh "N" "#3C873A"
DrawLogoCard $g ".\TechnologyLogos\socketio.png" "Socket.IO" ($lx+2*$gx) ($ly+$gy) $lw $lh "IO" "#111111"
DrawLogoCard $g ".\TechnologyLogos\javascript.png" "Razor + JavaScript" ($lx+3*$gx) ($ly+$gy) $lw $lh "JS" "#F7DF1E"
DrawLogoCard $g ".\TechnologyLogos\chartjs.png" "Chart.js" $lx ($ly+2*$gy) $lw $lh "C" "#FF6384"
DrawLogoCard $g ".\TechnologyLogos\epplus.png" "EPPlus" ($lx+$gx) ($ly+2*$gy) $lw $lh "XLS" "#1D6F42"
DrawLogoCard $g ".\TechnologyLogos\mediarecorder.png" "MediaRecorder" ($lx+2*$gx) ($ly+2*$gy) $lw $lh "MIC" "#C62828"
DrawLogoCard $g ".\TechnologyLogos\localstorage.png" "LocalStorage" ($lx+3*$gx) ($ly+2*$gy) $lw $lh "DB" "#0078D4"

FillRound $g 115 2745 1010 775 0 "#FFFFFF" "#8A1538" 3
DrawText $g "SONUÇ" 150 2780 400 45 $fontHead "#8A1538"
DrawText $g "• Zaman, görev ve bilgi yönetimi tek uygulama mantığında birleştirildi." 150 2860 920 65 $fontMidB "#10223A"
DrawText $g "• RACI ile görev sahipliği ve ekip içi görünürlük artırıldı." 150 2945 920 65 $fontMidB "#10223A"
DrawText $g "• OCR, hazır tablo, istatistik ve ZamanChat bileşenleri yardımcı servisler olarak tasarlandı." 150 3030 920 90 $fontMidB "#10223A"
DrawText $g "Gelecek çalışma: kimlik doğrulama, yetkilendirme, otomatik test, ön yüz olgunlaştırması ve gelişmiş doğal dil işleme." 150 3160 920 120 $fontMid "#10223A"
DrawText $g "Proje çıktısı: geliştirilebilir, savunulabilir ve uygulamaya dönük bütünleşik web tabanlı planlama sistemi." 150 3320 920 100 $fontMidB "#0D3458"

FillRound $g 1185 3125 2200 395 0 "#0B1B2E" "#0B1B2E" 1
DrawText $g "KAYNAKLAR VE İLETİŞİM" 1225 3165 900 44 $fontHead "#FFFFFF"
$refFont = FontP "Arial" 27 ([System.Drawing.FontStyle]::Regular)
DrawText $g "[1] Bellotti vd., Task Management, 2004.  [2] Payne, Calendar Use, 1993; Tungare ve Pérez-Quiñones, 2009.  [3] Jones, Personal Information Management, 2007.`n[4] AASHTO, RACI Responsibility Assignment.  [5] Smith, Tesseract OCR, 2007; EasyOCR, Microsoft, Socket.IO ve Chart.js dokümantasyonları.`nİletişim: Samed Alp Arslan | 220205012 | 220205012@ostimteknik.edu.tr" 1225 3230 2100 245 $refFont "#DDEBFF"

# Bottom footer strip similar to template boundary
FillRound $g 115 3600 3270 80 0 "#8A1538" "#8A1538" 1
DrawText $g "MODÜL HARİTASI VE GÖRSEL ÖZET" 145 3612 3210 55 $fontTitle "#FFFFFF" "Center" "Center"

FillRound $g 115 3735 3270 840 0 "#FFFFFF" "#8A1538" 3
DrawText $g "MODÜLLER ARASI BÜTÜNLÜK" 150 3775 850 48 $fontHead "#8A1538"
$centerX = 1510; $centerY = 4018; $centerW = 480; $centerH = 130
$moduleW = 320; $moduleH = 82
$leftX = 350; $rightX = 2680
$moduleYs = @(3868, 3983, 4098, 4213, 4328)
$leftMods = @(
    @("Takvim", "#FFF2CC", "#F4B400"),
    @("Görev`nAtama", "#EAF7EF", "#24A148"),
    @("Görev/`nGörevler", "#EAF7EF", "#24A148"),
    @("Not", "#E8F8F5", "#00A6A6"),
    @("Dinamik`nTablo", "#E9E5FF", "#6B5DD3")
)
$rightMods = @(
    @("RACI", "#FBE7EF", "#8A1538"),
    @("OCR", "#EEF2FF", "#6B5DD3"),
    @("Hazır Tablo`nYükle", "#FFF2CC", "#F4B400"),
    @("İstatistik", "#FFF5E1", "#F2994A"),
    @("ZamanChat", "#E8F8F5", "#00A6A6")
)
$ports = @(4035, 4060, 4085, 4110, 4135)
for ($i=0; $i -lt $moduleYs.Count; $i++) {
    $targetY = $moduleYs[$i] + [Math]::Round($moduleH / 2)
    DrawArrow $g ($centerX-16) $ports[$i] ($leftX+$moduleW+16) $targetY "#111827" 4
    DrawArrow $g ($centerX+$centerW+16) $ports[$i] ($rightX-16) $targetY "#111827" 4
}
DrawBlock $g "ZAMAN SAYAR`nANA PANEL" $centerX $centerY $centerW $centerH "#E6F6FF" "#35A7FF" 24
for ($i=0; $i -lt $leftMods.Count; $i++) {
    DrawBlock $g $leftMods[$i][0] $leftX $moduleYs[$i] $moduleW $moduleH $leftMods[$i][1] $leftMods[$i][2] 23
    DrawBlock $g $rightMods[$i][0] $rightX $moduleYs[$i] $moduleW $moduleH $rightMods[$i][1] $rightMods[$i][2] 23
}
DrawText $g "Takvim, görev atama ve görev/görevler ekranları ana çalışma akışını oluşturur; not ve RACI bağlamı korur. OCR, hazır tablo yükleme ve dinamik tablo veri girişini düzenler; istatistik ve ZamanChat kayıtlı bilginin yorumlanmasını destekler." 150 4440 3120 95 $fontMid "#10223A" "Center" "Center"

FillRound $g 115 4645 3270 95 0 "#0B1B2E" "#0B1B2E" 1
DrawText $g "Zaman Sayar Bitirme Projesi | OSTİM Teknik Üniversitesi | Yazılım Mühendisliği Bölümü | 2026" 145 4662 3210 60 $fontSmall "#FFFFFF" "Center" "Center"

$bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
$fontTop.Dispose(); $fontTitle.Dispose(); $fontBand.Dispose(); $fontSmall.Dispose(); $fontMid.Dispose(); $fontMidB.Dispose(); $fontHead.Dispose(); $refFont.Dispose()
Get-Item $Out | Format-List FullName,Length,LastWriteTime
