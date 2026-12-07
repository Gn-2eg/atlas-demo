import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { getDB, subscribe } from '@/lib/db';
import { gradeName, lecturesOf } from '@/lib/selectors';
import { fmtMinutes } from '@/lib/format';
import { AtlasPlate, CoverArt, TeacherFrame } from '@/components/art';
import CourseCard from '@/components/CourseCard';
import Icon, { type IconName } from '@/components/Icon';
import { Accordion, Badge, Reveal, SectionHead, cn } from '@/components/ui';

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'map', title: 'أطلس تفاعلي', text: 'خرائط العالم ومصر تعمل باللمس: حدد الدول والمحافظات وأجب على أسئلة جغرافية بالنقر على الخريطة.' },
  { icon: 'clock', title: 'خط زمني للتاريخ', text: 'أحداث مرتبة من توحيد القطرين إلى الجمهورية الجديدة، مع بطاقات للشخصيات واختبار ترتيب الأحداث.' },
  { icon: 'exam', title: 'امتحانات بتوقيت حقيقي', text: 'امتحان بوقت محدد، تنقل بين الأسئلة، تصحيح فوري للأسئلة الموضوعية وتحليل لنقاط الضعف.' },
  { icon: 'video', title: 'محاضرات تُكمل من حيث توقفت', text: 'مشغل فيديو يحفظ نقطة التوقف، سرعات تشغيل، ملفات PDF، وواجب وامتحان لكل محاضرة.' },
  { icon: 'cards', title: 'بطاقات ذكية', text: 'تواريخ ومصطلحات وشخصيات في بطاقات سؤال وجواب للمراجعة السريعة قبل الامتحان.' },
  { icon: 'trophy', title: 'تحفيز حقيقي', text: 'نقاط XP ومستويات وإنجازات وتحديات أسبوعية ولوحة أوائل وسلسلة أيام مذاكرة.' },
];

const STEPS = [
  { title: 'أنشئ حسابك', text: 'الاسم الرباعي، رقم الطالب ورقم ولي الأمر، المحافظة والصف الدراسي.' },
  { title: 'اختر كورسك', text: 'كورسات حسب الصف والترم، ومراجعات نهائية وامتحانات شاملة.' },
  { title: 'ادفع بالطريقة المناسبة', text: 'محفظة المنصة، كود السنتر، كوبون خصم — وفي التشغيل: فوري وفودافون كاش وإنستاباي.' },
  { title: 'ابدأ المذاكرة', text: 'محاضرة، ملخص، واجب، وامتحان — والتقدم بيتسجل تلقائياً في لوحتك وتقرير ولي الأمر.' },
];

export default function Home() {
  const db = useSyncExternalStore(subscribe, getDB);
  const courses = db.courses.filter((c) => c.published);
  const featured = courses.filter((c) => c.featured).slice(0, 3);
  const freeLectures = db.lectures.filter((l) => l.free).slice(0, 3);
  const totalMinutes = db.lectures.reduce((a, b) => a + b.durationSec, 0);

  return (
    <div>
      {/* hero */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute inset-0 grid-lines opacity-50" />
        <div className="absolute inset-0 topo opacity-[0.35]" />
        <div className="absolute -top-24 start-1/4 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />
        <div className="container-page relative grid items-center gap-10 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-white/75">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" />
              الدراسات الاجتماعية · التاريخ · الجغرافيا
            </span>
            <h1 className="mt-5 font-display text-[34px] leading-[1.25] sm:text-[46px] lg:text-[52px]">
              أ/ عماد عادل
            </h1>
            <p className="mt-2 max-w-xl font-display text-[20px] leading-9 text-gold sm:text-[26px]">
              اكتشف العالم، افهم التاريخ، واصنع مستقبلك
            </p>
            <p className="mt-4 max-w-xl text-[14.5px] leading-8 text-white/70">
              منصة تعليمية متكاملة للدراسات الاجتماعية والتاريخ والجغرافيا، من الأول الإعدادي إلى الثالث الثانوي:
              محاضرات، امتحانات، أطلس تفاعلي، وخط زمني للتاريخ — مع متابعة كاملة للطالب وولي الأمر، ونظام للسنتر.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn-gold btn-lg">أنشئ حسابك الآن</Link>
              <Link to="/demo" className="btn-lg inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/10">
                <Icon name="play" className="h-4 w-4" /> جرّب المنصة كاملة
              </Link>
            </div>
            <dl className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
              {[
                { k: 'صفوف دراسية', v: db.grades.length },
                { k: 'كورس متاح', v: courses.length },
                { k: 'ساعة فيديو تعليمي', v: Math.round(totalMinutes / 3600) },
              ].map((s) => (
                <div key={s.k}>
                  <dt className="text-[11px] text-white/50">{s.k}</dt>
                  <dd className="font-display text-2xl text-gold">{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative mx-auto w-full max-w-[420px]">
            <AtlasPlate className="w-full" />
            <div className="absolute -bottom-3 start-0 w-40 rounded-xl border border-white/15 bg-navy-deep/80 p-3 backdrop-blur">
              <p className="text-[10px] text-white/50">الآن على المنصة</p>
              <p className="mt-1 text-[12px] font-bold text-white">أطلس تفاعلي + خط زمني</p>
            </div>
            <div className="absolute -top-2 end-0 w-36 rounded-xl border border-white/15 bg-navy-deep/80 p-3 backdrop-blur">
              <p className="text-[10px] text-white/50">تصحيح فوري</p>
              <p className="mt-1 text-[12px] font-bold text-white">امتحانات بتوقيت</p>
            </div>
          </div>
        </div>
      </section>

      {/* grades */}
      <section className="container-page py-14">
        <SectionHead eyebrow="الصفوف الدراسية" title="ست صفوف، منهج كامل من الإعدادي للثانوية"
          desc="كل صف مقسم إلى ترمين، ولكل ترم مواده ووحداته ودروسه، والكورسات والمراجعات النهائية والامتحانات الشاملة."
          action={<Link to="/grades" className="btn-outline btn-sm">كل الصفوف</Link>} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {db.grades.map((g, i) => (
            <Reveal key={g.id} delay={i * 40}>
              <Link to={`/grades/${g.id}`} className="group card flex items-center justify-between gap-3 p-4 transition-colors hover:border-gold/50">
                <div>
                  <p className="font-display text-[17px] text-ink group-hover:text-gold-deep">{g.name}</p>
                  <p className="mt-0.5 text-[12px] text-ink/55">{g.tagline}</p>
                </div>
                <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-[11px] font-bold text-ink/60',
                  'group-hover:border-gold group-hover:text-gold')}>
                  {g.stage === 'prep' ? 'إع' : 'ث'}
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* teacher */}
      <section className="bg-surface py-14">
        <div className="container-page grid items-center gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <TeacherFrame className="aspect-[4/5] max-w-xs justify-self-center lg:max-w-none" />
          <div>
            <p className="eyebrow">عن المنصة</p>
            <h2 className="mt-2 display text-2xl text-ink sm:text-[30px]">تعليم يفهم الفكرة، لا يحفظ الصفحة</h2>
            <p className="mt-4 text-[14.5px] leading-8 text-ink/70">
              بُنيت أطلس حول فكرة واحدة: أن الدراسات الاجتماعية تُفهم من الخريطة والزمن. لذلك كل درس مرتبط بموضعه على
              الخريطة وبلحظته في الخط الزمني، وكل محاضرة تنتهي بتقييم قصير يوضح للطالب وللمدرس ما تم فهمه فعلاً.
            </p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {['شرح مرتبط بالخرائط والخط الزمني', 'امتحانات على نمط الوزارة بتوقيت حقيقي', 'تقارير أسبوعية لولي الأمر', 'ربط طالب السنتر بحسابه على المنصة'].map((t) => (
                <li key={t} className="flex items-start gap-2 text-[13px] leading-6 text-ink/75">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-ok" />{t}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-2">
              <Badge tone="gold">نسخة تجريبية للعرض</Badge>
              <Badge>بيانات تجريبية</Badge>
              <Badge>أسعار تجريبية</Badge>
            </div>
          </div>
        </div>
      </section>

      {/* courses */}
      <section className="container-page py-14">
        <SectionHead eyebrow="الكورسات" title="كورسات مرتبة حسب الصف والترم"
          action={<Link to="/courses" className="btn-outline btn-sm">كل الكورسات</Link>} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
      </section>

      {/* free lectures */}
      <section className="bg-surface py-14">
        <div className="container-page">
          <SectionHead eyebrow="محاضرات مجانية" title="جرّب قبل أن تشترك" desc="محاضرات مفتوحة بالكامل: فيديو، ملخص، وامتحان قصير." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {freeLectures.map((l) => {
              const course = db.courses.find((c) => c.id === l.courseId);
              return (
                <Link key={l.id} to={`/courses/${l.courseId}`} className="group card overflow-hidden">
                  <div className="relative aspect-[16/9]"><CoverArt name={course?.cover ?? 'map'} className="h-full w-full" /></div>
                  <div className="p-4">
                    <div className="flex items-center gap-2">
                      <Badge tone="ok">مجانية</Badge>
                      <span className="text-[11px] text-muted">{gradeName(db, course?.gradeId)}</span>
                    </div>
                    <p className="mt-2 font-display text-[16px] leading-7 text-ink group-hover:text-gold-deep">{l.title}</p>
                    <p className="mt-1 text-[11.5px] text-muted">{fmtMinutes(l.durationSec)} · {course?.subject}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* features */}
      <section className="container-page py-14">
        <SectionHead eyebrow="مميزات المنصة" title="أدوات صُممت لمادة الدراسات تحديداً" center />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 40}>
              <div className="card h-full p-5">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-sand text-gold-deep"><Icon name={f.icon} className="h-5 w-5" /></span>
                <h3 className="mt-3 font-display text-[16px] text-ink">{f.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-6 text-ink/60">{f.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* steps */}
      <section className="bg-navy py-14 text-white">
        <div className="container-page">
          <div className="mb-8 max-w-2xl">
            <p className="eyebrow">خطوات الاشتراك</p>
            <h2 className="mt-2 display text-2xl sm:text-[30px]">أربع خطوات وتبدأ</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.title} className="relative rounded-xl2 border border-white/10 bg-white/[0.04] p-5">
                <span className="font-display text-3xl text-gold/70">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-2 font-display text-[16px]">{s.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-6 text-white/60">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* top students + testimonials */}
      <section className="container-page py-14">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <SectionHead eyebrow="الأوائل" title="لوحة الأوائل" desc="ترتيب شهري تجريبي يعتمد على درجات الامتحانات ونقاط XP." />
            <div className="card divide-y divide-line">
              {db.topStudents.map((s, i) => (
                <div key={s.name} className="flex items-center gap-3 px-4 py-3">
                  <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full text-[12px] font-bold',
                    i === 0 ? 'bg-gold text-navy-deep' : i === 1 ? 'bg-sand text-ink' : 'bg-sand text-ink/60')}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-ink">{s.name}</p>
                    <p className="truncate text-[11px] text-muted">{s.grade} · {s.note}</p>
                  </div>
                  <span className="font-display text-lg text-gold-deep">{s.score}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <SectionHead eyebrow="آراء الطلاب" title="ماذا يقولون؟" desc="محتوى تجريبي للعرض — الآراء والأسماء تجريبية وليست شهادات حقيقية." />
            <div className="grid gap-3 sm:grid-cols-2">
              {db.testimonials.map((t) => (
                <figure key={t.id} className="card h-full p-4">
                  <div className="mb-2 flex gap-0.5 text-gold">
                    {Array.from({ length: 5 }).map((_, i) => <Icon key={i} name="star" className="h-3.5 w-3.5" />)}
                  </div>
                  <blockquote className="text-[12.5px] leading-6 text-ink/75">«{t.text}»</blockquote>
                  <figcaption className="mt-3 text-[11.5px] font-semibold text-ink/60">{t.name} — {t.grade}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* faq + contact */}
      <section className="container-page pb-16">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <SectionHead eyebrow="الأسئلة الشائعة" title="أسئلة يسألها الطلاب وأولياء الأمور" />
            <Accordion items={db.faq} />
          </div>
          <div className="card relative overflow-hidden bg-navy p-6 text-white">
            <div className="absolute inset-0 grid-lines opacity-40" />
            <div className="relative">
              <p className="eyebrow">الدعم والتواصل</p>
              <h2 className="mt-2 font-display text-2xl">محتاج مساعدة؟</h2>
              <p className="mt-2 text-[13px] leading-7 text-white/65">
                فريق الدعم يرد على تذاكر الطلاب داخل المنصة. حساب واتساب المدرس سيُربط عند التشغيل الرسمي، ولم نضع رقماً غير مؤكد.
              </p>
              <div className="mt-5 space-y-2 text-[12.5px] text-white/70">
                <p className="flex items-center gap-2"><Icon name="phone" className="h-4 w-4 text-gold" /> {db.settings.contactPhone}</p>
                <p className="flex items-center gap-2"><Icon name="mail" className="h-4 w-4 text-gold" /> {db.settings.contactEmail}</p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link to="/support" className="btn-gold btn-sm">مركز المساعدة</Link>
                <Link to="/login" className="btn-sm inline-flex items-center gap-2 rounded-xl border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10">تسجيل الدخول</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page pb-16">
        <div className="relative overflow-hidden rounded-xl2 border border-line bg-surface px-6 py-10 text-center">
          <div className="absolute inset-x-0 top-0 hairline" />
          <h2 className="display text-2xl text-ink sm:text-[30px]">افتح المنصة وجرّبها كأنك طالب الآن</h2>
          <p className="mx-auto mt-2 max-w-xl text-[13.5px] leading-7 text-ink/60">
            وضع العرض يمنحك دخولاً فورياً كطالب أو مدرس أو ولي أمر أو مساعد — دون تسجيل، ويمكنك إعادة ضبط البيانات في أي وقت.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/demo" className="btn-primary btn-lg">ابدأ العرض التجريبي</Link>
            <Link to="/courses" className="btn-outline btn-lg">تصفح الكورسات</Link>
          </div>
          <p className="mt-4 text-[11px] text-muted">الحسابات التجريبية كلمة مرورها موحدة ومعلنة داخل المنصة — لا تستخدم بياناتك الحقيقية.</p>
        </div>
      </section>

      {/* quick lecture preview */}
      <section className="container-page pb-16">
        <div className="grid gap-4 sm:grid-cols-3">
          {db.lectures.slice(0, 3).map((l) => {
            const course = db.courses.find((c) => c.id === l.courseId);
            return (
              <div key={l.id} className="card flex items-center gap-3 p-3">
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg"><CoverArt name={course?.cover ?? 'map'} className="h-full w-full" /></div>
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-semibold text-ink">{l.title}</p>
                  <p className="text-[11px] text-muted">{lecturesOf(db, l.courseId).length} محاضرة · {course?.subject}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
