import type { SupabaseClient } from "@supabase/supabase-js";
import type { AssetKey, HousingForm } from "@/lib/housing-schema";
import { assetGroups } from "@/lib/housing-schema";

type AssetOption = { key: AssetKey; label: string };

function getAssetItems(): AssetOption[] {
  const items: AssetOption[] = [];
  for (const group of assetGroups) {
    for (const item of group.items) items.push(item);
  }
  return items;
}

export function hasHousingData(housing: HousingForm) {
  return Boolean(
    housing.housing_status ||
      Object.values(housing.assets).some((isPresent) => isPresent !== null),
  );
}

export function housingValues(familyId: number, housing: HousingForm) {
  return {
    family_id: familyId,
    housing_status: housing.housing_status || null,
  };
}

export function assetsFromRows(
  rows: { is_present: boolean | null; asset_types: unknown }[],
): Record<AssetKey, boolean | null> {
  const assets = Object.fromEntries(
    getAssetItems().map(({ key }) => [key, null]),
  ) as Record<AssetKey, boolean | null>;
  const assetItems = getAssetItems();

  for (const row of rows) {
    const assetType = Array.isArray(row.asset_types)
      ? row.asset_types[0]
      : row.asset_types;
    if (!assetType || typeof assetType !== "object" || !("name" in assetType))
      continue;
    const item = assetItems
      .find(({ label }) => label === assetType.name);
    if (item) assets[item.key] = row.is_present ?? true;
  }

  return assets;
}

export async function syncFamilyAssets(
  supabase: SupabaseClient,
  familyId: number,
  housing: HousingForm,
) {
  const items = getAssetItems();
  const { data: assetTypes, error: assetTypesError } = await supabase
    .from("asset_types")
    .select("id, name")
    .in(
      "name",
      items.map(({ label }) => label),
    );
  if (assetTypesError) return assetTypesError;

  const assetTypeIds = new Map(
    assetTypes?.map((assetType) => [assetType.name, assetType.id]),
  );
  const missingTypes = items.filter(({ label }) => !assetTypeIds.has(label));
  if (missingTypes.length) {
    return new Error(
      `أنواع الموجودات غير معرفة في قاعدة البيانات: ${missingTypes.map(({ label }) => label).join("، ")}`,
    );
  }

  const rows: {
    family_id: number;
    asset_type_id: number;
    is_present: boolean;
  }[] = [];
  const selectedTypeIds: number[] = [];
  for (const { key, label } of items) {
    const assetTypeId = assetTypeIds.get(label);
    if (assetTypeId === undefined)
      return new Error(`نوع الموجود غير معرف: ${label}`);
    selectedTypeIds.push(assetTypeId);
    const isPresent = housing.assets[key];
    if (isPresent !== null) {
      rows.push({
        family_id: familyId,
        asset_type_id: assetTypeId,
        is_present: isPresent,
      });
    }
  }

  const { data: existingAssets, error: existingError } = await supabase
    .from("house_assets")
    .select("id, asset_type_id")
    .eq("family_id", familyId)
    .in("asset_type_id", selectedTypeIds);
  if (existingError) return existingError;

  const retainedTypeIds = new Set(rows.map((row) => row.asset_type_id));
  const removedIds = (existingAssets ?? [])
    .filter((asset) => !retainedTypeIds.has(asset.asset_type_id))
    .map((asset) => asset.id);
  if (removedIds.length) {
    const { error } = await supabase
      .from("house_assets")
      .delete()
      .in("id", removedIds);
    if (error) return error;
  }

  if (!rows.length) return null;
  const { error } = await supabase
    .from("house_assets")
    .upsert(rows, { onConflict: "family_id,asset_type_id" });
  return error;
}
