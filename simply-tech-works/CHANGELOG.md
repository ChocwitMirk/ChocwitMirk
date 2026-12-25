# v0.25 — 2026-12-25
- Owner request: a free test appointment for checking Google Calendar. It is offered only through the owner's private test link.
- Rollback: 1321a465.

# v0.24 — 2026-12-24
- Owner request: removed the made-up content. Deleted the sample reviews, concept gallery, demo account, sample business plans and old schedule preview pages, plus the sample restaurant menu. They remain in Git history.
- Removed the "Preview" banner. `demo.js` is now `site.js` and holds only prices, the menu and the text-size button.
- Booking page: customers now write a request and send it to us by email. The page says the visit is not booked until we confirm. It takes no payment.
- Added a private calendar test for the owner. It is off until `STW_TEST_API` in `booking-config.js` has an address, and it needs a secret link that is never stored here.
- Privacy page rewritten. Terms are no longer marked as a draft; a lawyer has not reviewed them.
- Tested in headless Chromium at phone and desktop widths: every page, the email request, and the calendar test and card payment against simulated Google and Stripe. Not tested with a real Google Calendar.
- Rollback: 9debefea.

# v0.23 — 2026-12-24
- Owner decision: custom services start at $99.99. Shown on the pricing, home, business and booking pages. Each job is still priced by email before work starts.
- Rollback: 13a3cb28.

# v0.22 — 2026-12-24
- One price table, appointment times on the home and pricing pages, simpler menu and footer, clearer help answers.
- New Terms and Conditions page (`terms.html`; `policies.html` forwards to it). Owner decisions: no liability for damage, and no return, redo or warranty visits. Marked as a draft until booking opens and a lawyer has reviewed it.
- Sample reviews, concept gallery, demo account, sample business plans and learning center are no longer linked. The files are kept.
- Booking is still a preview: no payments, no real appointments.
- Rollback: a045922.

# v0.21 — 2026-12-24
- Added `office.html`, a doorway to the owner's password-protected print room on the booking server. It holds nothing private.
- Owner decisions: regular visits Sunday and Monday only, 9 AM to 6 PM; emergency evenings Tuesday-Friday after 6 PM for $100 extra, not guaranteed; $99 is non-refundable once we have gone to the location and the job is rescheduled or canceled; call before leaving, call again at the door, leave a slip, photograph it.
- Emergency requests hold the card and are charged only when the owner captures the payment in Stripe.
- Booking database decides what is booked; Google Calendar moves are copied back. Job lengths are no longer sent to the website. Cable, signage, commercial audio, projection and software are quote-only.
- Renamed to Simply Tech Service Works on every page; business email added to the contact page.
- Owner decision: sample prices updated, to be adjusted later. Printer and computer setup are now separate services. Lessons, diagnostic visits, trip charge and membership are unchanged.
- TV mounting split in two: mounting only, and mounting plus TV setup at extra cost.
- Owner decision: after a missed visit, rescheduling costs a $49 second trip charge ($148 in trip charges in total). Cancelling loses the full $99, and a later booking pays the full trip charge again. Anything paid above $99 is refunded on cancellation.
- Assumed, awaiting owner: 6-9 PM emergency window, 2 hours' emergency notice, ZIP codes.
- Owner decision: full price is paid at booking. If no one is home for a confirmed visit, keep $99 and refund everything above it. Replaces the old $50 refund / $49 retained rule. The refund amount is shown on the calendar event.
- Tested: 31 server tests against simulated Stripe and Google; demo, regular and emergency booking in headless Chromium. The page is published as a demo. The booking server is not deployed or tested with real accounts.
- Stylesheet and script links carry `?v=21` so returning visitors get the new files. Raise the number when one of them changes.
- Rollback: 456726f.

# v0.20 — 2026-12-23
- Added booking server: open times from Google Calendar, Stripe Checkout, calendar event after verified payment, automatic retry and clean-up. Not deployed.
- Booking page script moved to `book.js`. It stays a demo until `booking-config.js` has the server's address.
- Tested: 19 server tests against simulated Stripe and Google; demo and connected booking in headless Chromium, desktop and phone widths. Not tested: real Stripe, Google or Cloudflare accounts.
- Rollback: a8b52f6.

# v0.19 — 2026-12-08
- Owner-approved $99 included trip minimum, $179 printer example, $199 annual membership, future eligible labor half-price, and 15-minute no-show policy ($50 refund/$49 retention in standard area).
- Align homepage, pricing and booking estimates. Existing other sample prices retained; $99 services have no separate labor estimate. Demo only, no real membership enrollment or payments.
- Rollback: d081fcf35e5e8f6bf09a26a812b6f2ef3f5d0e97.

# v0.18 — 2026-12-08\n- Integrate sample availability directly into guest booking; exclude Sunday/Monday, past dates and same-tab reserved slots.\n- Add one-tap fictional customer details and touch-friendly form controls.\n- All bookings and payments remain simulated; no calendar or payment credentials added.\n- Verified v0.17 live service selection; v0.18 syntax checks performed before deployment.\n\n# v0.17 — 2026-12-08 — public static demo
- Preserve full v0.13 website; replace server-dependent calendar with v0.16 browser-only preview.
- Clarify fictional data and demo-only sign-in; session-scoped account data.
- Calendar clears stale choices, blocks past days and duplicate sample slots.
- Static deployment only; no real booking, payments, or calendar integration.

# v0.4 — research-led redesign (2026-12-07)
- Replaced single-page detail panels with dedicated HTML pages, shared styles, consistent navigation, breadcrumbs, service search, plain-language scope and exclusions.
- Retained four-step guest booking with service preselection, explicit required fields, review and no live transmission.
- Added help and prototype privacy pages, persistent text preference, mobile CTA and descriptive page titles. Preview intentionally noindex.
- Research: W3C older users https://www.w3.org/WAI/older-users/ ; NN/g https://www.nngroup.com/reports/senior-citizens-on-the-web/ ; Baymard https://baymard.com/research/checkout-usability ; Google https://developers.google.com/search/docs/fundamentals/seo-starter-guide ; competitor scope examples https://www.hellotech.com/us/tv-and-home-theater-connectivity-support and https://www.bestbuy.com/site/son-services/pcmcat748300648009.c?id=pcmcat748300648009 .
- Static link, duplicate ID and JS syntax checks passed. No browser rendering, screen reader or real user tests performed.
- Production contract: server owns SKU pricing, jurisdiction review, slot holds and order IDs; verified Stripe webhook confirms booking; retryable calendar and existing technician app sync. No backend implemented. Approved prices, coverage, policies, contact details and branding pending.

## v0.5
Added 11 pages: pricing, about, coverage, contact, reviews, gallery, learning, plans, policies, finder, account. Demo Google sign-in, sample history/receipt, editable session-page profile, simulated cancellation/rescheduling. Shared navigation and demo banner. No backend, real authentication, payments, or calendar/app sync. Production: Google OIDC server verification, central booking database, Stripe webhook confirmation, Google Calendar and technician app sync with retry and idempotency. All prices/reviews/coverage are fictional or illustrative.

## v0.6 — 2026-12-07
- Shared mobile collapsible navigation, current-page indicator, focus and overflow refinements across 27 pages.
- Local fictional profile persistence and booking prefill for signed-in demo users.
- Illustrative checkout pricing, explicit demo consent, local order reference and account history with demo cancellation. No card data, real authentication, calendar, or payments. Browser storage may differ for file URLs; use a local HTTP server for cross-page testing.
- Static link and JavaScript checks; interactive browser testing pending.

## v0.7 — Customer-first polish
- Clearer home page with sample starting prices, service markers, guided help and three-step overview.
- Shared card, navigation, mobile and form refinements across 27 pages.
- Booking displays starting price immediately; removes redundant fixed booking CTA on booking and account pages.
- Existing demo storage namespace retained. No live services or publication.
- Static links and script syntax checked; interactive browser testing remains pending.

## v0.8 — Visual refinement
- Refined shared color, typography, card, page header, form and footer styling across 27 pages.
- Replaced service abbreviations with matching inline SVG icons where present.
- Corrected mascot SVG viewBox capitalization; improved contrast on homepage steps.
- Preserved demo booking, account and local storage scripts unchanged.
- Static checks only; full visual/browser testing and live integrations remain pending.

## v0.9 — Purple identity and projection mapping
- Reworked shared palette throughout all 28 pages; provisional royal purple, midnight, lavender and soft white.
- Removed smiling computer hero; replaced with connected-home art and provisional Connected S circuit mark/favicon. No Discord-style face.
- Added dedicated projection mapping page, homepage and business links, and booking preselection; quote-only, with concept examples explicitly not completed projects.
- Added city field to demo booking review, retained local demo order storage, and protected session-storage access in booking.
- Static local links, duplicate IDs and inline/shared JavaScript syntax passed. Browser run attempted but Chromium executable missing; interactive/mobile checks remain pending.
- No live scheduling, payment, publication or final trademark clearance. Existing v0.8 preserved.

## v0.10 — Easier discovery and guest booking
- Homepage search sends plain-language queries to the residential service catalog; search recognizes Wi-Fi variants, common symptoms and multiple words, reports matches and offers reset.
- Added homepage trust/experience strip; experience is founder-reported, not a certification or guarantee.
- Booking offers large selectable service buttons alongside accessible native select, current selection state, and direct review editing controls. Confirmation consent resets after edits.
- Centralized text-size preference handling across 28 pages and added Escape-to-close mobile navigation.
- Mobile responsive styles for search, trust strip, service choices and review buttons; continues purple identity and all existing pages.
- Static links, duplicate IDs and JS syntax pass. Browser runtime not available for interactive testing; no live bookings, payment, authentication or external integrations.

## v0.11 — Showcase and booking reliability
- Added interactive, original SVG projection mapping concept with pond/fish and jungle/animal scenes, pause control and reduced-motion support. Not a commissioned installation or a photo of Ralphie's.
- Added digital menu concept with lunch/evening switching and clearly fictional sample prices.
- Clarified demo-request confirmation wording, rejected whitespace-only required inputs, and tolerated malformed local order history when saving.
- Preserved 28 pages, purple identity, and existing guest/account flows. Static links, unique IDs, and shared/inline JS syntax passed. Interactive browser testing remains outstanding; no live services.

## v0.12 — Local booking backend
- Added dependency-free Python loopback server and SQLite-backed demo request API with server-side category pricing, validation and idempotent request IDs. No customer name, address, phone or email is sent to the API.
- Booking UI detects the optional local server, saves demo request and mirrors it into current browser account history. Static-file demo still works. No real slot holds or payments.
- Five automated backend tests pass, including concurrent retries, tampered payload rejection and quote-only handling. Inline JavaScript syntax checks pass. Browser interactions and production integration remain untested.

## v0.13 — Scheduling engine preview
- Added separate local scheduling preview accessible from booking. Illustrative Sunday/Monday start times configurable in backend/scheduling.py; not approved availability.
- Atomic SQLite slot holds with five-minute expiration, release and idempotent simulated confirmation. One reservation per exact sample slot; fixed nonoverlapping two-hour example blocks. No real appointments, payments, calendar or work-order linkage.
- Ten backend tests passed; concurrent competing holds, expiry, release, invalid slot and repeated confirmations covered. HTTP smoke test and JS syntax check passed. Browser interaction still untested.
