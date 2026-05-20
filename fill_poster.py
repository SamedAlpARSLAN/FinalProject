# -*- coding: utf-8 -*-
from io import BytesIO
import os
import zipfile
import xml.etree.ElementTree as ET

INPUT_PREFIX = "Poster"
OUTPUT_FILE = "Zaman_Sayar_Akademik_Poster_Doldurulmus.pptx"
SLIDE_PATH = "ppt/slides/slide1.xml"
SLIDE_RELS_PATH = "ppt/slides/_rels/slide1.xml.rels"
POSTER_IMAGE = "Poster_Gorsel_Arayuz_Kolaji.png"
POSTER_IMAGE_TARGET = "../media/poster_arayuz_kolaji.png"
POSTER_IMAGE_MEDIA_PATH = "ppt/media/poster_arayuz_kolaji.png"

A = "http://schemas.openxmlformats.org/drawingml/2006/main"
P = "http://schemas.openxmlformats.org/presentationml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS = {"a": A, "p": P, "r": R}


def q(ns_uri, tag):
    return "{%s}%s" % (ns_uri, tag)


def register_namespaces(xml_bytes):
    for _, ns_item in ET.iterparse(BytesIO(xml_bytes), events=("start-ns",)):
        prefix, uri = ns_item
        ET.register_namespace(prefix if prefix is not None else "", uri)


def clear_txbody(txbody):
    for child in list(txbody):
        if child.tag == q(A, "p"):
            txbody.remove(child)
    if txbody.find(q(A, "bodyPr")) is None:
        txbody.insert(0, ET.Element(q(A, "bodyPr"), {"wrap": "square"}))
    if txbody.find(q(A, "lstStyle")) is None:
        txbody.insert(1, ET.Element(q(A, "lstStyle")))


def paragraph(text="", size=1850, color="000000", bold=False, italic=False, align="l"):
    p = ET.Element(q(A, "p"))
    ppr = ET.SubElement(
        p,
        q(A, "pPr"),
        {"marL": "0", "marR": "0", "lvl": "0", "indent": "0", "algn": align, "rtl": "0"},
    )
    spc_bef = ET.SubElement(ppr, q(A, "spcBef"))
    ET.SubElement(spc_bef, q(A, "spcPts"), {"val": "0"})
    spc_aft = ET.SubElement(ppr, q(A, "spcAft"))
    ET.SubElement(spc_aft, q(A, "spcPts"), {"val": "260"})
    ET.SubElement(ppr, q(A, "buNone"))

    if text:
        run = ET.SubElement(p, q(A, "r"))
        rpr = ET.SubElement(
            run,
            q(A, "rPr"),
            {
                "lang": "tr-TR",
                "sz": str(size),
                "b": "1" if bold else "0",
                "i": "1" if italic else "0",
                "u": "none",
                "strike": "noStrike",
                "cap": "none",
            },
        )
        fill = ET.SubElement(rpr, q(A, "solidFill"))
        ET.SubElement(fill, q(A, "srgbClr"), {"val": color})
        for font_tag in ["latin", "ea", "cs", "sym"]:
            ET.SubElement(rpr, q(A, font_tag), {"typeface": "Arial"})
        t = ET.SubElement(run, q(A, "t"))
        t.text = text

    end = ET.SubElement(
        p,
        q(A, "endParaRPr"),
        {"sz": str(size), "b": "1" if bold else "0", "i": "1" if italic else "0"},
    )
    fill = ET.SubElement(end, q(A, "solidFill"))
    ET.SubElement(fill, q(A, "srgbClr"), {"val": color})
    for font_tag in ["latin", "ea", "cs", "sym"]:
        ET.SubElement(end, q(A, font_tag), {"typeface": "Arial"})
    return p


def set_shape_text(root, shape_id, lines, default_size=1850, color="000000", align="l"):
    for sp in root.findall(".//p:sp", NS):
        c_nv_pr = sp.find(".//p:cNvPr", NS)
        if c_nv_pr is not None and c_nv_pr.get("id") == str(shape_id):
            txbody = sp.find("p:txBody", NS)
            if txbody is None:
                txbody = ET.SubElement(sp, q(P, "txBody"))
                ET.SubElement(txbody, q(A, "bodyPr"), {"wrap": "square"})
                ET.SubElement(txbody, q(A, "lstStyle"))
            clear_txbody(txbody)
            for item in lines:
                if isinstance(item, dict):
                    txbody.append(
                        paragraph(
                            item.get("text", ""),
                            size=item.get("size", default_size),
                            color=item.get("color", color),
                            bold=item.get("bold", False),
                            italic=item.get("italic", False),
                            align=item.get("align", align),
                        )
                    )
                else:
                    txbody.append(paragraph(item, size=default_size, color=color, align=align))
            return
    raise KeyError(f"Shape id not found: {shape_id}")


def add_poster_image(root, rels_root):
    if not os.path.exists(POSTER_IMAGE):
        return None

    rel_id = "rIdPosterImage"
    rel_ns = "http://schemas.openxmlformats.org/package/2006/relationships"
    for rel in rels_root:
        if rel.get("Id") == rel_id:
            rel.set("Target", POSTER_IMAGE_TARGET)
            break
    else:
        ET.SubElement(
            rels_root,
            "{%s}Relationship" % rel_ns,
            {
                "Id": rel_id,
                "Type": "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image",
                "Target": POSTER_IMAGE_TARGET,
            },
        )

    sp_tree = root.find(".//p:cSld/p:spTree", NS)
    if sp_tree is None:
        raise ValueError("Slide shape tree bulunamadı.")

    pic = ET.Element(q(P, "pic"))
    nv_pic_pr = ET.SubElement(pic, q(P, "nvPicPr"))
    ET.SubElement(nv_pic_pr, q(P, "cNvPr"), {"id": "9001", "name": "Zaman Sayar Arayüz Kolajı"})
    c_nv_pic_pr = ET.SubElement(nv_pic_pr, q(P, "cNvPicPr"))
    ET.SubElement(c_nv_pic_pr, q(A, "picLocks"), {"noChangeAspect": "1"})
    ET.SubElement(nv_pic_pr, q(P, "nvPr"))

    blip_fill = ET.SubElement(pic, q(P, "blipFill"))
    ET.SubElement(blip_fill, q(A, "blip"), {q(R, "embed"): rel_id})
    stretch = ET.SubElement(blip_fill, q(A, "stretch"))
    ET.SubElement(stretch, q(A, "fillRect"))

    sp_pr = ET.SubElement(pic, q(P, "spPr"))
    xfrm = ET.SubElement(sp_pr, q(A, "xfrm"))
    ET.SubElement(xfrm, q(A, "off"), {"x": "12805000", "y": "7780000"})
    ET.SubElement(xfrm, q(A, "ext"), {"cx": "11780000", "cy": "5330000"})
    prst_geom = ET.SubElement(sp_pr, q(A, "prstGeom"), {"prst": "rect"})
    ET.SubElement(prst_geom, q(A, "avLst"))
    line = ET.SubElement(sp_pr, q(A, "ln"), {"w": "38100"})
    fill = ET.SubElement(line, q(A, "solidFill"))
    ET.SubElement(fill, q(A, "srgbClr"), {"val": "FFFFFF"})

    sp_tree.append(pic)
    return rel_id


CONTENT = {
    "title": [
        {"text": "ZAMAN SAYAR", "size": 5600, "color": "FFFFFF", "bold": True, "align": "ctr"},
        {
            "text": "Bütünleşik Takvim, Görev, Not ve Sorumluluk Yönetimi Uygulamasının Tasarımı ve Gerçekleştirilmesi",
            "size": 2850,
            "color": "FFFFFF",
            "bold": True,
            "align": "ctr",
        },
        {
            "text": "Samed Alp Arslan (220205012)  |  Danışman: Dr. Ramin Abbaszadi",
            "size": 2300,
            "color": "FFFFFF",
            "italic": True,
            "align": "ctr",
        },
    ],
    "abstract": [
        "Zaman Sayar, zaman planlaması, görev takibi, not alma ve sorumluluk paylaşımı gereksinimlerini tek bir web uygulaması içinde birleştiren bütünleşik bir bitirme projesidir.",
        "Sistem; takvim, görev-alt görev, ayrıntılı görev atama, sesli not, RACI, dinamik tablo, istatistik, OCR destekli görev çıkarımı ve doğal dil ile salt okunur sorgulama bileşenlerinden oluşmaktadır.",
        "Amaç, dağınık dijital araç kullanımından doğan bağlam kopmasını azaltmak ve kullanıcının zamanı, görevi ve bilgiyi aynı çalışma ortamında yönetebilmesini sağlamaktır.",
        "Bu yönüyle proje, yalnızca bir takvim ekranı değil; planlama, takip, bilgi kaydı ve sorumluluk görünürlüğünü birlikte ele alan geliştirilebilir bir yazılım modelidir.",
    ],
    "intro": [
        "Günlük çalışma süreçlerinde takvim, görev listesi, not uygulaması ve tablo aracı çoğu zaman ayrı ayrı kullanılmaktadır. Bu parçalı yapı; tekrar veri girişine, bilgi kaybına ve sorumluluk belirsizliğine yol açabilmektedir.",
        "Zaman Sayar bu problemi, görevlerin zamanla ilişkilendirildiği ve not, yorum, rol dağılımı ile desteklendiği tek bir uygulama yapısı üzerinden ele almaktadır.",
        "Projede öne çıkan yaklaşım, farklı modülleri aynı problem alanı çevresinde tutarlı ve izlenebilir bir çalışma akışına dönüştürmektir.",
        "Bu nedenle uygulama, bireysel planlama kadar küçük ekiplerde görev paylaşımı ve süreç takibi açısından da anlamlı bir çözüm sunmaktadır.",
    ],
    "literature": [
        "Görev yönetimi araştırmaları, etkili sistemlerin yalnızca liste tutmaması; öncelik, bağlam ve eylem gerektiren durumları görünür kılması gerektiğini göstermektedir [1].",
        "Takvim çalışmaları, zaman planlamasının randevu saklamanın ötesinde iş yükünü görme ve gelecekteki çalışmayı düzenleme amacı taşıdığını ortaya koymaktadır [2].",
        "Kişisel bilgi yönetimi literatürü, bilginin saklanmasının yanında yeniden bulunabilir ve eyleme dönüştürülebilir olmasını vurgulamaktadır [3].",
        "RACI yaklaşımı, ekip içi rol belirsizliğini azaltarak sorumluluk ve iletişim ilişkilerini açık hale getiren pratik bir çerçeve sunmaktadır [4].",
        "OCR ve gerçek zamanlı web arayüzleri, veri giriş yükünü azaltan ve bilgiye erişimi kolaylaştıran destek katmanlarıdır [5-7].",
    ],
    "techniques": [
        "• ASP.NET Core MVC: sunucu taraflı sayfa üretimi, yönlendirme ve form işlemleri",
        "• Entity Framework Core ve SQL Server: görev, takvim, not, yorum ve tablo verilerinin kalıcı biçimde saklanması",
        "• Razor, Bootstrap, CSS ve JavaScript: kullanıcı arayüzü ve istemci etkileşimleri",
        "• Chart.js: görev dağılımı ve istatistiksel özetlerin grafikleştirilmesi",
        "• EPPlus: Excel tabanlı veri içeri aktarma ve dışa aktarma işlemleri",
        "• Python, Tesseract, EasyOCR ve Pillow: görselden metin çıkarma ve görev alanlarına dönüştürme desteği",
        "• Node.js, Express ve Socket.IO: doğal dil ile salt okunur bilgi sorgulama arayüzü",
        "• MediaRecorder ve localStorage: sesli not kaydı ve istemci tarafı durum sürekliliği",
    ],
    "method": [
        "Önerilen yapı, katmanlı web uygulaması yaklaşımına dayanmaktadır. Sunum katmanı kullanıcı etkileşimini yönetirken, iş kuralları denetleyiciler ve yardımcı servisler üzerinden yürütülmektedir.",
        "Kullanıcı görev veya not oluşturduğunda istek MVC denetleyicilerine ulaşmakta, gerekli doğrulamalardan sonra veri EF Core aracılığıyla saklanmaktadır.",
        "Takvim, görev ve not bileşenleri aynı bağlam içinde ilişkilendirilerek kullanıcının çalışma geçmişi korunmaktadır.",
        "OCR akışında görselden ham metin çıkarılmakta, ardından bu çıktı görev başlığı, açıklama, tarih veya öncelik gibi alanlara dönüştürülmektedir.",
        "Sohbet arayüzü, veri değiştirmeyen ve salt okunur bir bilgi çağırma katmanı olarak sınırlandırılmıştır.",
    ],
    "experiments": [
        "Çalışma; işlevsel bütünlük, mimari tutarlılık ve geliştirilebilirlik açısından değerlendirilmiştir.",
        "• Takvim ve görev modülleri birlikte ele alınarak görevlerin tarih, durum, açıklama, not ve alt görev bilgileriyle izlenebilir hale geldiği görülmüştür.",
        "• RACI yapısı, görevlerin yalnızca kime verildiğini değil; sorumluluk ve iletişim ilişkilerini de görünür kılmıştır.",
        "• OCR bileşeni, görselden metin çıkarma ve görev alanı yorumlama süreci için yardımcı otomasyon yaklaşımı sunmuştur.",
        "• İstatistik ekranları, kaydedilen verilerin özetlenmesini ve yorumlanmasını desteklemiştir.",
        "• Geliştirmeye açık alanlar güvenlik, yetkilendirme, otomatik test altyapısı, ön yüz olgunluğu ve gelişmiş doğal dil işleme desteğidir.",
    ],
    "conclusion": [
        "Zaman Sayar, takvim temelli planlama ile görev yönetimini merkeze alan; not, sorumluluk paylaşımı, veri aktarımı ve yardımcı otomasyon katmanlarıyla genişleyen özgün bir yazılım çalışmasıdır.",
        "Projenin en güçlü yönü, farklı ihtiyaçları tek bir ürün mantığı içinde toplaması ve kullanıcıya zaman, bağlam ve sorumluluk boyutlarını birlikte takip ettirmesidir.",
        "Modüler mimari, sistemin ileride kimlik doğrulama, rol tabanlı yetkilendirme, otomatik test, gelişmiş ön yüz ve daha güçlü doğal dil işleme bileşenleriyle olgunlaştırılmasına imkân tanımaktadır.",
        "Sonuç olarak çalışma, bitirme projesi düzeyinde geliştirilebilir, savunulabilir ve uygulamaya dönük değeri bulunan bütünlüklü bir mühendislik tasarımıdır.",
    ],
    "references": [
        "[1] Bellotti, V. vd. (2004). What a To-Do: Studies of Task Management.",
        "[2] Payne, S. J. (1993). Understanding Calendar Use; Tungare ve Pérez-Quiñones (2009). Personal Calendar Use.",
        "[3] Jones, W. (2007). Personal Information Management.",
        "[4] AASHTO TAM Guide. Use RACI to Create a Responsibility Assignment.",
        "[5] Smith, R. (2007). An Overview of the Tesseract OCR Engine.",
        "[6] Microsoft Learn. ASP.NET Core MVC ve Entity Framework Core dokümantasyonu.",
        "[7] Express.js, Socket.IO, Chart.js, MDN MediaRecorder ve localStorage teknik dokümantasyonları.",
    ],
    "info": [
        {"text": "Proje Danışmanı: Dr. Ramin Abbaszadi", "size": 1850, "bold": True},
        {"text": "Hazırlayan: Samed Alp Arslan", "size": 1850, "bold": True},
        {"text": "Öğrenci No: 220205012", "size": 1750},
        {"text": "E-posta: 220205012@ostimteknik.edu.tr", "size": 1750},
        {"text": "Bölüm: Yazılım Mühendisliği", "size": 1750},
        {"text": "Üniversite: OSTİM Teknik Üniversitesi, Mühendislik Fakültesi", "size": 1750},
        {
            "text": "Teşekkür: Proje sürecindeki akademik katkıları için Dr. Cemil Baki Kıyak, Öğr. Gör. Aslı Göncü ve Dr. Çağla Aksoy hocalarıma; mühendislik vizyonumun gelişmesine katkı sunan kıymetli hocalarıma teşekkür ederim.",
            "size": 1580,
        },
    ],
}


def main():
    ppt_candidates = [f for f in os.listdir(".") if f.startswith(INPUT_PREFIX) and f.lower().endswith(".pptx")]
    if not ppt_candidates:
        raise FileNotFoundError("Poster şablonu bulunamadı.")
    ppt_file = ppt_candidates[0]

    with zipfile.ZipFile(ppt_file, "r") as zin:
        xml_bytes = zin.read(SLIDE_PATH)
        rels_bytes = zin.read(SLIDE_RELS_PATH)
        register_namespaces(xml_bytes)
        root = ET.fromstring(xml_bytes)
        rels_root = ET.fromstring(rels_bytes)

        set_shape_text(root, 6153, CONTENT["title"], default_size=2600, color="FFFFFF", align="ctr")
        set_shape_text(root, 6157, CONTENT["abstract"], default_size=2030)
        set_shape_text(root, 6158, CONTENT["intro"], default_size=2050)
        set_shape_text(root, 6160, CONTENT["literature"], default_size=1950)
        set_shape_text(root, 6162, CONTENT["techniques"], default_size=1850)
        set_shape_text(root, 6173, CONTENT["method"], default_size=1950)
        # 6163 is used below as the poster image area.
        set_shape_text(root, 6165, CONTENT["experiments"], default_size=1900)
        set_shape_text(root, 6167, CONTENT["conclusion"], default_size=1980)
        set_shape_text(root, 6169, CONTENT["references"], default_size=1620)
        set_shape_text(root, 6176, CONTENT["info"], default_size=1700, color="000000")
        add_poster_image(root, rels_root)

        new_xml = ET.tostring(root, encoding="utf-8", xml_declaration=True)
        new_rels = ET.tostring(rels_root, encoding="utf-8", xml_declaration=True)

        with zipfile.ZipFile(OUTPUT_FILE, "w", zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                if item.filename == POSTER_IMAGE_MEDIA_PATH:
                    continue
                data = zin.read(item.filename)
                if item.filename == SLIDE_PATH:
                    data = new_xml
                elif item.filename == SLIDE_RELS_PATH:
                    data = new_rels
                zout.writestr(item, data)
            if os.path.exists(POSTER_IMAGE):
                zout.write(POSTER_IMAGE, POSTER_IMAGE_MEDIA_PATH)

    print(OUTPUT_FILE)


if __name__ == "__main__":
    main()
