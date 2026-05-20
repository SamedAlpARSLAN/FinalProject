Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = "Stop"

$W = 3500
$H = 5000
$Out = Join-Path (Get-Location) "Zaman_Sayar_Gorsel_Akademik_Poster.png"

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
    $brush.Dispose()
    $sf.Dispose()
}

function DrawImageCover($g, $path, $x, $y, $w, $h) {
    if (!(Test-Path $path)) { return }
    $img = [System.Drawing.Image]::FromFile((Resolve-Path $path))
    $srcAspect = $img.Width / $img.Height
    $dstAspect = $w / $h
    if ($srcAspect -gt $dstAspect) {
        $srcH = $img.Height
        $srcW = [int]($srcH * $dstAspect)
        $srcX = [int](($img.Width - $srcW) / 2)
        $srcY = 0
    } else {
        $srcW = $img.Width
        $srcH = [int]($srcW / $dstAspect)
        $srcX = 0
        $srcY = [int](($img.Height - $srcH) / 2)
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
    $dw = [int]($img.Width * $scale)
    $dh = [int]($img.Height * $scale)
    $dx = [int]($x + ($w - $dw) / 2)
    $dy = [int]($y + ($h - $dh) / 2)
    $g.DrawImage($img, $dx, $dy, $dw, $dh)
    $img.Dispose()
}

function DrawCirclePhoto($g, $path, $x, $y, $d, $borderHex) {
    if (!(Test-Path $path)) { return }
    $clip = New-Object System.Drawing.Drawing2D.GraphicsPath
    $clip.AddEllipse($x, $y, $d, $d)
    $oldClip = $g.Clip
    $g.SetClip($clip)
    DrawImageCover $g $path $x $y $d $d
    $g.Clip = $oldClip
    $pen = PenC $borderHex 8
    $g.DrawEllipse($pen, $x, $y, $d, $d)
    $pen.Dispose()
    $clip.Dispose()
}

function DrawArrow($g, $x1, $y1, $x2, $y2, $hex, $width = 6) {
    $pen = PenC $hex $width
    $cap = New-Object System.Drawing.Drawing2D.AdjustableArrowCap(8, 10)
    $pen.CustomEndCap = $cap
    $g.DrawLine($pen, $x1, $y1, $x2, $y2)
    $cap.Dispose()
    $pen.Dispose()
}

function DrawBox($g, $text, $x, $y, $w, $h, $fill, $stroke, $fontSize = 33) {
    FillRound $g $x $y $w $h 34 $fill $stroke 4
    $f = FontP "Arial" $fontSize ([System.Drawing.FontStyle]::Bold)
    DrawText $g $text ($x + 20) ($y + 10) ($w - 40) ($h - 20) $f "#10223A" "Center" "Center"
    $f.Dispose()
}

function DrawThumb($g, $imgPath, $label, $x, $y, $w, $h) {
    FillRound $g $x $y $w $h 28 "#FFFFFF" "#C5D3E2" 3
    DrawImageCover $g $imgPath ($x + 14) ($y + 14) ($w - 28) ($h - 74)
    $font = FontP "Arial" 28 ([System.Drawing.FontStyle]::Bold)
    DrawText $g $label ($x + 16) ($y + $h - 54) ($w - 32) 44 $font "#0D3B66" "Center" "Center"
    $font.Dispose()
}

function DrawChip($g, $text, $x, $y, $w, $fill, $textHex = "#0B1B2E") {
    FillRound $g $x $y $w 70 35 $fill "#FFFFFF" 2
    $font = FontP "Arial" 28 ([System.Drawing.FontStyle]::Bold)
    DrawText $g $text ($x + 12) ($y + 8) ($w - 24) 54 $font $textHex "Center" "Center"
    $font.Dispose()
}

$bmp = New-Object System.Drawing.Bitmap($W, $H)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit

$bgRect = New-Object System.Drawing.Rectangle(0, 0, $W, $H)
$bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush($bgRect, (C "#EEF7FB"), (C "#DDF5F0"), 35)
$g.FillRectangle($bg, $bgRect)
$bg.Dispose()

# Header
FillRound $g 95 80 3310 520 46 "#0B1B2E" "#1F6F8B" 5
DrawImageContain $g ".\Ostim_Teknik_Üniversitesi_Mühendislik_Fakülte_Bitirme_Proje_Şablonu\Figures\Logo\ostim_logo.png" 135 120 230 230
$fontUni = FontP "Arial" 37 ([System.Drawing.FontStyle]::Bold)
$fontTitle = FontP "Arial" 64 ([System.Drawing.FontStyle]::Bold)
$fontSub = FontP "Arial" 34 ([System.Drawing.FontStyle]::Regular)
DrawText $g "OSTİM TEKNİK ÜNİVERSİTESİ | MÜHENDİSLİK FAKÜLTESİ | YAZILIM MÜHENDİSLİĞİ" 390 115 1900 70 $fontUni "#DDEBFF"
DrawText $g "ZAMAN SAYAR" 390 205 1850 82 $fontTitle "#FFFFFF"
DrawText $g "Bütünleşik takvim, görev, not, RACI ve OCR destekli operasyon yönetimi uygulaması" 390 298 1950 95 $fontSub "#BFE9FF"
DrawText $g "Bitirme Projesi | 2026" 390 410 900 55 $fontSub "#F5D76E"

DrawCirclePhoto $g ".\SamedAlpArslanFoto.jpeg" 2390 128 178 "#35C2FF"
DrawCirclePhoto $g ".\Dr. Öğr. Üyesi Ramin Abbaszadi .jpg" 2865 128 178 "#F5D76E"
$fontName = FontP "Arial" 28 ([System.Drawing.FontStyle]::Bold)
$fontSmall = FontP "Arial" 24 ([System.Drawing.FontStyle]::Regular)
DrawText $g "Hazırlayan" 2315 330 330 38 $fontSmall "#BFE9FF" "Center" "Center"
DrawText $g "Samed Alp Arslan" 2260 368 450 42 $fontName "#FFFFFF" "Center" "Center"
DrawText $g "220205012" 2310 412 350 40 $fontSmall "#F5D76E" "Center" "Center"
DrawText $g "Danışman" 2805 330 310 38 $fontSmall "#BFE9FF" "Center" "Center"
DrawText $g "Dr. Öğr. Üyesi" 2760 368 400 36 $fontSmall "#FFFFFF" "Center" "Center"
DrawText $g "Ramin Abbaszadi" 2740 407 450 42 $fontName "#F5D76E" "Center" "Center"

# Left summary card
FillRound $g 115 660 930 1170 42 "#FFFFFF" "#B6D3E6" 4
$h1 = FontP "Arial" 44 ([System.Drawing.FontStyle]::Bold)
$body = FontP "Arial" 31 ([System.Drawing.FontStyle]::Regular)
$bodyB = FontP "Arial" 33 ([System.Drawing.FontStyle]::Bold)
DrawText $g "ÖZET" 165 705 830 60 $h1 "#8A1538"
DrawText $g "Tek panelden planlama, atama, takip ve analiz." 165 795 810 82 $bodyB "#0B1B2E"
DrawText $g "Zaman Sayar; takvim, görev, not, RACI, OCR ve sohbet destekli sorgulama bileşenlerini aynı çalışma ortamında birleştirir." 165 900 790 170 $body "#25364A"
DrawText $g "Amaç: dağınık araç kullanımını azaltmak, iş akışını izlenebilir hale getirmek ve görev bilgisini zaman bağlamı ile birlikte yönetmek." 165 1095 790 180 $body "#25364A"
DrawText $g "Öne çıkan katkılar" 165 1315 790 55 $bodyB "#0D3B66"
DrawChip $g "Takvim + Görev" 165 1395 350 "#D9F3FF"
DrawChip $g "RACI" 540 1395 180 "#FBE7EF"
DrawChip $g "OCR" 745 1395 180 "#E7F7E7"
DrawChip $g "ZamanChat" 165 1490 310 "#FFF2CC"
DrawChip $g "Dinamik Tablo" 500 1490 360 "#E9E5FF"
DrawChip $g "İstatistik" 165 1585 270 "#DFF7F2"
DrawChip $g "Sesli Not" 460 1585 260 "#F5E8D8"

# Architecture card
FillRound $g 1090 660 1220 1600 42 "#FFFFFF" "#B6D3E6" 4
DrawText $g "MİMARİ ŞABLON" 1140 705 1120 62 $h1 "#8A1538"
$startX = 1250
$boxW = 900
DrawBox $g "KULLANICI" $startX 805 $boxW 100 "#E6F6FF" "#35A7FF" 34
DrawArrow $g 1700 910 1700 1000 "#0D3B66" 7
DrawBox $g "WEB ARAYÜZÜ`nRazor + JS + Bootstrap" $startX 1000 $boxW 145 "#EAF7EF" "#24A148" 31
DrawArrow $g 1700 1145 1700 1235 "#0D3B66" 7
DrawBox $g "ASP.NET CORE MVC`nController + Servisler" $startX 1235 $boxW 145 "#FFF2CC" "#F4B400" 31
DrawArrow $g 1700 1380 1700 1470 "#0D3B66" 7
DrawBox $g "VERİ KATMANI`nEF Core + SQL Server" $startX 1470 $boxW 145 "#FBE7EF" "#8A1538" 31

DrawBox $g "Python OCR`nTesseract + EasyOCR" 1145 1760 410 135 "#EEF2FF" "#6B5DD3" 28
DrawBox $g "Node.js`nSocket.IO Chat" 1610 1760 410 135 "#E8F8F5" "#00A6A6" 28
DrawBox $g "Chart.js`nAnaliz" 2075 1760 200 135 "#FFF5E1" "#F2994A" 27
DrawArrow $g 1350 1760 1560 1380 "#6B5DD3" 6
DrawArrow $g 1815 1760 1815 1380 "#00A6A6" 6
DrawArrow $g 2175 1760 1980 1380 "#F2994A" 6
DrawText $g "Çekirdek veri: görev, takvim, not, RACI, dinamik tablo ve OCR kayıtları" 1165 1970 1080 110 $body "#25364A" "Center" "Center"
DrawText $g "Tasarım ilkesi: modüler yapı + izlenebilir veri akışı + kontrollü yardımcı servisler" 1165 2090 1080 100 $bodyB "#0D3B66" "Center" "Center"

# Workflow card
FillRound $g 115 1885 930 940 42 "#FFFFFF" "#B6D3E6" 4
DrawText $g "ÇALIŞMA AKIŞI" 165 1930 820 60 $h1 "#8A1538"
$flowY = 2035
$flowFont = FontP "Arial" 29 ([System.Drawing.FontStyle]::Bold)
$steps = @(
    @("1", "Planla", "Takvim ve tarih"),
    @("2", "Ata", "Görev ve rol"),
    @("3", "Takip et", "Durum ve not"),
    @("4", "Otomatikleştir", "OCR ve sohbet"),
    @("5", "Yorumla", "Grafik ve çıktı")
)
for ($i=0; $i -lt $steps.Count; $i++) {
    $x = 170
    $y = $flowY + ($i * 145)
    FillRound $g $x $y 86 86 43 "#0D3B66" "#35C2FF" 3
    DrawText $g $steps[$i][0] $x $y 86 86 $flowFont "#FFFFFF" "Center" "Center"
    DrawText $g $steps[$i][1] 285 ($y - 5) 600 45 $bodyB "#0B1B2E"
    DrawText $g $steps[$i][2] 285 ($y + 43) 600 45 $body "#536172"
    if ($i -lt $steps.Count - 1) { DrawArrow $g 213 ($y + 92) 213 ($y + 135) "#35C2FF" 5 }
}

# Screenshots
FillRound $g 2350 660 1035 2865 42 "#FFFFFF" "#B6D3E6" 4
DrawText $g "UYGULAMA EKRANLARI" 2400 705 930 62 $h1 "#8A1538"
$thumbW = 455
$thumbH = 305
$sx1 = 2405
$sx2 = 2900
$sy = 805
$gapY = 372
DrawThumb $g ".\ANASAYFA1.png" "Ana Sayfa" $sx1 $sy $thumbW $thumbH
DrawThumb $g ".\GOREVLISTESI1.png" "Görev Listesi" $sx2 $sy $thumbW $thumbH
DrawThumb $g ".\OCRAnaekran.png" "OCR Görev" $sx1 ($sy + $gapY) $thumbW $thumbH
DrawThumb $g ".\RACI.png" "RACI" $sx2 ($sy + $gapY) $thumbW $thumbH
DrawThumb $g ".\DinamikTablo.png" "Dinamik Tablo" $sx1 ($sy + 2*$gapY) $thumbW $thumbH
DrawThumb $g ".\İstatistik.png" "İstatistik" $sx2 ($sy + 2*$gapY) $thumbW $thumbH
DrawThumb $g ".\HazırTabloYukle.png" "Hazır Tablo" $sx1 ($sy + 3*$gapY) $thumbW $thumbH
DrawThumb $g ".\Chatbot.png" "ZamanChat" $sx2 ($sy + 3*$gapY) $thumbW $thumbH
DrawText $g "Ekranlar; planlama, görev atama, sorumluluk paylaşımı, veri aktarımı, istatistik ve yardımcı sorgulama akışını birlikte göstermektedir." 2410 3332 930 120 $body "#25364A" "Center" "Center"

# Technology strip
FillRound $g 115 2885 2195 520 42 "#0B1B2E" "#1F6F8B" 4
DrawText $g "KULLANILAN TEKNOLOJİLER" 165 2935 900 55 $h1 "#FFFFFF"
DrawChip $g "ASP.NET Core MVC" 165 3035 390 "#D9F3FF"
DrawChip $g "Entity Framework Core" 580 3035 470 "#E7F7E7"
DrawChip $g "SQL Server" 1080 3035 260 "#FFF2CC"
DrawChip $g "Python OCR" 1365 3035 285 "#FBE7EF"
DrawChip $g "Tesseract / EasyOCR" 1675 3035 430 "#E9E5FF"
DrawChip $g "Node.js + Socket.IO" 165 3130 430 "#DFF7F2"
DrawChip $g "Chart.js" 620 3130 220 "#FFF2CC"
DrawChip $g "EPPlus" 865 3130 205 "#F5E8D8"
DrawChip $g "MediaRecorder" 1095 3130 335 "#E7F7E7"
DrawChip $g "Razor + JavaScript" 1455 3130 410 "#D9F3FF"

# Results
FillRound $g 115 3470 2195 880 42 "#FFFFFF" "#B6D3E6" 4
DrawText $g "SONUÇ VE KATKI" 165 3520 950 60 $h1 "#8A1538"
DrawText $g "• Zaman, görev ve bilgi yönetimi tek uygulama mantığında birleştirildi." 170 3625 2040 70 $bodyB "#0B1B2E"
DrawText $g "• RACI ve yorum yapısı ile görev sahipliği ve ekip içi görünürlük güçlendirildi." 170 3715 2040 70 $bodyB "#0B1B2E"
DrawText $g "• OCR, hazır tablo yükleme, istatistik ve ZamanChat bileşenleri çekirdek yapıyı destekleyen yardımcı katmanlar olarak tasarlandı." 170 3805 2040 105 $bodyB "#0B1B2E"
DrawText $g "Gelecek çalışma: kimlik doğrulama, rol tabanlı yetkilendirme, otomatik test altyapısı, ön yüz olgunlaştırması ve daha gelişmiş doğal dil işleme desteği." 170 3970 2040 130 $body "#25364A"
DrawText $g "Proje çıktısı: geliştirilebilir, savunulabilir ve uygulamaya dönük değeri olan bütünleşik bir web tabanlı planlama sistemi." 170 4140 2040 100 $bodyB "#0D3B66"

# Sources and contact
FillRound $g 2350 3615 1035 735 42 "#0B1B2E" "#1F6F8B" 4
$h2 = FontP "Arial" 38 ([System.Drawing.FontStyle]::Bold)
DrawText $g "KAYNAKLAR" 2400 3660 450 55 $h2 "#FFFFFF"
$refFont = FontP "Arial" 23 ([System.Drawing.FontStyle]::Regular)
DrawText $g "[1] Bellotti vd., Task Management, 2004.`n[2] Payne, Calendar Use, 1993; Tungare ve Pérez-Quiñones, 2009.`n[3] Jones, Personal Information Management, 2007.`n[4] AASHTO, RACI Responsibility Assignment.`n[5] Smith, Tesseract OCR, 2007; EasyOCR, Microsoft, Socket.IO, Chart.js dokümantasyonları." 2400 3730 920 270 $refFont "#DDEBFF"
DrawText $g "İLETİŞİM" 2400 4030 450 50 $h2 "#F5D76E"
DrawText $g "Samed Alp Arslan | 220205012`n220205012@ostimteknik.edu.tr`nDanışman: Dr. Öğr. Üyesi Ramin Abbaszadi" 2400 4090 920 160 $refFont "#FFFFFF"

# Footer
$footFont = FontP "Arial" 25 ([System.Drawing.FontStyle]::Regular)
DrawText $g "Zaman Sayar Bitirme Projesi | OSTİM Teknik Üniversitesi | Yazılım Mühendisliği Bölümü" 120 4615 3260 70 $footFont "#536172" "Center" "Center"

$bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)

$g.Dispose()
$bmp.Dispose()
$fontUni.Dispose()
$fontTitle.Dispose()
$fontSub.Dispose()
$fontName.Dispose()
$fontSmall.Dispose()
$h1.Dispose()
$h2.Dispose()
$body.Dispose()
$bodyB.Dispose()
$flowFont.Dispose()
$refFont.Dispose()
$footFont.Dispose()

Get-Item $Out | Format-List FullName,Length,LastWriteTime
