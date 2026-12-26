import { buildGs1DigitalLink, buildVCard4, buildWifiPayload } from "./serializers";

export interface SolutionField {
  key: string;
  label: string;
  type: "text" | "textarea" | "url" | "email" | "tel" | "number" | "date" | "select" | "checkbox";
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

const DEFAULT_FIELDS: SolutionField[] = [
  { key: "headline", label: "Headline / Title", type: "text", placeholder: "Welcome" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Details shown on the page" },
  { key: "ctaLabel", label: "Primary Button Text", type: "text", placeholder: "Learn More" },
  { key: "ctaUrl", label: "Primary Button URL", type: "url", placeholder: "https://nzamuwe.com" },
];

const HIDE_NUKTA_BRANDING_FIELD: SolutionField = {
  key: "hideNuktaBranding",
  label: "Hide NuktaQR footer on the public page",
  type: "checkbox",
};

/** True only when the stored payload value is the boolean `true`. */
export function parseHideNuktaBranding(value: unknown): boolean {
  return value === true;
}

export const SOLUTION_FIELDS: Record<string, SolutionField[]> = {
  url: [
    { key: "targetUrl", label: "Destination URL", type: "url", placeholder: "https://nzamuwe.com", required: true },
  ],
  "digital-business-card": [
    { key: "firstName", label: "First Name", type: "text", placeholder: "Prince", required: true },
    { key: "lastName", label: "Last Name", type: "text", placeholder: "Nzamuwe" },
    { key: "title", label: "Job Title", type: "text", placeholder: "Founder & Data Scientist" },
    { key: "organization", label: "Company / Organization", type: "text", placeholder: "NuktaQR" },
    { key: "phone", label: "Phone Number", type: "tel", placeholder: "+254 700 000 000" },
    { key: "email", label: "Email Address", type: "email", placeholder: "hello@nzamuwe.com" },
    { key: "website", label: "Website", type: "url", placeholder: "https://nzamuwe.com" },
    { key: "address", label: "Location / Address", type: "text", placeholder: "Nairobi, Kenya" },
    { key: "bio", label: "Short Bio", type: "textarea", placeholder: "About me..." },
    { key: "socialLinksText", label: "Social Profiles (one per line: Platform | URL)", type: "textarea", placeholder: "LinkedIn | https://linkedin.com/in/princenzmw\nX | https://x.com/princenzmw\nGitHub | https://github.com/princenzmw" },
    { key: "enableContactExchange", label: "Enable Two-Way Contact Exchange Form", type: "checkbox" },
  ],
  "multi-url": [
    { key: "headline", label: "Profile Title", type: "text", placeholder: "Prince Nzamuwe" },
    { key: "bio", label: "Bio", type: "textarea", placeholder: "All my links in one place" },
    { key: "linksText", label: "Links (one per line: Label | URL)", type: "textarea", placeholder: "Portfolio | https://nzamuwe.com\nGitHub | https://github.com/princenzmw" },
  ],
  gs1: [
    { key: "gtin", label: "GTIN (8/12/13/14 digits)", type: "text", placeholder: "09506000134352", required: true },
    { key: "lot", label: "Batch / Lot Number", type: "text", placeholder: "LOT2026A" },
    { key: "serial", label: "Serial Number", type: "text", placeholder: "SN0001" },
    { key: "productName", label: "Product Name", type: "text", placeholder: "Organic Kenyan Coffee 500g" },
    { key: "description", label: "Traceability & Specs", type: "textarea", placeholder: "Origin, roast date, certifications..." },
  ],
  product: [
    { key: "productName", label: "Product Name", type: "text", placeholder: "Smart Water Bottle", required: true },
    { key: "brand", label: "Brand Name", type: "text", placeholder: "Nukta Goods" },
    { key: "price", label: "Price", type: "text", placeholder: "$29.00" },
    { key: "description", label: "Product Description", type: "textarea", placeholder: "Features, care guide, warranty..." },
    { key: "buyUrl", label: "Buy / Support URL", type: "url", placeholder: "https://nzamuwe.com" },
  ],
  form: [
    { key: "headline", label: "Form Title", type: "text", placeholder: "Event Registration / Lead Form", required: true },
    { key: "description", label: "Intro Text", type: "textarea", placeholder: "Fill in your details below." },
    { key: "questionsText", label: "Questions (one per line)", type: "textarea", placeholder: "Full Name\nEmail Address\nHow did you hear about us?" },
  ],
  pdf: [
    { key: "headline", label: "Document Title", type: "text", placeholder: "Product Brochure 2026", required: true },
    { key: "pdfUrl", label: "PDF File URL", type: "url", placeholder: "https://assets.nzamuwe.com/brochure.pdf", required: true },
    { key: "description", label: "Summary", type: "textarea", placeholder: "Download or view the full PDF." },
  ],
  "pdf-gallery": [
    { key: "headline", label: "Library Title", type: "text", placeholder: "Product Manuals" },
    { key: "pdfsText", label: "PDFs (one per line: Title | URL)", type: "textarea", placeholder: "User Guide | https://example.com/guide.pdf\nWarranty | https://example.com/warranty.pdf" },
  ],
  "pet-id-tag": [
    { key: "petName", label: "Pet Name", type: "text", placeholder: "Simba", required: true },
    { key: "breed", label: "Species & Breed", type: "text", placeholder: "Golden Retriever" },
    { key: "ownerName", label: "Owner Name", type: "text", placeholder: "Prince Nzamuwe", required: true },
    { key: "ownerPhone", label: "Owner Phone", type: "tel", placeholder: "+254 700 000 000", required: true },
    { key: "ownerEmail", label: "Scan Alert Email", type: "email", placeholder: "owner@nzamuwe.com" },
    { key: "notes", label: "Medical / Care Notes", type: "textarea", placeholder: "Friendly, microchipped, reward offered." },
  ],
  "medical-alert": [
    { key: "patientName", label: "Full Name", type: "text", placeholder: "Jane Doe", required: true },
    { key: "bloodType", label: "Blood Type", type: "text", placeholder: "O+" },
    { key: "allergies", label: "Allergies", type: "textarea", placeholder: "Penicillin, Peanuts" },
    { key: "medications", label: "Current Medications", type: "textarea", placeholder: "Insulin" },
    { key: "emergencyContactName", label: "ICE Contact Name", type: "text", placeholder: "John Doe", required: true },
    { key: "emergencyContactPhone", label: "ICE Contact Phone", type: "tel", placeholder: "+254 700 000 000", required: true },
  ],
  "event-ticket": [
    { key: "eventName", label: "Event Name", type: "text", placeholder: "Nairobi Tech Summit 2026", required: true },
    { key: "venue", label: "Venue", type: "text", placeholder: "KICC Nairobi" },
    { key: "eventDate", label: "Date & Time", type: "text", placeholder: "2026-12-20 09:00 EAT" },
    { key: "tier", label: "Ticket Tier", type: "text", placeholder: "VIP Pass" },
    { key: "attendeeName", label: "Default Attendee Name", type: "text", placeholder: "Guest Pass" },
  ],
  event: [
    { key: "eventName", label: "Event Name", type: "text", placeholder: "Launch Party", required: true },
    { key: "eventDate", label: "Date & Time", type: "text", placeholder: "2026-12-20 18:00" },
    { key: "venue", label: "Location / Venue", type: "text", placeholder: "Westlands, Nairobi" },
    { key: "description", label: "Agenda & Details", type: "textarea", placeholder: "Join us for..." },
    { key: "rsvpUrl", label: "RSVP Link (optional)", type: "url", placeholder: "https://nzamuwe.com/rsvp" },
  ],
  coupon: [
    { key: "brand", label: "Brand Name", type: "text", placeholder: "Nukta Cafe", required: true },
    { key: "offerHeadline", label: "Offer Headline", type: "text", placeholder: "25% OFF Your Next Order", required: true },
    { key: "couponCode", label: "Promo Code", type: "text", placeholder: "NUKTA25", required: true },
    { key: "validUntil", label: "Valid Until", type: "date" },
    { key: "terms", label: "Terms & Conditions", type: "textarea", placeholder: "Valid in-store and online." },
  ],
  business: [
    { key: "businessName", label: "Business Name", type: "text", placeholder: "Nukta Studio", required: true },
    { key: "headline", label: "Tagline", type: "text", placeholder: "Design & Engineering" },
    { key: "hours", label: "Opening Hours", type: "text", placeholder: "Mon–Fri 9:00–18:00" },
    { key: "phone", label: "Phone", type: "tel", placeholder: "+254 700 000 000" },
    { key: "address", label: "Address", type: "text", placeholder: "Nairobi, Kenya" },
    { key: "website", label: "Website", type: "url", placeholder: "https://nzamuwe.com" },
  ],
  feedback: [
    { key: "headline", label: "Feedback Prompt", type: "text", placeholder: "How was your experience today?", required: true },
    { key: "googleReviewUrl", label: "Google Review URL (shown on 4-5 stars)", type: "url", placeholder: "https://g.page/r/..." },
  ],
  "social-media": [
    { key: "headline", label: "Brand / Handle", type: "text", placeholder: "@princenzmw" },
    { key: "linksText", label: "Social Profiles (one per line: Platform | URL)", type: "textarea", placeholder: "LinkedIn | https://linkedin.com\nX | https://x.com\nGitHub | https://github.com/princenzmw" },
  ],
  "google-forms": [
    { key: "targetUrl", label: "Google Form URL", type: "url", placeholder: "https://docs.google.com/forms/d/...", required: true },
  ],
  "google-review": [
    { key: "targetUrl", label: "Google Review Link", type: "url", placeholder: "https://g.page/r/.../review", required: true },
  ],
  facebook: [
    { key: "headline", label: "Page Title", type: "text", placeholder: "Follow us on Facebook" },
    { key: "facebookUrl", label: "Facebook Page URL", type: "url", placeholder: "https://facebook.com/...", required: true },
    { key: "description", label: "Description", type: "textarea", placeholder: "Stay updated with our latest posts." },
  ],
  "google-maps": [
    { key: "latitude", label: "Latitude", type: "text", placeholder: "-1.2921" },
    { key: "longitude", label: "Longitude", type: "text", placeholder: "36.8219" },
    { key: "placeQuery", label: "Or Place Name / Address", type: "text", placeholder: "Nairobi, Kenya" },
  ],
  vcard: [
    { key: "firstName", label: "First Name", type: "text", placeholder: "Prince", required: true },
    { key: "lastName", label: "Last Name", type: "text", placeholder: "Nzamuwe" },
    { key: "phone", label: "Phone", type: "tel", placeholder: "+254 700 000 000" },
    { key: "email", label: "Email", type: "email", placeholder: "hello@nzamuwe.com" },
    { key: "organization", label: "Company", type: "text", placeholder: "NuktaQR" },
    { key: "title", label: "Job Title", type: "text", placeholder: "Founder & Data Scientist" },
    { key: "website", label: "Website", type: "url", placeholder: "https://nzamuwe.com" },
    { key: "address", label: "Address", type: "text", placeholder: "Nairobi, Kenya" },
  ],
  "app-download": [
    { key: "appName", label: "App Name", type: "text", placeholder: "Nukta Mobile", required: true },
    { key: "description", label: "App Tagline", type: "textarea", placeholder: "Download on iOS and Android." },
    { key: "iosUrl", label: "Apple App Store URL", type: "url", placeholder: "https://apps.apple.com/..." },
    { key: "androidUrl", label: "Google Play Store URL", type: "url", placeholder: "https://play.google.com/store/apps/..." },
  ],
  "image-gallery": [
    { key: "headline", label: "Gallery Title", type: "text", placeholder: "Portfolio Showcase" },
    { key: "imagesText", label: "Image URLs (one per line: Caption | Image URL)", type: "textarea", placeholder: "Shot 1 | https://picsum.photos/600/400" },
  ],
  celebration: [
    { key: "occasion", label: "Occasion", type: "text", placeholder: "Happy Birthday!", required: true },
    { key: "recipient", label: "Recipient Name", type: "text", placeholder: "Alex" },
    { key: "message", label: "Personal Message", type: "textarea", placeholder: "Wishing you an unforgettable year ahead!" },
    { key: "sender", label: "From", type: "text", placeholder: "Prince" },
  ],
  menu: [
    { key: "restaurantName", label: "Restaurant Name", type: "text", placeholder: "Nairobi Bistro", required: true },
    { key: "currency", label: "Currency", type: "text", placeholder: "KES" },
    { key: "itemsText", label: "Menu Items (one per line: Category | Item | Price | Description)", type: "textarea", placeholder: "Mains | Nyama Choma | 1200 | Charcoal-grilled beef with kachumbari\nDrinks | Fresh Passion Juice | 350 | Cold pressed" },
  ],
  wifi: [
    { key: "ssid", label: "Network Name (SSID)", type: "text", placeholder: "GuestWiFi", required: true },
    { key: "password", label: "Password", type: "text", placeholder: "secret123" },
    { key: "encryption", label: "Security", type: "select", options: ["WPA", "WEP", "nopass"] },
  ],
  email: [
    { key: "to", label: "Recipient Email", type: "email", placeholder: "hello@nzamuwe.com", required: true },
    { key: "subject", label: "Subject", type: "text", placeholder: "Inquiry" },
    { key: "body", label: "Message Body", type: "textarea", placeholder: "Hi there," },
  ],
  sms: [
    { key: "phone", label: "Phone Number", type: "tel", placeholder: "+254700000000", required: true },
    { key: "message", label: "Pre-filled SMS", type: "textarea", placeholder: "Hello!" },
  ],
  phone: [
    { key: "phone", label: "Phone Number", type: "tel", placeholder: "+254700000000", required: true },
  ],
  whatsapp: [
    { key: "phone", label: "WhatsApp Number (with country code)", type: "tel", placeholder: "254700000000", required: true },
    { key: "message", label: "Pre-filled Message", type: "textarea", placeholder: "Hi! I scanned your QR code." },
  ],
  "upi-payment": [
    { key: "vpa", label: "UPI ID / Payment Address", type: "text", placeholder: "merchant@upi" },
    { key: "payeeName", label: "Payee Name", type: "text", placeholder: "Nukta Store" },
    { key: "amount", label: "Amount (optional)", type: "text", placeholder: "100" },
    { key: "paymentUrl", label: "Or Direct Checkout URL", type: "url", placeholder: "https://pay.example.com" },
  ],
  text: [
    { key: "text", label: "Plain Text Content", type: "textarea", placeholder: "Any offline text...", required: true },
  ],
};

export function getFieldsForSolution(solutionId: string): SolutionField[] {
  const fields = SOLUTION_FIELDS[solutionId] ?? DEFAULT_FIELDS;
  if (fields.some((field) => field.key === HIDE_NUKTA_BRANDING_FIELD.key)) {
    return fields;
  }
  return [...fields, HIDE_NUKTA_BRANDING_FIELD];
}

/**
 * Encodes standard QR payloads for direct/static solutions.
 */
export function buildDirectQrContent(
  solutionType: string,
  payload: Record<string, unknown>,
  shortDomain = "https://q.nzamuwe.com"
): string | null {
  const str = (k: string) => String(payload[k] ?? "").trim();

  switch (solutionType) {
    case "wifi":
      return buildWifiPayload({
        ssid: str("ssid") || "WiFi",
        password: str("password"),
        encryption: (str("encryption") as "WPA" | "WEP" | "nopass") || "WPA",
      });
    case "vcard":
      return buildVCard4({
        firstName: str("firstName") || "Contact",
        lastName: str("lastName") || undefined,
        phone: str("phone") || undefined,
        email: str("email") || undefined,
        organization: str("organization") || undefined,
        title: str("title") || undefined,
        website: str("website") || undefined,
        address: str("address") || undefined,
      });
    case "email":
      return `mailto:${str("to")}?subject=${encodeURIComponent(str("subject"))}&body=${encodeURIComponent(str("body"))}`;
    case "sms":
      return `SMSTO:${str("phone")}:${str("message")}`;
    case "phone":
      return `tel:${str("phone")}`;
    case "whatsapp":
      return `https://wa.me/${str("phone").replace(/\D/g, "")}?text=${encodeURIComponent(str("message"))}`;
    case "google-maps":
      return str("latitude") && str("longitude")
        ? `https://www.google.com/maps?q=${encodeURIComponent(`${str("latitude")},${str("longitude")}`)}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(str("placeQuery") || "Nairobi")}`;
    case "upi-payment":
      if (str("paymentUrl")) return str("paymentUrl");
      return `upi://pay?pa=${encodeURIComponent(str("vpa"))}&pn=${encodeURIComponent(str("payeeName"))}${str("amount") ? `&am=${encodeURIComponent(str("amount"))}` : ""}`;
    case "gs1":
      return buildGs1DigitalLink({
        domain: shortDomain,
        gtin: str("gtin") || "00000000000000",
        lot: str("lot") || undefined,
        serial: str("serial") || undefined,
      });
    case "text":
      return str("text") || "NuktaQR";
    case "url":
    case "google-forms":
    case "google-review":
      return str("targetUrl") || null;
    default:
      return null;
  }
}
