export async function onRequestGet({ env }) {
  try {
    const result = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    ).all();

    return Response.json({
      success: true,
      message: "Connexion à la base ALVADO réussie",
      tables: result.results.map(table => table.name)
    });
  } catch (error) {
    return Response.json({
      success: false,
      message: "Erreur de connexion à D1",
      error: error.message
    }, { status: 500 });
  }
}
