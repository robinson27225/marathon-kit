// The checklist for one marathon: the timeline (steps.js) with real dates, and what is due today.
import { addDays, dayMon, weekdayName } from "./dates.js";
import { PHASES, ME } from "./steps.js";

const dateOf = (at, d) => (Array.isArray(at) ? addDays(at[0] === "post" ? d.post : d.reg, at[1]) : addDays(d.start, at));
export const shortDate = (iso) => `${weekdayName(iso).slice(0, 3)} ${dayMon(iso)}`; // Mon 14 Dec

/** The phases and steps of this marathon, each step with due, end, and the steps it waits for. */
export function buildChecklist(d, phases = PHASES) {
    const applies = (s) => (!s.only || s.only.includes(d.kind)) && (!s.ifHidden || d.hidden);
    const here = new Set(phases.flatMap((p) => p.steps.filter(applies).map((s) => s.id)));
    return phases
        .map((p) => ({
            ...p,
            steps: p.steps.filter(applies).map((s) => {
                const due = dateOf(s.at, d);
                const end = s.until === undefined ? due : dateOf(s.until, d);
                const links = (s.links || []).map((l) => (l.key ? { href: d[l.key], text: l.text } : l)).filter((l) => l.href);
                return { ...s, text: s.textFor?.[d.kind] || s.text, due, end, links, needs: (s.needs || []).filter((id) => here.has(id)), phase: p.title, when: end === due ? shortDate(due) : `${shortDate(due)} to ${shortDate(end)}` };
            }),
        }))
        .filter((p) => p.steps.length);
}

/** What to do today: late, now, next (7 days), and what other people still owe. */
export function todayList(checklist, checked, today) {
    const steps = checklist.flatMap((p) => p.steps);
    const open = steps.filter((s) => !checked[s.id]);
    const byDue = (a, b) => a.due.localeCompare(b.due); // steps of one day stay in their working order
    const mine = open.filter((s) => s.who === ME || s.who === "Everyone").sort(byDue);
    const soon = addDays(today, 7);
    return {
        late: mine.filter((s) => s.end < today),
        now: mine.filter((s) => s.due <= today && s.end >= today),
        next: mine.filter((s) => s.due > today && s.due <= soon),
        others: open.filter((s) => s.who !== ME && s.who !== "Everyone" && s.due <= soon).sort(byDue),
        upcoming: mine.find((s) => s.due > soon) || null,
        left: open.length,
    };
}

/** The unfinished steps a step waits for. */
export const waitingFor = (step, checklist, checked) => {
    const byId = new Map(checklist.flatMap((p) => p.steps).map((s) => [s.id, s]));
    return step.needs.filter((id) => !checked[id]).map((id) => byId.get(id));
};
