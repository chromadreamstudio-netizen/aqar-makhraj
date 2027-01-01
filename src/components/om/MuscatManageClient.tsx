'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { OmListing, OmOffice } from '@/lib/muscatSupabase';

interface KrookiParsedApi {
  meta: {
    plot_number: string | null;
    phase_block: string | null;
    district: string | null;
    area_sqm: number | null;
    land_use: string | null;
  };
  center: { lat: number; lng: number };
  polygon: [number, number][];
  utm_points: { northing: number; easting: number }[];
}

function compressImageToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذّر قراءة الصورة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ملف الصورة غير صالح.'));
      img.onload = () => {
        const maxSide = 1600;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('تعذّر تجهيز الصورة.'));
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        resolve({ base64: dataUrl.split(',')[1], mimeType: 'image/jpeg' });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function MuscatManageClient() {
  const [slug, setSlug] = useState('');
  const [pin, setPin] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [office, setOffice] = useState<OmOffice | null>(null);
  const [listings, setListings] = useState<OmListing[]>([]);
  const [tab, setTab] = useState<'add' | 'list' | 'settings'>('add');
  const [copiedBio, setCopiedBio] = useState(false);

  // حالة إضافة عرض جديد
  const [krookiLoading, setKrookiLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [formMsg, setFormMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [title, setTitle] = useState('');
  const [priceOmr, setPriceOmr] = useState('');
  const [district, setDistrict] = useState('المعبيلة');
  const [landUse, setLandUse] = useState('سكني');
  const [areaSqm, setAreaSqm] = useState('600');
  const [plotNumber, setPlotNumber] = useState('');
  const [phaseBlock, setPhaseBlock] = useState('');
  const [northing, setNorthing] = useState('');
  const [easting, setEasting] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [polygon, setPolygon] = useState<[number, number][] | null>(null);

  // إعدادات المكتب
  const [officeName, setOfficeName] = useState('');
  const [officeDistrict, setOfficeDistrict] = useState('');
  const [officeWhatsapp, setOfficeWhatsapp] = useState('');
  const [officeInstagram, setOfficeInstagram] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/om/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', slug, pin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'فشل تسجيل الدخول.');
      setOffice(data.office);
      setListings(data.listings || []);
      setOfficeName(data.office.name || '');
      setOfficeDistrict(data.office.district || 'مسقط');
      setOfficeWhatsapp(data.office.whatsapp || data.office.phone || '');
      setOfficeInstagram(data.office.instagram || '');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'تعذّر تسجيل الدخول.');
    } finally {
      setAuthLoading(false);
    }
  }

  function applyKrookiData(data: KrookiParsedApi) {
    setLat(data.center.lat);
    setLng(data.center.lng);
    setPolygon(data.polygon);
    if (data.meta.district) setDistrict(data.meta.district);
    if (data.meta.area_sqm) setAreaSqm(String(data.meta.area_sqm));
    if (data.meta.land_use) setLandUse(data.meta.land_use);
    if (data.meta.plot_number) setPlotNumber(data.meta.plot_number);
    if (data.meta.phase_block) setPhaseBlock(data.meta.phase_block);
    if (data.utm_points?.[0]) {
      setNorthing(String(Math.round(data.utm_points[0].northing)));
      setEasting(String(Math.round(data.utm_points[0].easting)));
    }
    if (!title) {
      const autoTitle = `أرض ${data.meta.land_use || 'سكنية'} — ${data.meta.district || 'مسقط'}${
        data.meta.phase_block ? ` (${data.meta.phase_block})` : ''
      }`;
      setTitle(autoTitle);
    }
    setFormMsg({
      type: 'ok',
      text: `تم استخراج موقع الأرض بنجاح (${data.center.lat}, ${data.center.lng}). اكتب السعر ثم اضغط نشر.`,
    });
  }

  async function handleKrookiImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setKrookiLoading(true);
    setFormMsg(null);
    try {
      const { base64, mimeType } = await compressImageToBase64(file);
      const res = await fetch('/api/om/krooki', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'تعذّرت قراءة صورة الكروكي.');
      applyKrookiData(data as KrookiParsedApi);
    } catch (err: unknown) {
      setFormMsg({ type: 'err', text: err instanceof Error ? err.message : 'خطأ في قراءة الصورة.' });
    } finally {
      setKrookiLoading(false);
      e.target.value = '';
    }
  }

  async function handleManualUtm() {
    const n = Number(northing);
    const eVal = Number(easting);
    if (!n || !eVal) {
      setFormMsg({ type: 'err', text: 'أدخل أرقام Northing و Easting أولاً.' });
      return;
    }
    setKrookiLoading(true);
    setFormMsg(null);
    try {
      const res = await fetch('/api/om/krooki', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          points: [
            { northing: n + 15, easting: eVal - 10 },
            { northing: n + 15, easting: eVal + 10 },
            { northing: n - 15, easting: eVal + 10 },
            { northing: n - 15, easting: eVal - 10 },
          ],
          district,
          area_sqm: Number(areaSqm) || 600,
          plot_number: plotNumber || null,
          phase_block: phaseBlock || null,
          land_use: landUse,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'إحداثيات UTM غير صالحة لسلطنة عُمان.');
      applyKrookiData(data as KrookiParsedApi);
    } catch (err: unknown) {
      setFormMsg({ type: 'err', text: err instanceof Error ? err.message : 'خطأ في التحويل.' });
    } finally {
      setKrookiLoading(false);
    }
  }

  async function handlePublishListing(e: React.FormEvent) {
    e.preventDefault();
    if (lat === null || lng === null) {
      setFormMsg({ type: 'err', text: 'ارفع صورة الكروكي أو حوّل إحداثيات UTM أولاً لتحديد موقع الأرض.' });
      return;
    }
    setSaveLoading(true);
    setFormMsg(null);
    try {
      const res = await fetch('/api/om/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_listing',
          slug,
          pin,
          payload: {
            title,
            district,
            land_use: landUse,
            area_sqm: Number(areaSqm) || null,
            price_omr: Number(priceOmr) || null,
            plot_number: plotNumber || null,
            phase_block: phaseBlock || null,
            northing: Number(northing) || null,
            easting: Number(easting) || null,
            lat,
            lng,
            polygon,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'تعذّر حفظ العرض.');
      setListings((prev) => [data.listing as OmListing, ...prev]);
      setTitle('');
      setPriceOmr('');
      setPlotNumber('');
      setLat(null);
      setLng(null);
      setPolygon(null);
      setFormMsg({ type: 'ok', text: 'تم نشر الأرض فوراً على خريطة مكتبك الحية!' });
    } catch (err: unknown) {
      setFormMsg({ type: 'err', text: err instanceof Error ? err.message : 'خطأ أثناء النشر.' });
    } finally {
      setSaveLoading(false);
    }
  }

  async function handleArchiveListing(id: string) {
    const res = await fetch('/api/om/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'archive_listing', slug, pin, payload: { id } }),
    });
    if (res.ok) {
      setListings((prev) => prev.filter((item) => item.id !== id));
    }
  }

  async function handleSaveOfficeSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaveLoading(true);
    setFormMsg(null);
    try {
      const res = await fetch('/api/om/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_office',
          slug,
          pin,
          payload: {
            name: officeName,
            district: officeDistrict,
            whatsapp: officeWhatsapp,
            phone: officeWhatsapp,
            instagram: officeInstagram,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'تعذّر تحديث بيانات المكتب.');
      setOffice(data.office);
      setFormMsg({ type: 'ok', text: 'تم تحديث بيانات مكتبك وواتساب الاستقبال بنجاح.' });
    } catch (err: unknown) {
      setFormMsg({ type: 'err', text: err instanceof Error ? err.message : 'خطأ أثناء التحديث.' });
    } finally {
      setSaveLoading(false);
    }
  }

  if (!office) {
    return (
      <main className="max-w-md mx-auto px-4 py-14" dir="rtl">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="space-y-1">
            <span className="inline-block text-[11px] font-black bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full">
              لوحة إدارة المكتب الذاتية
            </span>
            <h1 className="text-2xl font-black text-slate-900">دخول أصحاب المكاتب</h1>
            <p className="text-xs text-slate-500 font-bold leading-relaxed">
              أدخل معرّف مكتبك والرمز السري المرسل إليك على البريد الإلكتروني لإضافة الكروكيات وإدارة عروض خريطتك فوراً.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                معرّف المكتب (Slug)
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="muscat-demo"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-left"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                رمز الإدارة (PIN)
              </label>
              <input
                type="password"
                required
                dir="ltr"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="******"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-left"
              />
            </div>

            {authError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold rounded-xl p-3">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3 rounded-xl text-sm shadow transition"
            >
              {authLoading ? 'جاري التحقق...' : 'دخول إلى لوحة مكتبي'}
            </button>
          </form>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600 font-bold">
            للتجربة السريعة: استخدم المعرّف <code className="text-slate-900">muscat-demo</code> والرمز{' '}
            <code className="text-slate-900">123456</code>.
          </div>
        </div>
      </main>
    );
  }

  const publicUrl = `https://aqarmakhraj.com/om/office/${office.slug}`;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" dir="rtl">
      {/* الترويسة */}
      <div className="bg-slate-950 text-white rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black">{office.name}</h1>
            <span className="text-[11px] font-black bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-full uppercase">
              {office.plan}
            </span>
          </div>
          <div className="text-xs text-slate-400 font-mono mt-1" dir="ltr">
            {publicUrl}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(publicUrl);
              setCopiedBio(true);
              setTimeout(() => setCopiedBio(false), 2000);
            }}
            className="bg-white/10 hover:bg-white/20 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl transition"
          >
            {copiedBio ? 'تم نسخ رابط البايو' : 'نسخ رابط إنستغرام'}
          </button>
          <Link
            href={`/om/office/${office.slug}`}
            target="_blank"
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black px-4 py-2.5 rounded-xl transition"
          >
            فتح خريطة مكتبي
          </Link>
          <button
            type="button"
            onClick={() => setOffice(null)}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold px-3.5 py-2.5 rounded-xl transition"
          >
            خروج
          </button>
        </div>
      </div>

      {office.slug === 'muscat-demo' && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-4 py-3 text-xs font-bold">
          أنت الآن في <strong>وضع التجربة الآمن (muscat-demo)</strong>: يمكنك تجربة إضافة وحذف الأراضي بحرية لكن التعديلات للعرض المؤقت فقط ولا تُغيّر البيانات العامة.
        </div>
      )}

      {/* التبويبات */}
      <div className="flex gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
        <button
          type="button"
          onClick={() => { setTab('add'); setFormMsg(null); }}
          className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-black transition ${
            tab === 'add' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          + إضافة أرض بالكروكي
        </button>
        <button
          type="button"
          onClick={() => { setTab('list'); setFormMsg(null); }}
          className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-black transition ${
            tab === 'list' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          عروضي النشطة ({listings.length})
        </button>
        <button
          type="button"
          onClick={() => { setTab('settings'); setFormMsg(null); }}
          className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-black transition ${
            tab === 'settings' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          بيانات المكتب والواتساب
        </button>
      </div>

      {formMsg && (
        <div
          className={`rounded-2xl p-4 text-xs sm:text-sm font-bold border ${
            formMsg.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {formMsg.text}
        </div>
      )}

      {/* تبويب 1: إضافة أرض */}
      {tab === 'add' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <label className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/50 rounded-2xl p-5 text-center cursor-pointer transition flex flex-col justify-center">
              <input
                type="file"
                accept="image/*"
                onChange={handleKrookiImage}
                disabled={krookiLoading}
                className="hidden"
              />
              <div className="font-black text-slate-900 text-sm">
                {krookiLoading ? 'جاري قراءة الكروكي بالذكاء الاصطناعي...' : '1. ارفع صورة الكروكي (قراءة آلية)'}
              </div>
              <div className="text-xs text-slate-500 font-medium mt-1">
                يستخرج الإحداثيات والمضلع والمساحة ورقم القطعة تلقائياً
              </div>
            </label>

            <div className="border border-slate-200 rounded-2xl p-4 space-y-2.5 bg-slate-50">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-black text-slate-700">أو أدخل Northing / Easting يدوياً:</div>
                <button
                  type="button"
                  onClick={() => {
                    setNorthing('2611500');
                    setEasting('639200');
                    setDistrict('بوشر');
                    setAreaSqm('600');
                    setPlotNumber('715');
                    setPriceOmr('68000');
                    setTitle('أرض سكنية تجريبية — بوشر مسقط');
                  }}
                  className="text-[11px] font-black text-emerald-700 hover:underline"
                >
                  تعبئة إحداثيات تجريبية
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={northing}
                  onChange={(e) => setNorthing(e.target.value)}
                  placeholder="Northing (2614210)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
                />
                <input
                  type="number"
                  value={easting}
                  onChange={(e) => setEasting(e.target.value)}
                  placeholder="Easting (613840)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
                />
              </div>
              <button
                type="button"
                disabled={krookiLoading}
                onClick={handleManualUtm}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold py-2 rounded-xl transition"
              >
                تحويل الإحداثيات إلى موقع على الخريطة
              </button>
            </div>
          </div>

          <form onSubmit={handlePublishListing} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">عنوان العرض *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: أرض سكنية زاوية — المعبيلة الثامنة"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">السعر بالريال العُماني (ر.ع)</label>
                <input
                  type="number"
                  value={priceOmr}
                  onChange={(e) => setPriceOmr(e.target.value)}
                  placeholder="46500"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">المنطقة</label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">المساحة م²</label>
                <input
                  type="number"
                  value={areaSqm}
                  onChange={(e) => setAreaSqm(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">رقم القطعة</label>
                <input
                  type="text"
                  value={plotNumber}
                  onChange={(e) => setPlotNumber(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">الاستعمال</label>
                <input
                  type="text"
                  value={landUse}
                  onChange={(e) => setLandUse(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                />
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
              <div className="text-xs font-bold text-slate-500">
                {lat !== null && lng !== null
                  ? `الموقع جاهز للنشر: ${lat}, ${lng}`
                  : 'بانتظار رفع الكروكي أو تحويل الإحداثيات'}
              </div>
              <button
                type="submit"
                disabled={saveLoading || lat === null}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-black text-sm px-6 py-3 rounded-xl shadow transition"
              >
                {saveLoading ? 'جاري النشر...' : 'نشر الأرض فوراً على خريطة مكتبي'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* تبويب 2: العروض الحالية */}
      {tab === 'list' && (
        <div className="space-y-3">
          {!listings.length && (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500 font-bold">
              لا توجد عروض نشطة حالياً. أضف أول أرض من تبويب «إضافة أرض بالكروكي».
            </div>
          )}
          {listings.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="font-black text-slate-900 text-sm">{item.title}</div>
                <div className="text-xs text-slate-500 font-bold mt-1 flex flex-wrap gap-3">
                  <span>{item.district}</span>
                  {item.area_sqm && <span>{item.area_sqm} م²</span>}
                  {item.plot_number && <span>قطعة #{item.plot_number}</span>}
                  {item.price_omr && (
                    <span className="text-emerald-700 font-black">
                      {Number(item.price_omr).toLocaleString('en-US')} ر.ع
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`https://www.google.com/maps?q=${item.lat},${item.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-2 rounded-xl"
                >
                  Google Maps
                </a>
                <button
                  type="button"
                  onClick={() => handleArchiveListing(item.id)}
                  className="text-xs font-extrabold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-2 rounded-xl"
                >
                  تم البيع / إزالة
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* تبويب 3: إعدادات المكتب */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveOfficeSettings}
          className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4 max-w-2xl"
        >
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1">اسم المكتب</label>
            <input
              type="text"
              required
              value={officeName}
              onChange={(e) => setOfficeName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">المنطقة / الولاية</label>
              <input
                type="text"
                value={officeDistrict}
                onChange={(e) => setOfficeDistrict(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                رقم الواتساب لاستقبال الزبائن (مع رمز الدولة)
              </label>
              <input
                type="text"
                dir="ltr"
                value={officeWhatsapp}
                onChange={(e) => setOfficeWhatsapp(e.target.value)}
                placeholder="+9689XXXXXXX"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-left"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1">حساب إنستغرام (اختياري)</label>
            <input
              type="text"
              dir="ltr"
              value={officeInstagram}
              onChange={(e) => setOfficeInstagram(e.target.value)}
              placeholder="@muscat_office"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-left"
            />
          </div>
          <button
            type="submit"
            disabled={saveLoading}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm px-6 py-3 rounded-xl shadow transition"
          >
            {saveLoading ? 'جاري الحفظ...' : 'حفظ بيانات المكتب'}
          </button>
        </form>
      )}
    </main>
  );
}
