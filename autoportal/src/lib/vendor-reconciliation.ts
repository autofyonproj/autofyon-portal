import { query } from '@/lib/db';
import vendorIdentity, {
  type BusinessIdentityRecord,
  type VendorIdentityInput,
  type VendorIdentityMatchOptions,
} from '@/lib/vendor-identity';

const VENDOR_BUSINESSES_QUERY = `
  SELECT b.id, b.name, b.name_ar, b.slug, b.type_id, b.parent_business_id, b.custom_data
  FROM businesses b
  LEFT JOIN business_types bt ON bt.id = b.type_id
  WHERE (
    bt.vendor_claimable = 1
    OR b.type_id IN ('main_agency', 'distributor', 'authorized_agent', 'showroom', 'service_center')
  )
    AND COALESCE(json_extract(b.custom_data, '$._trial.is_trial'), 0) <> 1
`;

export async function findCanonicalVendorMatch(
  incoming: VendorIdentityInput,
  options: VendorIdentityMatchOptions = {},
): Promise<BusinessIdentityRecord | null> {
  const businesses = await query<BusinessIdentityRecord>(VENDOR_BUSINESSES_QUERY);
  return vendorIdentity.findBusinessMatch(incoming, businesses, options);
}

export async function canonicalVendorIdentityData(
  existingCustomData: string | Record<string, unknown> | null | undefined,
  incoming: VendorIdentityInput,
  isAgency: boolean,
) {
  return vendorIdentity.mergeVendorCustomData(existingCustomData, incoming, undefined, isAgency);
}
