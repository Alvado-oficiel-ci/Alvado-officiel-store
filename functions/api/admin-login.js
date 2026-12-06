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

    return Response.json({
      success: true,
      message: "Connexion autorisée"
    });

  } catch (error) {
    return Response.json({
      success: false,
      message: "Requête invalide"
    }, { status: 400 });
  }
}
