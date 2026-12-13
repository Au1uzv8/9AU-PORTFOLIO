# -*- coding: utf-8 -*-
"""แปลง SVG (ชุดที่ gen_sop_flow สร้าง) เป็น JSON scene เพื่อเรนเดอร์ด้วย GDI+
รัน: python tools/svg_scene.py <in.svg> <out.json>
"""
import json
import re
import sys
import xml.etree.ElementTree as ET

NS = "{http://www.w3.org/2000/svg}"


def color(v, default=None):
    if not v or v == "none":
        return None
    if v.startswith("#"):
        return v
    return default


def num(v, d=0.0):
    try:
        return float(v)
    except (TypeError, ValueError):
        return d


def parse(path):
    tree = ET.parse(path)
    root = tree.getroot()
    W = num(root.get("width"), 1600)
    H = num(root.get("height"), 1000)
    items = []
    for el in root.iter():
        tag = el.tag.replace(NS, "")
        if tag == "rect":
            items.append({
                "t": "rect", "x": num(el.get("x")), "y": num(el.get("y")),
                "w": num(el.get("width")), "h": num(el.get("height")),
                "fill": color(el.get("fill")), "stroke": color(el.get("stroke")),
                "sw": num(el.get("stroke-width"), 1),
            })
        elif tag == "polygon":
            pts = [tuple(map(float, p.split(","))) for p in el.get("points").split()]
            items.append({"t": "poly", "pts": pts,
                          "fill": color(el.get("fill")), "stroke": color(el.get("stroke")),
                          "sw": num(el.get("stroke-width"), 1)})
        elif tag == "circle":
            items.append({"t": "circle", "cx": num(el.get("cx")), "cy": num(el.get("cy")),
                          "r": num(el.get("r")), "fill": color(el.get("fill")),
                          "stroke": color(el.get("stroke")), "sw": num(el.get("stroke-width"), 1)})
        elif tag == "path":
            if not el.get("stroke"):
                continue
            d = el.get("d") or ""
            pts = [(float(a), float(b)) for a, b in re.findall(r"[ML]([-\d.]+),([-\d.]+)", d)]
            if len(pts) >= 2:
                items.append({"t": "path", "pts": pts, "stroke": color(el.get("stroke")),
                              "sw": num(el.get("stroke-width"), 1),
                              "dash": bool(el.get("stroke-dasharray")),
                              "arrow": bool(el.get("marker-end"))})
        elif tag == "text":
            txt = "".join(el.itertext())
            if not txt.strip():
                continue
            size = num(el.get("font-size"), 14)
            items.append({"t": "text", "x": num(el.get("x")), "y": num(el.get("y")),
                          "cy": num(el.get("y")) - size * 0.35,
                          "size": size,
                          "bold": (el.get("font-weight") == "bold"),
                          "italic": (el.get("font-style") == "italic"),
                          "anchor": el.get("text-anchor") or "start",
                          "fill": color(el.get("fill")), "text": txt})
    return {"w": W, "h": H, "items": items}


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    scene = parse(src)
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(scene, f, ensure_ascii=False)
    print("items", len(scene["items"]), "->", dst)
