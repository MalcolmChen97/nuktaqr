export type SolutionCategory =
  | "business"
  | "marketing"
  | "products"
  | "forms-events"
  | "media"
  | "utility";

export interface SolutionDefinition {
  id: string;
  name: string;
  category: SolutionCategory;
  supportsStatic: boolean;
  supportsDynamic: boolean;
  hasHostedPage: boolean;
  description: string;
}

/**
 * NuktaQR solution catalog.
 */
export const QR_SOLUTIONS: readonly SolutionDefinition[] = [
  { id: "url", name: "Website URL", category: "marketing", supportsStatic: true, supportsDynamic: true, hasHostedPage: false, description: "Direct or tracked dynamic redirect to any web address." },
  { id: "digital-business-card", name: "Digital Business Card", category: "business", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Mobile profile with vCard save, contact exchange, NFC, and Apple/Google Wallet." },
  { id: "multi-url", name: "Multi-URL (Link in Bio)", category: "marketing", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Unified landing page combining websites, social links, and CTAs." },
  { id: "gs1", name: "GS1 Digital Link", category: "products", supportsStatic: true, supportsDynamic: true, hasHostedPage: true, description: "GTIN/lot/serial GS1 Digital Link compliant product traceability QR." },
  { id: "product", name: "Product Page", category: "products", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Product page with specs, manuals, videos, and support." },
  { id: "form", name: "Form QR Code", category: "forms-events", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Custom lead-capture, registration, and survey forms with response export." },
  { id: "pdf", name: "PDF to QR", category: "media", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Hosted PDF viewer and download page for brochures and manuals." },
  { id: "pdf-gallery", name: "PDF Gallery", category: "media", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Multi-document library behind one QR code." },
  { id: "pet-id-tag", name: "Pet ID Tag", category: "utility", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Collar tag profile with owner contact and instant scan location alert emails." },
  { id: "medical-alert", name: "Medical Alert ID", category: "utility", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Emergency health notes, allergies, medications, and ICE contacts." },
  { id: "event-ticket", name: "Event Ticket", category: "forms-events", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Unique attendee pass with scanner check-in validation." },
  { id: "event", name: "Event Landing Page", category: "forms-events", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Schedule, venue map, RSVP form, and Add-to-Calendar button." },
  { id: "coupon", name: "Coupon & Discount", category: "marketing", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Redeemable promo code page with expiry countdown." },
  { id: "business", name: "Business Page", category: "business", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Company profile with opening hours, map, gallery, and CTA buttons." },
  { id: "feedback", name: "Feedback & Ratings", category: "forms-events", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Star-rating review collector with conditional Google Review routing." },
  { id: "social-media", name: "Social Media Hub", category: "marketing", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "All social profiles on one mobile-first page." },
  { id: "google-forms", name: "Google Forms", category: "forms-events", supportsStatic: true, supportsDynamic: true, hasHostedPage: false, description: "Tracked QR link to a Google Form." },
  { id: "google-review", name: "Google Review", category: "marketing", supportsStatic: true, supportsDynamic: true, hasHostedPage: false, description: "Direct link to leave a Google Business Profile review." },
  { id: "facebook", name: "Facebook Page", category: "marketing", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Branded Facebook business landing page." },
  { id: "google-maps", name: "Google Maps Location", category: "utility", supportsStatic: true, supportsDynamic: true, hasHostedPage: false, description: "Open exact coordinates or place pin in Maps." },
  { id: "vcard", name: "vCard Contact", category: "business", supportsStatic: true, supportsDynamic: true, hasHostedPage: false, description: "Instant phonebook contact card (.vcf)." },
  { id: "app-download", name: "App Download Router", category: "marketing", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "OS-aware routing to Apple App Store, Google Play, or web fallback." },
  { id: "image-gallery", name: "Image Gallery", category: "media", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Responsive photo portfolio behind a single QR code." },
  { id: "celebration", name: "Celebration QR", category: "media", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Animated greeting page with photos and custom messages." },
  { id: "menu", name: "Restaurant Menu", category: "business", supportsStatic: false, supportsDynamic: true, hasHostedPage: true, description: "Categorized digital menu with allergen badges and prices." },
  { id: "wifi", name: "Wi-Fi Access", category: "utility", supportsStatic: true, supportsDynamic: false, hasHostedPage: false, description: "Instant Wi-Fi join QR (WPA/WPA2/WPA3/WEP/nopass)." },
  { id: "email", name: "Email Composer", category: "utility", supportsStatic: true, supportsDynamic: true, hasHostedPage: false, description: "Pre-filled mailto recipient, subject, and body." },
  { id: "sms", name: "SMS Message", category: "utility", supportsStatic: true, supportsDynamic: true, hasHostedPage: false, description: "Pre-filled text message to a phone number." },
  { id: "phone", name: "Phone Call", category: "utility", supportsStatic: true, supportsDynamic: true, hasHostedPage: false, description: "One-tap dialer QR code." },
  { id: "whatsapp", name: "WhatsApp Chat", category: "marketing", supportsStatic: true, supportsDynamic: true, hasHostedPage: false, description: "Direct wa.me chat with pre-filled greeting." },
  { id: "upi-payment", name: "Payment / UPI QR", category: "business", supportsStatic: true, supportsDynamic: true, hasHostedPage: false, description: "Payment URI (UPI or hosted checkout link)." },
  { id: "text", name: "Plain Text", category: "utility", supportsStatic: true, supportsDynamic: false, hasHostedPage: false, description: "Offline text payload encoded directly in the QR." },
] as const;

export function getSolutionById(id: string): SolutionDefinition | undefined {
  return QR_SOLUTIONS.find((s) => s.id === id);
}
