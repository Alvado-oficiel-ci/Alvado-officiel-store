
import { verifySession } from "./api/admin-session.js";

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  const isProtected =
    path === "/api/admin" ||
    path.startsWith("/api/admin/") ||
    path === "/api/admin-products" ||
    path.startsWith("/api/admin-products/") ||
    path === "/api/admin-orders" ||
    path.startsWith("/api/admin-orders/");

  if (!isProtected) {
    return next();
  }

  try {
    if (!env.ADMIN_PASSWORD) {
      return Response.json({
        success: false,
        message: "Configuration administrateur manquante."
      }, { status: 500 });
    }

    const cookie = request.headers.get("Cookie") || "";
    const match = cookie.match(
      /(?:^|;\s*)alvado_admin=([^;]+)/
    );

    const token = match ? match[1] : null;

    if (
      !token ||
      !(await verifySession(token, env.ADMIN_PASSWORD))
    ) {
      return Response.json({
        success: false,
        message: "Accès administrateur refusé."
      }, { status: 401 });
    }

    return next();

  } catch (error) {
    return Response.json({
      success: false,
      message: "Erreur de vérification de la session."
    }, { status: 500 });
  }
}
