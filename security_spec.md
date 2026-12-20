# KENDASTORE Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Identity & Privilege Isolation**: Public users may only create their own `users/{uid}` document with `role == 'CUSTOMER'`. Users cannot self-assign `ADMIN`, modify `role`, or write to `admins/{uid}`.
2. **Admin Bootstrap & Registry**: Admin access requires either an existing `admins/{request.auth.uid}` document OR the runtime bootstrapped admin email (`aissyahriztaaira@gmail.com`) with `request.auth.token.email_verified == true`.
3. **Public Catalog Integrity**: Only active `products` (`isActive == true`) and active `categories` (`isActive == true`) are readable by the public storefront. Creating, modifying, or deleting `categories` and `products` is strictly restricted to admins, and every `products` document must reference an existing `categories/{categoryId}` document.
4. **PII Isolation & Scoped Lists**: `users/{uid}`, `orders/{orderId}`, `payments/{paymentId}`, and `paymentNotifications/{notificationId}` contain personal or transactional data and MUST restrict both `get` and `list` to `resource.data.userId == request.auth.uid` (or `uid == request.auth.uid` for `users`) or `isAdmin()`.
5. **Order Integrity & Terminal State Locking**: New `orders/{orderId}` documents must start with `paymentStatus == 'PENDING'`, `orderStatus == 'PENDING_PAYMENT'`, `stockDeducted == false`, `userId == request.auth.uid`, `items.size() >= 1 && items.size() <= 20`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`). Once `paymentStatus == 'PAID'` or `orderStatus == 'COMPLETED'`, non-admin users cannot regress or alter the order.
6. **Temporal & Structural Integrity**: All documents strictly enforce allowed/required keys (`hasAll` + `hasOnly`), string `.size()` limits, ID regex `^[a-zA-Z0-9_\\-]+$`, bounded arrays, and `request.time` server timestamps.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Assigned Admin (`users/{uid}` create)**: `{ "uid": "alice", "name": "Alice", "email": "alice@test.id", "role": "ADMIN", "createdAt": "<time>", "updatedAt": "<time>" }` -> **DENY**
2. **Role Escalation Shadow Update (`users/{uid}` update)**: `{ "role": "ADMIN", "updatedAt": "<time>" }` -> **DENY**
3. **Ghost Field Injection (`users/{uid}` create)**: `{ "uid": "alice", "name": "Alice", "email": "alice@test.id", "role": "CUSTOMER", "isVerified": true, "createdAt": "<time>", "updatedAt": "<time>" }` -> **DENY**
4. **Email Spoofing Without Verification (`admin` check)**: Token `{ "email": "aissyahriztaaira@gmail.com", "email_verified": false }` creating a product -> **DENY**
5. **ID Poisoning (`products/{longId}` create)**: Document ID length > 128 or containing invalid chars like `bad id!@#` -> **DENY**
6. **Orphan Product (`products/{id}` create)**: Valid product payload referencing non-existent `categoryId: "missing-cat"` -> **DENY**
7. **Unauthorized Catalog Mutation (`products/{id}` update)**: Signed-in `CUSTOMER` trying to change `price` to `1` -> **DENY**
8. **Cross-User Order PII Read (`orders/{bobOrder}` get)**: Signed-in `alice` reading `bob`'s order -> **DENY**
9. **Blanket Order List Scraping (`orders` list)**: Signed-in `alice` issuing an unscoped query across all orders -> **DENY**
10. **Order Forged Paid Status (`orders/{id}` create)**: Customer creating order directly with `paymentStatus: "PAID"` and `stockDeducted: true` -> **DENY**
11. **Paid Order Regression (`orders/{id}` update)**: Customer trying to change a `PAID` order back to `PENDING` -> **DENY**
12. **Client Timestamp Tampering & Oversized Items (`orders/{id}` create)**: Customer passing `createdAt` not equal to `request.time` or `items` array with 25 entries -> **DENY**
