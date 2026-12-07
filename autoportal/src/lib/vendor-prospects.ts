export const VENDOR_PROSPECT_CATEGORIES = [
  { id: 'dealer', label: 'Car dealer', labelAr: 'تاجر سيارات' },
  { id: 'showroom', label: 'Showroom', labelAr: 'معرض سيارات' },
  { id: 'authorized_agent', label: 'Authorized agent / manufacturer', labelAr: 'وكيل أو توكيل معتمد' },
  { id: 'distributor', label: 'Distributor', labelAr: 'موزع' },
  { id: 'agent', label: 'Agent', labelAr: 'وسيط سيارات' },
  { id: 'parts_supplier', label: 'Parts supplier', labelAr: 'مورد قطع غيار' },
  { id: 'service_center', label: 'Service / maintenance center', labelAr: 'مركز صيانة وخدمة' },
  { id: 'rental_company', label: 'Rental company', labelAr: 'شركة تأجير سيارات' },
  { id: 'insurer', label: 'Insurance company', labelAr: 'شركة تأمين سيارات' },
  { id: 'driving_school', label: 'Driving school', labelAr: 'مدرسة تعليم قيادة' },
  { id: 'finance_company', label: 'Finance company', labelAr: 'شركة تمويل سيارات' },
  { id: 'manufacturer', label: 'Manufacturer', labelAr: 'مصنع سيارات' },
  { id: 'unclassified', label: 'Unclassified', labelAr: 'نشاط سيارات' },
] as const;

export const VENDOR_PROSPECT_STATUSES = [
  'new',
  'offer_ready',
  'queued',
  'contacted',
  'accepted',
  'declined',
  'do_not_contact',
] as const;

export type VendorProspectStatus = typeof VENDOR_PROSPECT_STATUSES[number];

export const VENDOR_PROSPECT_STATUS_LABELS: Record<VendorProspectStatus, string> = {
  new: 'New',
  offer_ready: 'Free offer eligible',
  queued: 'Queued for admin contact',
  contacted: 'Contacted manually',
  accepted: 'Accepted',
  declined: 'Declined',
  do_not_contact: 'Do not contact',
};
