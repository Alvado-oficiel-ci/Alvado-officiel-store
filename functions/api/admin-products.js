
import { verifySession } from "./admin-session.js";

export async function onRequestPost({ request, env }) {
  try {
    // Vérification de la session administrateur
    const cookie = request.headers.get("Cookie") || "";
    const match = cookie.match(/(?:^|;\s*)alvado_admin=([^;]+)/);
    const token = match ? match[1] : null;

    if (
      !token ||
      !env.ADMIN_PASSWORD ||
      !(await verifySession(token, env.ADMIN_PASSWORD))
    ) {
      return Response.json({
        success: false,
        message: "Accès administrateur refusé"
      }, { status: 401 });
    }

    const data = await request.json();

    const nom = String(data.name || "").trim();
    const description = String(data.description || "").trim();
    const prix = Number(data.price);

    const prixPromo = data.promotional_price
      ? Number(data.promotional_price)
      : null;

    const disponibilite = String(
      data.availability || "sur_commande"
    ).trim();

    const image = String(data.image_url || "").trim();
    const categorie = String(data.category || "").trim();

    if (!nom || !Number.isFinite(prix) || prix <= 0) {
      return Response.json({
        success: false,
        message: "Nom et prix valide obligatoires"
      }, { status: 400 });
    }

    if (
      prixPromo !== null &&
      (!Number.isFinite(prixPromo) ||
        prixPromo <= 0 ||
        prixPromo > prix)
    ) {
      return Response.json({
        success: false,
        message: "Prix promotionnel invalide"
      }, { status: 400 });
    }

    let categoryId = null;

    if (categorie) {
      const ligne = await env.DB.prepare(
        "SELECT id FROM categories WHERE name = ?"
      ).bind(categorie).first();

      if (!ligne) {
        return Response.json({
          success: false,
          message: "Catégorie introuvable"
        }, { status: 400 });
      }

      categoryId = ligne.id;
    }

    const insertion = await env.DB.prepare(
      `INSERT INTO products
       (name, description, category_id, price, promotional_price,
        availability, image_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))`
    ).bind(
      nom,
      description,
      categoryId,
      prix,
      prixPromo,
      disponibilite,
      image
    ).run();

    return Response.json({
      success: true,
      message: "Produit enregistré avec succès",
      productId: insertion.meta.last_row_id
    });

  } catch (error) {
    return Response.json({
      success: false,
      message: "Erreur lors de l'enregistrement du produit",
      error: error.message
    }, { status: 500 });
  }
}
