export async function onRequestGet({ env }) {
  try {
    const result = await env.DB.prepare(
      `SELECT
        p.id,
        p.name,
        p.description,
        p.price,
        p.promotional_price,
        p.availability,
        p.image_url,
        c.name AS category
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.created_at DESC`
    ).all();

    return Response.json({
      success: true,
      products: result.results
    });

  } catch (error) {
    return Response.json({
      success: false,
      message: "Impossible de récupérer les produits",
      error: error.message
    }, { status: 500 });
  }
}
