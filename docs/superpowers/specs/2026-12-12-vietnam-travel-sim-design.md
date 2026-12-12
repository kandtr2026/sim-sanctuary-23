# Vietnam Travel SIM Landing - Design Specification

## Purpose
Build an English landing page for international visitors who have just arrived in Vietnam and need a working SIM delivered to their hotel. The page must be clear enough for Google and AI tools to identify the products, eligibility, delivery flow and WhatsApp contact route.

## Audience and success
- Audience: international visitors arriving in Ho Chi Minh City, staying at a hotel and needing immediate local connectivity.
- Primary action: WhatsApp message to `+84 903 095 335`.
- Success: a visitor understands the two SIM options, knows the delivery condition, and can contact the team without having to translate Vietnamese content.

## Route and SEO
- Canonical route: `/en/vietnam-travel-sim-hotel-delivery`.
- Add the route to `src/app/sitemap.ts` at priority `0.8`, weekly frequency, with the true implementation date as `updated`.
- Server-render English title, description, Open Graph fields, canonical URL and a hero image.
- Add a visible contextual link to the page from the existing FPT 12FD300 blog article. The Vietnamese article should retain its current facts and WhatsApp link.

## Verified product and service facts
These are the only product facts allowed on the landing.

### Gmobile SIM
- Price: `100,000 VND`.
- Purpose: local calling / maintaining contact.
- Uses the MobiFone network.
- Ready to install and use.

### FPT Data SIM
- Package: `12FD300`.
- Price: `800,000 VND`.
- Validity: 12 months.
- Data allowance: 5GB per day.
- Data-only, not presented as a calling SIM.
- Uses the MobiFone network.
- Ready to install and use.

### Hotel delivery
- The customer checks into their hotel first.
- The Chon So MobiFone team contacts the customer and arranges delivery within 30 minutes after check-in.
- Delivery wording must not promise availability outside the stated process or territory.

### Contact
- Primary contact: WhatsApp `+84 903 095 335` using `https://wa.me/84903095335`.
- The page must use one clear primary action label consistently: `Message on WhatsApp`.
- Do not expose a Vietnamese-only CTA as the primary contact path for this English page.

## Page content structure
### Hero
- H1: `Vietnam travel SIM delivery to your hotel`.
- Supporting copy explains that visitors can arrive, check in, message WhatsApp, and receive a ready-to-use SIM.
- Hero image: modern, realistic travel and mobile connectivity visual. No logo imitation, carrier logo, invented coverage graphic or image-overlay text.
- Primary CTA: `Message on WhatsApp`.

### SIM choice section
Use two differentiated product blocks, not generic duplicate cards.
- Gmobile: local contact, MobiFone network, 100,000 VND.
- FPT 12FD300: data-only, 5GB/day, 12 months, MobiFone network, 800,000 VND.
- Each option links to the same WhatsApp action. The message text must not claim a number is reserved or stock is guaranteed.

### Delivery flow
Describe the customer sequence in direct language:
1. Message WhatsApp.
2. Check in at the hotel.
3. Team contacts the customer and delivers the SIM within 30 minutes after check-in.

### FAQ
Visible accordion plus `FAQPage` JSON-LD with answers limited to verified facts:
- Which SIM is suitable for local contact?
- Which SIM is suitable for longer-term mobile data?
- Is the FPT SIM data-only?
- When is hotel delivery arranged?
- How can a visitor contact Chon So MobiFone?

## Structured data for AI and search
Render valid JSON-LD server-side, all grounded in facts above:
- `WebPage` with English name, description and canonical URL.
- `Service` for hotel SIM delivery and WhatsApp contact.
- One `Product` and `Offer` for Gmobile at 100000 VND.
- One `Product` and `Offer` for FPT Data 12FD300 at 800000 VND, with data-only and plan facts in description.
- `FAQPage` matching visible FAQ content exactly.
- `HowTo` for the three-step hotel delivery flow.
- `BreadcrumbList` from Home to the English landing.

Do not claim Google, ChatGPT, Gemini or any other AI system will recommend, rank or cite the page. The purpose is accurate, structured and crawlable information that these systems can evaluate.

## UX and accessibility
- Reading this as: a trust-first travel connectivity landing for international arrivals, with a clean modern telecom service language.
- Design values: variance 5, motion 2, density 4.
- Use existing site visual primitives and icon library only. No new design system or dependency.
- Mobile first. WhatsApp CTA remains visible and has an accessible name.
- Minimum contrast must meet WCAG AA.
- No em dash characters in visible content.
- Keep page copy factual, concise and English-only except the brand name.
- Use a single visual theme and a consistent radius/color scale.

## WhatsApp telemetry
- Extend the existing global conversion tracking only if it currently cannot recognize `wa.me` links.
- WhatsApp must be recorded as its own `whatsapp` channel, not Zalo or Messenger.
- Tracking failure must never block opening WhatsApp.
- Reuse the site's existing `conversion_clicks` path and the existing debounce behavior where possible. Do not add a second analytics table.

## Tests and verification
- Add unit coverage for visible product facts, both WhatsApp links, JSON-LD types, FAQ presence, and sitemap inclusion.
- Add a tracking test for `wa.me` classified as `whatsapp`.
- Run targeted tests, full `npm test`, TypeScript check and production build.
- Because this project build can exceed 10 minutes, run it as a monitored background process if necessary.
- Push to `origin/main`, wait for Vercel Git deployment, then verify production HTTP 200, title, H1, canonical, WhatsApp URL, product facts and JSON-LD content.
- Inspect the live page at mobile width and desktop width before reporting completion.

## Out of scope
- No paid campaign creation or budget changes.
- No claim of network speed or universal coverage.
- No inventory reservation system, payment flow, geo-targeted promise or hotel list.
- No changes to existing dashboards or VTSG systems.
