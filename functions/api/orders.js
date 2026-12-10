
function json(data, status = 200) {
  return Response.json(data, { status });
}

const deliveryPrices = {
  "Abobo": 1500,
  "Anyama": 1500,
  "Adjamé": 1500,
  "Attécoubé": 1500,
  "Plateau": 1500,
  "Cocody": 1500,
  "Yopougon": 1500,
  "Treichville": 2000,
  "Marcory": 2000,
  "Koumassi": 2000,
  "Port-Bouët": 2000,
  "Bingerville": 2000,
  "Songon": 2000,
  "Attinguié": 2000,
  "Grand-Bassam": 3000
};

export async function onRequestPost({ request, env }) {
  try {
    const data = await request.json();

    const name = String(data.name || "").trim();
    const phone = String(data.phone || "").trim();
    const address = String(data.address || "").trim();
    const commune = String(data.commune || "").trim();
    const deliveryType = String(data.delivery_type || "domicile").trim();
    const items = data.items;

    if (!name || !phone || !address || !commune) {
      return json({
        success: false,
        message: "Veuillez remplir vos coordonnées et votre adresse."
      }, 400);
    }

    if (!Array.isArray(items) || items.length === 0) {
      return json({
        success: false,
        message: "Votre panier est vide."
      }, 400);
    }

    if (!["domicile", "expedition"].includes(deliveryType)) {
      return json({
        success: false,
        message: "Mode de livraison invalide."
      }, 400);
    }

    let total = 0;
    let hasOnRequestProduct = false;
    const orderItems = [];

    for (const item of items) {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);
      const variantId = item.variant_id
        ? Number(item.variant_id)
        : null;

      if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0 ||
        quantity > 100
      ) {
        return json({
          success: false,
          message: "Un article du panier est invalide."
        }, 400);
      }

      const product = await env.DB.prepare(
        `SELECT id, name, price, promotional_price, availability
         FROM products WHERE id = ?`
      ).bind(productId).first();

      if (!product) {
        return json({
          success: false,
          message: "Un produit demandé n'existe plus."
        }, 400);
      }

      if (variantId !== null) {
        if (!Number.isInteger(variantId) || variantId <= 0) {
          return json({
            success: false,
            message: "Une variante est invalide."
          }, 400);
        }

        const variant = await env.DB.prepare(
          `SELECT id, stock FROM product_variants
           WHERE id = ? AND product_id = ?`
        ).bind(variantId, productId).first();

        if (!variant) {
          return json({
            success: false,
            message: "Une taille ou couleur sélectionnée est introuvable."
          }, 400);
        }

        if (
          product.availability !== "sur_commande" &&
          Number(variant.stock) < quantity
        ) {
          return json({
            success: false,
            message: `Stock insuffisant pour ${product.name}.`
          }, 409);
        }
      }

      if (product.availability === "sur_commande") {
        hasOnRequestProduct = true;
      }

      const unitPrice =
        product.promotional_price !== null &&
        product.promotional_price !== undefined &&
        Number(product.promotional_price) > 0
          ? Number(product.promotional_price)
          : Number(product.price);

      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        return json({
          success: false,
          message: "Prix invalide pour un produit."
        }, 400);
      }

      total += unitPrice * quantity;

      orderItems.push({
        product_id: productId,
        variant_id: variantId,
        quantity,
        unit_price: unitPrice
      });
    }

    let deliveryFee = 0;

    if (deliveryType === "domicile") {
      deliveryFee = deliveryPrices[commune] ?? 0;
    } else {
      deliveryFee = 2000;
    }

    if (deliveryType === "domicile" && deliveryFee === 0) {
      return json({
        success: false,
        message: "Les frais de livraison de cette commune doivent être confirmés par notre équipe."
      }, 400);
    }

    const paymentMethod =
      deliveryType === "expedition" ? "wave" : "paiement_livraison";

    const paymentStatus =
      deliveryType === "expedition" ? "pending" : "not_required";

    const finalTotal = total + deliveryFee;

    const customerResult = await env.DB.prepare(
      `INSERT INTO customers (name, phone, address, commune)
       VALUES (?, ?, ?, ?)`
    ).bind(name, phone, address, commune).run();

    const customerId = customerResult.meta.last_row_id;

    const orderNumber =
      "ALV-" + Date.now().toString().slice(-8);

    const orderResult = await env.DB.prepare(
      `INSERT INTO orders
       (order_number, customer_id, total, delivery_fee,
        status, payment_method, payment_status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      orderNumber,
      customerId,
      finalTotal,
      deliveryFee,
      hasOnRequestProduct ? "awaiting_stock_confirmation" : "new",
      paymentMethod,
      paymentStatus
    ).run();

    const orderId = orderResult.meta.last_row_id;

    for (const item of orderItems) {
      await env.DB.prepare(
        `INSERT INTO order_items
         (order_id, product_id, variant_id, quantity, unit_price)
         VALUES (?, ?, ?, ?, ?)`
      ).bind(
        orderId,
        item.product_id,
        item.variant_id,
        item.quantity,
        item.unit_price
      ).run();
    }

    return json({
      success: true,
      message: "Votre commande a été enregistrée.",
      order_number: orderNumber,
      total: finalTotal,
      delivery_fee: deliveryFee,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      status: hasOnRequestProduct
        ? "awaiting_stock_confirmation"
        : "new"
    });

  } catch (error) {
    return json({
      success: false,
      message: "Erreur lors de l'enregistrement de la commande.",
      error: error.message
    }, 500);
  }
}
