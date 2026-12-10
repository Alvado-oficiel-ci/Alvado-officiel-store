
export async function onRequestGet({ env }) {
  try {
    const result = await env.DB
      .prepare("SELECT id, name FROM categories ORDER BY name")
      .all();

    return Response.json({
      success: true,
      categories: result.results || []
    });
  } catch (error) {
    return Response.json({
      success: false,
      error: "Impossible de charger les catégories"
    }, { status: 500 });
  }
}
