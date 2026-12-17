import { BarChart3, Database, Eye, MessageCircle, MousePointerClick, Palette, Smartphone } from 'lucide-react'
import Prototype from './Prototype'
import { isAppMode, useInstall } from './install'

const decisions = [
  { icon: Eye, title: 'الرقم أولاً', text: 'أهم شيء لصاحب المحل هو «كم لي عند الناس؟». وضعنا الإجمالي بخط ضخم في أعلى الشاشة الأولى، وكل عميل بمبلغه في سطر واحد.' },
  { icon: MousePointerClick, title: 'كل شيء في متناول الإبهام', text: 'أزرار الإجراء كبيرة وفي أسفل الشاشة، ولوحة أرقام مخصصة بدل لوحة المفاتيح، ليعمل التطبيق بيد واحدة خلف طاولة المحل.' },
  { icon: MessageCircle, title: 'التذكير بلغة المحل', text: 'رسالة واتساب جاهزة بنبرة ودّية تُرسل بضغطة واحدة، بدل أن يحرج صاحب المحل نفسه بالمطالبة المباشرة.' },
  { icon: Database, title: 'بياناتك معك', text: 'كل شيء محفوظ على هاتفك ويعمل بدون إنترنت، مع نسخة احتياطية ومزامنة اختيارية. لا حساب ولا اشتراك.' },
  { icon: BarChart3, title: 'تقارير بسؤال واحد', text: 'المتبقي على الجميع، وكشف حساب عميل، وأكثر السلع بيعاً بالدين، وتقرير الفترة. وكل تقرير يُشارك بواتساب أو يُنزَّل كملف Excel.' },
  { icon: Palette, title: 'اللون له معنى واحد', text: 'اللون الأحمر الدافئ يظهر فقط حين يتأخر العميل عن المدة التي يحددها صاحب المحل، فيلفت النظر إلى ما يستحق الانتباه دون إزعاج.' },
]

export default function App() {
  const appMode = isAppMode()
  const { canInstall, installed, install } = useInstall()
  if (appMode) {
    document.documentElement.classList.add('app-mode')
    return <main className="app-only"><Prototype /></main>
  }
  return (
    <div className="site">
      <header className="site-head">
        <div className="wrap head-inner">
          <strong className="brand">دفتري</strong>
          <span className="pill">مشروع تصميم مفهومي</span>
        </div>
      </header>

      <main className="wrap layout">
        <article className="story">
          <p className="eyebrow">دراسة حالة · تصميم المنتجات الرقمية</p>
          <h1>دفتر الديون لأصحاب المحلات</h1>
          <p className="lead">تطبيق بسيط ينقل دفتر الديون الورقي إلى الهاتف، صُمّم بالعربية من اليمين إلى اليسار لصاحب محل لا يريد أن يتعلم برنامجاً جديداً.</p>

          <h2>المشكلة</h2>
          <p>كثير من المحلات والمطاعم الصغيرة تسجّل الديون في دفتر ورقي. فيضيع الدفتر أو تُنسى الأسماء، ولا يعرف صاحب المحل بسهولة كم له عند الناس ومن تأخر منهم. ويُحرجه أن يطالب بنفسه.</p>

          <h2>الحل</h2>
          <p>شاشة واحدة تجيب عن السؤال الأهم، وتسجيل دين أو دفعة في ثوانٍ، وتذكير بالواتساب بضغطة واحدة. جرّب النموذج على اليسار: سجّل ديناً أو دفعة، وأضف عميلاً جديداً، وافتح التقارير. بياناتك تبقى محفوظة على جهازك.</p>

          <h2>قراراتنا التصميمية</h2>
          <ul className="decisions">
            {decisions.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="d-icon" aria-hidden="true"><Icon size={22} /></span>
                <div><h3>{title}</h3><p>{text}</p></div>
              </li>
            ))}
          </ul>

          <h2>ما الذي يمكن بناؤه بعد ذلك؟</h2>
          <p>تعدد المحلات والموظفين، وتقارير أعمق. هذا النموذج مشروع تصميمي مفهومي لإظهار طريقتنا في التفكير في المنتج، وليس نظاماً جاهزاً للاستخدام.</p>
          {!installed && (
            <div className="install-box">
              <h2>ثبّته على هاتفك</h2>
              <p>يعمل كتطبيق بدون إنترنت، بنفس الشكل والخط.</p>
              {canInstall
                ? <button className="btn primary" onClick={install}><Smartphone size={18} aria-hidden="true" /> تثبيت التطبيق</button>
                : <p className="small">افتح الرابط من هاتفك، ثم من قائمة المتصفح اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</p>}
            </div>
          )}
        </article>

        <div className="stage">
          <Prototype />
          <p className="hint">نموذج تفاعلي — جرّبه بنفسك</p>
        </div>
      </main>

      <footer className="site-foot">
        <div className="wrap">من أعمال Faisal Tech Studio · تصميم المنتجات الرقمية</div>
      </footer>
    </div>
  )
}
