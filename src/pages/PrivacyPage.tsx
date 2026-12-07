import { Link } from "react-router-dom";
import { IconChevronLeft, IconShield } from "../components/icons";

// Google Play'in zorunlu tuttuğu gizlilik politikası sayfası:
// https://namaz365.com/gizlilik
export function PrivacyPage() {
  return (
    <div className="page">
      <div className="page-title" style={{ display: "flex", alignItems: "center", gap: "var(--sp-3)" }}>
        <Link to="/" className="icon-btn" aria-label="Geri">
          <IconChevronLeft size={18} />
        </Link>
        Gizlilik Politikası
      </div>

      <div className="card legal">
        <p className="legal-updated">Son güncelleme: 7 Aralık 2026</p>

        <h3>
          <IconShield size={18} /> Özet
        </h3>
        <p>
          <b>Namaz 365, kişisel veri toplamadan çalışmak üzere tasarlanmıştır.</b>{" "}
          Uygulamada reklam yoktur, analitik/izleme yoktur, veriler üçüncü
          taraflarla paylaşılmaz.
        </p>

        <h3>Android uygulaması</h3>
        <p>
          Namaz 365 Android uygulaması <b>hiçbir kişisel veri toplamaz, saklamaz ve
          paylaşmaz:</b>
        </p>
        <ul>
          <li>Hesap ve üyelik yoktur; kimlik bilgisi istenmez.</li>
          <li>
            Namaz kayıtların, şehir seçimin ve ayarların yalnızca kendi cihazında
            saklanır. Uygulamayı silersen bu veriler de silinir.
          </li>
          <li>
            İnternet bağlantısı yalnızca namaz vakitlerini halka açık vakit
            servislerinden indirmek için kullanılır. Bu isteklerde kimliğini
            belirten hiçbir bilgi (ad, e-posta, kimlik numarası, reklam
            kimliği vb.) yer almaz; yalnızca seçtiğin şehir bilgisi iletilir.
          </li>
          <li>
            Namaz hatırlatmaları cihazın üzerinde planlanır; hiçbir sunucuya
            bildirim verisi gönderilmez.
          </li>
          <li>
            Konumdan şehir bulma özelliği isteğe bağlıdır; iznin yalnızca sen
            dokunduğunda istenir ve konumun cihaz dışına çıkmaz — en yakın il,
            uygulamanın içindeki il listesiyle cihaz üzerinde eşleştirilir.
          </li>
        </ul>

        <h3>Web sitesi (namaz365.com)</h3>
        <p>
          Web sitesi de aynı ilkeyle, üye olmadan kullanılabilir. Web'e özgü ve
          tamamen <b>isteğe bağlı</b> olarak Google ile giriş yapılabilir; giriş
          yapılırsa yalnızca şu veriler, kayıtlarını cihazların arasında
          eşitlemek amacıyla Google Firebase altyapısında saklanır: Google
          hesabındaki ad, e-posta ve profil fotoğrafı; seçtiğin şehir; günlük
          namaz işaretlemelerin; uygulama ayarların; arkadaş eklediysen
          arkadaşlık bağlantıların ve bildirim açıksa cihaz bildirim anahtarın.
          Bu veriler reklam veya profil çıkarma için kullanılmaz ve üçüncü
          taraflarla paylaşılmaz. Hesabını Profil &gt; "Hesabı ve verileri sil"
          ile dilediğin an kalıcı olarak silebilirsin.
        </p>

        <h3>Çocuklar</h3>
        <p>
          Uygulama genel kitleye yöneliktir, çocuklara özel içerik sunmaz ve
          hiç kimseden kişisel veri toplamaz.
        </p>

        <h3>Değişiklikler ve iletişim</h3>
        <p>
          Bu politika değişirse güncel sürümü bu sayfada yayımlanır. Sorular
          için Google Play'deki geliştirici iletişim adresi kullanılabilir.
        </p>
      </div>
    </div>
  );
}
