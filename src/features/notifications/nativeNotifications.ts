// Android/iOS uygulamasında hatırlatmalar tamamen cihaz üzerinde planlanır:
// FCM, sunucu veya token yoktur. Eldeki vakit verisinden önümüzdeki günlerin
// bildirimleri yerel olarak kurulur; veri/ayar değiştikçe yeniden planlanır.

import { istanbulEpoch } from "../../lib/dates";
import { PRAYERS, type DayTimes } from "../../lib/prayers";
import { prayerDisplayName } from "../../lib/status";
import type { NotifPrefs } from "../../lib/settings";

// Önümüzdeki kaç günün bildirimi önceden kurulsun (gün başına en çok 10
// bildirim; iOS'un 64 bekleyen bildirim sınırının altında kalır)
const DAYS_AHEAD = 6;

let lastPlanKey = "";

// Not: Capacitor plugin proxy'si async fonksiyondan ÇIPLAK döndürülmemeli —
// promise çözümü .then yoklar ve köprü bunu yerel çağrı sanır. Sarmalayarak dön.
async function plugin() {
  const mod = await import("@capacitor/local-notifications");
  return { ln: mod.LocalNotifications };
}

export async function requestNativeNotifPermission(): Promise<boolean> {
  try {
    const { ln } = await plugin();
    const res = await ln.requestPermissions();
    return res.display === "granted";
  } catch (err) {
    console.error("Bildirim izni alınamadı:", err);
    return false;
  }
}

export async function showNativeTestNotification(): Promise<void> {
  const { ln } = await plugin();
  await ln.schedule({
    notifications: [
      {
        id: 999999,
        title: "Test bildirimi",
        body: "Bu cihazda bildirim gösterimi çalışıyor.",
        schedule: { at: new Date(Date.now() + 1500) },
      },
    ],
  });
}

/** Bekleyen tüm hatırlatmaları iptal edip güncel veriyle yeniden kurar. */
export async function syncNativeNotifications(
  days: DayTimes[],
  notif: NotifPrefs,
  todayKey: string,
): Promise<void> {
  const planKey = JSON.stringify([notif, todayKey, days[0]?.date, days.length]);
  if (planKey === lastPlanKey) return;
  try {
    const { ln } = await plugin();

    const pending = await ln.getPending();
    const old = pending.notifications.filter((n) => n.id !== 999999);
    if (old.length) await ln.cancel({ notifications: old.map((n) => ({ id: n.id })) });

    if (!notif.enabled) {
      lastPlanKey = planKey;
      return;
    }
    const perm = await ln.checkPermissions();
    if (perm.display !== "granted") return; // izin gelince tekrar denenir

    const nowMs = Date.now();
    const list: {
      id: number;
      title: string;
      body: string;
      schedule: { at: Date; allowWhileIdle: boolean };
    }[] = [];
    let id = 1;
    const upcoming = days.filter((d) => d.date >= todayKey).slice(0, DAYS_AHEAD);
    for (const day of upcoming) {
      for (const def of PRAYERS) {
        const time = day.times[def.timeKey];
        const target = istanbulEpoch(day.date, time);
        const name = prayerDisplayName(def, day.date);
        const preAt = target - notif.offsetMinutes * 60_000;
        if (preAt > nowMs) {
          list.push({
            id: id++,
            title: `${name} namazına ${notif.offsetMinutes} dakika kaldı`,
            body: `Vakit: ${time}`,
            schedule: { at: new Date(preAt), allowWhileIdle: true },
          });
        }
        if (notif.atTime && target > nowMs) {
          list.push({
            id: id++,
            title: `${name} vakti girdi`,
            body: `Vakit: ${time}`,
            schedule: { at: new Date(target), allowWhileIdle: true },
          });
        }
      }
    }
    if (list.length) await ln.schedule({ notifications: list });
    lastPlanKey = planKey;
    console.log(`[native-notif] ${list.length} bildirim planlandı`);
  } catch (err) {
    console.error("Yerel bildirimler planlanamadı:", err);
  }
}
