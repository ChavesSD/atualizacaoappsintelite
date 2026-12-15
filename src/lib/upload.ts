export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // equipe (imagens do conteúdo)
export const MAX_CLIENT_PHOTO_BYTES = 8 * 1024 * 1024; // cliente anônimo (foto da tela)

export type ImageSniff = { mime: "image/jpeg" | "image/png" | "image/webp"; ext: "jpg" | "png" | "webp" } | null;

/** Detecta o tipo real pelos bytes iniciais; não confia no Content-Type nem no nome do arquivo enviados pelo cliente. */
export function sniffImage(buf: Uint8Array): ImageSniff {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  )
    return { mime: "image/png", ext: "png" };
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  )
    return { mime: "image/webp", ext: "webp" };
  return null;
}

/**
 * Remove metadados que podem identificar quem enviou (EXIF/GPS, XMP, IPTC, comentários, data) sem reencodar a imagem.
 * Mantém o perfil de cor (ICC). Se algo não bater com o formato esperado, devolve os bytes originais intactos.
 */
export function stripMetadata(buf: Buffer): Buffer {
  const kind = sniffImage(buf);
  try {
    if (kind?.mime === "image/jpeg") return stripJpeg(buf);
    if (kind?.mime === "image/png") return stripPng(buf);
    if (kind?.mime === "image/webp") return stripWebp(buf);
  } catch {
    /* formato fora do esperado: não mexe */
  }
  return buf;
}

function stripJpeg(buf: Buffer): Buffer {
  const out: Buffer[] = [buf.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff) return buf;
    const marker = buf[i + 1];
    if (marker === 0xff) { i++; continue; }
    if (marker === 0xda) { out.push(buf.subarray(i)); return Buffer.concat(out); } // início dos dados da imagem
    const len = buf.readUInt16BE(i + 2);
    if (len < 2 || i + 2 + len > buf.length) return buf;
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe || (marker >= 0xe3 && marker <= 0xef); // EXIF/XMP, IPTC, comentário, APP3..APP15
    if (!drop) out.push(buf.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  return buf;
}

function stripPng(buf: Buffer): Buffer {
  const DROP = new Set(["eXIf", "tEXt", "iTXt", "zTXt", "tIME"]);
  const out: Buffer[] = [buf.subarray(0, 8)];
  let i = 8;
  while (i + 12 <= buf.length) {
    const len = buf.readUInt32BE(i);
    const type = buf.toString("latin1", i + 4, i + 8);
    const end = i + 12 + len;
    if (end > buf.length) return buf;
    if (!DROP.has(type)) out.push(buf.subarray(i, end));
    i = end;
    if (type === "IEND") break;
  }
  return Buffer.concat(out);
}

function stripWebp(buf: Buffer): Buffer {
  const out: Buffer[] = [];
  let i = 12;
  while (i + 8 <= buf.length) {
    const type = buf.toString("latin1", i, i + 4);
    const len = buf.readUInt32LE(i + 4);
    const end = i + 8 + len + (len % 2);
    if (end > buf.length + 1) return buf;
    if (type !== "EXIF" && type !== "XMP ") {
      const chunk = Buffer.from(buf.subarray(i, Math.min(end, buf.length)));
      if (type === "VP8X") chunk[8] &= ~(0x08 | 0x04); // zera os indicadores de EXIF e XMP
      out.push(chunk);
    }
    i = end;
  }
  const body = Buffer.concat(out);
  const head = Buffer.from(buf.subarray(0, 12));
  head.writeUInt32LE(body.length + 4, 4);
  return Buffer.concat([head, body]);
}
