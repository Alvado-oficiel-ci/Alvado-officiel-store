import { verifySession } from "./api/admin-session.js";

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  const protectedPaths = [
    "/api/admin/",
    "/api/admin-products",
    "/api/admin-orders"
  ];

  const isProtected = protectedPaths.some(path =>
    url.pathname.startsWith(path)
  );

  if (!isProtected) {
    return next();
  }

  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/(?:^|;\s*)alvado_admin=([^;]+)/);
  const token = match ? match[1] : null;

  const valid = await verifySession(token, env.ADMIN_PASSWORD);

  if (!valid) {
    return Response.json({
      success: false,
      message: "Accès administrateur refusé"
    }, { status: 401 });
  }

  return next();
}
