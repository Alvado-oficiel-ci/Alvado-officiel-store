import { verifySession } from "./admin-session.js";

async function isAdmin(request, env) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/(?:^|;\s*)alvado_admin=([^;]+)/);
  return !!(match && env.ADMIN_PASSWORD && await verifySession(match[1], env.ADMIN_PASSWORD));
}

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return Response.json({success:false,message:"Accès administrateur refusé."},{status:401});
  if (!env.PRODUCT_IMAGES) return Response.json({success:false,message:"Stockage R2 non configuré. Il faut relier le bucket au nom PRODUCT_IMAGES dans Cloudflare Pages."},{status:503});
  const listed = await env.PRODUCT_IMAGES.list({prefix:"catalogue/",limit:100});
  const images = listed.objects.map(o => ({name:o.key.split("/").pop(),url:"/api/images/"+encodeURIComponent(o.key)}));
  return Response.json({success:true,images});
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return Response.json({success:false,message:"Accès administrateur refusé."},{status:401});
  if (!env.PRODUCT_IMAGES) return Response.json({success:false,message:"Stockage R2 non configuré. Il faut relier le bucket au nom PRODUCT_IMAGES dans Cloudflare Pages."},{status:503});
  try {
    const form = await request.formData();
    const files = form.getAll("images").filter(f => f && typeof f.arrayBuffer === "function");
    if (!files.length) return Response.json({success:false,message:"Aucune image reçue."},{status:400});
    if (files.length > 20) return Response.json({success:false,message:"20 images maximum par envoi."},{status:400});
    const images = [];
    for (const file of files) {
      if (!file.type || !file.type.startsWith("image/")) return Response.json({success:false,message:"Seuls les fichiers image sont acceptés."},{status:400});
      if (file.size > 8 * 1024 * 1024) return Response.json({success:false,message:"Chaque image doit faire 8 Mo maximum."},{status:400});
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g,"") || "jpg";
      const key = "catalogue/" + crypto.randomUUID() + "." + ext;
      await env.PRODUCT_IMAGES.put(key, await file.arrayBuffer(), {httpMetadata:{contentType:file.type}});
      images.push({name:file.name,url:"/api/images/"+encodeURIComponent(key)});
    }
    return Response.json({success:true,images});
  } catch (error) {
    return Response.json({success:false,message:"Erreur pendant l’envoi : "+error.message},{status:500});
  }
}
