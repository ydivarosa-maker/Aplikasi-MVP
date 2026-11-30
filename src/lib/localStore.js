export const LOCAL_ORDERS_KEY = "safiranaila_orders";
export const LOCAL_PRODUCTS_KEY = "safiranaila_products";

function readList(key) {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function writeList(key, value) {
  if (typeof window === "undefined") {
    throw new Error("Penyimpanan lokal hanya tersedia di browser.");
  }
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function readLocalOrders() {
  return readList(LOCAL_ORDERS_KEY);
}

export function saveLocalOrder(order) {
  const orders = readLocalOrders();
  const updated = [
    order,
    ...orders.filter((item) => item.id_pesanan !== order.id_pesanan),
  ];
  writeList(LOCAL_ORDERS_KEY, updated);
  return updated;
}

export function updateLocalOrder(orderId, changes) {
  const orders = readLocalOrders();
  const updated = orders.map((order) =>
    String(order.id_pesanan) === String(orderId)
      ? { ...order, ...changes, diperbarui_pada: new Date().toISOString() }
      : order,
  );
  writeList(LOCAL_ORDERS_KEY, updated);
  return updated;
}

export function readLocalProducts() {
  return readList(LOCAL_PRODUCTS_KEY);
}

export function saveLocalProducts(products) {
  writeList(LOCAL_PRODUCTS_KEY, products);
  return products;
}