import { tool } from 'langchain';
import { z } from 'zod';

const products = [
  { id: 1, name: 'Lenovo IdeaPad', category: 'laptop', price: 45000, stock: 8, ram: '8GB' },
  { id: 2, name: 'ASUS Vivobook', category: 'laptop', price: 55000, stock: 5, ram: '16GB' },
  { id: 3, name: 'MacBook Air', category: 'laptop', price: 90000, stock: 3, ram: '16GB' },
  { id: 4, name: 'Dell Inspiron', category: 'laptop', price: 60000, stock: 0, ram: '16GB' },
  { id: 5, name: 'Logitech Mouse', category: 'accessories', price: 1500, stock: 20 },
  { id: 6, name: 'Mechanical Keyboard', category: 'accessories', price: 3500, stock: 12 }
];

export function searchProduct(productName) {
  const normalized = productName.trim().toLowerCase().replace(/\s+/g, ' ');
  return products.find((product) => product.name.toLowerCase() === normalized);
}

export function filterProducts({ category, maxPrice, minRamGB }) {
  const normalized = category.trim().toLowerCase();
  return products.filter((product) =>
    product.category === normalized &&
    (maxPrice === undefined || product.price <= maxPrice) &&
    (minRamGB === undefined || (product.ram && Number.parseInt(product.ram, 10) >= minRamGB))
  );
}

export function checkStock(productName) {
  const product = searchProduct(productName);
  return product && { name: product.name, stock: product.stock, available: product.stock > 0 };
}

export function checkBundlePrice(productNames, maxPrice) {
  const items = productNames.map(searchProduct);
  if (items.some((item) => !item)) return 'At least one bundle product was not found.';
  if (new Set(items.map((item) => item.id)).size !== items.length) {
    return 'List each bundle product only once.';
  }
  const total = items.reduce((sum, item) => sum + item.price, 0);
  return {
    items: items.map(({ name, price, stock }) => ({ name, price, stock })),
    total,
    withinBudget: total <= maxPrice,
    allInStock: items.every((item) => item.stock > 0)
  };
}

const productName = z.string().trim().min(1).describe('Product name as listed in the store');
const price = z.number().nonnegative().describe('Maximum price in INR, inclusive');

export const tools = [
  tool(({ productName }) => {
    const product = searchProduct(productName);
    console.log('[internal] search_product', product?.name ?? '(no match)');
    return product ?? 'Product not found.';
  }, {
    name: 'search_product',
    description: 'Find one store product and its price, stock and specifications.',
    schema: z.object({ productName })
  }),
  tool((filters) => {
    const matches = filterProducts(filters);
    console.log('[internal] filter_products', matches.map((product) => product.name).join(', ') || '(no match)');
    return matches.length ? matches : 'No products match those filters.';
  }, {
    name: 'filter_products',
    description: 'Filter store products, including stock counts. Use laptop or accessories as the category.',
    schema: z.object({
      category: z.string().trim().min(1),
      maxPrice: price.optional(),
      minRamGB: z.number().int().positive().optional().describe('Minimum whole gigabytes of RAM')
    })
  }),
  tool(({ productName }) => {
    const stock = checkStock(productName);
    console.log('[internal] check_stock', stock?.name ?? '(no match)');
    return stock ?? 'Product not found.';
  }, {
    name: 'check_stock',
    description: 'Check availability and stock count for a store product.',
    schema: z.object({ productName })
  }),
  tool(({ productNames, maxPrice }) => {
    const result = checkBundlePrice(productNames, maxPrice);
    console.log('[internal] check_bundle_price', typeof result === 'string' ? '(invalid bundle)' : result.total);
    return result;
  }, {
    name: 'check_bundle_price',
    description: 'Check the total price in INR, combined budget and stock for one unit each of the selected products.',
    schema: z.object({ productNames: z.array(productName).min(2), maxPrice: price })
  })
];
