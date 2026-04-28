import re


def normalize_rut(raw: str) -> str:
    """Normaliza un RUT a formato sin puntos y con guion ("11111111-1").

    Acepta entradas con o sin puntos/guion (ej: "11.111.111-1", "111111111").
    No valida el dígito verificador, solo normaliza el formato.
    """
    if not raw:
        return ""

    s = raw.strip().replace(".", "").replace(" ", "").upper()

    # Extraer cuerpo y dígito verificador
    if "-" in s:
        cuerpo, dv = s.split("-", 1)
    else:
        cuerpo, dv = s[:-1], s[-1]

    cuerpo = cuerpo.lstrip("0") or "0"
    return f"{cuerpo}-{dv}"
