# Meal Bridge Admin Access

The admin frontend is available at:

- `http://localhost:3000/admin`
- `http://localhost:3000/admin/dashboard`

Sign in with the normal email/password login page. Accounts with `isAdmin: true` are sent to the admin dashboard after login. Other accounts are sent to the user homepage and cannot open admin pages.

## Grant admin access to your own account (local development only)
c
1. Open MongoDB Compass and connect to `mongodb://127.0.0.1:27017`.
2. Open the `mealbridge` database and the users collection (the collection name may be `users`).
3. Find the exact account that should be the administrator by its email.
4. Edit that user's document and set `isAdmin` to the Boolean value `true` (not the string `"true"`). Save the document.
5. Log out of Meal Bridge, then log in again so the app receives a fresh login token and user profile.
6. Open `http://localhost:3000/admin/dashboard`.

Do not set `isAdmin: true` for ordinary users or expose public registration that grants admin permissions. Admin API endpoints also enforce admin authorization on the server.
