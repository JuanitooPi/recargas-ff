// ===== Ajustes de tu tienda: cambia aquí precios, número y nombre =====
window.FF = {
  tienda: "Danny Ventas",
  whatsapp: "51925209764",      // con código de país (51 = Perú), sin + ni espacios
  yape: "925 209 764",
  paypal: "+51 925 209 764",
  // base = monto en PagoStore · total = diamantes que recibe con el bono
  // promo = Tarifa 1 · normal = Tarifa 2 (null = no se vende sin promo)
  paquetes: [
    { base: 100,  total: 110,  antes: 3.90,   promo: 2.90,   normal: null },
    { base: 310,  total: 341,  antes: 11.50,  promo: 8.50,   normal: null },
    { base: 520,  total: 572,  antes: 19.50,  promo: 15.00,  normal: 17.50 },
    { base: 1060, total: 1166, antes: 38.50,  promo: 25.00,  normal: 32.00 },
    { base: 2180, total: 2398, antes: 75.90,  promo: 45.50,  normal: 58.50 },
    { base: 5600, total: 6160, antes: 193.00, promo: 105.00, normal: 142.00 },
    // Solo Tarifa 2 (no tienen oferta en PagoStore): base null
    { base: null, total: 12320, antes: 386.00, promo: null, normal: 277.00 },
    { base: null, total: 18480, antes: 579.00, promo: null, normal: 407.00 },
  ],
  supabaseUrl: "https://aacxfhbjmujzytehzngh.supabase.co",
  supabaseKey: "sb_publishable_jaM6hwP18X3zLtSNVPgZvQ_EK6lYVUy",
};
window.FF.rpc = async (fn, body) => {
  const r = await fetch(`${FF.supabaseUrl}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: FF.supabaseKey, "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
};
window.FF.num = (n) => n >= 10000 ? n.toLocaleString("en-US") : String(n);
window.FF.sol = (n) => "S/ " + Number(n).toFixed(2);
window.FF.esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
