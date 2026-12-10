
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
      message: "Erreur de chargement des catégories"
    }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const data = await request.json();
    const name = String(data.name || "").trim();

    if (!name) {
      return Response.json({
        success: false,
        message: "Le nom de la catégorie est obligatoire"
      }, { status: 400 });
    }

    const existing = await env.DB
      .prepare("SELECT id FROM categories WHERE name = ?")
      .bind(name)
      .first();

    if (existing) {
      return Response.json({
        success: false,
        message: "Cette catégorie existe déjà"
      }, { status: 409 });
    }

    const result = await env.DB
      .prepare("INSERT INTO categories (name) VALUES (?)")
      .bind(name)
      .run();

    return Response.json({
      success: true,
      message: "Catégorie ajoutée",
      id: result.meta.last_row_id
    });
  } catch (error) {
    return Response.json({
      success: false,
      message: "Erreur lors de l'ajout"
    }, { status: 500 });
  }
}
