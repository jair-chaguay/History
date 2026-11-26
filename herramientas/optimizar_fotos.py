"""
Optimiza las fotos y actualiza data/historia.js automáticamente.

Cómo usarlo:
  1. Instala Pillow una sola vez:   pip install pillow
     (si tienes fotos .HEIC de iPhone: pip install pillow-heif)
  2. Pon tus fotos originales en carpetas dentro de "fotos-originales",
     una carpeta por momento, con el nombre  AAAA-MM-DD-nombre-del-momento
       fotos-originales/2021-02-14-nos-conocimos/IMG_1234.jpg
  3. Desde la carpeta del proyecto ejecuta:
       python herramientas/optimizar_fotos.py

El script:
  - convierte cada foto a .webp de máximo 1600 px (pesan ~10 veces menos),
  - endereza las fotos giradas del celular,
  - las guarda en fotos/<carpeta>/01.webp, 02.webp, ...
  - y actualiza la lista de fotos de cada momento en data/historia.js.
    Si una carpeta todavía no existe como momento, crea uno nuevo con la
    fecha del nombre de la carpeta, para que solo le cambies título y texto.
"""
import json
import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Falta Pillow. Instálalo con:  pip install pillow")

try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass

RAIZ = Path(__file__).resolve().parent.parent
ORIGINALES = RAIZ / "fotos-originales"
SALIDA = RAIZ / "fotos"
DATOS = RAIZ / "data" / "historia.js"
LADO_MAX = 1600
CALIDAD = 80
EXTENSIONES = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}
PREFIJO = "window.HISTORIA = "


def leer_datos():
    texto = DATOS.read_text(encoding="utf-8").strip()
    texto = texto[texto.index("{"):].rstrip().rstrip(";")
    return json.loads(texto)


def guardar_datos(datos):
    cuerpo = json.dumps(datos, ensure_ascii=False, indent=2)
    DATOS.write_text(PREFIJO + cuerpo + ";\n", encoding="utf-8")


def titulo_desde_carpeta(nombre):
    resto = re.sub(r"^\d{4}-\d{2}-\d{2}-?", "", nombre).replace("-", " ").strip()
    return resto.capitalize() or "Nuevo momento"


def main():
    if not ORIGINALES.exists():
        ORIGINALES.mkdir()
        sys.exit(f"Creé la carpeta {ORIGINALES.name}/. Pon ahí tus fotos (una carpeta por momento) y vuelve a ejecutar.")

    datos = leer_datos()
    momentos = {m["carpeta"]: m for m in datos["momentos"]}

    for carpeta in sorted(p for p in ORIGINALES.iterdir() if p.is_dir()):
        fotos = sorted(f for f in carpeta.iterdir() if f.suffix.lower() in EXTENSIONES)
        if not fotos:
            continue
        destino = SALIDA / carpeta.name
        destino.mkdir(parents=True, exist_ok=True)
        for viejo in destino.glob("*.webp"):
            viejo.unlink()

        lista = []
        for i, archivo in enumerate(fotos, 1):
            with Image.open(archivo) as img:
                img = ImageOps.exif_transpose(img).convert("RGB")
                img.thumbnail((LADO_MAX, LADO_MAX), Image.LANCZOS)
                nombre = f"{i:02d}.webp"
                img.save(destino / nombre, "WEBP", quality=CALIDAD, method=6)
                lista.append({"src": nombre, "w": img.width, "h": img.height})
        print(f"✓ {carpeta.name}: {len(lista)} fotos")

        if carpeta.name in momentos:
            anteriores = {f.get("src"): f for f in momentos[carpeta.name].get("fotos", [])}
            for f in lista:  # conserva los textos que ya habías escrito para cada foto
                if anteriores.get(f["src"], {}).get("texto"):
                    f["texto"] = anteriores[f["src"]]["texto"]
            momentos[carpeta.name]["fotos"] = lista
        else:
            fecha = carpeta.name[:10] if re.match(r"\d{4}-\d{2}-\d{2}", carpeta.name) else ""
            nuevo = {"carpeta": carpeta.name, "fecha": fecha, "titulo": titulo_desde_carpeta(carpeta.name),
                     "texto": "Escribe aquí lo que pasó ese día.", "fotos": lista}
            datos["momentos"].append(nuevo)
            momentos[carpeta.name] = nuevo
            print(f"  + momento nuevo creado: cámbiale el título y el texto en data/historia.js")

    datos["momentos"].sort(key=lambda m: m.get("fecha", ""))
    guardar_datos(datos)
    print("Listo. data/historia.js actualizado.")


if __name__ == "__main__":
    main()
