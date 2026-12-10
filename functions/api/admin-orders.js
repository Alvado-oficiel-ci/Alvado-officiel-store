
export async function onRequestGet({ env }) {
  try {
    // Récupérer toutes les commandes et les informations des clients
    const result = await env.DB.prepare(`
      SELECT
        o.id,
        o.order_number,
        o.total,
        o.delivery_fee,
        o.status,
        o.payment_method,
        o.payment_status,
        o.payment_proof,
        o.created_at,
        c.name AS customer_name,
        c.phone AS customer_phone,
        c.address AS customer_address,
        c.commune AS customer_commune
      FROM orders o
      LEFT JOIN customers c ON c.id = o.customer_id
      ORDER BY o.id DESC
    `).all();

    const orders = result.results || [];

    // Récupérer les articles de chaque commande
    const itemsResult = await env.DB.prepare(`
      SELECT
        oi.order_id,
        oi.product_id,
        oi.quantity,
        oi.unit_price,
        p.name AS product_name
      FROM order_items oi
      LEFT JOIN products p ON p.id = oi.product_id
      ORDER BY oi.id ASC
    `).all();

    const items = itemsResult.results || [];

    // Associer les articles à leurs commandes
    const ordersWithItems = orders.map(order => ({
      ...order,
      items: items.filter(item => item.order_id === order.id)
    }));

    return Response.json({
      success: true,
      count: ordersWithItems.length,
      orders: ordersWithItems
    });

  } catch (error) {
    return Response.json({
      success: false,
      message: "Impossible de récupérer les commandes",
      error: error.message
    }, { status: 500 });
  }
}
