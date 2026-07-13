# Advanced Product Search - Implementation Guide

## Firestore Query Patterns for Material Characteristics

### 1. **Search by Single Characteristic**

Filter all products with veining:

```javascript
// Firestore query
const productsWithVeining = await firestore.collection('products').where('characteristics.veining', '==', true).where('visibility', '==', 'public').get();
```

### 2. **Search by Multiple Characteristics (OR logic)**

Products with EITHER veining OR speckled:

```javascript
// Must use array of queries (Firestore limitation)
const [veiningResults, speckledResults] = await Promise.all([
  firestore.collection('products').where('characteristics.veining', '==', true).where('visibility', '==', 'public').get(),
  firestore.collection('products').where('characteristics.speckled', '==', true).where('visibility', '==', 'public').get(),
]);

const combined = new Map();
veiningResults.docs.forEach((doc) => combined.set(doc.id, doc));
speckledResults.docs.forEach((doc) => combined.set(doc.id, doc));
const results = Array.from(combined.values());
```

### 3. **Search by Characteristics + Material Type**

Granite products that are speckled:

```javascript
const results = await firestore.collection('products').where('materialType', '==', 'granite').where('characteristics.speckled', '==', true).where('visibility', '==', 'public').get();
```

### 4. **Search by Price Range**

Products between TTD 500-1000 per sq ft:

```javascript
const results = await firestore.collection('products').where('pricePerSqFt', '>=', 500).where('pricePerSqFt', '<=', 1000).where('visibility', '==', 'public').get();
```

### 5. **Search by Color (with searchTags)**

_Note: Implement full-text search using searchTags array_

```javascript
// First, populate searchTags when saving products
const product = {
  name: 'Premium Black Granite',
  color: 'Black with gold flecks',
  colorTags: ['black', 'gold', 'veined'],
  characteristics: { veining: true, speckled: false },
  searchTags: ['black', 'gold', 'veined', 'granite', 'polished', 'premium'],
  // ...
};

// Then query using array-contains
const blackProducts = await firestore.collection('products').where('searchTags', 'array-contains', 'black').where('visibility', '==', 'public').get();
```

### 6. **Complex Combined Search**

Marble products, polished finish, under TTD 1500/sq ft, with translucent property:

```javascript
const results = await firestore
  .collection('products')
  .where('materialType', '==', 'marble')
  .where('finish', '==', 'polished')
  .where('characteristics.translucent', '==', true)
  .where('pricePerSqFt', '<=', 1500)
  .where('visibility', '==', 'public')
  .where('featured', '==', true) // bonus: show featured first
  .orderBy('rankOrder', 'desc')
  .orderBy('viewCount', 'desc')
  .limit(50)
  .get();
```

---

## Firebase Helper Functions

Add these to `/src/lib/firestore.ts`:

```typescript
import { firestore } from './firebase';
import { Product, MaterialCharacteristics } from '@/types';
import { collection, query, where, getDocs, Query, QueryConstraint } from 'firebase/firestore';

/**
 * Search products by characteristics
 * @param characteristics - Array of characteristic keys to match (OR logic)
 * @returns Matching products
 */
export async function searchProductsByCharacteristics(
  characteristics: (keyof MaterialCharacteristics)[],
  filters?: {
    materialType?: string;
    minPrice?: number;
    maxPrice?: number;
  },
): Promise<Product[]> {
  const results = new Map<string, Product>();

  // Query each characteristic
  for (const char of characteristics) {
    const constraints: QueryConstraint[] = [where(`characteristics.${char}`, '==', true), where('visibility', '==', 'public')];

    if (filters?.materialType) {
      constraints.push(where('materialType', '==', filters.materialType));
    }
    if (filters?.minPrice) {
      constraints.push(where('pricePerSqFt', '>=', filters.minPrice));
    }
    if (filters?.maxPrice) {
      constraints.push(where('pricePerSqFt', '<=', filters.maxPrice));
    }

    const q = query(collection(firestore, 'products'), ...constraints);
    const snapshot = await getDocs(q);

    snapshot.docs.forEach((doc) => {
      results.set(doc.id, doc.data() as Product);
    });
  }

  return Array.from(results.values());
}

/**
 * Search products by color keyword
 */
export async function searchProductsByColor(
  keyword: string,
  filters?: {
    materialType?: string;
    minPrice?: number;
    maxPrice?: number;
  },
): Promise<Product[]> {
  const constraints: QueryConstraint[] = [where('searchTags', 'array-contains', keyword.toLowerCase()), where('visibility', '==', 'public')];

  if (filters?.materialType) {
    constraints.push(where('materialType', '==', filters.materialType));
  }
  if (filters?.minPrice) {
    constraints.push(where('pricePerSqFt', '>=', filters.minPrice));
  }
  if (filters?.maxPrice) {
    constraints.push(where('pricePerSqFt', '<=', filters.maxPrice));
  }

  const q = query(collection(firestore, 'products'), ...constraints);
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => doc.data() as Product);
}

/**
 * Advanced product search with all filters
 */
export async function advancedProductSearch(filters: {
  materialTypes?: string[];
  finishes?: string[];
  characteristics?: (keyof MaterialCharacteristics)[];
  minPrice?: number;
  maxPrice?: number;
  colorKeyword?: string;
}): Promise<Product[]> {
  let results = new Map<string, Product>();

  // Start with all public products
  const baseConstraints: QueryConstraint[] = [where('visibility', '==', 'public')];

  // Add price filters if present
  if (filters.minPrice) {
    baseConstraints.push(where('pricePerSqFt', '>=', filters.minPrice));
  }
  if (filters.maxPrice) {
    baseConstraints.push(where('pricePerSqFt', '<=', filters.maxPrice));
  }

  // Material type OR logic
  if (filters.materialTypes && filters.materialTypes.length > 0) {
    const typeResults = new Map<string, Product>();

    for (const materialType of filters.materialTypes) {
      const constraints = [...baseConstraints, where('materialType', '==', materialType)];
      const q = query(collection(firestore, 'products'), ...constraints);
      const snapshot = await getDocs(q);
      snapshot.docs.forEach((doc) => {
        typeResults.set(doc.id, doc.data() as Product);
      });
    }

    results = typeResults;
  } else {
    // No material type filter - get all
    const q = query(collection(firestore, 'products'), ...baseConstraints);
    const snapshot = await getDocs(q);
    snapshot.docs.forEach((doc) => {
      results.set(doc.id, doc.data() as Product);
    });
  }

  // Apply finish filter (AND)
  if (filters.finishes && filters.finishes.length > 0) {
    results = new Map(Array.from(results.entries()).filter(([_, product]) => product.finish && filters.finishes!.includes(product.finish)));
  }

  // Apply characteristics (AND - must have ALL selected)
  if (filters.characteristics && filters.characteristics.length > 0) {
    results = new Map(Array.from(results.entries()).filter(([_, product]) => filters.characteristics!.every((char) => product.characteristics?.[char])));
  }

  // Apply color keyword (client-side OR)
  if (filters.colorKeyword) {
    const keyword = filters.colorKeyword.toLowerCase();
    results = new Map(
      Array.from(results.entries()).filter(
        ([_, product]) =>
          product.color.toLowerCase().includes(keyword) ||
          product.colorTags.some((tag) => tag.toLowerCase().includes(keyword)) ||
          product.searchTags?.some((tag) => tag.toLowerCase().includes(keyword)),
      ),
    );
  }

  return Array.from(results.values()).sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0)); // Sort by popularity
}
```

---

## Integration with Product Seeding

When creating new products, populate `searchTags` automatically:

```typescript
function generateSearchTags(product: Partial<Product>): string[] {
  const tags: string[] = [];

  // Add material type
  if (product.materialType) tags.push(product.materialType);

  // Add color and color tags
  if (product.color) {
    tags.push(...product.color.toLowerCase().split(/\s+/));
  }
  if (product.colorTags) {
    tags.push(...product.colorTags.map((t) => t.toLowerCase()));
  }

  // Add characteristics
  if (product.characteristics) {
    Object.entries(product.characteristics).forEach(([key, value]) => {
      if (value) tags.push(key);
    });
  }

  // Add finish
  if (product.finish) tags.push(product.finish);

  // Add categories
  if (product.categories) {
    tags.push(...product.categories);
  }

  // Deduplicate and clean
  return Array.from(new Set(tags))
    .filter((tag) => tag.length > 0)
    .map((tag) => tag.toLowerCase());
}

// Usage when creating products
const newProduct = {
  name: 'Premium Black Granite',
  color: 'Midnight Black',
  colorTags: ['black', 'charcoal', 'dark'],
  characteristics: {
    veining: true,
    speckled: true,
    metallic: true,
  },
  finish: 'polished',
  // ...
};

newProduct.searchTags = generateSearchTags(newProduct);
```

---

## Firestore Index Requirements

For optimal performance with complex queries, create these Firestore composite indexes:

**Index 1:**

```
Collection: products
Fields indexed:
- materialType (Ascending)
- characteristics.speckled (Ascending)
- visibility (Ascending)
```

**Index 2:**

```
Collection: products
Fields indexed:
- characteristics.veining (Ascending)
- pricePerSqFt (Ascending)
- visibility (Ascending)
```

**Index 3:**

```
Collection: products
Fields indexed:
- searchTags (Array)
- visibility (Ascending)
- pricePerSqFt (Ascending)
```

---

## Performance Notes

1. **Characteristics queries are fast** - Direct boolean field comparison
2. **Multiple characteristic queries (OR)** - Must union results in client code
3. **SearchTags queries** - Efficient for free-text like searches
4. **Limits on where clauses** - Max ~5 equality constraints per query
5. **Complex filtering** - Use client-side JavaScript filtering for full flexibility

---

## Testing Queries

```typescript
// Test advanced search
const results = await advancedProductSearch({
  materialTypes: ['granite', 'marble'],
  finishes: ['polished'],
  characteristics: ['veining', 'speckled'],
  minPrice: 400,
  maxPrice: 1500,
  colorKeyword: 'black',
});

console.log(`Found ${results.length} products`);
results.forEach((p) => {
  console.log(`${p.name} - TTD ${p.pricePerSqFt}/sq ft`);
});
```
