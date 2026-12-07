# Free marketplace onboarding

The free offer includes a category-specific business landing page and the marketplace application. It does not include the standalone CRM or accounting modules.

1. On a mobile browser, open `/admin/platform/vendor-prospects/blast`, filter eligible prospects, and generate WhatsApp invitation links.
2. The system stores a one-use, seven-day invitation bound to the phone selected from that prospect's CRM record. Links carry the random invite token in the URL fragment; the raw token is not stored in D1.
3. Tap **إرسال العرض عبر WhatsApp** for each prospect. WhatsApp opens with a prepared message; review and send it manually. Generating links marks records as queued, not contacted.
4. The prospect accepts by opening the invite, verifies the bound phone with a WhatsApp OTP, chooses a business category, completes a private landing-page draft, and submits publication consent. The marketplace application is included automatically.
5. Submitted applications appear in `/admin/platform/vendor-onboarding`. Registration is reconciled against canonical automotive businesses before creating a new business. A unique match reuses the existing business ID; ambiguous matches stop for admin review. Admin approval activates the applicant's membership and marketplace access and merges only consented profile/contact details. For matched records, it preserves the canonical business's existing status/publication, other memberships, and unrelated licenses. New businesses are activated and published only after approval and publication consent. Requesting changes or rejecting a matched application does not suspend the canonical business or its existing access.

## Forwarded invitations and dealer referrals

An invitation remains bound to the CRM phone it was created for. A recipient who is not the invited dealer can use the referral option on `/join` to submit the other dealer's contact details, provided they confirm the dealer consented to contact. This creates a private CRM lead for review; it does not verify the phone or send a message.

Platform admins review referrals in the **إحالات المعارض** queue on `/admin/platform/vendor-onboarding`. Approval makes an eligible lead available for invitation and provides a link to the WhatsApp composer preselected to that lead. Admins must still generate and manually send the direct invitation. Rejected or pending referral records are excluded from invitation generation.

## Meta WhatsApp Cloud API configuration

Configure these values for the Worker before enabling invitations:

- `WHATSAPP_TOKEN`: Meta Cloud API access token (Worker secret).
- `WHATSAPP_PHONE_NUMBER_ID`: WhatsApp Business phone-number ID.
- `WHATSAPP_OTP_TEMPLATE`: approved authentication/utility template name with one body placeholder for the six-digit code.
- `WHATSAPP_OTP_TEMPLATE_LANGUAGE`: approved template language code, such as `ar`.
- `WHATSAPP_GRAPH_API_VERSION`: optional Graph API version; defaults to `v22.0`.

The provider must have permission to send approved templates. Missing configuration or a rejected send fails closed; the server does not return OTP codes to the browser.

## Database rollout

Apply the additive onboarding migration before deploying code that uses it:

```powershell
npx wrangler d1 migrations apply autoportal-d1 --remote
```

Then deploy the Worker through the normal release process. The registration API and admin review screen require migration `0036_vendor_registration_onboarding.sql`.
