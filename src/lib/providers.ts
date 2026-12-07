// Namaz vakti sağlayıcıları — anahtarsız, halka açık kaynaklar.
// Hem Vercel sunucusu (api/ → server/prayerTimes.ts) hem de Android
// uygulaması (doğrudan cihazdan) bu zinciri kullanır:
//   1. EzanVakti (ezanvakti.emushaf.net) — Diyanet verisinin birebir aynısı,
//      Türkçe hicri tarih hazır gelir (2026-12-07 İstanbul karşılaştırmasında
//      6/6 vakit ve hicri tarih Diyanet ile aynı doğrulandı).
//   2. Aladhan (api.aladhan.com, method=13 "Diyanet") — kurumsal ve çok
//      sağlam; Fajr alanı Diyanet imsakına birebir eşittir (Imsak alanı
//      kullanılmaz: o Fajr-10dk kuralıyla üretiliyor). Hicri tarihi
//      astronomik hesapladığı için Diyanet'ten 1 gün sapabilir.
// İsteklerde kimlik bilgisi yoktur; yalnızca şehir/koordinat gönderilir.

import type { TimesResponse } from "./api.js";
import { CITY_BY_SLUG, slugifyCity, type City } from "./cities.js";
import { TR_MONTHS, TR_WEEKDAYS, addDaysKey, todayKey, weekdayIndex } from "./dates.js";
import type { DayTimes, TimeKey } from "./prayers.js";

const HICRI_MONTHS_TR = [
  "Muharrem", "Safer", "Rebiülevvel", "Rebiülahir", "Cemaziyelevvel",
  "Cemaziyelahir", "Recep", "Şaban", "Ramazan", "Şevval", "Zilkade", "Zilhicce",
];

const TIME_RE = /^\d{2}:\d{2}$/;

async function fetchJSON(url: string, timeoutMs = 12000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function assertValidDays(days: DayTimes[], source: string): DayTimes[] {
  if (days.length < 7) throw new Error(`${source}: yetersiz gün (${days.length})`);
  for (const d of days) {
    for (const k of Object.keys(d.times) as TimeKey[]) {
      if (!TIME_RE.test(d.times[k])) throw new Error(`${source}: bozuk saat (${d.date} ${k})`);
    }
  }
  return days;
}

function miladiLongTR(dateKey: string): { miladi: string; weekday: string } {
  const [y, m, d] = dateKey.split("-").map(Number);
  const weekday = TR_WEEKDAYS[weekdayIndex(dateKey)];
  return { miladi: `${d} ${TR_MONTHS[m - 1]} ${y} ${weekday}`, weekday };
}

// ---- 1) EzanVakti ----

interface EzanVaktiRow {
  MiladiTarihKisa: string; // "07.12.2026"
  HicriTarihUzun: string; // "28 Cemaziyelahir 1448"
  Imsak: string;
  Gunes: string;
  Ogle: string;
  Ikindi: string;
  Aksam: string;
  Yatsi: string;
}

export async function fetchFromEzanVakti(city: City): Promise<DayTimes[]> {
  const rows = (await fetchJSON(
    `https://ezanvakti.emushaf.net/vakitler/${city.ezanId}`,
  )) as EzanVaktiRow[];
  if (!Array.isArray(rows)) throw new Error("ezanvakti: beklenmeyen yanıt");
  const days: DayTimes[] = rows.map((r) => {
    const [d, m, y] = r.MiladiTarihKisa.split(".");
    const date = `${y}-${m}-${d}`;
    const { miladi, weekday } = miladiLongTR(date);
    return {
      date,
      weekday,
      miladi,
      hicri: r.HicriTarihUzun,
      times: {
        imsak: r.Imsak,
        gunes: r.Gunes,
        ogle: r.Ogle,
        ikindi: r.Ikindi,
        aksam: r.Aksam,
        yatsi: r.Yatsi,
      },
    };
  });
  return assertValidDays(days, "ezanvakti");
}

// ---- 2) Aladhan (method 13 = Diyanet) ----

interface AladhanDay {
  date: {
    gregorian: { date: string }; // "07-12-2026"
    hijri: { day: string; year: string; month: { number: number } };
  };
  timings: Record<string, string>; // "06:37 (+03)"
}

function stripTime(t: string): string {
  return (t ?? "").split(" ")[0];
}

export async function fetchFromAladhan(city: City): Promise<DayTimes[]> {
  const [y, m] = todayKey().split("-").map(Number);
  const nextY = m === 12 ? y + 1 : y;
  const nextM = m === 12 ? 1 : m + 1;
  const url = (yy: number, mm: number) =>
    `https://api.aladhan.com/v1/calendar/${yy}/${mm}?latitude=${city.lat}&longitude=${city.lon}&method=13`;
  const months = await Promise.all([
    fetchJSON(url(y, m)),
    fetchJSON(url(nextY, nextM)),
  ]);
  const days: DayTimes[] = [];
  for (const month of months) {
    const data = (month as { data?: AladhanDay[] }).data;
    if (!Array.isArray(data)) throw new Error("aladhan: beklenmeyen yanıt");
    for (const row of data) {
      const [dd, mm, yy] = row.date.gregorian.date.split("-");
      const date = `${yy}-${mm}-${dd}`;
      const { miladi, weekday } = miladiLongTR(date);
      const h = row.date.hijri;
      days.push({
        date,
        weekday,
        miladi,
        hicri: `${Number(h.day)} ${HICRI_MONTHS_TR[h.month.number - 1]} ${h.year}`,
        times: {
          // Diyanet imsakı = Aladhan method-13 Fajr değeri
          imsak: stripTime(row.timings.Fajr),
          gunes: stripTime(row.timings.Sunrise),
          ogle: stripTime(row.timings.Dhuhr),
          ikindi: stripTime(row.timings.Asr),
          aksam: stripTime(row.timings.Maghrib),
          yatsi: stripTime(row.timings.Isha),
        },
      });
    }
  }
  return assertValidDays(days, "aladhan");
}

// ---- Zincir ----

export async function fetchTimesWithFallback(
  city: City,
): Promise<{ days: DayTimes[]; provider: string }> {
  try {
    return { days: await fetchFromEzanVakti(city), provider: "ezanvakti" };
  } catch (err) {
    console.error("[providers] ezanvakti başarısız:", err);
  }
  return { days: await fetchFromAladhan(city), provider: "aladhan" };
}

/**
 * Android uygulaması için: vakitleri sunucusuz, doğrudan cihazdan çeker.
 * İstekte kullanıcıyı tanımlayan hiçbir bilgi bulunmaz.
 */
export async function fetchTimesDirect(citySlug: string): Promise<TimesResponse> {
  const city = CITY_BY_SLUG.get(slugifyCity(citySlug));
  if (!city) throw new Error("Şehir bulunamadı.");
  const { days } = await fetchTimesWithFallback(city);
  const cutoff = addDaysKey(todayKey(), -1);
  return {
    city: city.name,
    citySlug: city.slug,
    lastUpdated: new Date().toISOString(),
    source: "api",
    days: days.filter((d) => d.date >= cutoff).sort((a, b) => (a.date < b.date ? -1 : 1)),
  };
}
