import { useState } from "react";
import {
  IconBell,
  IconCheck,
  IconChevronRight,
  IconCity,
  IconGoogle,
  IconHelp,
  IconLocation,
  IconLogout,
  IconPending,
  IconProfile,
  IconShield,
  IconTheme,
  IconTrash,
  IconUsers,
} from "../components/icons";
import { Link } from "react-router-dom";
import { Sheet, Switch, useToast } from "../components/ui";
import { useAuth } from "../features/auth/AuthContext";
import { disablePush, enablePush, pushConfigured } from "../features/notifications/push";
import { useSettings } from "../features/settings/SettingsContext";
import { useTimes } from "../features/prayer-times/TimesContext";
import { useLocateCity } from "../features/city/useLocateCity";
import { useOnboarding } from "../features/onboarding/Onboarding";
import { APP_VERSION, CHANGELOG } from "../lib/version";
import { IS_NATIVE } from "../lib/platform";
import {
  requestNativeNotifPermission,
  showNativeTestNotification,
} from "../features/notifications/nativeNotifications";
import { ACCENTS, useTheme, type ThemePref } from "../theme/ThemeContext";

const THEME_OPTIONS: { value: ThemePref; label: string }[] = [
  { value: "light", label: "Açık" },
  { value: "dark", label: "Koyu" },
  { value: "system", label: "Sistem" },
];

export function ProfilePage() {
  const { user, signIn, signOutUser, deleteAccountAndData } = useAuth();
  const { cityLabel, openPicker } = useTimes();
  const { locate, locating } = useLocateCity();
  const { pref, setPref, accent, setAccent } = useTheme();
  const { settings, setTracking, setNotif } = useSettings();
  const { open: openOnboarding } = useOnboarding();
  const toast = useToast();

  // Push zincirinden bağımsız, yalnızca bu cihazın bildirim gösterimini dener
  const localTestNotification = async () => {
    if (IS_NATIVE) {
      try {
        await showNativeTestNotification();
      } catch {
        toast("Bildirim gösterilemedi. İzinleri kontrol et.");
      }
      return;
    }
    if (typeof Notification === "undefined" || Notification.permission !== "granted") {
      toast("Önce bildirim iznini açman gerekiyor.");
      return;
    }
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) {
        await reg.showNotification("Test bildirimi", {
          body: "Bu cihazda bildirim gösterimi çalışıyor.",
          icon: "/icons/icon-192.png",
          badge: "/icons/icon-192.png",
          tag: "local-test",
        });
      } else {
        new Notification("Test bildirimi", { body: "Bu cihazda bildirim gösterimi çalışıyor." });
      }
    } catch (err) {
      console.error(err);
      toast("Bildirim gösterilemedi.");
    }
  };

  const toggleNotifications = async () => {
    if (settings.notif.enabled) {
      setNotif({ enabled: false });
      if (user) void disablePush(user.uid);
      toast("Namaz hatırlatmaları kapatıldı.");
      return;
    }
    if (IS_NATIVE) {
      // Android/iOS: bildirimler cihazda planlanır, sunucuya hiçbir şey gitmez
      const ok = await requestNativeNotifPermission();
      if (!ok) {
        toast("Bildirim izni verilmedi. Telefon ayarlarından izin verebilirsin.");
        return;
      }
      setNotif({ enabled: true });
      toast("Namaz hatırlatmaları açıldı.");
      return;
    }
    if (typeof Notification === "undefined") {
      toast("Bu tarayıcıda bildirim desteği yok. (iPhone'da uygulamayı ana ekrana eklemen gerekir.)");
      return;
    }
    let perm = Notification.permission;
    if (perm === "default") perm = await Notification.requestPermission();
    if (perm !== "granted") {
      toast("Bildirim izni verilmedi. Tarayıcı ayarlarından izin verebilirsin.");
      return;
    }
    setNotif({ enabled: true });
    if (user && pushConfigured()) {
      const ok = await enablePush(user.uid);
      toast(
        ok
          ? "Hatırlatmalar açıldı; uygulama kapalıyken de bildirim alacaksın."
          : "Hatırlatmalar açıldı (bu cihazda yalnızca uygulama açıkken).",
      );
    } else {
      toast("Namaz hatırlatmaları açıldı.");
    }
  };
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const onDelete = async () => {
    setDeleting(true);
    try {
      await deleteAccountAndData();
      setConfirmOpen(false);
    } catch (err) {
      console.error("Silme başarısız:", err);
      toast("Veriler silinemedi. Lütfen tekrar dene.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page">
      <div className="page-title">Profil</div>

      <div className="card profile-head">
        <div className="avatar">
          {user?.photoURL ? (
            <img src={user.photoURL} alt="" referrerPolicy="no-referrer" />
          ) : (
            <IconProfile size={26} />
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="profile-name">{user?.displayName ?? "Misafir"}</div>
          <div className="profile-email">
            {user?.email ?? "Kayıtlar yalnızca bu cihazda tutuluyor"}
          </div>
        </div>
      </div>

      {!user && !IS_NATIVE && (
        <button className="btn btn-primary btn-block" onClick={signIn}>
          <IconGoogle size={18} /> Google ile giriş yap
        </button>
      )}

      <div className="card settings-list">
        <button className="settings-row" onClick={openPicker}>
          <IconCity size={20} />
          <span className="grow">Şehir</span>
          <span className="value">{cityLabel}</span>
          <IconChevronRight size={16} />
        </button>

        <button className="settings-row" onClick={locate} disabled={locating}>
          <IconLocation size={20} />
          <span className="grow">Konumdan şehir bul</span>
          {locating && <span className="value">Aranıyor…</span>}
        </button>

        <div className="settings-row">
          <IconTheme size={20} />
          <span className="grow">Tema</span>
          <div className="swatch-row inline">
            {ACCENTS.map((a) => (
              <button
                key={a.key}
                className={`swatch${accent === a.key ? " active" : ""}`}
                style={{ background: a.color }}
                onClick={() => setAccent(a.key)}
                aria-label={`${a.label} teması`}
                title={a.label}
              >
                {accent === a.key && <IconCheck size={12} />}
              </button>
            ))}
          </div>
        </div>
        <div style={{ padding: "0 var(--sp-3) var(--sp-3)" }}>
          <div className="segmented">
            {THEME_OPTIONS.map((o) => (
              <button
                key={o.value}
                className={pref === o.value ? "active" : ""}
                onClick={() => setPref(o.value)}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <IconBell size={20} />
          <span className="grow">Namaz hatırlatması</span>
          <Switch
            on={settings.notif.enabled}
            onToggle={toggleNotifications}
            label="Namaz hatırlatması"
          />
        </div>
        {settings.notif.enabled && (
          <div style={{ padding: "0 var(--sp-3) var(--sp-3)" }}>
            <div
              style={{
                fontSize: "var(--fs-sm)",
                color: "var(--text-muted)",
                marginBottom: "var(--sp-2)",
              }}
            >
              Vakitten kaç dakika önce?
            </div>
            <div className="segmented">
              {([10, 15, 30] as const).map((m) => (
                <button
                  key={m}
                  className={settings.notif.offsetMinutes === m ? "active" : ""}
                  onClick={() => setNotif({ offsetMinutes: m })}
                >
                  {m} dk
                </button>
              ))}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--sp-3)",
                marginTop: "var(--sp-3)",
                fontSize: "var(--fs-sm)",
              }}
            >
              <span style={{ flex: 1 }}>Vakit girince de bildir</span>
              <Switch
                on={settings.notif.atTime}
                onToggle={() => setNotif({ atTime: !settings.notif.atTime })}
                label="Vakit girince de bildir"
              />
            </div>
            <button
              className="btn btn-subtle btn-sm btn-block"
              style={{ marginTop: "var(--sp-3)" }}
              onClick={localTestNotification}
            >
              <IconBell size={16} /> Bu cihazda bildirim testi
            </button>
            <div className="caption" style={{ textAlign: "left", marginTop: "var(--sp-2)" }}>
              {IS_NATIVE
                ? "Bildirimler cihazında planlanır; uygulama kapalıyken de çalar, hiçbir sunucuya veri gönderilmez."
                : user && pushConfigured()
                  ? "Bildirimler uygulama kapalıyken de gönderilir."
                  : user
                    ? "Bu sürümde hatırlatmalar uygulama açıkken gösterilir."
                    : "Uygulama kapalıyken de bildirim almak için Google ile giriş yap."}
            </div>
          </div>
        )}
      </div>

      <div className="card settings-list">
        <div className="settings-row">
          <IconPending size={20} />
          <span className="grow">Namaz takibi</span>
          <Switch
            on={settings.tracking}
            onToggle={() => {
              setTracking(!settings.tracking);
              toast(
                settings.tracking
                  ? "Namaz takibi kapatıldı; takvim ve istatistik gizlendi."
                  : "Namaz takibi açıldı.",
              );
            }}
            label="Namaz takibi"
          />
        </div>
        <div className="caption" style={{ textAlign: "left", padding: "0 var(--sp-3) var(--sp-3)" }}>
          Kapalıyken işaretleme butonları, takvim ve istatistik gösterilmez;
          kayıtların silinmez.
        </div>
      </div>

      {IS_NATIVE && (
        <div className="card">
          <div className="settings-row" style={{ padding: 0, marginBottom: "var(--sp-2)" }}>
            <IconShield size={20} />
            <span className="grow" style={{ fontWeight: "var(--fw-semibold)" }}>
              Gizlilik
            </span>
          </div>
          <p style={{ fontSize: "var(--fs-sm)", color: "var(--text-muted)", lineHeight: 1.6 }}>
            Bu uygulama <b>hiçbir kişisel veri toplamaz, saklamaz ve paylaşmaz.</b> Hesap
            ve üyelik yoktur. Namaz kayıtların, şehir seçimin ve ayarların yalnızca bu
            cihazda durur; uygulamayı silersen onlar da silinir. İnternet yalnızca namaz
            vakitlerini indirmek için kullanılır ve bu isteklerde kimliğini belirten
            hiçbir bilgi yer almaz. Bildirimler cihazında planlanır, hiçbir sunucuya
            gönderilmez. Uygulamada reklam ve izleme (analitik) yoktur.
          </p>
        </div>
      )}

      <div className="card settings-list">
        {!IS_NATIVE && (
          <Link to="/arkadaslar" className="settings-row">
            <IconUsers size={20} />
            <span className="grow">Arkadaşlar</span>
            <IconChevronRight size={16} />
          </Link>
        )}
        <button className="settings-row" onClick={openOnboarding}>
          <IconHelp size={20} />
          <span className="grow">Uygulama rehberi</span>
          <IconChevronRight size={16} />
        </button>
        {user && (
          <button className="settings-row" onClick={signOutUser}>
            <IconLogout size={20} />
            <span className="grow">Hesaptan çıkış</span>
          </button>
        )}
        <button className="settings-row danger" onClick={() => setConfirmOpen(true)}>
          <IconTrash size={20} />
          <span className="grow">{user ? "Hesabı ve verileri sil" : "Cihazdaki kayıtları sil"}</span>
        </button>
      </div>

      <button className="caption version-btn" onClick={() => setChangelogOpen(true)}>
        Namaz 365 · v{APP_VERSION}
      </button>

      {changelogOpen && (
        <Sheet title="Sürüm notları" onClose={() => setChangelogOpen(false)}>
          <div className="release-scroll">
            {CHANGELOG.map((r) => (
              <div key={r.version} className="release">
                <div className="release-head">
                  v{r.version} <span>{r.date}</span>
                </div>
                <ul className="release-list">
                  {r.items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Sheet>
      )}

      {confirmOpen && (
        <Sheet title="Emin misin?" onClose={() => setConfirmOpen(false)} center>
          <p style={{ fontSize: "var(--fs-sm)", color: "var(--text-muted)", marginBottom: "var(--sp-4)" }}>
            {user
              ? "Hesabın ve tüm namaz takip kayıtların kalıcı olarak silinecek. Bu işlem geri alınamaz."
              : "Bu cihazda tutulan tüm namaz takip kayıtların kalıcı olarak silinecek. Bu işlem geri alınamaz."}
          </p>
          <div style={{ display: "flex", gap: "var(--sp-2)" }}>
            <button
              className="btn btn-subtle"
              style={{ flex: 1 }}
              onClick={() => setConfirmOpen(false)}
              disabled={deleting}
            >
              Vazgeç
            </button>
            <button className="btn btn-danger" style={{ flex: 1 }} onClick={onDelete} disabled={deleting}>
              {deleting ? "Siliniyor…" : "Evet, kalıcı olarak sil"}
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
