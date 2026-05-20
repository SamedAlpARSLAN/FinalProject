# -*- coding: utf-8 -*-
from io import BytesIO
import os
import zipfile
import xml.etree.ElementTree as ET

TEMPLATE = "Poster Şablonu.pptx"
POSTER_IMAGE = "Zaman_Sayar_Sablon_Uyumlu_Gorsel_Poster.png"
OUTPUT = "Zaman_Sayar_Sablon_Uyumlu_Gorsel_Poster.pptx"
SLIDE = "ppt/slides/slide1.xml"
SLIDE_RELS = "ppt/slides/_rels/slide1.xml.rels"
MEDIA_PATH = "ppt/media/zaman_sayar_sablon_uyumlu_poster.png"
MEDIA_TARGET = "../media/zaman_sayar_sablon_uyumlu_poster.png"

P = "http://schemas.openxmlformats.org/presentationml/2006/main"
A = "http://schemas.openxmlformats.org/drawingml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
REL = "http://schemas.openxmlformats.org/package/2006/relationships"
NS = {"p": P, "a": A, "r": R}


def q(ns, tag):
    return "{%s}%s" % (ns, tag)


def register_namespaces(xml_bytes):
    for _, ns_item in ET.iterparse(BytesIO(xml_bytes), events=("start-ns",)):
        prefix, uri = ns_item
        ET.register_namespace(prefix if prefix is not None else "", uri)


def add_full_slide_image(slide_root, rels_root, cx, cy):
    rel_id = "rIdZamanSayarSablonPoster"
    for rel in rels_root:
        if rel.get("Id") == rel_id:
            rel.set("Target", MEDIA_TARGET)
            break
    else:
        ET.SubElement(
            rels_root,
            q(REL, "Relationship"),
            {
                "Id": rel_id,
                "Type": "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image",
                "Target": MEDIA_TARGET,
            },
        )

    sp_tree = slide_root.find(".//p:cSld/p:spTree", NS)
    if sp_tree is None:
        raise RuntimeError("Slide shape tree bulunamadı.")

    for child in list(sp_tree):
        if child.tag not in {q(P, "nvGrpSpPr"), q(P, "grpSpPr")}:
            sp_tree.remove(child)

    pic = ET.Element(q(P, "pic"))
    nv_pic_pr = ET.SubElement(pic, q(P, "nvPicPr"))
    ET.SubElement(nv_pic_pr, q(P, "cNvPr"), {"id": "9999", "name": "Zaman Sayar Şablon Uyumlu Görsel Poster"})
    c_nv_pic_pr = ET.SubElement(nv_pic_pr, q(P, "cNvPicPr"))
    ET.SubElement(c_nv_pic_pr, q(A, "picLocks"), {"noChangeAspect": "1"})
    ET.SubElement(nv_pic_pr, q(P, "nvPr"))

    blip_fill = ET.SubElement(pic, q(P, "blipFill"))
    ET.SubElement(blip_fill, q(A, "blip"), {q(R, "embed"): rel_id})
    stretch = ET.SubElement(blip_fill, q(A, "stretch"))
    ET.SubElement(stretch, q(A, "fillRect"))

    sp_pr = ET.SubElement(pic, q(P, "spPr"))
    xfrm = ET.SubElement(sp_pr, q(A, "xfrm"))
    ET.SubElement(xfrm, q(A, "off"), {"x": "0", "y": "0"})
    ET.SubElement(xfrm, q(A, "ext"), {"cx": str(cx), "cy": str(cy)})
    geom = ET.SubElement(sp_pr, q(A, "prstGeom"), {"prst": "rect"})
    ET.SubElement(geom, q(A, "avLst"))
    sp_tree.append(pic)


def main():
    if not os.path.exists(TEMPLATE):
        raise FileNotFoundError(TEMPLATE)
    if not os.path.exists(POSTER_IMAGE):
        raise FileNotFoundError(POSTER_IMAGE)

    with zipfile.ZipFile(TEMPLATE, "r") as zin:
        pres_xml = zin.read("ppt/presentation.xml")
        register_namespaces(pres_xml)
        pres_root = ET.fromstring(pres_xml)
        size = pres_root.find("p:sldSz", NS)
        cx = int(size.get("cx"))
        cy = int(size.get("cy"))

        slide_xml = zin.read(SLIDE)
        rels_xml = zin.read(SLIDE_RELS)
        register_namespaces(slide_xml)
        slide_root = ET.fromstring(slide_xml)
        rels_root = ET.fromstring(rels_xml)
        add_full_slide_image(slide_root, rels_root, cx, cy)

        new_slide = ET.tostring(slide_root, encoding="utf-8", xml_declaration=True)
        new_rels = ET.tostring(rels_root, encoding="utf-8", xml_declaration=True)

        with zipfile.ZipFile(OUTPUT, "w", zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                if item.filename == MEDIA_PATH:
                    continue
                data = zin.read(item.filename)
                if item.filename == SLIDE:
                    data = new_slide
                elif item.filename == SLIDE_RELS:
                    data = new_rels
                zout.writestr(item, data)
            zout.write(POSTER_IMAGE, MEDIA_PATH)

    print(OUTPUT)


if __name__ == "__main__":
    main()
