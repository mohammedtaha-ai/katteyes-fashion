# Katteyes Mobile App v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship an Arabic RTL Flutter storefront in `mobile/` where a customer can browse, order through WhatsApp and follow orders, on the existing Laravel API.

**Architecture:** Feature folders over a small core (theme, network, storage). The API client is generated from `api/openapi.json`; repositories wrap it and turn failures into one `AppFailure` type. Riverpod holds state, go_router owns navigation with a five-tab shell.

**Tech Stack:** Flutter 3.44.4 / Dart 3.12.2, flutter_riverpod 3, go_router 18, dio 5, swagger_parser (dev), flutter_secure_storage, shared_preferences, cached_network_image 4, url_launcher, mocktail. Backend: Laravel 13, PHPUnit 12.

**Spec:** `docs/superpowers/specs/2027-01-01-mobile-app-design.md`. Mockup source of truth for layout: https://claude.ai/artifact/JnPUMNGhoQ6t6tdwQUy7cA

**Branch:** the user chose to build this on `feature/admin-phase-1c-dashboard`, together with Admin Phase 1C, which provides `api/openapi.json`, `scripts/generate-api.sh` and the CI drift check used here. Do not create another branch or worktree.

## Global Constraints

- PHP and Node tooling runs only through `docker compose exec`. Flutter runs on the Windows host.
- Backend tests ALWAYS use the isolated flags, or they can reach the dev database. Referred to below as `APITEST`:
  `MSYS_NO_PATHCONV=1 docker compose exec -T -e APP_ENV=testing -e DB_CONNECTION=sqlite -e DB_DATABASE=:memory: -e CACHE_STORE=array -e SESSION_DRIVER=array -e QUEUE_CONNECTION=sync -e MAIL_MAILER=array api php artisan test`
- MySQL is published on host port 3307 (`DB_PORT=3307 docker compose up -d`); 3306 belongs to the host's own mysqld.
- No handwritten endpoint paths or response models in `mobile/`. After any API change run `scripts/generate-api.sh` and commit its output.
- Generated Dart lives in `mobile/lib/api/generated/`, committed, never hand-edited.
- All UI copy lives in `mobile/lib/core/strings.dart` (`AppStrings`), Arabic, feminine address. No Arabic literals in widgets.
- Colours come only from `AppColors`: ink `#0F172A`, gold `#E5A83B`, brown `#92500A`, muted `#566074`, line `#E4E7EC`, surface `#F4F2EE`, whatsapp `#0B6B4B`, white.
- Application id `com.katteyes.fashion`. Minimum touch target 48×48. Layouts hold at 360 dp width and text scale 1.3.
- Existing Arabic API messages are literal and shown as received for 422 and login 401 responses.
- Each task appends to `docs/codebase/roadmap/functions.md` and updates `.superpowers/sdd/2027-01-01-mobile-app-v1/progress.md`.
- Commits end with `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`. `main` is protected: deliver by PR, and the user merges.

## Review Focus

1. Connection drops after the server stored the order: retry returns the same order, never a second one (Tasks 1, 7).
2. A cart saved days ago holds a product since disabled or repriced: clear message, cart kept, server total shown (Tasks 1, 7).
3. Double tap on confirm sends one request (Task 7).
4. A slow earlier search finishes after a newer one: newer results stay (Task 4).
5. The token is revoked while the app is open: session clears, cart and wishlist survive, no redirect loop (Task 3).

## File Structure

```
mobile/lib/
  main.dart, app.dart, router.dart
  api/generated/                    generated client
  core/  strings.dart theme.dart format.dart failure.dart network.dart storage.dart colors_map.dart
  widgets/  product_card.dart state_views.dart primary_button.dart app_image.dart
  features/
    auth/     session.dart login_screen.dart register_screen.dart
    catalog/  catalog_repository.dart home_screen.dart browse_screen.dart
    product/  product_screen.dart
    wishlist/ wishlist.dart wishlist_screen.dart
    cart/     cart.dart cart_screen.dart
    checkout/ checkout_controller.dart checkout_screen.dart done_screen.dart
    account/  account_repository.dart account_screen.dart
mobile/test/                        mirrors lib/
```

---

### Task 1: Backend support for the app

**Files:**
- Create: migration `add_client_reference_to_orders_table`; `api/tests/Feature/Mobile/MobileApiSupportTest.php`
- Modify: `api/app/Http/Controllers/Api/V1/{OrderController,ProductController,CategoryController,AuthController}.php`, `api/app/Actions/CreateOrderAction.php`, `api/app/Http/Requests/StoreOrderRequest.php`, `api/app/Http/Resources/CategoryResource.php`, `api/app/Models/Order.php`, `api/routes/api.php`, `api/openapi.json`, `web/src/api/generated/`

**Interfaces:**
- Produces: `POST /orders` accepts optional `client_reference` (uuid) and recognises an optional bearer token; `GET /products?sort=newest`; `image_url: string|null` on public categories; `DELETE /auth/account` with `{password}` → 204.

- [ ] **Step 1: Write failing tests.** Authenticate with a real token, `$this->withToken($user->createToken('t')->plainTextToken)`, never `Sanctum::actingAs`, which hides the bug.
  - `test_order_with_bearer_token_belongs_to_the_user`: no `customer_email` sent → 201, `orders.user_id === $user->id`, and it appears in `GET my/orders`
  - `test_guest_order_still_requires_email`: 422, `البريد مطلوب للطلبات بدون حساب`
  - `test_order_lookup_with_bearer_token_works_for_owner_and_404s_for_others`
  - `test_repeated_client_reference_returns_the_same_order`: two identical posts → same `order_number`, `Order::count() === 1`, items not duplicated
  - `test_client_reference_of_another_customer_is_not_disclosed`: 422 and no order data
  - `test_inactive_product_is_rejected`: 422, `أحد المنتجات غير متوفر`
  - `test_products_sort_newest_orders_by_created_at_then_id_desc`; without `sort` the response order is unchanged
  - `test_category_image_is_newest_active_product_image_or_null`, with a query-count assertion that does not grow with category count
  - `test_account_deletion_requires_correct_password`: wrong → 422, user kept
  - `test_account_deletion_removes_user_and_tokens_but_keeps_orders`: `user_id` null, order row kept
  - `test_admin_cannot_delete_own_account_here`: 403
- [ ] **Step 2:** `APITEST --filter=MobileApiSupportTest` → new behaviours FAIL. Record whether the bearer-token test fails; if it passes, drop that fix and say so in the report.
- [ ] **Step 3: Implement.** Resolve the optional user through the `sanctum` guard for both public order routes, in the request rules and the action alike. `client_reference` is a nullable unique uuid column; on a unique-key race, re-read and return the stored order. It is matched only when the order has the same user (or, for guests, the same email).
- [ ] **Step 4:** `APITEST --filter=MobileApiSupportTest` → PASS. Then `APITEST tests/Unit` and `APITEST tests/Feature` concurrently → 0 failures.
- [ ] **Step 5:** Run `docker compose exec -T api php artisan migrate` on the dev database (additive, one nullable column). Run `scripts/generate-api.sh`. Check in the spec that Product, Category, Order, auth and validation-error schemas are fully typed; improve the PHP types where they are not. Run web tests, lint and build → pass.
- [ ] **Step 6:** Commit `feat(api): support mobile ordering, newest sort, category images and account deletion`.

### Task 2: Flutter project, theme, generated client, CI

**Files:**
- Create: `mobile/` via `flutter create --org com.katteyes --project-name katteyes --platforms android,ios mobile`, then set the application id; `core/{strings,theme,format,colors_map}.dart`, `widgets/{primary_button,state_views,app_image}.dart`, `app.dart`, `mobile/assets/fonts/Tajawal-*.ttf` with its OFL licence
- Modify: `scripts/generate-api.sh`, `.github/workflows/ci.yml`, `CLAUDE.md` (stack line, host-Flutter exception, mobile commands)
- Test: `mobile/test/core/format_test.dart`, `mobile/test/core/colors_map_test.dart`, `mobile/test/widgets/state_views_test.dart`

**Interfaces:**
- Produces: `String formatYer(num amount)`, `String arabicDigits(Object value)`, `String formatOrderDate(DateTime utc)` (Yemen time), `Color? colorForName(String name)`, `class AppColors`, `class AppStrings`, `ThemeData buildTheme()`, `PrimaryButton({required String label, VoidCallback? onPressed, bool busy, Widget? icon, Color? color})`, `LoadingView`, `ErrorView({required String message, required VoidCallback onRetry})`, `EmptyView({required String message, String? actionLabel, VoidCallback? onAction})`, `AppImage(String? url, {BoxFit fit, String? label})`.

- [ ] **Step 1: Failing tests**

```dart
expect(formatYer(45000), '٤٥٬٠٠٠ ر.ي');
expect(formatYer(1052.5), '١٬٠٥٢٫٥ ر.ي');
expect(formatYer(0), '٠ ر.ي');
expect(formatOrderDate(DateTime.utc(2026, 12, 31, 21, 30)), '١ يناير ٢٠٢٧');
expect(colorForName(' كحلي داكن '), isNotNull);
expect(colorForName('لون غير معروف'), isNull);
```
  Widget tests: `ErrorView` retry fires once per tap; `PrimaryButton(busy: true)` ignores taps and shows progress; `AppImage(null)` shows the placeholder.
- [ ] **Step 2:** `flutter test` in `mobile/` → FAIL.
- [ ] **Step 3: Implement.** Port the values of `colorToHex` from `web/src/components/product/SmartProductCard.tsx`. Force `Directionality.rtl` and locale `ar`. Add dependencies with `flutter pub add` and keep the versions pub resolves for Dart 3.12.2: the latest swagger_parser needs Dart 3.13, so an earlier release is expected. Java is not on PATH, so do not use `openapi_generator`.
- [ ] **Step 4:** Extend `scripts/generate-api.sh` to also generate `mobile/lib/api/generated/`. Running it twice leaves no git diff.
- [ ] **Step 5:** Add a CI job named `Mobile checks`, pinned to Flutter 3.44.4: `flutter pub get`, drift check, `dart format --set-exit-if-changed` (excluding generated), `flutter analyze`, `flutter test`. Leave existing job names unchanged. Do not change branch protection.
- [ ] **Step 6:** `flutter analyze && flutter test` → no issues, all pass. Commit `feat(mobile): scaffold Flutter app with brand theme and generated API client`.

### Task 3: Network, failures and session

**Files:**
- Create: `core/{failure,network,storage}.dart`, `features/auth/{session,login_screen,register_screen}.dart`, `router.dart`
- Test: `test/core/failure_test.dart`, `test/core/network_test.dart`, `test/features/auth/session_test.dart`, `test/features/auth/login_screen_test.dart`

**Interfaces:**
- Consumes: generated client, `AppStrings`, `PrimaryButton`.
- Produces:

```dart
enum FailureKind { offline, timeout, unauthorized, notFound, validation, rateLimited, server }
class AppFailure implements Exception { final FailureKind kind; final String message; final Map<String, String> fields; }
AppFailure toFailure(Object error);
final dioProvider; final apiProvider;          // base URL: --dart-define=API_BASE_URL, default http://localhost:8000/api/v1
abstract class TokenStore { Future<String?> read(); Future<void> write(String token); Future<void> clear(); }
final sessionProvider; // AsyncNotifier<User?>: login(email, password), register(name, email, password), logout(), deleteAccount(password), expire()
```

- [ ] **Step 1: Failing tests**
  - `toFailure`: no connection → `offline`; receive timeout → `timeout`; 422 → `validation` with the first message per field; 429 → `rateLimited`; 500 and non-JSON bodies → `server` with our own copy, never raw server text
  - the bearer header is sent only when a token exists, and never to another host
  - 401 on a protected call clears the token once, sets the session to null, and leaves cart and wishlist storage untouched; 401 on login shows `بيانات الدخول غير صحيحة` and does not expire anything
  - start-up offline with a stored token keeps the token and lets browsing work
  - logout clears locally even when the request fails
  - login screen: field errors under their fields; after login the user returns to the page that asked for it; register sends `password_confirmation`, and passwords under 8 characters are stopped before sending
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Never log headers or bodies. Timeouts: connect 10 s, receive 20 s.
- [ ] **Step 4:** `flutter analyze && flutter test` → pass. Commit `feat(mobile): add API networking, session and auth screens`.

### Task 4: Home and browse

**Files:**
- Create: `features/catalog/{catalog_repository,home_screen,browse_screen}.dart`, `widgets/product_card.dart`, five-tab shell in `router.dart`
- Test: `test/features/catalog/{browse_controller,home_screen,browse_screen}_test.dart`

**Interfaces:**
- Produces: `CatalogRepository.categories()`, `.products({String? category, String? query, bool newest, int page})`, `.product(String slug)`; `browseProvider` with `setCategory(String? slug)`, `setQuery(String q)`, `loadMore()`, `refresh()`; `ProductCard({required Product product})`. Routes `/`, `/browse?category=&focus=1`, `/wishlist`, `/cart`, `/account`, `/product/:slug`, `/checkout`, `/done`, `/login`, `/register`.

- [ ] **Step 1: Failing tests**
  - query waits 400 ms; an older response arriving after a newer one is discarded
  - `loadMore` stops at the last page, never runs twice at once, adds no duplicate product ids; its failure keeps loaded items and offers retry
  - changing category resets to page 1
  - home shows the newest product as hero, categories with `image_url` or an initial-letter fallback, and the newest grid; one failing section does not blank the other
  - empty search shows `ما لقينا نتائج. جرّبي كلمة ثانية.`
  - tabs keep their scroll position; Android back from another tab goes to home first
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement to the mockup's الرئيسية and الأقسام screens.
- [ ] **Step 4:** Tests at 360×640 and text scale 1.3 report no overflow. Commit `feat(mobile): add home and browse screens`.

### Task 5: Product and wishlist

**Files:**
- Create: `features/product/product_screen.dart`, `features/wishlist/{wishlist,wishlist_screen}.dart`
- Test: matching files under `test/features/`

**Interfaces:**
- Consumes: `CatalogRepository.product`, `cartProvider.add` (Task 6 signature below; build against it with a fake).
- Produces: `wishlistProvider` (`List<SavedProduct>`, `toggle(Product)`, `contains(int id)`), `SavedProduct {int id; String slug; String name; double price; String? imageUrl;}` stored under `katteyes_wishlist_v1`.

- [ ] **Step 1: Failing tests**
  - first colour and size are preselected, and the added line carries the chosen ones
  - missing colours or sizes hide that selector and use `الافتراضي` / `مقاس موحد`
  - an unmapped colour renders its name without a swatch; selected state is exposed to screen readers
  - no images shows a placeholder and no page counter; several images swipe and the counter follows
  - 404 shows "المنتج لم يعد متوفرًا" with a link to browse
  - wishlist survives restart, and corrupt stored JSON yields an empty list, not a crash
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement to the mockup's المنتج and المفضلة. **Step 4:** Tests pass. Commit `feat(mobile): add product details and wishlist`.

### Task 6: Cart

**Files:**
- Create: `features/cart/{cart,cart_screen}.dart`
- Test: `test/features/cart/{cart,cart_screen}_test.dart`

**Interfaces:**
- Produces: `CartLine {int productId; String slug; String name; double unitPrice; String? imageUrl; String color; String size; int quantity;}`; `cartProvider`: `add(Product, {required String color, required String size, int quantity = 1})`, `setQuantity(CartLine, int)`, `remove(CartLine)`, `restore(CartLine, int index)`, `clear()`; `cartTotalProvider`, `cartCountProvider`. Stored under `katteyes_cart_v1`.

- [ ] **Step 1: Failing tests**
  - same product, colour and size merges; a different size is a new line
  - quantity stays within 1–99; a 51st distinct line is refused with a message (API limit 50)
  - total of 45000×1 + 21000×2 is 87000; the tab badge counts pieces
  - remove offers undo and restores the same position
  - persists across restart; corrupt JSON gives an empty cart
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement to the mockup's السلة. **Step 4:** Tests pass. Commit `feat(mobile): add persistent cart`.

### Task 7: Checkout and WhatsApp

**Files:**
- Create: `features/checkout/{checkout_controller,checkout_screen,done_screen}.dart`
- Modify: `mobile/android/app/src/main/AndroidManifest.xml` and `mobile/ios/Runner/Info.plist` (link queries), `mobile/android/app/src/debug/AndroidManifest.xml` (cleartext in debug only)
- Test: `test/features/checkout/{checkout_controller,checkout_screen,done_screen}_test.dart`

**Interfaces:**
- Consumes: `cartProvider`, `sessionProvider`, generated orders client, `client_reference` from Task 1.
- Produces: `checkoutProvider.submit(CheckoutForm)` → `Order`; `linkLauncherProvider` (`Future<bool> Function(Uri)`).

- [ ] **Step 1: Failing tests**
  - two quick taps send one request
  - a timeout keeps cart and form and shows "ما وصلنا رد من المتجر. اضغطي إعادة المحاولة، ولن يتكرر طلبك."; retry sends the SAME `client_reference`; it survives an app restart; editing cart or form after a definite rejection creates a new one
  - `أحد المنتجات غير متوفر` names the affected line using the `items.N` index, and the cart is kept
  - 422 field errors appear under their fields; name ≤ 100, address ≤ 1000, notes ≤ 1000
  - email is required for guests and prefilled for signed-in users
  - success clears the cart only after the response, opens `whatsapp_link` once, and replaces the route so back does not return to checkout
  - the done screen shows the server's order number and total; a failed launch leaves the button usable and shows the order number to copy
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement to the mockup, plus the WhatsApp button on the done screen. **Step 4:** Tests pass. Commit `feat(mobile): add checkout with WhatsApp confirmation`.

### Task 8: Account and orders

**Files:**
- Create: `features/account/{account_repository,account_screen}.dart`
- Test: `test/features/account/account_screen_test.dart`

**Interfaces:**
- Consumes: `sessionProvider`, generated my-orders client, `formatOrderDate`. Produces: `myOrdersProvider` (20 per page).

- [ ] **Step 1: Failing tests**
  - signed out: login and register actions, no orders request sent
  - statuses map to جديد، مؤكد، انشحن، وصل; `cancelled` shows "ملغي" without the progress bar
  - more orders load on scroll; pull to refresh; empty state links to browse
  - an order opens its items, total and a WhatsApp button
  - logout asks first; account deletion asks for the password, states that it is permanent, and returns to a signed-out account screen
  - another user signing in never sees the previous user's cached orders
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement to the mockup's حسابي وطلباتي. **Step 4:** Tests pass. Commit `feat(mobile): add account, order tracking and account deletion`.

### Task 9: Verify on a device

**Files:**
- Create: `mobile/README.md` (run, generate, build), app icon and splash from the brand colours
- Modify: `docs/codebase/roadmap/functions.md`

- [ ] **Step 1:** Start the `Pixel_9_Pro_XL` emulator and the API, then `adb reverse tcp:8000 tcp:8000` so API and storage image URLs on `localhost:8000` both work.
- [ ] **Step 2:** `flutter run`, then walk through and screenshot all 8 mockup screens plus login and register. Compare each with the mockup and fix differences.
- [ ] **Step 3:** Place one guest order and one signed-in order on the dev database. Confirm the second appears in طلباتي and both WhatsApp messages are correct. Do not send the messages. Record both order numbers so the user can remove them.
- [ ] **Step 4:** Turn on airplane mode: browse, product, and checkout each show their error and recover.
- [ ] **Step 5:** `flutter build apk --release --dart-define=API_BASE_URL=https://example.invalid/api/v1` → builds. Confirm the release manifest forbids cleartext. No signing key is created or committed.
- [ ] **Step 6:** Backend Unit and Feature, web tests, web lint and build, `flutter analyze`, `flutter test` → all pass. Two heavy commands at a time at most.
- [ ] **Step 7:** Commit `docs(mobile): add run guide and v1 verification`, push, and open a PR for the user to review. After it merges, ask the user whether to add `Mobile checks` to the required checks on `main`.
