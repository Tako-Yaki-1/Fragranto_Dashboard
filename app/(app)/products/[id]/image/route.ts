import { isAuthed } from "@/lib/auth";
import { getProductImage } from "@/lib/queries";

// Layouts do not guard route handlers, so the session is checked here too.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthed())) return new Response("Not found", { status: 404 });

  const id = Number((await params).id);
  const image = Number.isInteger(id) && id > 0 ? await getProductImage(id) : null;
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "content-type": image.mime,
      "cache-control": "private, max-age=31536000, immutable",
    },
  });
}
