export interface BusinessIdentityRecord {
  id: string;
  name: string;
  name_ar?: string | null;
  slug: string;
  type_id: string;
  parent_business_id: string | null;
  custom_data: string;
}

export interface VendorIdentityInput {
  id?: string;
  name: string;
  name_ar?: string | null;
  slug?: string;
  type_id: string;
  parent_business_id?: string | null;
  phone?: string | null;
  website?: string | null;
  address?: string | null;
  city?: string | null;
  governorate?: string | null;
}

export interface VendorProspectIdentity {
  id: string;
  name: string;
  address?: string | null;
  city?: string | null;
  phones: string;
}

export interface VendorIdentityMatchOptions {
  isBranch?: boolean;
  parentId?: string | null;
}

declare const vendorIdentity: {
  normalizeIdentityText(value: unknown): string;
  normalizePhone(value: unknown): string;
  normalizeWebsite(value: unknown): string;
  parseCustomData(value: string | null | undefined, context: string): Record<string, unknown>;
  findBusinessMatch<T extends BusinessIdentityRecord>(
    incoming: VendorIdentityInput,
    businesses: T[],
    options?: VendorIdentityMatchOptions,
  ): T | null;
  findProspectMatches(
    incoming: VendorIdentityInput,
    prospects: VendorProspectIdentity[],
    options?: VendorIdentityMatchOptions,
  ): VendorProspectIdentity[];
  mergeVendorCustomData(
    existingCustomData: string | Record<string, unknown> | null | undefined,
    incoming: VendorIdentityInput,
    brandName: string | undefined,
    isAgency: boolean,
  ): { sec_vendor_identity: Record<string, unknown> };
};

export default vendorIdentity;
