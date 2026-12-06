import { createSession } from "./admin-session.js";

export async function onRequestPost({ request, env }) {
  try {
    const data = await request.json();

    if (!env.ADMIN_PASSWORD) {
      return Response.json({
        success: false,
        message: "Configuration du mot de passe manquante"
      }, { status: 500 });
    }

    if (data.password !== env.ADMIN_PASSWORD) {
      return Response.json({
        success: false,
        message: "Mot de passe incorrect"
      }, { status: 401 });
    }

    const token = await createSession(env.ADMIN_PASSWORD);

    return Response.json({
      success: true,
      message: "Connexion autorisée"
    }, {
      headers: {
        "Set-Cookie": `alvado_admin=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
      }
    });

  } catch (error) {
    return Response.json({
      success: false,
      message: "Requête invalide"
    }, { status: 400 });
  }
}
