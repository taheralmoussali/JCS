"use client";

import type { Dispatch, SetStateAction } from "react";
import {
  assetGroups,
  getHousingAssetItems,
  housingTypes,
  type HousingForm,
} from "@/lib/housing-schema";

type HousingSectionProps = {
  housing: HousingForm;
  setHousing: Dispatch<SetStateAction<HousingForm>>;
  inputClass: string;
};

type InventorySectionProps = {
  housing: HousingForm;
  setHousing: Dispatch<SetStateAction<HousingForm>>;
};

export function HousingSection({
  housing,
  setHousing,
  inputClass,
}: HousingSectionProps) {
  return (
    <section className="rounded-xl border bg-card">
      <div className="border-b p-5">
        <h2 className="text-lg font-semibold">3. معلومات السكن</h2>
      </div>
      <div className="p-5">
        <label className="block max-w-md space-y-2 text-sm">
          <span>حالة المنزل</span>
          <select
            value={housing.housing_status}
            onChange={(event) =>
              setHousing((current) => ({
                ...current,
                housing_status: event.target.value as HousingForm["housing_status"],
              }))
            }
            className={inputClass}
          >
            <option value="">اختر حالة المنزل</option>
            {housingTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}

export function InventorySection({
  housing,
  setHousing,
}: InventorySectionProps) {
  const items = getHousingAssetItems();
  const presentCount = items.filter(
    ({ key }) => housing.assets[key] === true,
  ).length;
  const absentCount = items.filter(
    ({ key }) => housing.assets[key] === false,
  ).length;
  const unselectedCount = items.length - presentCount - absentCount;

  function setAll(value: boolean | null) {
    setHousing((current) => ({
      ...current,
      assets: Object.fromEntries(
        items.map(({ key }) => [key, value]),
      ) as HousingForm["assets"],
    }));
  }

  return (
    <section className="rounded-xl border bg-card">
      <div className="flex flex-col gap-4 border-b p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">
            4. جرد الموجودات والمستلزمات
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            موجود: {presentCount} · غير موجود: {absentCount} · لم يحدد:{" "}
            {unselectedCount}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAll(false)}
            className="rounded-lg border px-3 py-2 text-sm hover:bg-muted"
          >
            تحديد الكل كغير موجود
          </button>
          <button
            type="button"
            onClick={() => setAll(null)}
            className="rounded-lg border px-3 py-2 text-sm hover:bg-muted"
          >
            إعادة ضبط
          </button>
        </div>
      </div>
      <div className="space-y-6 p-5">
        {assetGroups.map((group) => (
          <section key={group.key}>
            <h3 className="mb-3 font-semibold">{group.label}</h3>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[460px] text-sm">
                <thead className="bg-muted/50">
                  <tr className="border-b">
                    <th scope="col" className="px-4 py-3 text-right">
                      الموجود
                    </th>
                    <th scope="col" className="w-32 px-4 py-3 text-center">
                      متوفر
                    </th>
                    <th scope="col" className="w-32 px-4 py-3 text-center">
                      غير متوفر
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {group.items.map(({ key, label }) => (
                    <tr key={key} className="border-b last:border-0">
                      <th scope="row" className="px-4 py-3 text-right font-medium">
                        {label}
                      </th>
                      {[true, false].map((value) => (
                        <td key={String(value)} className="px-4 py-3 text-center">
                          <input
                            type="radio"
                            name={`asset-${key}`}
                            aria-label={`${label}: ${value ? "متوفر" : "غير متوفر"}`}
                            checked={housing.assets[key] === value}
                            onChange={() =>
                              setHousing((current) => ({
                                ...current,
                                assets: { ...current.assets, [key]: value },
                              }))
                            }
                            className="h-4 w-4 accent-primary"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
