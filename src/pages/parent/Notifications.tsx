import { useSyncExternalStore } from 'react';
import { getDB, subscribe } from '@/lib/db';
import { useCurrentUser } from '@/lib/auth';
import { markNotificationsRead } from '@/lib/actions';
import { fmtDateTime } from '@/lib/format';
import { Badge, Button, EmptyState } from '@/components/ui';

const TONE: Record<string, 'neutral' | 'gold' | 'ok' | 'warn' | 'navy'> = {
  announcement: 'gold', exam: 'navy', lecture: 'navy', billing: 'ok', support: 'warn', system: 'neutral',
};

export default function ParentNotifications() {
  const db = useSyncExternalStore(subscribe, getDB);
  const user = useCurrentUser();
  const children = (user?.childrenIds ?? []).map((id) => db.users.find((u) => u.id === id)).filter(Boolean);
  const childIds = children.map((c) => c!.id);
  const grades = children.map((c) => c!.gradeId);

  const list = db.notifications
    .filter((n) => n.audience === 'all' || (n.audience === 'grade' && n.gradeId && grades.includes(n.gradeId)) || (n.audience === 'student' && n.studentId && childIds.includes(n.studentId)))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

  const unread = user ? list.filter((n) => !n.readBy.includes(user.id)).length : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] text-ink">الإشعارات</h1>
          <p className="mt-1 text-[12.5px] text-ink/60">إعلانات المدرس ورسائل الاشتراك الخاصة بـ{children[0]?.name ?? 'ابنك'}.</p>
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 && <Badge tone="gold">{unread} غير مقروء</Badge>}
          <Button size="sm" variant="outline" onClick={() => { if (user) markNotificationsRead(user.id); }}>تعليم الكل كمقروء</Button>
        </div>
      </div>

      {!list.length && <EmptyState icon="bell" title="لا إشعارات" desc="ستظهر إعلانات المدرس ورسائل الاشتراك هنا." />}

      <div className="space-y-2.5">
        {list.map((n) => {
          const isUnread = user ? !n.readBy.includes(user.id) : false;
          return (
            <div key={n.id} className={`card p-4 ${isUnread ? 'border-gold/50' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink">{n.title}</p>
                  <p className="mt-1 text-[12px] leading-6 text-ink/65">{n.body}</p>
                  <p className="mt-1.5 text-[10.5px] text-muted">{fmtDateTime(n.createdAt)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {isUnread && <span className="h-2 w-2 rounded-full bg-gold" />}
                  <Badge tone={TONE[n.type] ?? 'neutral'}>{n.type === 'announcement' ? 'إعلان' : n.type === 'billing' ? 'اشتراك' : n.type === 'exam' ? 'امتحان' : n.type === 'support' ? 'دعم' : 'نظام'}</Badge>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
