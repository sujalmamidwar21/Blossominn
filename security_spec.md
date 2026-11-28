# Blossom Inn Lodge — Security Specification

## 1. Data Invariants
1. Every document ID must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.
2. Customers can only read, create, and update their own `/users/{uid}` profile and cannot self-assign `staff` or `admin` roles (`role == 'customer'`).
3. Customer PII (`/customers`, `/bookings`, `/payments`) is strictly isolated: customers can only read/list documents where `userId == request.auth.uid`; active staff and admins can read operational records.
4. Staff accounts are created and modified solely by Admins in `/staff`. Customers cannot self-register as staff.
5. Staff can **only create** new records in `/customers`, `/bookings`, `/payments`, `/availability_locks`, and `/activity_logs`. Staff are strictly forbidden from updating or deleting any submitted record in `/customers`, `/bookings`, `/payments`, `/rooms`, `/pg_rooms`, `/pricing`, `/website_images`, or `/settings`.
6. `/availability_locks` contains zero customer PII so availability queries work without exposing guest contact details, and booking cancellations deactivate the corresponding lock.
7. `/price_history` and `/activity_logs` are append-only immutable audit trails; updates and deletes are denied for all roles.
8. `/website_images`, `/pricing`, `/branches`, `/rooms`, `/pg_rooms`, and `/settings` are publicly readable for booking discovery and strictly Admin-writable.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Privilege Escalation on User Registration**: Customer creates `/users/{uid}` with `role: "admin"` or `role: "staff"`.
2. **Self-Creation of Staff Record**: Non-admin user attempts to create `/staff/hack-staff` with `active: true`.
3. **Staff Modification of Customer PII**: Authenticated staff member attempts `update` on `/customers/{id}` to alter `mobile` or `aadhaar`.
4. **Staff Deletion of Booking**: Authenticated staff member attempts `delete` on `/bookings/{id}`.
5. **Staff Price Tampering**: Authenticated staff member attempts `update` on `/pricing/dhankawadi` to change `fullDayRate`.
6. **Staff Image Upload**: Authenticated staff member attempts `create` or `delete` on `/website_images/{id}`.
7. **Cross-Customer Booking Snooping**: Customer A attempts `get` or `list` on `/bookings` belonging to Customer B (`userId != request.auth.uid`).
8. **Client Price Manipulation**: Customer creates `/bookings/{id}` with `totalAmount: -500` or `bookingStatus: "Completed"`.
9. **Spoofed Unverified Admin Email**: User with unverified email (`email_verified: false`) matching admin email attempts Admin write.
10. **Shadow Field Injection**: User includes an undocumented ghost field (`isVerified: true`) in `/users/{uid}` or `/bookings/{id}` create payload.
11. **Path/ID Poisoning**: User attempts write with oversized (`> 128` chars) or invalid document ID (`../admins`).
12. **Audit Log Tampering**: User or staff attempts `update` or `delete` on `/activity_logs/{id}` or `/price_history/{id}`.
