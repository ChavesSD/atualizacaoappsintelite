import { getSubmissionId } from "@/lib/auth";
import { badRequest, clientIp, limitedFormData, rateLimit, route, unauthorized } from "@/lib/http";
import { addPhoto } from "@/modules/atualizacao/lib/submissions";
import { MAX_CLIENT_PHOTO_BYTES, sniffImage } from "@/lib/upload";

const TOO_BIG = "A foto excede 8 MB. Tire outra com resolução menor.";

export const POST = route(async (req) => {
  const id = await getSubmissionId();
  if (!id) throw unauthorized();
  await rateLimit(`photo:${id}`, 30, 60 * 60_000);
  await rateLimit(`photo:ip:${clientIp(req)}`, 60, 60 * 60_000);
  const form = await limitedFormData(req, MAX_CLIENT_PHOTO_BYTES + 100_000, TOO_BIG); // limite rígido, mesmo sem Content-Length
  const file = form.get("file");
  if (!(file instanceof File)) throw badRequest("Envie o arquivo da foto.");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_CLIENT_PHOTO_BYTES) throw badRequest(TOO_BIG);
  const kind = sniffImage(bytes); // tipo real pelos bytes, não pelo nome/Content-Type enviados
  if (!kind) throw badRequest("Envie uma imagem JPEG, PNG ou WebP.");
  return addPhoto(id, bytes, kind.mime, kind.ext);
});
