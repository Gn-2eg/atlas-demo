import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { getDB, subscribe } from '@/lib/db';
import { useCurrentUser } from '@/lib/auth';
import Icon, { type IconName } from '@/components/Icon';
import { Accordion, Badge, SectionHead } from '@/components/ui';

const CATEGORIES: { icon: IconName; title: string; items: string[] }[] = [
  { icon: 'user', title: 'الحساب والتسجيل', items: ['إنشاء حساب', 'استعادة كلمة المرور', 'تعديل بياناتي', 'إدارة الأجهزة'] },
  { icon: 'wallet', title: 'الاشتراكات والدفع', items: ['شراء كورس', 'كود التفعيل', 'الكوبونات', 'الإيصالات'] },
  { icon: 'video', title: 'المحاضرات والفيديو', items: ['مشكلة في التشغيل', 'استكمال المشاهدة', 'تحميل المذكرات', 'قفل المحاضرة التالية'] },
  { icon: 'exam', title: 'الامتحانات والدرجات', items: ['بدء امتحان', 'انتهاء الوقت', 'مراجعة الإجابات', 'الأسئلة المقالية'] },
  { icon: 'map', title: 'الأدوات التفاعلية', items: ['الأطلس', 'الخط الزمني', 'البطاقات', 'نقاط XP'] },
  { icon: 'building', title: 'السنتر', items: ['ربط حساب السنتر', 'الحضور والغياب', 'مواعيد المجموعات'] },
];

export function HelpPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  return (
    <div>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-10 text-center">
          <p className="eyebrow">الدعم الفني</p>
          <h1 className="mt-2 font-display text-3xl text-ink">مركز المساعدة</h1>
          <p className="mx-auto mt-2 max-w-xl text-[13.5px] leading-7 text-ink/60">
            ابحث عن إجابة سريعة، أو افتح تذكرة وسيرد فريق الدعم داخل المنصة. كل الردود في هذه النسخة تجريبية.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link to={user?.role === 'student' ? '/app/support' : '/login'} className="btn-primary">افتح تذكرة دعم</Link>
            <a href="#faq" className="btn-outline">الأسئلة الشائعة</a>
          </div>
        </div>
      </section>

      <div className="container-page py-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => (
            <div key={c.title} className="card p-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-sand text-gold-deep"><Icon name={c.icon} className="h-4.5 w-4.5" /></span>
                <p className="font-display text-[15px] text-ink">{c.title}</p>
              </div>
              <ul className="mt-3 space-y-1.5 text-[12.5px] text-ink/60">
                {c.items.map((i) => <li key={i} className="flex items-center gap-1.5"><Icon name="left" className="h-3 w-3 text-gold" />{i}</li>)}
              </ul>
            </div>
          ))}
        </div>

        <div id="faq" className="mt-12 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <SectionHead eyebrow="الأسئلة الشائعة" title="إجابات سريعة" />
            <Accordion items={db.faq} />
          </div>
          <aside className="space-y-4">
            <div className="card p-5">
              <p className="font-display text-[16px] text-ink">تواصل معنا</p>
              <ul className="mt-3 space-y-2.5 text-[12.5px] text-ink/70">
                <li className="flex items-center gap-2"><Icon name="phone" className="h-4 w-4 text-gold" /> {db.settings.contactPhone}</li>
                <li className="flex items-center gap-2"><Icon name="mail" className="h-4 w-4 text-gold" /> {db.settings.contactEmail}</li>
                <li className="flex items-center gap-2"><Icon name="clock" className="h-4 w-4 text-gold" /> الدعم داخل المنصة: على مدار اليوم</li>
              </ul>
              <div className="mt-4 rounded-lg border border-dashed border-line p-3 text-[11.5px] leading-6 text-muted">
                مكان مخصص لربط واتساب المدرس عند التشغيل الرسمي — لم نضع رقماً غير مؤكد.
              </div>
            </div>
            <div className="card p-5">
              <p className="font-display text-[16px] text-ink">حالة الخدمة</p>
              <div className="mt-3 space-y-2 text-[12px]">
                {[['المنصة', 'تعمل'], ['مشغل الفيديو', 'يعمل'], ['الدفع التجريبي', 'محاكاة'], ['رسائل SMS', 'غير متاحة']].map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between">
                    <span className="text-ink/60">{k}</span>
                    <Badge tone={v === 'غير متاحة' ? 'warn' : v === 'محاكاة' ? 'neutral' : 'ok'}>{v}</Badge>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
