import { useMemo, useState, useSyncExternalStore } from 'react';
import { getDB, subscribe } from '@/lib/db';
import { useCurrentUser } from '@/lib/auth';
import { addXp } from '@/lib/actions';
import { mutate } from '@/lib/db';
import { EgyptMap, WorldMap, useMapLookup } from '@/components/MapView';
import Icon from '@/components/Icon';
import { Badge, Button, Progress, Tabs, cn, useToast } from '@/components/ui';

const norm = (s: string) => s.replace(/^0+/, '');

const COUNTRY_QUIZ: { id: string; ar: string }[] = [
  { id: '818', ar: 'مصر' }, { id: '682', ar: 'السعودية' }, { id: '434', ar: 'ليبيا' }, { id: '729', ar: 'السودان' },
  { id: '12', ar: 'الجزائر' }, { id: '504', ar: 'المغرب' }, { id: '368', ar: 'العراق' }, { id: '792', ar: 'تركيا' },
  { id: '250', ar: 'فرنسا' }, { id: '76', ar: 'البرازيل' }, { id: '392', ar: 'اليابان' }, { id: '36', ar: 'أستراليا' },
  { id: '724', ar: 'إسبانيا' }, { id: '634', ar: 'قطر' }, { id: '784', ar: 'الإمارات' }, { id: '422', ar: 'لبنان' },
];

const GOV_QUIZ: { id: string; ar: string }[] = [
  { id: 'al-qahirah', ar: 'القاهرة' }, { id: 'al-jizah', ar: 'الجيزة' }, { id: 'al-iskandariyah', ar: 'الإسكندرية' },
  { id: 'aswan', ar: 'أسوان' }, { id: 'luxor', ar: 'الأقصر' }, { id: 'janub-sina', ar: 'جنوب سيناء' },
  { id: 'shamal-sina', ar: 'شمال سيناء' }, { id: 'as-suways', ar: 'السويس' }, { id: 'al-bahr-al-ahmar', ar: 'البحر الأحمر' },
  { id: 'matruh', ar: 'مطروح' }, { id: 'al-wadi-at-jadid', ar: 'الوادي الجديد' }, { id: 'asyut', ar: 'أسيوط' },
];

const COUNTRY_NOTES: Record<string, string> = {
  '818': 'تقع في الركن الشمالي الشرقي من أفريقيا، ويخترقها نهر النيل من الجنوب إلى الشمال قبل أن يصب في البحر المتوسط.',
  '682': 'تشغل معظم شبه الجزيرة العربية، وتطل على البحر الأحمر والخليج العربي.',
  '434': 'تقع في شمال أفريقيا على البحر المتوسط، وتمثل الصحراء معظم مساحتها.',
  '729': 'تقع جنوب مصر، ويلتقي عندها النيل الأزرق والأبيض لتكوين نهر النيل.',
  '12': 'أكبر دول أفريقيا مساحةً، وتمتد من البحر المتوسط إلى الصحراء الكبرى.',
  '504': 'في أقصى شمال غرب أفريقيا، ويطل ساحلها على المحيط الأطلنطي والبحر المتوسط.',
  '368': 'في قلب الشرق الأوسط، ويجري فيها نهرا دجلة والفرات.',
  '792': 'تقع بين البحر المتوسط والبحر الأسود، وتصل بين قارتي آسيا وأوروبا.',
  '76': 'أكبر دول أمريكا الجنوبية، ويجري فيها نهر الأمازون.',
  '392': 'دولة جزرية في شرق آسيا على المحيط الهادي.',
};

export function AtlasPage() {
  const user = useCurrentUser();
  const toast = useToast();
  const { nameOf } = useMapLookup();
  const [tab, setTab] = useState('world');
  const [selected, setSelected] = useState<string | null>('818');
  const [mode, setMode] = useState<'explore' | 'quiz'>('explore');
  const [quiz, setQuiz] = useState<{ kind: 'world' | 'egypt'; target: { id: string; ar: string } } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });

  const bank = tab === 'egypt' ? GOV_QUIZ : COUNTRY_QUIZ;

  const nextQuestion = () => {
    const t = bank[Math.floor(Math.random() * bank.length)];
    setQuiz({ kind: tab === 'egypt' ? 'egypt' : 'world', target: t });
    setPicked(null);
  };

  const onPick = (id: string) => {
    if (!quiz) return;
    setPicked(id);
    const right = norm(id) === norm(quiz.target.id);
    setScore((s) => ({ right: s.right + (right ? 1 : 0), total: s.total + 1 }));
    if (right && user) {
      addXp(user.id, 5);
      if ((score.right + 1) % 10 === 0) {
        mutate((d) => {
          if (!d.badges.some((b) => b.userId === user.id && b.achievementId === 'ach-atlas')) {
            d.badges.push({ userId: user.id, achievementId: 'ach-atlas', at: new Date().toISOString() });
          }
        });
        toast('إنجاز جديد: رحّالة — 10 إجابات صحيحة على الأطلس');
      }
    }
    setTimeout(() => nextQuestion(), right ? 900 : 1600);
  };

  const selectedName = useMemo(() => (selected ? nameOf(selected) : ''), [selected, nameOf]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">الأطلس التفاعلي</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">خرائط حقيقية للعالم ومصر — استكشف، أو اختبر نفسك بأسئلة موقع.</p>
        </div>
        <div className="flex gap-2">
          <Button variant={mode === 'explore' ? 'primary' : 'outline'} size="sm" onClick={() => { setMode('explore'); setQuiz(null); }}>استكشاف</Button>
          <Button variant={mode === 'quiz' ? 'primary' : 'outline'} size="sm" onClick={() => { setMode('quiz'); nextQuestion(); }}>اختبرني</Button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <Tabs tabs={[{ id: 'world', label: 'خريطة العالم' }, { id: 'egypt', label: 'خريطة مصر' }]} active={tab}
          onChange={(v) => { setTab(v); setQuiz(null); setPicked(null); setSelected(v === 'egypt' ? 'al-qahirah' : '818'); }} />

        {mode === 'explore' ? (
          <div className="grid gap-4 p-4 lg:grid-cols-[1fr_280px]">
            {tab === 'world'
              ? <WorldMap className="h-[320px] w-full sm:h-[420px]" picked={selected} onPick={(id) => setSelected(id)} />
              : <EgyptMap className="h-[380px] w-full sm:h-[520px]" picked={selected} onPick={(id) => setSelected(id)} />}
            <aside className="space-y-3">
              <div className="rounded-xl border border-line bg-sand/40 p-4">
                <p className="text-[11px] text-muted">الموقع المحدد</p>
                <p className="mt-1 font-display text-xl text-ink">{selectedName || 'اختر موقعاً'}</p>
                {selected && COUNTRY_NOTES[selected] && <p className="mt-2 text-[12px] leading-6 text-ink/65">{COUNTRY_NOTES[selected]}</p>}
                {selected && !COUNTRY_NOTES[selected] && (
                  <p className="mt-2 text-[12px] leading-6 text-ink/50">بيانات إضافية عن هذا الموقع (المساحة والسكان) تُضاف عند ربط قاعدة بيانات جغرافية كاملة.</p>
                )}
              </div>
              <div className="rounded-xl border border-line p-4">
                <p className="text-[12px] font-bold text-ink">نقاط سريعة</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(tab === 'world' ? COUNTRY_QUIZ.slice(0, 8) : GOV_QUIZ.slice(0, 8)).map((c) => (
                    <button key={c.id} onClick={() => setSelected(c.id)}
                      className={cn('rounded-lg border px-2 py-1 text-[11px] transition-colors', selected === c.id ? 'border-gold bg-gold/10 text-gold-deep' : 'border-line text-ink/60 hover:border-gold/50')}>
                      {c.ar}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-dashed border-line p-3 text-[11px] leading-5 text-muted">
                حدود الدول والمحافظات مرسومة من بيانات خرائط مفتوحة (Natural Earth). الأسماء العربية من نفس المصدر.
              </div>
            </aside>
          </div>
        ) : (
          <div className="grid gap-4 p-4 lg:grid-cols-[1fr_280px]">
            <div>
              {quiz ? (
                quiz.kind === 'egypt'
                  ? <EgyptMap className="h-[380px] w-full sm:h-[500px]" picked={picked} target={quiz.target.id} reveal={Boolean(picked)} onPick={onPick} showLabels={false} />
                  : <WorldMap className="h-[320px] w-full sm:h-[420px]" picked={picked} target={quiz.target.id} reveal={Boolean(picked)} onPick={onPick} showLabels={false} />
              ) : <div className="grid h-[320px] place-items-center rounded-xl border border-line text-[13px] text-muted">اضغط «اختبرني» لبدء الأسئلة</div>}
            </div>
            <aside className="space-y-3">
              <div className="rounded-xl border border-gold/30 bg-gold/5 p-4">
                <p className="text-[11px] text-gold-deep">السؤال</p>
                <p className="mt-1 font-display text-lg leading-8 text-ink">
                  {quiz ? `أين تقع/يقع «${quiz.target.ar}»؟` : 'اضغط على الخريطة للبدء'}
                </p>
                {picked && quiz && (
                  <p className={cn('mt-2 rounded-lg px-3 py-2 text-[12px] font-semibold', norm(picked) === norm(quiz.target.id) ? 'bg-ok/15 text-ok' : 'bg-danger/15 text-danger')}>
                    {norm(picked) === norm(quiz.target.id) ? 'إجابة صحيحة +5 XP' : `خطأ — الإجابة الصحيحة: ${quiz.target.ar}`}
                  </p>
                )}
              </div>
              <div className="rounded-xl border border-line p-4">
                <p className="text-[12px] font-bold text-ink">نتيجتك</p>
                <p className="mt-1 font-display text-2xl text-ink">{score.right} / {score.total}</p>
                <div className="mt-2"><Progress value={score.total ? (score.right / score.total) * 100 : 0} tone="ok" /></div>
                <p className="mt-2 text-[11px] text-muted">كل إجابة صحيحة +5 XP. الإجابة الصحيحة تظهر باللون الأخضر على الخريطة.</p>
              </div>
              <Button variant="outline" size="sm" className="w-full" onClick={nextQuestion}>سؤال آخر</Button>
            </aside>
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: 'globe' as const, t: 'قارات ودول', d: '177 دولة بحدود حقيقية وأسماء عربية' },
          { icon: 'pin' as const, t: 'محافظات مصر', d: '27 محافظة قابلة للنقر والاختبار' },
          { icon: 'target' as const, t: 'أسئلة موقع', d: 'أسئلة امتحانات مرتبطة بالخريطة' },
        ].map((c) => (
          <div key={c.t} className="card flex items-center gap-3 p-4">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-sand text-gold-deep"><Icon name={c.icon} className="h-4.5 w-4.5" /></span>
            <div><p className="text-[13px] font-bold text-ink">{c.t}</p><p className="text-[11px] text-muted">{c.d}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TimelinePage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const toast = useToast();
  const [era, setEra] = useState('all');
  const [openId, setOpenId] = useState(db.timeline[4]?.id ?? null);
  const [order, setOrder] = useState<string[]>([]);
  const [checked, setChecked] = useState<null | boolean>(null);

  const eras = [...new Set(db.timeline.map((e) => e.era))];
  const events = db.timeline.filter((e) => era === 'all' || e.era === era).sort((a, b) => a.year - b.year);
  const open = db.timeline.find((e) => e.id === openId);
  const figures = db.figures.filter((f) => open?.figureIds.includes(f.id));

  const quizSet = useMemo(() => {
    const seed = db.timeline.slice(0, 6);
    return [...seed].sort(() => Math.random() - 0.5).slice(0, 4);
  }, [db.timeline]);

  const check = () => {
    const correct = [...quizSet].sort((a, b) => a.year - b.year).map((e) => e.id);
    const ok = correct.every((id, i) => order[i] === id);
    setChecked(ok);
    if (ok && user) {
      addXp(user.id, 20);
      mutate((d) => {
        if (!d.badges.some((b) => b.userId === user.id && b.achievementId === 'ach-timeline')) {
          d.badges.push({ userId: user.id, achievementId: 'ach-timeline', at: new Date().toISOString() });
        }
      });
      toast('إنجاز جديد: مؤرخ — ترتيب صحيح +20 XP');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[22px] text-ink">الخط الزمني للتاريخ</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">أحداث مصر والعالم مرتبة من توحيد القطرين إلى الجمهورية الجديدة، مع بطاقات الشخصيات.</p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button onClick={() => setEra('all')} className={cn('rounded-lg border px-3 py-1.5 text-[11.5px] font-semibold', era === 'all' ? 'border-gold bg-gold/10 text-gold-deep' : 'border-line text-ink/60')}>كل العصور</button>
        {eras.map((e) => (
          <button key={e} onClick={() => setEra(e)} className={cn('rounded-lg border px-3 py-1.5 text-[11.5px] font-semibold', era === e ? 'border-gold bg-gold/10 text-gold-deep' : 'border-line text-ink/60')}>{e}</button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="relative overflow-x-auto p-5">
          <div className="absolute inset-x-5 top-1/2 h-px bg-line" />
          <div className="relative flex min-w-max items-stretch gap-3">
            {events.map((e) => (
              <button key={e.id} onClick={() => setOpenId(e.id)}
                className={cn('group relative w-40 shrink-0 rounded-xl border p-3 text-start transition-all',
                  openId === e.id ? 'border-gold bg-gold/5 shadow-card' : 'border-line bg-surface hover:border-gold/50')}>
                <span className="absolute -top-2 start-4 h-2 w-2 rounded-full bg-gold" />
                <p className="text-[11px] font-bold text-gold-deep">{e.label}</p>
                <p className="mt-1 text-[12.5px] font-semibold leading-5 text-ink">{e.title}</p>
                <p className="mt-1 text-[10.5px] text-muted">{e.era}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {open && (
        <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
          <div className="card p-5">
            <div className="flex items-center gap-2">
              <Badge tone="gold">{open.label}</Badge>
              <Badge>{open.era}</Badge>
              <Badge>{open.place}</Badge>
            </div>
            <h2 className="mt-3 font-display text-xl text-ink">{open.title}</h2>
            <p className="mt-2 text-[13.5px] leading-8 text-ink/70">{open.detail}</p>
          </div>
          <div className="card p-5">
            <p className="text-[12px] font-bold text-ink">شخصيات هذا الحدث</p>
            <div className="mt-2 space-y-2">
              {figures.map((f) => (
                <div key={f.id} className="flex items-start gap-2.5 rounded-lg border border-line p-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy text-[11px] font-bold text-gold">{f.initials}</span>
                  <div><p className="text-[12.5px] font-semibold text-ink">{f.name}</p><p className="text-[10.5px] text-muted">{f.role}</p></div>
                </div>
              ))}
              {!figures.length && <p className="text-[12px] text-muted">لا شخصيات مرتبطة بهذا الحدث.</p>}
            </div>
          </div>
        </div>
      )}

      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-display text-[16px] text-ink">اختبر ترتيب الأحداث</p>
            <p className="text-[11.5px] text-muted">اضغط الأحداث بالترتيب الزمني من الأقدم إلى الأحدث.</p>
          </div>
          {checked !== null && <Badge tone={checked ? 'ok' : 'danger'}>{checked ? 'ترتيب صحيح +20 XP' : 'ترتيب غير صحيح، حاول مرة أخرى'}</Badge>}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {quizSet.map((e) => {
            const pos = order.indexOf(e.id);
            return (
              <button key={e.id} onClick={() => { if (pos === -1) { setOrder([...order, e.id]); setChecked(null); } else { setOrder(order.filter((x) => x !== e.id)); setChecked(null); } }}
                className={cn('flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-start text-[12.5px] transition-colors',
                  pos >= 0 ? 'border-gold bg-gold/5 text-ink' : 'border-line text-ink/70 hover:border-gold/50')}>
                <span>{e.title}</span>
                {pos >= 0 && <span className="grid h-5 w-5 place-items-center rounded-full bg-gold text-[10px] font-bold text-navy-deep">{pos + 1}</span>}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex gap-2">
          <Button size="sm" disabled={order.length !== quizSet.length} onClick={check}>تحقق من الترتيب</Button>
          <Button size="sm" variant="ghost" onClick={() => { setOrder([]); setChecked(null); }}>إعادة</Button>
        </div>
      </div>

      <div>
        <h2 className="mb-3 font-display text-[17px] text-ink">بطاقات الشخصيات</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {db.figures.map((f) => (
            <div key={f.id} className="card p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-navy text-[12px] font-bold text-gold">{f.initials}</span>
                <div><p className="font-display text-[15px] text-ink">{f.name}</p><p className="text-[11px] text-muted">{f.role} · {f.era}</p></div>
              </div>
              <p className="mt-2.5 text-[12px] leading-6 text-ink/65">{f.bio}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FlashcardsPage() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const toast = useToast();
  const decks = [...new Set(db.flashcards.map((f) => f.deck))];
  const [deck, setDeck] = useState(decks[0]);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const [review, setReview] = useState(0);
  const [reviewed, setReviewed] = useState(0);

  const cards = db.flashcards.filter((f) => f.deck === deck);
  const card = cards[i % Math.max(1, cards.length)];

  const advance = (k: boolean) => {
    setFlipped(false);
    setReviewed((r) => r + 1);
    if (k) setKnown((n) => n + 1); else setReview((n) => n + 1);
    setI((v) => (v + 1) % cards.length);
    if (user && (reviewed + 1) % 20 === 0) {
      addXp(user.id, 25);
      mutate((d) => {
        if (!d.badges.some((b) => b.userId === user.id && b.achievementId === 'ach-flash')) {
          d.badges.push({ userId: user.id, achievementId: 'ach-flash', at: new Date().toISOString() });
        }
      });
      toast('إنجاز جديد: حافظ التواريخ — 20 بطاقة +25 XP');
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[22px] text-ink">البطاقات الذكية</h1>
        <p className="mt-1 text-[12.5px] text-ink/60">راجع التواريخ والمصطلحات والشخصيات في دقائق. اضغط البطاقة لرؤية الإجابة.</p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {decks.map((d) => (
          <button key={d} onClick={() => { setDeck(d); setI(0); setFlipped(false); }}
            className={cn('rounded-lg border px-3 py-1.5 text-[11.5px] font-semibold', deck === d ? 'border-gold bg-gold/10 text-gold-deep' : 'border-line text-ink/60')}>
            {d} ({db.flashcards.filter((f) => f.deck === d).length})
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <button onClick={() => setFlipped((f) => !f)} className="group relative min-h-[260px] w-full overflow-hidden rounded-xl2 border border-line bg-surface p-6 text-center shadow-card transition-colors hover:border-gold/50">
          <div className="absolute inset-x-0 top-0 hairline" />
          <p className="text-[11px] text-muted">{flipped ? 'الإجابة' : 'السؤال'} · {card?.kind === 'date' ? 'تاريخ' : card?.kind === 'term' ? 'مصطلح' : card?.kind === 'person' ? 'شخصية' : 'مكان'}</p>
          <p className={cn('mx-auto mt-6 max-w-xl font-display leading-relaxed', flipped ? 'text-[20px] text-ok' : 'text-[24px] text-ink')}>
            {card ? (flipped ? card.back : card.front) : 'لا بطاقات في هذا التصنيف'}
          </p>
          <p className="mt-6 text-[11px] text-muted">{flipped ? 'اضغط للرجوع للسؤال' : 'اضغط لعرض الإجابة'}</p>
        </button>
        <aside className="space-y-3">
          <div className="card p-4">
            <p className="text-[12px] font-bold text-ink">هذه الجلسة</p>
            <div className="mt-2 space-y-1.5 text-[12px]">
              <div className="flex justify-between"><span className="text-ink/60">أعرفها</span><strong className="text-ok">{known}</strong></div>
              <div className="flex justify-between"><span className="text-ink/60">أحتاج مراجعة</span><strong className="text-warn">{review}</strong></div>
              <div className="flex justify-between"><span className="text-ink/60">إجمالي المراجعة</span><strong>{reviewed}</strong></div>
            </div>
            <div className="mt-3"><Progress value={cards.length ? ((i % cards.length) / cards.length) * 100 : 0} /></div>
            <p className="mt-1 text-[10.5px] text-muted">بطاقة {Math.min(i + 1, cards.length)} من {cards.length}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" variant="outline" onClick={() => advance(false)}>أراجعها</Button>
            <Button size="sm" onClick={() => advance(true)}>أعرفها</Button>
          </div>
          <Button size="sm" variant="ghost" onClick={() => { setI(0); setFlipped(false); setKnown(0); setReview(0); setReviewed(0); }}>إعادة الجلسة</Button>
        </aside>
      </div>
    </div>
  );
}
