# Threadz — separate storefront and admin site

- `threadz/` — customer-facing fashion storefront, customer accounts, bag and checkout.
- `admin-site/` — separate private admin website with Overview, Products, Orders, Users and Settings.

## Vercel projects

| Project | Root Directory | Role |
|---|---|---|
| `threadz` | `threadz` | Customer shop |
| `threadz-admin` | `admin-site` | Admin dashboard |

Both projects build with `npm install`, `npm run build`, output `dist`.

The sites share the Firebase project configured by the storefront. Admin sign-in checks `users/{uid}.role === admin`. Assign the role only to trusted staff in Firebase Console. Firestore rules in `threadz/firestore.rules` govern customer data and product permissions.

The admin portal includes overview metrics, product create/edit/delete, order listing, and a searchable user directory. Removing a user profile does not delete the Firebase Authentication identity or order history. Online UPI/app payments require an active gateway; a displayed payment option alone does not collect money.