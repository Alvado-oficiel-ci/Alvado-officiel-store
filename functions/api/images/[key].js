export async function onRequestGet({ params, env }) {
  if (!env.PRODUCT_IMAGES) return new Response("Stockage images indisponible.",{status:503});
  const key = String(params.key || "");
  if (!key || key.includes("..")) return new Response("Image introuvable.",{status:404});
  const object = await env.PRODUCT_IMAGES.get(key);
  if (!object) return new Response("Image introuvable.",{status:404});
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag",object.httpEtag);
  headers.set("cache-control","public, max-age=86400");
  return new Response(object.body,{headers});
}
