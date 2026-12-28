import type { SessionPlan, SessionItem, MasteryState } from "./types.js";

interface SkillWithMastery {
  skill_id: string;
  mastery: MasteryState;
  pinned: boolean;
}

const SESSION_SIZE = 15;
const MIX = { current: 0.6, review: 0.3, easy_win: 0.1 } as const;

export function buildSession(skills: SkillWithMastery[]): SessionPlan {
  const currentCount = Math.round(SESSION_SIZE * MIX.current);
  const reviewCount = Math.round(SESSION_SIZE * MIX.review);
  const easyCount = SESSION_SIZE - currentCount - reviewCount;

  const pinned = skills.filter((s) => s.pinned);
  const practicing = skills.filter(
    (s) => s.mastery.status === "practicing" && !s.pinned
  );
  const reviewDue = skills.filter(
    (s) =>
      s.mastery.status === "mastered" &&
      s.mastery.next_review_at &&
      s.mastery.next_review_at <= new Date()
  );
  const mastered = skills.filter(
    (s) => s.mastery.status === "mastered" && !reviewDue.includes(s)
  );

  const items: SessionItem[] = [];

  const currentPool = [...pinned, ...practicing];
  for (let i = 0; i < currentCount && currentPool.length > 0; i++) {
    const skill = currentPool[i % currentPool.length];
    items.push({ skill_id: skill.skill_id, reason: "current" });
  }

  for (let i = 0; i < reviewCount && reviewDue.length > 0; i++) {
    const skill = reviewDue[i % reviewDue.length];
    items.push({ skill_id: skill.skill_id, reason: "review" });
  }

  for (let i = 0; i < easyCount && mastered.length > 0; i++) {
    const skill = mastered[i % mastered.length];
    items.push({ skill_id: skill.skill_id, reason: "easy_win" });
  }

  if (items.length < SESSION_SIZE) {
    while (items.length < SESSION_SIZE && currentPool.length > 0) {
      const skill = currentPool[items.length % currentPool.length];
      items.push({ skill_id: skill.skill_id, reason: "current" });
    }
  }

  shuffle(items);

  return { items, estimated_minutes: Math.round(items.length * 0.7) };
}

function shuffle<T>(arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}
