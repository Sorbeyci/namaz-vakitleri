// Capacitor, yerel (Android/iOS) kabukta window.Capacitor köprüsünü sayfa
// yüklenmeden enjekte eder; web'de bulunmaz. Global üzerinden okuyarak
// @capacitor/core'u web paketine hiç sokmuyoruz.

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
}

export const IS_NATIVE: boolean =
  (typeof window !== "undefined" &&
    !!(window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor?.isNativePlatform?.()) ||
  // Yalnızca geliştirmede: yerel uygulama arayüzünü tarayıcıda denemek için
  (import.meta.env.DEV && localStorage.getItem("namaz:forceNative") === "1");
