# Vendor prospects and free-offer targeting

The vendor directory import is stored separately from `businesses`. A directory
entry is an unclaimed prospect, not a registered AUTOFYON vendor and not an
authenticated account. Original category labels, contact fields, source names,
and source count are retained alongside a normalized category and country
classification.

Platform admins can review and filter prospects at
`/admin/platform/vendor-prospects` by category, country, city, brand, phone
availability, classified mobile/WhatsApp availability, possible duplicate,
free-offer eligibility, and campaign status. Mobile/WhatsApp filtering depends
on the source identifying those numbers as mobile or WhatsApp; generic phone
columns remain unclassified. Imports can include an optional mobile column
after the existing address column.
Matching normalized names are provisionally grouped as prospective-client
accounts at `/admin/platform/vendor-prospects/groups`. Every source record stays
intact and appears as a possible branch, showroom, or service location. An admin
must confirm that the records belong to one company or separate them back into
individual leads; name matches are never treated as proof of common ownership.
Confirmed groups can be targeted from the group review screen to prepare a
WhatsApp campaign. The server rejects unconfirmed groups, skips duplicate
contact numbers inside a group, and creates individual invitation links.
Messages are never sent automatically; an admin must open WhatsApp, review each
message, and send it.

The company-group page tracks account-level outreach status and next follow-up.
The account detail page keeps an admin activity history for notes, manual calls,
emails, WhatsApp contacts, meetings, outcomes, and follow-up dates. These are
CRM records only: the system does not send communications.

The initial free-offer cohort is Egypt-based automotive sales organizations
(dealers, showrooms, authorized agents, distributors, and agents) that have at
least one phone or mobile number in the source directory; fax-only records do
not qualify. Unknown or out-of-country
records remain available to filter but are not automatically added to this
cohort. This is only an admin queue; no email, SMS, WhatsApp, or other outreach
is sent by the import or status controls.

Prospect filters and source contact details are private to platform admins.
Unclaimed prospect records are not published as public vendor pages. A claimed
vendor page is published only after the vendor's explicit publication consent
and platform-admin approval. Platform admins can later publish or unpublish an
approved page from the onboarding queue; publishing remains blocked without
the vendor's consent.

Apply migration `0030_vendor_prospects.sql` before using the admin list. Directory
imports are local to the configured D1 database and should be reviewed before
any production import or outreach.

Apply migration `0031_vendor_prospect_crm.sql` to create the provisional company
groups, preserve record-to-group links, and enable CRM activity history.
