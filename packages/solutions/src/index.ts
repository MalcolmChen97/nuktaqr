export {
  QR_SOLUTIONS,
  getSolutionById,
  type SolutionCategory,
  type SolutionDefinition,
} from "./registry";
export {
  buildVCard4,
  escapeVCardText,
  parseSocialLinksText,
  buildWifiPayload,
  buildGs1DigitalLink,
  type VCardInput,
  type VCardSocialLink,
} from "./serializers";
export {
  SOLUTION_FIELDS,
  getFieldsForSolution,
  buildDirectQrContent,
  parseHideNuktaBranding,
  type SolutionField,
} from "./fields";
