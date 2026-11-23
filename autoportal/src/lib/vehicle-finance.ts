import { query, parseJson } from '@/lib/db';
import { loadFinancePolicies, type FinancePolicy } from '@/lib/finance-policies';
import type { SlideFieldsIndex } from '@/lib/minisite';

export interface VehicleTrimItem {
  id: string;
  name: string;
  name_ar?: string;
  slug: string;
  price: number;
}

export interface VehicleFinanceData {
  carName: string;
  basePrice: number;
  trims: VehicleTrimItem[];
  policies: FinancePolicy[];
}

export async function loadVehicleFinanceData({
  businessId,
  typeId,
  parentBusinessId,
  carName,
  customData,
  fieldsIndex,
}: {
  businessId: string;
  typeId: string;
  parentBusinessId: string | null;
  carName: string;
  customData: Record<string, unknown>;
  fieldsIndex?: SlideFieldsIndex;
}): Promise<VehicleFinanceData | null> {
  // Only calculate for vehicle models, vehicle trims, or vehicle listings
  const isVehicleType = ['vehicle_model', 'vehicle_trim'].includes(typeId);

  // Attempt to extract base price from authored customData or fieldsIndex
  let basePrice = 0;

  const extractPriceNumber = (val: unknown): number => {
    if (typeof val === 'number' && val > 0) return val;
    if (typeof val === 'string') {
      const cleaned = val.replace(/[^0-9.]/g, '');
      const num = Number(cleaned);
      if (!isNaN(num) && num > 0) return num;
    }
    return 0;
  };

  // 1. From sec_listing_price or sec_1_identity
  const cData = customData as Record<string, Record<string, unknown>>;
  if (cData) {
    basePrice =
      extractPriceNumber(cData.sec_listing_price?.official_price_egp) ||
      extractPriceNumber(cData.sec_1_identity?.price_egp) ||
      extractPriceNumber(cData.sec_overview?.price_egp) ||
      extractPriceNumber(cData.sec_auto_specs?.price_egp) ||
      extractPriceNumber(cData.sec_1_identity?.price) ||
      extractPriceNumber(cData.sec_1_identity?.starting_price);
  }

  // 2. From fieldsIndex if available
  if (basePrice === 0 && fieldsIndex) {
    const fIndex = fieldsIndex as unknown as Record<string, { value?: string | null }>;
    basePrice =
      extractPriceNumber(fIndex['price_egp']?.value) ||
      extractPriceNumber(fIndex['price']?.value) ||
      extractPriceNumber(fIndex['starting_price']?.value) ||
      extractPriceNumber(fIndex['official_price']?.value);
  }

  // Determine modelId for fetching trims
  let modelIdToQuery = '';
  if (typeId === 'vehicle_model') {
    modelIdToQuery = businessId;
  } else if (typeId === 'vehicle_trim' && parentBusinessId) {
    modelIdToQuery = parentBusinessId;
  }

  const trims: VehicleTrimItem[] = [];

  if (modelIdToQuery) {
    try {
      const rows = await query<{
        id: string;
        slug: string;
        name: string;
        name_ar: string | null;
        custom_data: string | null;
      }>(
        `SELECT id, slug, name, name_ar, custom_data
           FROM businesses
          WHERE parent_business_id = ? AND type_id = 'vehicle_trim'
            AND published = 1 AND status = 'active'
          ORDER BY name`,
        [modelIdToQuery]
      );

      for (const r of rows) {
        const rowData = parseJson<Record<string, Record<string, unknown>>>(r.custom_data, {});
        const trimPrice =
          extractPriceNumber(rowData.sec_listing_price?.official_price_egp) ||
          extractPriceNumber(rowData.sec_1_identity?.price_egp) ||
          extractPriceNumber(rowData.sec_overview?.price_egp) ||
          extractPriceNumber(rowData.sec_auto_specs?.price_egp);

        trims.push({
          id: r.id,
          name: r.name,
          name_ar: r.name_ar ?? undefined,
          slug: r.slug,
          price: trimPrice,
        });
      }
    } catch (err) {
      console.warn('Failed to fetch vehicle trims for finance calculator:', err);
    }
  }

  // If basePrice is still 0 but trims exist with prices, use the lowest or first trim price
  if (basePrice === 0 && trims.length > 0) {
    const validTrims = trims.filter((t) => t.price > 0);
    if (validTrims.length > 0) {
      basePrice = Math.min(...validTrims.map((t) => t.price));
    }
  }

  // If not a vehicle and has no price and no trims, return null
  if (!isVehicleType && basePrice === 0 && trims.length === 0) {
    return null;
  }

  // Fallback realistic price if vehicle has 0 configured (e.g. 1,500,000 EGP)
  if (basePrice === 0) {
    basePrice = 1500000;
  }

  const policies = await loadFinancePolicies();

  return {
    carName,
    basePrice,
    trims,
    policies,
  };
}
