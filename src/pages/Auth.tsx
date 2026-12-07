import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { login, signIn, homeFor, useCurrentUser } from '@/lib/auth';
import { resetDemo } from '@/lib/db';
import { registerStudent } from '@/lib/actions';
import { DEMO_PASSWORD } from '@/data/people';
import { GRADES } from '@/data/curriculum';
import { AtlasPlate, Wordmark } from '@/components/art';
import Icon from '@/components/Icon';
import { Button, Field, Input, Select, cn, useToast } from '@/components/ui';
import { ThemeToggle } from '@/components/Layout';

const GOVERNORATES = ['القاهرة', 'الجيزة', 'الإسكندرية', 'الدقهلية', 'الشرقية', 'المنوفية', 'القليوبية', 'البحيرة', 'الغربية', 'بورسعيد', 'دمياط', 'الإسماعيلية', 'السويس', 'كفر الشيخ', 'الفيوم', 'بني سويف', 'المنيا', 'أسيوط', 'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر', 'الوادي الجديد', 'مطروح', 'شمال سيناء', 'جنوب سيناء'];

function AuthShell({ children, side = 'form' }: { children: React.ReactNode; side?: 'form' }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_0.9fr]">
      <div className="flex flex-col bg-paper">
        <header className="flex items-center justify-between px-5 py-4 sm:px-8">
          <Link to="/"><Wordmark /></Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/" className="text-[12px] text-ink/55 hover:text-gold">رجوع للموقع</Link>
          </div>
        </header>
        <main className={cn('flex flex-1 items-center justify-center px-5 py-8 sm:px-8', side === 'form' && '')}>
          <div className="w-full max-w-md">{children}</div>
        </main>
        <footer className="px-5 py-4 text-center text-[11px] text-muted sm:px-8">
          نسخة تجريبية — لا تُدخل بيانات شخصية حقيقية.
        </footer>
      </div>
      <aside className="relative hidden overflow-hidden bg-navy lg:block">
        <div className="absolute inset-0 grid-lines opacity-40" />
        <div className="absolute inset-0 topo opacity-30" />
        <div className="relative flex h-full flex-col justify-center gap-8 p-12 text-white">
          <AtlasPlate className="mx-auto w-[320px]" />
          <div>
            <p className="font-display text-2xl text-gold">اكتشف العالم، افهم التاريخ، واصنع مستقبلك</p>
            <p className="mt-3 max-w-sm text-[13px] leading-7 text-white/60">
              محاضرات، امتحانات، أطلس تفاعلي وخط زمني — كل ما تحتاجه لمادة الدراسات الاجتماعية في مكان واحد.
            </p>
          </div>
          <ul className="space-y-2 text-[12px] text-white/55">
            <li className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 text-gold" /> تصحيح فوري وتحليل نقاط الضعف</li>
            <li className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 text-gold" /> متابعة كاملة لولي الأمر</li>
            <li className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 text-gold" /> ربط طالب السنتر بحسابه</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

export function LoginPage() {
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const user = useCurrentUser();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = login(id, pw);
    if (!res.ok) { setErr(res.error ?? 'تعذر تسجيل الدخول'); return; }
    const target = params.get('next');
    const dbUser = res.userId;
    const role = dbUser === 'u-teacher' || dbUser === 'u-assistant' ? 'teacher' : dbUser === 'u-parent' ? 'parent' : 'student';
    navigate(target || homeFor(role));
  };

  return (
    <AuthShell>
      <h1 className="font-display text-2xl text-ink">تسجيل الدخول</h1>
      <p className="mt-1 text-[13px] text-ink/60">أدخل رقم هاتفك وكلمة المرور للدخول إلى حسابك.</p>
      {user && <p className="mt-3 rounded-lg bg-ok/10 px-3 py-2 text-[12px] text-ok">أنت مسجل بالفعل كـ {user.name}. <Link className="underline" to={homeFor(user.role)}>اذهب للوحة</Link></p>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="رقم الهاتف أو الاسم" htmlFor="id">
          <Input id="id" value={id} onChange={(e) => setId(e.target.value)} placeholder="01xxxxxxxxx" autoComplete="username" required />
        </Field>
        <Field label="كلمة المرور" htmlFor="pw">
          <Input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" autoComplete="current-password" required />
        </Field>
        {err && <p className="rounded-lg bg-danger/10 px-3 py-2 text-[12px] font-semibold text-danger">{err}</p>}
        <Button type="submit" className="w-full">دخول</Button>
      </form>
      <div className="mt-4 flex items-center justify-between text-[12px]">
        <Link to="/forgot" className="text-ink/60 hover:text-gold">نسيت كلمة المرور؟</Link>
        <Link to="/register" className="font-semibold text-gold-deep hover:underline">إنشاء حساب جديد</Link>
      </div>
      <div className="mt-6 rounded-xl border border-line bg-surface p-4">
        <p className="text-[12px] font-bold text-ink">حسابات تجريبية جاهزة</p>
        <div className="mt-2 grid gap-1.5 text-[11.5px] text-ink/65">
          <button className="flex justify-between rounded-lg px-2 py-1.5 text-start hover:bg-sand" onClick={() => { setId('01000000001'); setPw(DEMO_PASSWORD); }}>
            <span>طالب — أحمد محمد</span><span className="text-muted">01000000001</span>
          </button>
          <button className="flex justify-between rounded-lg px-2 py-1.5 text-start hover:bg-sand" onClick={() => { setId('01000000002'); setPw(DEMO_PASSWORD); }}>
            <span>المدرس — أ/ عماد عادل</span><span className="text-muted">01000000002</span>
          </button>
          <button className="flex justify-between rounded-lg px-2 py-1.5 text-start hover:bg-sand" onClick={() => { setId('01000000009'); setPw(DEMO_PASSWORD); }}>
            <span>ولي أمر</span><span className="text-muted">01000000009</span>
          </button>
          <button className="flex justify-between rounded-lg px-2 py-1.5 text-start hover:bg-sand" onClick={() => { setId('01000000003'); setPw(DEMO_PASSWORD); }}>
            <span>مساعد</span><span className="text-muted">01000000003</span>
          </button>
        </div>
        <p className="mt-2 text-[10.5px] text-muted">كلمة المرور للجميع: {DEMO_PASSWORD} — أو استخدم <Link to="/demo" className="underline">وضع العرض</Link> للدخول بضغطة.</p>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', phone: '', parentPhone: '', governorate: '', gradeId: '', password: '', confirm: '', agree: false });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (form.name.trim().split(/\s+/).length < 3) next.name = 'اكتب الاسم الرباعي (ثلاث كلمات على الأقل).';
    if (!/^01[0-9]{9}$/.test(form.phone)) next.phone = 'رقم هاتف غير صحيح (11 رقماً يبدأ بـ 01).';
    if (!/^01[0-9]{9}$/.test(form.parentPhone)) next.parentPhone = 'رقم ولي الأمر غير صحيح.';
    if (!form.governorate) next.governorate = 'اختر المحافظة.';
    if (!form.gradeId) next.gradeId = 'اختر الصف الدراسي.';
    if (form.password.length < 6) next.password = 'كلمة المرور 6 أحرف على الأقل.';
    if (form.password !== form.confirm) next.confirm = 'كلمتا المرور غير متطابقتين.';
    if (!form.agree) next.agree = 'يجب الموافقة على الشروط.';
    setErrs(next);
    if (Object.keys(next).length) return;
    const res = registerStudent({
      name: form.name.trim(), phone: form.phone, parentPhone: form.parentPhone,
      governorate: form.governorate, gradeId: form.gradeId as never, password: form.password,
    });
    if (!res.ok) { setErrs({ phone: res.message }); return; }
    signIn(res.userId!);
    toast('تم إنشاء الحساب بنجاح');
    const course = params.get('course');
    navigate(course ? `/app/store?item=course:${course}` : '/app');
  };

  return (
    <AuthShell>
      <h1 className="font-display text-2xl text-ink">إنشاء حساب جديد</h1>
      <p className="mt-1 text-[13px] text-ink/60">بيانات الحساب التجريبي تُحفظ في متصفحك فقط ولا تُرسل لأي جهة.</p>
      <form onSubmit={submit} className="mt-6 space-y-3.5">
        <Field label="الاسم الرباعي" error={errs.name} htmlFor="name">
          <Input id="name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="مثال: أحمد محمد إبراهيم علي" />
        </Field>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="رقم هاتف الطالب" error={errs.phone} htmlFor="phone">
            <Input id="phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="01xxxxxxxxx" inputMode="numeric" />
          </Field>
          <Field label="رقم هاتف ولي الأمر" error={errs.parentPhone} htmlFor="pphone">
            <Input id="pphone" value={form.parentPhone} onChange={(e) => set('parentPhone', e.target.value)} placeholder="01xxxxxxxxx" inputMode="numeric" />
          </Field>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="المحافظة" error={errs.governorate} htmlFor="gov">
            <Select id="gov" value={form.governorate} onChange={(e) => set('governorate', e.target.value)}>
              <option value="">اختر المحافظة</option>
              {GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}
            </Select>
          </Field>
          <Field label="الصف الدراسي" error={errs.gradeId} htmlFor="grade">
            <Select id="grade" value={form.gradeId} onChange={(e) => set('gradeId', e.target.value)}>
              <option value="">اختر الصف</option>
              {GRADES.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </Select>
          </Field>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="كلمة المرور" error={errs.password} htmlFor="pw">
            <Input id="pw" type="password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="6 أحرف على الأقل" />
          </Field>
          <Field label="تأكيد كلمة المرور" error={errs.confirm} htmlFor="pw2">
            <Input id="pw2" type="password" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} />
          </Field>
        </div>
        <label className="flex items-start gap-2 text-[12px] text-ink/65">
          <input type="checkbox" checked={form.agree} onChange={(e) => set('agree', e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-line" />
          <span>أوافق على <Link to="/terms" className="text-gold-deep underline">شروط الاستخدام</Link> و<Link to="/privacy" className="text-gold-deep underline">سياسة الخصوصية</Link>، وأعلم أن هذه نسخة تجريبية.</span>
        </label>
        {errs.agree && <p className="text-[11px] font-semibold text-danger">{errs.agree}</p>}
        <Button type="submit" className="w-full">إنشاء الحساب</Button>
      </form>
      <p className="mt-4 text-center text-[12px] text-ink/60">لديك حساب؟ <Link to="/login" className="font-semibold text-gold-deep hover:underline">تسجيل الدخول</Link></p>
    </AuthShell>
  );
}

export function ForgotPage() {
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(false);
  const toast = useToast();
  return (
    <AuthShell>
      <h1 className="font-display text-2xl text-ink">استعادة الحساب</h1>
      <p className="mt-1 text-[13px] leading-6 text-ink/60">
        في النسخة الإنتاجية يُرسل كود تحقق على رقم الهاتف. في هذه النسخة التجريبية لا تُرسل رسائل SMS، ويمكنك استخدام
        الحسابات الجاهزة أو إعادة ضبط البيانات.
      </p>
      <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
        <Field label="رقم الهاتف المسجل" htmlFor="phone">
          <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01xxxxxxxxx" inputMode="numeric" />
        </Field>
        <Button type="submit" className="w-full">إرسال كود التحقق</Button>
      </form>
      {sent && (
        <div className="mt-4 rounded-xl border border-warn/30 bg-warn/10 p-4 text-[12px] leading-6 text-ink/75">
          <p className="font-bold text-warn">لم يتم إرسال أي رسالة</p>
          <p className="mt-1">هذه نسخة تجريبية بلا خدمة رسائل. للدخول استخدم الحساب التجريبي (01000000001 / {DEMO_PASSWORD})، أو أعد ضبط البيانات التجريبية.</p>
          <div className="mt-3 flex gap-2">
            <Link to="/login" className="btn-outline btn-sm">تسجيل الدخول</Link>
            <button className="btn-sm btn-ghost" onClick={() => { resetDemo(); toast('تم إعادة ضبط البيانات التجريبية'); }}>إعادة ضبط البيانات</button>
          </div>
        </div>
      )}
      <p className="mt-6 text-center text-[12px]"><Link to="/login" className="text-ink/60 hover:text-gold">رجوع لتسجيل الدخول</Link></p>
    </AuthShell>
  );
}

const DEMO_ROLES = [
  { id: 'u-student', role: 'طالب', name: 'أحمد محمد', desc: 'لوحة الطالب: كورسات، امتحانات، أطلس تفاعلي، محفظة وتقدم.', icon: 'graduation' as const, tone: 'gold' },
  { id: 'u-teacher', role: 'المدرس', name: 'أ/ عماد عادل', desc: 'لوحة تحكم كاملة: كورسات، امتحانات، طلاب، اشتراكات، تقارير، إعدادات.', icon: 'users' as const, tone: 'navy' },
  { id: 'u-parent', role: 'ولي أمر', name: 'محمد إبراهيم', desc: 'متابعة الابن: الدرجات، الحضور، التقارير الأسبوعية والاشتراكات.', icon: 'shield' as const, tone: 'ok' },
  { id: 'u-assistant', role: 'مساعد', name: 'هدى سامي', desc: 'صلاحيات محدودة: محتوى وامتحانات ودعم فني بدون إعدادات أو مالية.', icon: 'support' as const, tone: 'warn' },
];

export function DemoPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const user = useCurrentUser();

  const enter = (id: string) => {
    signIn(id);
    const role = id === 'u-teacher' || id === 'u-assistant' ? '/teacher' : id === 'u-parent' ? '/parent' : '/app';
    toast('تم الدخول في وضع العرض');
    navigate(role);
  };

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-surface">
        <div className="container-page flex h-16 items-center justify-between">
          <Link to="/"><Wordmark /></Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/login" className="btn-outline btn-sm">تسجيل دخول عادي</Link>
          </div>
        </div>
      </header>
      <div className="container-page py-10">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">وضع العرض</p>
          <h1 className="mt-2 font-display text-3xl text-ink">ادخل كأي دور بضغطة واحدة</h1>
          <p className="mt-2 text-[13.5px] leading-7 text-ink/60">
            كل دور له لوحة مختلفة وبيانات جاهزة. تعديلاتك تُحفظ في متصفحك فقط، ولا تؤثر على أي زائر آخر، ويمكنك إعادة ضبطها في أي وقت.
          </p>
        </div>

        <div className="mx-auto mt-8 grid max-w-5xl gap-4 sm:grid-cols-2">
          {DEMO_ROLES.map((r) => (
            <div key={r.id} className="card flex flex-col p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-sand text-gold-deep"><Icon name={r.icon} className="h-5 w-5" /></span>
                <div>
                  <p className="font-display text-[17px] text-ink">{r.role}</p>
                  <p className="text-[11.5px] text-muted">{r.name}</p>
                </div>
              </div>
              <p className="mt-3 flex-1 text-[12.5px] leading-6 text-ink/60">{r.desc}</p>
              <button onClick={() => enter(r.id)} className="btn-primary mt-4">دخول ك{r.role}</button>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-8 max-w-5xl">
          <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="text-[13px] font-bold text-ink">إعادة ضبط البيانات التجريبية</p>
              <p className="text-[11.5px] text-muted">يعيد الكورسات والطلاب والاشتراكات والإحصائيات إلى حالتها الأصلية.</p>
            </div>
            <Button variant="outline" onClick={() => { resetDemo(); toast('تم إعادة ضبط البيانات التجريبية'); }}>
              <Icon name="refresh" className="h-4 w-4" /> إعادة الضبط
            </Button>
          </div>
          {user && (
            <p className="mt-3 text-center text-[12px] text-ink/60">
              أنت الآن داخل كحساب {user.name}. <Link to={homeFor(user.role)} className="font-semibold text-gold-deep hover:underline">اذهب إلى لوحتك</Link>
            </p>
          )}
          <div className="mt-6 rounded-xl border border-line bg-surface p-5">
            <p className="text-[13px] font-bold text-ink">ما هو حقيقي وما هو محاكاة؟</p>
            <ul className="mt-2 space-y-1.5 text-[12px] leading-6 text-ink/65">
              <li>• يعمل فعلياً: التسجيل والدخول، الاشتراك بالكود أو المحفظة، فتح المحاضرات، مشغل الفيديو واستكمال المشاهدة، الامتحانات والتصحيح، الأطلس والخط الزمني والبطاقات، لوحة المدرس وإدارة المحتوى، السنتر والحضور، الدعم الفني.</li>
              <li>• محاكاة: الدفع الإلكتروني (بدون تحصيل حقيقي)، رسائل SMS/واتساب، الفيديوهات والملفات تعليمية تجريبية، وكل الأرقام والأسماء والأسعار تجريبية.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
