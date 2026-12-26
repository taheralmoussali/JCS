import { headers } from "next/headers";
import Link from "next/link";
import QRCode from "qrcode";
import {
  createFamiliesQuery,
  fallbackFamilyCategories,
  type FamilyFilters,
} from "@/lib/families-query";
import { PrintButton } from "./print-button";
import "./cards.css";

const QUERY_CHUNK_SIZE = 500;
const QR_CHUNK_SIZE = 50;
const MONTHS = [
  "كانون الثاني",
  "شباط",
  "آذار",
  "نيسان",
  "أيار",
  "حزيران",
  "تموز",
  "آب",
  "أيلول",
  "تشرين الأول",
  "تشرين الثاني",
  "كانون الأول",
];
const YEARS = [2027, 2028];

type Props = {
  searchParams: Promise<
    FamilyFilters & { id?: string; page?: string; showCategory?: string }
  >;
};
type FamilyCard = {
  id: number;
  file_number: number;
  beneficiary_name: string;
  phone: string | null;
  family_category: number | null;
  qr: string;
};

export default async function CardsPage({ searchParams }: Props) {
  const params = await searchParams;
  const { familiesQuery, supabase } = await createFamiliesQuery(params, {
    exactCount: false,
  });
  const families = [];
  let offset = 0;
  while (true) {
    const query =
      offset === 0
        ? familiesQuery
        : (
            await createFamiliesQuery(params, { exactCount: false })
          ).familiesQuery;
    const { data, error } = params.id
      ? await query.eq("id", Number(params.id))
      : await query.range(offset, offset + QUERY_CHUNK_SIZE - 1);

    if (error) {
      console.error("Family cards query error:", error);
      return (
        <p className="p-8">
          تعذر تحميل بيانات البطاقات: {error.message}
        </p>
      );
    }

    const chunk = data ?? [];
    families.push(...chunk);
    if (chunk.length < QUERY_CHUNK_SIZE) break;
    offset += chunk.length;
  }

  const familyIdChunks = [];
  for (let index = 0; index < families.length; index += QUERY_CHUNK_SIZE) {
    familyIdChunks.push(
      families
        .slice(index, index + QUERY_CHUNK_SIZE)
        .map((family) => family.id),
    );
  }
  const [memberCountResults, { data: categories }] = await Promise.all([
    Promise.all(
      familyIdChunks.map((familyIds) =>
        supabase
          .from("families")
          .select("id, family_members(count)")
          .in("id", familyIds),
      ),
    ),
    supabase.from("family_categories").select("id, name"),
  ]);
  const memberCountError = memberCountResults.find((result) => result.error)?.error;
  if (memberCountError) {
    console.error("Family card member count query error:", memberCountError);
    return (
      <p className="p-8">
        تعذر تحميل أعداد أفراد الأسر: {memberCountError.message}
      </p>
    );
  }

  const members = new Map(
    memberCountResults.flatMap(
      (result) =>
        result.data?.map((family) => [
          family.id,
          family.family_members[0]?.count ?? 0,
        ] as const) ?? [],
    ),
  );
  const categoryName = (id: number | null) =>
    (categories?.length ? categories : fallbackFamilyCategories).find(
      (category) => category.id === id,
    )?.name;

  const requestHeaders = await headers();
  const origin = `${requestHeaders.get("x-forwarded-proto") ?? "http"}://${requestHeaders.get("host")}`;
  const cards: FamilyCard[] = [];
  for (let index = 0; index < families.length; index += QR_CHUNK_SIZE) {
    const chunk = families.slice(index, index + QR_CHUNK_SIZE);
    cards.push(
      ...(await Promise.all(
        chunk.map(async (family) => ({
          ...family,
          qr: await QRCode.toDataURL(`${origin}/families/${family.id}`, {
            margin: 0,
            width: 240,
          }),
        })),
      )),
    );
  }
  const sheets = Array.from(
    { length: Math.ceil(cards.length / 4) },
    (_, index) => cards.slice(index * 4, index * 4 + 4),
  );

  const link = (extra: Record<string, string>) => {
    const query = new URLSearchParams();
    const values = {
      q: params.q,
      minScore: params.minScore,
      maxScore: params.maxScore,
      category: params.category,
      id: params.id,
      showCategory: params.showCategory,
      ...extra,
    };
    for (const [key, value] of Object.entries(values)) {
      if (value) query.set(key, value);
    }
    return `/cards?${query.toString()}`;
  };
  return (
    <div>
      <div className="cards-toolbar flex flex-wrap items-center justify-center gap-3 p-4">
        <Link href="/families" className="text-sm underline">
          رجوع
        </Link>
        <PrintButton />
        <Link
          href={link({ showCategory: params.showCategory ? "" : "1" })}
          className="text-sm underline"
        >
          {params.showCategory ? "إخفاء الفئة" : "طباعة الفئة"}
        </Link>
        <span className="text-sm">
          عدد البطاقات: {families.length} (جميع النتائج المطابقة للفلاتر)
        </span>
        <span className="w-full text-center text-sm">
          A4 بالعرض، وجهان، قلب على الحافة القصيرة، المقياس 100%
        </span>
      </div>

      {sheets.map((sheet, index) => (
        <div key={index}>
          <section className="cards-sheet">
            {sheet.map((family) => (
              <div key={family.id} className="family-card">
                <div className="card-half">
                  <div className="card-frame">
                    <img
                      src="/cards/emblem.png"
                      alt=""
                      style={{ height: "19mm" }}
                    />
                    <img
                      src="/cards/name.png"
                      alt="الجمعية الخيرية في جيرود"
                      style={{ width: "52mm" }}
                    />
                    <div className="card-badge">بطاقة مستفيد</div>
                    <div className="card-field">
                      <b>الاسم:</b>
                      {family.beneficiary_name}
                    </div>
                    <div className="card-field">
                      <b>رقم البطاقة:</b>
                      {family.file_number}
                    </div>
                    <div className="card-field">
                      <b>الهاتف:</b>
                      <bdi>{family.phone}</bdi>
                    </div>
                    <div style={{ display: "flex", gap: "1.5mm", width: "100%" }}>
                      <div className="card-field">
                        <b>الفئة:</b>
                        {params.showCategory &&
                          categoryName(family.family_category)}
                      </div>
                      <div className="card-field">
                        <b>عدد الأفراد:</b>
                        {members.get(family.id) || ""}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="card-half">
                  <div className="card-frame">
                    <img
                      src="/cards/emblem.png"
                      alt=""
                      style={{ height: "13mm" }}
                    />
                    <h2>تعليمات الاستخدام</h2>
                    <ul>
                      <li>تستخدم هذه البطاقة للاستفادة من خدمات الجمعية</li>
                      <li>يرجى إبراز البطاقة عند الطلب</li>
                      <li>في حال فقدان البطاقة يرجى التواصل معنا</li>
                    </ul>
                    <img
                      src={family.qr}
                      alt="رمز التحقق"
                      style={{ width: "19mm", marginTop: "auto" }}
                    />
                    <div className="card-contact">
                      <div>ريف دمشق - جيرود</div>
                      <div>
                        هاتف: <bdi>7711000</bdi> | موبايل:{" "}
                        <bdi>0999000666</bdi>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </section>
          <section className="cards-sheet">
            {sheet.map((family) => (
              <div key={family.id} className="family-card">
                {YEARS.map((year) => (
                  <div key={year} className="card-half">
                    <div className="card-brand">
                      <img
                        src="/cards/emblem.png"
                        alt=""
                        style={{ height: "12mm" }}
                      />
                      <img
                        src="/cards/name.png"
                        alt="الجمعية الخيرية في جيرود"
                        style={{ width: "40mm" }}
                      />
                    </div>
                    <div className="card-year">{year}</div>
                    <div className="card-months">
                      {MONTHS.map((month) => (
                        <div key={month} className="card-month">
                          <span>{month}</span>
                          <i />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </section>
        </div>
      ))}
    </div>
  );
}
