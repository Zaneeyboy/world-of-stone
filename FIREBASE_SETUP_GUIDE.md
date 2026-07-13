# Firebase Setup Guide for World of Stone

**Project**: ians-granite  
**Date**: 2026-07-02

---

## PART 1: Publish Firestore Security Rules (2 minutes)

### Instructions:

1. Go to: https://console.firebase.google.com/project/ians-granite/firestore/rules
2. Sign in with your Google account (if not already signed in)
3. Click on the **Rules** tab at the top
4. Replace ALL existing rules with this code:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Public catalog — anyone can read
    match /products/{id} {
      allow read: if true;
      allow write: if request.auth != null;
    }

    match /projects/{id} {
      allow read: if true;
      allow write: if request.auth != null;
    }

    match /promotions/{id} {
      allow read: if true;
      allow write: if request.auth != null;
    }

    // Admin-only collections
    match /jobs/{id} {
      allow read, write: if request.auth != null;
    }

    match /clients/{id} {
      allow read, write: if request.auth != null;
    }

    match /leads/{id} {
      allow read, write: if request.auth != null;
    }

    match /invoices/{id} {
      allow read, write: if request.auth != null;
    }

    match /counters/{id} {
      allow read, write: if request.auth != null;
    }

    // Analytics — public create for fire-and-forget tracking; auth for reads
    match /analytics_events/{id} {
      allow create: if true;
      allow read, update, delete: if request.auth != null;
    }

    // Deny everything else
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

5. Click **Publish**
6. Wait for the message: **"Rules updated successfully"**
7. ✅ **PART 1 COMPLETE**

---

## PART 2: Create Admin User (2 minutes)

### Instructions:

1. In Firebase Console, click **Authentication** (left sidebar)
2. Click the **Users** tab
3. Click **+ Add User** button (top right)
4. Enter:
   - **Email**: `admin@worldofstone.test`
   - **Password**: `WorldOfStone#2026Test` (or choose your own secure password)
5. Click **Create user**
6. ✅ **PART 2 COMPLETE**

**Important**: Save these credentials! You'll use them to log in at `/admin/login`

---

## PART 3: Seed Sample Products (10 minutes)

### Option A: Firebase Console (Recommended for this first setup)

#### Create `products` Collection

1. Go to: https://console.firebase.google.com/project/ians-granite/firestore/data
2. Click **+ Add Collection**
3. Enter Collection ID: `products`
4. Click **Next**
5. Follow instructions below to add each product

#### Add Product 1: Premium Black Granite

1. Click **Auto ID** to generate a document ID automatically
2. Add these fields using the "Add field" button:

| Field           | Type      | Value                                                                                         |
| --------------- | --------- | --------------------------------------------------------------------------------------------- |
| `name`          | string    | `Premium Black Granite`                                                                       |
| `slug`          | string    | `premium-black-granite`                                                                       |
| `description`   | string    | `High-quality black granite with gold flecks`                                                 |
| `materialType`  | string    | `granite`                                                                                     |
| `color`         | string    | `Black`                                                                                       |
| `pricePerSqFt`  | number    | `850`                                                                                         |
| `pricePerSheet` | number    | `12750`                                                                                       |
| `featured`      | boolean   | `true`                                                                                        |
| `visibility`    | string    | `public`                                                                                      |
| `availability`  | string    | `in_stock`                                                                                    |
| `viewCount`     | number    | `0`                                                                                           |
| `inquiryCount`  | number    | `0`                                                                                           |
| `rankOrder`     | number    | `1`                                                                                           |
| `images`        | array     | Click `Add array item`, then add: `https://images.unsplash.com/photo-1552321554-5fefe8c9ef14` |
| `createdAt`     | timestamp | (click "Server timestamp")                                                                    |
| `updatedAt`     | timestamp | (click "Server timestamp")                                                                    |

3. Click **Save**

#### Add Product 2: Elegant White Marble

1. Click **+ Add Document** in the products collection
2. Click **Auto ID**
3. Add fields:

| Field           | Type      | Value                                                          |
| --------------- | --------- | -------------------------------------------------------------- |
| `name`          | string    | `Elegant White Marble`                                         |
| `slug`          | string    | `elegant-white-marble`                                         |
| `description`   | string    | `Pure white marble perfect for luxury installations`           |
| `materialType`  | string    | `marble`                                                       |
| `color`         | string    | `White`                                                        |
| `pricePerSqFt`  | number    | `1200`                                                         |
| `pricePerSheet` | number    | `18000`                                                        |
| `featured`      | boolean   | `true`                                                         |
| `visibility`    | string    | `public`                                                       |
| `availability`  | string    | `in_stock`                                                     |
| `viewCount`     | number    | `0`                                                            |
| `inquiryCount`  | number    | `0`                                                            |
| `rankOrder`     | number    | `2`                                                            |
| `images`        | array     | `https://images.unsplash.com/photo-1598300042247-d088f8ab3a91` |
| `createdAt`     | timestamp | (server timestamp)                                             |
| `updatedAt`     | timestamp | (server timestamp)                                             |

4. Click **Save**

#### Add Product 3: Modern Gray Quartz

1. Click **+ Add Document**
2. Click **Auto ID**
3. Add fields:

| Field           | Type      | Value                                                          |
| --------------- | --------- | -------------------------------------------------------------- |
| `name`          | string    | `Modern Gray Quartz`                                           |
| `slug`          | string    | `modern-gray-quartz`                                           |
| `description`   | string    | `Engineered quartz with modern gray finish`                    |
| `materialType`  | string    | `quartz`                                                       |
| `color`         | string    | `Gray`                                                         |
| `pricePerSqFt`  | number    | `650`                                                          |
| `pricePerSheet` | number    | `9750`                                                         |
| `featured`      | boolean   | `true`                                                         |
| `visibility`    | string    | `public`                                                       |
| `availability`  | string    | `in_stock`                                                     |
| `viewCount`     | number    | `0`                                                            |
| `inquiryCount`  | number    | `0`                                                            |
| `rankOrder`     | number    | `3`                                                            |
| `images`        | array     | `https://images.unsplash.com/photo-1565211267498-175c2f1f1d1e` |
| `createdAt`     | timestamp | (server timestamp)                                             |
| `updatedAt`     | timestamp | (server timestamp)                                             |

4. Click **Save**

✅ **PART 3 COMPLETE**

---

## PART 4: Test Local Development Server (30 minutes)

Once you've completed Parts 1-3, come back here and we'll test the dev server.

### Test Checklist:

- [ ] Start dev server: `npm run dev`
- [ ] Admin login at http://localhost:3000/admin
- [ ] Products page shows seeded products
- [ ] Create a test product
- [ ] Test other admin pages
- [ ] Test public site (catalog, product detail, contact)
- [ ] Mobile responsiveness

---

## PART 5: Verification (15 minutes)

```bash
# Build check
npm run build

# Test suite (should show 26/26 passing)
node run-tests.js

# TypeScript check (should show no errors)
npx tsc --noEmit
```

---

## Project Credentials

**Firebase Project**: ians-granite  
**Admin Email**: admin@worldofstone.test  
**Admin Password**: WorldOfStone#2026Test

**Environment File**: `.env.local` (already configured with Firebase credentials)

---

## Next Steps After Setup

1. ✅ Publish Security Rules
2. ✅ Create Admin User
3. ✅ Seed Sample Products
4. ✅ Test Dev Server
5. ⏭️ Run Build & Tests
6. ⏭️ Deploy to Production

---

## Troubleshooting

**Q: "Rules didn't publish"**  
A: Make sure you're in the correct Firebase project (ians-granite). Check that all the code was pasted correctly.

**Q: "Admin login not working"**  
A: Verify the email/password match what you entered. Check browser console for errors.

**Q: "Products not showing in admin panel"**  
A: Make sure the `products` collection was created and products have `visibility: "public"` field.

---

**Questions?** Check the BRIEF.md file for complete project documentation.
