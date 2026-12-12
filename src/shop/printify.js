// Printify API: one-off orders, either of an existing product in the API shop or with the
// product created on the fly from a blueprint, a print provider, a variant and our
// print-ready image URL. Needs PRINTIFY_API_TOKEN
// (a Worker Secret) and PRINTIFY_SHOP_ID (an API sales-channel shop).

const API = 'https://api.printify.com/v1';

async function printify(env, method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${env.PRINTIFY_API_TOKEN}`,
      'content-type': 'application/json',
      'user-agent': 'FourPillars-Shop',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 500) }; }
  if (!res.ok) throw new Error(`Printify ${method} ${path}: ${res.status} ${JSON.stringify(data).slice(0, 500)}`);
  return data;
}

// Split "Ada Lovelace" into first and last name for Printify.
function splitName(name = '') {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return { first_name: parts[0] || 'Customer', last_name: '-' };
  return { first_name: parts.slice(0, -1).join(' '), last_name: parts.at(-1) };
}

export function buildOrder({ externalId, item, imageUrl, shipping, email, phone }) {
  const a = shipping.address;
  return {
    external_id: externalId,
    label: `FP ${item.product} ${item.colour} ${item.size}`,
    // A piece that already exists as a Printify product is ordered by its id; anything
    // else is made on the fly from the blueprint and our print file.
    line_items: [item.productId
      ? { product_id: item.productId, variant_id: item.variantId, quantity: 1 }
      : {
        blueprint_id: item.blueprintId,
        print_provider_id: item.printProviderId,
        variant_id: item.variantId,
        print_areas: { [item.position]: imageUrl },
        quantity: 1,
      }],
    shipping_method: 1, // standard
    is_printify_express: false,
    is_economy_shipping: false,
    send_shipping_notification: true,
    address_to: {
      ...splitName(shipping.name),
      email,
      phone: phone || '',
      country: a.country,
      region: a.state || '',
      address1: a.line1 || '',
      address2: a.line2 || '',
      city: a.city || '',
      zip: a.postal_code || '',
    },
  };
}

export const createOrder = (env, order) => printify(env, 'POST', `/shops/${env.PRINTIFY_SHOP_ID}/orders.json`, order);
export const sendToProduction = (env, orderId) => printify(env, 'POST', `/shops/${env.PRINTIFY_SHOP_ID}/orders/${orderId}/send_to_production.json`);
