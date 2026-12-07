import type { EctPartyRow } from "@/lib/queries";

export const ECT_COUNTRY = "ประเทศฝาแตก";
export const ECT_LINE_OPENCHAT_NAME = "รัฐสภา";
export const ECT_LINE_OPENCHAT_URL =
  "https://line.me/ti/g2/BVwZBxk6LEETqxqJI9b9dul1m-K9ul4hUNbXiQ?utm_source=invitation&utm_medium=link_copy&utm_campaign=default";

/** ลำดับตำแหน่งที่ใช้แสดงผลทั้งหมด */
export const ECT_CONTESTS = ["governor", "pao", "mp", "pm"] as const;
export type EctContest = (typeof ECT_CONTESTS)[number];

export const ECT_CONTEST_LABEL: Record<EctContest, string> = {
  governor: "ผู้ว่าฯ",
  pao: "สก.",
  mp: "สส.",
  pm: "นายก",
};

export const ECT_GOVERNOR_RUNOFF_CANDIDATES = ["โอ้ล เข้าปู", "นายเทพย์ ศิลิวง"] as const;

/** สีบัตรเลือกตั้ง (class เขียนเต็มเพื่อให้ Tailwind สแกนเจอ) */
export const ECT_BALLOT_COLOR: Record<EctContest, { name: string; chip: string; dot: string; border: string }> = {
  governor: { name: "เขียว", chip: "bg-green-600 text-white", dot: "bg-green-600", border: "border-green-600" },
  pao: { name: "ชมพู", chip: "bg-pink-500 text-white", dot: "bg-pink-500", border: "border-pink-500" },
  mp: { name: "เทา", chip: "bg-gray-500 text-white", dot: "bg-gray-500", border: "border-gray-500" },
  pm: { name: "ดำ", chip: "bg-neutral-900 text-white", dot: "bg-neutral-900", border: "border-neutral-900" },
};

export type EctPromptCandidate = {
  name: string;
  party: string;
  slogan: string | null;
  policies: string[];
};

export function getEctPromptCandidates(contest: EctContest, parties: EctPartyRow[]): EctPromptCandidate[] {
  return parties
    .flatMap((party) =>
      party.candidates
        .filter((candidate) => candidate.contest === contest)
        .map((candidate) => ({
          name: candidate.name,
          party: party.name,
          slogan: party.slogan,
          policies: party.platform.map((policy) =>
            policy.detail ? `${policy.title}: ${policy.detail}` : policy.title,
          ),
        })),
    )
    .slice(0, 3);
}

export function buildEctVotingPrompt(contest: EctContest, parties: EctPartyRow[]): string {
  if (contest === "governor") {
    return [
      `จำลองการลงคะแนนเลือกตั้งผู้ว่าฯ (บัตร${ECT_BALLOT_COLOR.governor.name}) ของ${ECT_COUNTRY}`,
      "เลือกได้เพียงหนึ่งข้อจากตัวเลือกด้านล่าง ห้ามเพิ่มหรือเปลี่ยนรายชื่อผู้สมัคร แล้วตอบหมายเลขพร้อมเหตุผลสั้น ๆ",
      `1. ${ECT_GOVERNOR_RUNOFF_CANDIDATES[0]}`,
      `2. ${ECT_GOVERNOR_RUNOFF_CANDIDATES[1]}`,
      "3. งดออกเสียง",
    ].join("\n");
  }

  const candidates = getEctPromptCandidates(contest, parties);
  const ballot = ECT_BALLOT_COLOR[contest].name;
  const candidateOptions = candidates.length
    ? candidates
        .map((candidate, index) => {
          const details = [
            `พรรค: ${candidate.party}`,
            candidate.slogan ? `สโลแกน: ${candidate.slogan}` : null,
            candidate.policies.length ? `นโยบาย: ${candidate.policies.join("; ")}` : null,
          ]
            .filter((detail): detail is string => detail !== null)
            .join("\n   ");
          return `${index + 1}. ${candidate.name}\n   ${details}`;
        })
        .join("\n")
    : "ยังไม่มีข้อมูลผู้สมัครในตำแหน่งนี้";

  return [
    `จำลองการลงคะแนนตำแหน่ง${ECT_CONTEST_LABEL[contest]} (บัตร${ballot}) ของ${ECT_COUNTRY}`,
    "โปรดเลือกหนึ่งตัวเลือกจากข้อมูลด้านล่างเท่านั้น ห้ามสร้างข้อมูลผู้สมัคร พรรค สโลแกน หรือนโยบายเพิ่มเติม หากข้อมูลไม่เพียงพอให้เลือกงดออกเสียง แล้วตอบหมายเลขพร้อมเหตุผลสั้น ๆ",
    "",
    candidateOptions,
    `${candidates.length + 1}. งดออกเสียง`,
  ].join("\n");
}

// เวลาทั้งหมดเป็นเวลาไทย (UTC+7) — เลือกตั้งวันเดียว 6 พ.ย. 2026
export const ECT_ELECTION_START = new Date("2026-11-06T00:00:00+07:00");
export const ECT_ELECTION_END = new Date("2026-11-06T23:59:59+07:00");

export const ECT_SCHEDULE = [
  {
    key: "election",
    label: "วันเลือกตั้งทั่วไป ระดับประเทศ (ผู้ว่าฯ · สก. · สส. · นายก)",
    dateText: "6 พฤศจิกายน 2026 (พ.ศ. 2569) วันเดียว",
  },
] as const;

export type EctPhase = "before" | "election-day" | "finished";

export function getEctPhase(now: Date = new Date()): EctPhase {
  if (now < ECT_ELECTION_START) return "before";
  if (now <= ECT_ELECTION_END) return "election-day";
  return "finished";
}

export const ECT_PHASE_LABEL: Record<EctPhase, string> = {
  before: "รอวันเลือกตั้งใหม่",
  "election-day": "วันนี้คือวันเลือกตั้ง",
  finished: "ประกาศเลือกตั้งผู้ว่าฯ ใหม่",
};
