export interface UtmPoint {
  northing: number;
  easting: number;
}

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export const MUSCAT_CENTER: [number, number] = [23.588, 58.3829];

export const MUSCAT_DISTRICTS = [
  'المعبيلة',
  'العامرات',
  'الخوض',
  'السيب',
  'بوشر',
  'الموالح',
  'الحيل',
  'الأنصب',
  'القرم',
  'مدينة السلطان هيثم',
  'بركاء',
] as const;

/**
 * تحويل إحداثيات الكروكي العماني (WGS84 / UTM Zone 40N) إلى خط عرض وخط طول بدقة < 1 متر
 * يعالج تلقائيا تبديل Northing/Easting الشائع عند الإدخال اليدوي
 */
export function utm40nToLatLng(rawEasting: number, rawNorthing: number): LatLngPoint | null {
  if (!Number.isFinite(rawEasting) || !Number.isFinite(rawNorthing)) return null;

  let easting = rawEasting;
  let northing = rawNorthing;

  // تصحيح تلقائي لو أدخل الشمال مكان الشرق
  if (easting > 1_500_000 && northing < 1_000_000) {
    [easting, northing] = [northing, easting];
  }

  // التحقق من النطاق الجغرافي لسلطنة عمان (Zone 40N)
  if (easting < 150_000 || easting > 850_000 || northing < 1_800_000 || northing > 2_950_000) {
    return null;
  }

  const a = 6378137.0;
  const e2 = 0.00669437999014;
  const ep2 = e2 / (1 - e2);
  const k0 = 0.9996;
  const lonOriginRad = (57 * Math.PI) / 180; // خط الطول المركزي لـ UTM Zone 40N

  const x = easting - 500000.0;
  const y = northing;

  const M = y / k0;
  const mu =
    M /
    (a *
      (1 -
        e2 / 4 -
        (3 * e2 * e2) / 64 -
        (5 * e2 * e2 * e2) / 256));

  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));

  const phi1 =
    mu +
    ((3 * e1) / 2 - (27 * Math.pow(e1, 3)) / 32) * Math.sin(2 * mu) +
    ((21 * e1 * e1) / 16 - (55 * Math.pow(e1, 4)) / 32) * Math.sin(4 * mu) +
    ((151 * Math.pow(e1, 3)) / 96) * Math.sin(6 * mu) +
    ((1097 * Math.pow(e1, 4)) / 512) * Math.sin(8 * mu);

  const sinPhi1 = Math.sin(phi1);
  const cosPhi1 = Math.cos(phi1);
  const tanPhi1 = Math.tan(phi1);

  const N1 = a / Math.sqrt(1 - e2 * sinPhi1 * sinPhi1);
  const T1 = tanPhi1 * tanPhi1;
  const C1 = ep2 * cosPhi1 * cosPhi1;
  const R1 = (a * (1 - e2)) / Math.pow(1 - e2 * sinPhi1 * sinPhi1, 1.5);
  const D = x / (N1 * k0);

  const latRad =
    phi1 -
    ((N1 * tanPhi1) / R1) *
      ((D * D) / 2 -
        ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * Math.pow(D, 4)) / 24 +
        ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) *
          Math.pow(D, 6)) /
          720);

  const lngRad =
    lonOriginRad +
    (D -
      ((1 + 2 * T1 + C1) * Math.pow(D, 3)) / 6 +
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) *
        Math.pow(D, 5)) /
        120) /
      cosPhi1;

  const lat = Number(((latRad * 180) / Math.PI).toFixed(6));
  const lng = Number(((lngRad * 180) / Math.PI).toFixed(6));

  if (lat < 16.5 || lat > 26.6 || lng < 51.8 || lng > 60.2) return null;
  return { lat, lng };
}

export function computePolygonCenter(points: LatLngPoint[]): LatLngPoint | null {
  if (!points.length) return null;
  const sum = points.reduce(
    (acc, p) => ({ lat: acc.lat + p.lat, lng: acc.lng + p.lng }),
    { lat: 0, lng: 0 }
  );
  return {
    lat: Number((sum.lat / points.length).toFixed(6)),
    lng: Number((sum.lng / points.length).toFixed(6)),
  };
}

/**
 * تقدير سريع لتكلفة بناء فيلا طابقين على قطعة أرض في مسقط (بالريال العماني)
 */
export function estimateOmanVillaBuild(landAreaSqm?: number | null) {
  const land = landAreaSqm && landAreaSqm > 100 ? landAreaSqm : 600;
  const builtArea = Math.round(Math.min(land * 0.52, 420)); // متوسط مساحة بناء فيلا عائلية
  return {
    builtAreaSqm: builtArea,
    structureOmr: Math.round(builtArea * 95), // هيكل (~95 ر.ع / متر)
    turnkeyOmr: Math.round(builtArea * 145), // تسليم مفتاح (~145 ر.ع / متر)
  };
}
