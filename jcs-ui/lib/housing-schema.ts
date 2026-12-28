export const housingTypes = [
  { value: "owned", label: "ملك" },
  { value: "hosted", label: "استضافة" },
  { value: "rented", label: "آجار" },
] as const;

export type HousingType = (typeof housingTypes)[number]["value"];

export const assetGroups = [
  {
    key: "heating_energy",
    label: "التدفئة والطاقة",
    items: [
      { key: "heating", label: "التدفئة" },
      { key: "battery_wildats", label: "بطارية ولدات" },
      { key: "electric_power", label: "طاقة كهربائية" },
      { key: "water_power", label: "طاقة مياه" },
      { key: "water_heater", label: "سخان مياه" },
    ],
  },
  {
    key: "furnishings_clothing",
    label: "المفروشات والملابس",
    items: [
      { key: "carpets", label: "سجاد" },
      { key: "blankets", label: "حرامات" },
      { key: "clothes", label: "ملابس" },
      { key: "wardrobe", label: "خزانة" },
      { key: "chairs", label: "كراسي" },
      { key: "sofas", label: "كنبايات" },
    ],
  },
  {
    key: "appliances_kitchen",
    label: "الأجهزة والمطبخ",
    items: [
      { key: "cooker", label: "طباخ" },
      { key: "sink", label: "مجلى" },
      { key: "gas_oven", label: "فرن غاز" },
      { key: "washing_machine", label: "غسالة" },
      { key: "refrigerator", label: "براد" },
      { key: "freezer", label: "فريزر" },
      { key: "kitchen_cabinets", label: "خزن مطبخ" },
      { key: "television", label: "تلفاز" },
      { key: "fan", label: "مروحة" },
    ],
  },
  {
    key: "other",
    label: "أخرى",
    items: [
      { key: "library", label: "مكتبة" },
      { key: "computer", label: "حاسب" },
      { key: "router", label: "راوتر" },
      { key: "argileh", label: "أركيلة" },
      { key: "cosmetics", label: "مساحيق تجميل" },
      { key: "submersible_pump", label: "غاطس" },
      { key: "transportation", label: "وسيلة نقل" },
      { key: "water_tank", label: "خزان" },
    ],
  },
] as const;

export type AssetKey =
  (typeof assetGroups)[number]["items"][number]["key"];

export function getHousingAssetItems(): { key: AssetKey; label: string }[] {
  const items: { key: AssetKey; label: string }[] = [];
  for (const group of assetGroups) {
    for (const item of group.items) items.push(item);
  }
  return items;
}

export type HousingForm = {
  id?: number;
  housing_status: HousingType | "";
  assets: Record<AssetKey, boolean | null>;
};

export function createEmptyHousing(): HousingForm {
  return {
    housing_status: "",
    assets: Object.fromEntries(
      assetGroups.flatMap((group) =>
        group.items.map(({ key }) => [key, null]),
      ),
    ) as Record<AssetKey, boolean | null>,
  };
}

export function normalizeHousingType(value: string | null): HousingType | "" {
  switch (value?.trim().toLowerCase()) {
    case "owned":
    case "ملك":
    case "ملكية":
      return "owned";
    case "hosted":
    case "shared":
    case "استضافة":
    case "استضافة/مشترك":
    case "مشترك":
      return "hosted";
    case "rented":
    case "rent":
    case "إيجار":
    case "ايجار":
    case "آجار":
      return "rented";
    default:
      return "";
  }
}
