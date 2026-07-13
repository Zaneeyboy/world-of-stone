# Firebase CLI Setup Commands

## Step 1: Verify Installation

```bash
firebase --version
```

Expected output: `Firebase CLI version X.X.X`

---

## Step 2: Deploy Firestore Security Rules

Run this command to publish the rules:

```bash
firebase deploy --only firestore:rules --project ians-granite
```

Expected output:

```
=== Deploying to 'ians-granite'...

i  deploying firestore
i  cloud.firestore: checking firestore.rules for compilation errors...
✔  cloud.firestore: rules file compiled successfully
i  firestore: uploading rules...
✔  Deploy complete!

Project Console: https://console.firebase.google.com/project/ians-granite
```

---

## Step 3: Create Admin User (Firebase Console)

After rules are deployed, do this in the Firebase Console UI:

1. Go to: https://console.firebase.google.com/project/ians-granite/authentication/users
2. Click **+ Add User** button
3. Enter:
   - **Email**: `admin@worldofstone.test`
   - **Password**: `WorldOfStone#2026Test`
4. Click **Create user**

---

## Step 4: Seed Sample Data (Firebase Console UI)

1. Go to: https://console.firebase.google.com/project/ians-granite/firestore/data
2. Click **+ Add Collection**
3. Collection ID: `products`
4. Add documents with these fields:

### Product 1: Premium Black Granite

```
name: "Premium Black Granite"
slug: "premium-black-granite"
materialType: "granite"
color: "Black"
pricePerSqFt: 850
pricePerSheet: 12750
featured: true
visibility: "public"
availability: "in_stock"
rankOrder: 1
images: ["https://images.unsplash.com/photo-1552321554-5fefe8c9ef14"]
viewCount: 0
inquiryCount: 0
```

### Product 2: Elegant White Marble

```
name: "Elegant White Marble"
slug: "elegant-white-marble"
materialType: "marble"
color: "White"
pricePerSqFt: 1200
pricePerSheet: 18000
featured: true
visibility: "public"
availability: "in_stock"
rankOrder: 2
images: ["https://images.unsplash.com/photo-1598300042247-d088f8ab3a91"]
viewCount: 0
inquiryCount: 0
```

### Product 3: Modern Gray Quartz

```
name: "Modern Gray Quartz"
slug: "modern-gray-quartz"
materialType: "quartz"
color: "Gray"
pricePerSqFt: 650
pricePerSheet: 9750
featured: true
visibility: "public"
availability: "in_stock"
rankOrder: 3
images: ["https://images.unsplash.com/photo-1565211267498-175c2f1f1d1e"]
viewCount: 0
inquiryCount: 0
```

---

## Project Details

- **Firebase Project**: ians-granite
- **Admin Email**: admin@worldofstone.test
- **Admin Password**: WorldOfStone#2026Test
- **Dev Server**: http://localhost:3000 (already running)

---

## Next After Setup

1. Login at http://localhost:3000/admin/login
2. Test admin pages
3. Test public site
4. Run `npm run build` & `node run-tests.js`
