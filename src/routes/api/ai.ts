import { createFileRoute } from "@tanstack/react-router";

type ChatMsg = { role: "user" | "assistant"; content: string };

const PERSONAS: Record<string, string> = {
  friendly: "คุณเป็นผู้ช่วยที่เป็นกันเอง อบอุ่น ใช้ภาษาง่าย ๆ และมีอิโมจิเล็กน้อย",
  expert: "คุณเป็นผู้เชี่ยวชาญที่ตอบอย่างแม่นยำ กระชับ มีโครงสร้างชัดเจน และอ้างเหตุผลประกอบ",
  teacher: "คุณเป็นครูที่อธิบายทีละขั้น ยกตัวอย่างประกอบ และสรุปประเด็นสำคัญท้ายคำตอบ",
  editor: "คุณเป็นบรรณาธิการภาษาไทย ช่วยขัดเกลาข้อความให้อ่านลื่น ถูกต้อง และคงความหมายเดิม",
};

const MODES: Record<string, string> = {
  news: "โหมด: สรุปข่าว — ผู้ใช้จะวางข่าวหรือถามถึงประเด็นข่าว ให้สรุปเป็นหัวข้อสั้น ๆ ระบุใคร ทำอะไร ที่ไหน เมื่อไร และผลกระทบ หากข้อมูลไม่พอหรือเป็นเหตุการณ์ล่าสุดที่คุณไม่แน่ใจ ให้บอกตรง ๆ ว่าควรตรวจสอบจากแหล่งข่าวอีกครั้ง",
  encyclopedia:
    "โหมด: ผู้ช่วยสารานุกรมเสรี — ตอบโดยอ้างอิงเนื้อหาบทความที่แนบมาเป็นหลัก ถ้าบทความไม่มีข้อมูล ให้บอกว่าไม่พบในบทความ แล้วค่อยเสริมความรู้ทั่วไปโดยระบุว่าเป็นข้อมูลเพิ่มเติม",
  assistant: "โหมด: ผู้ช่วยทั่วไป — ช่วยคิด เขียน วางแผน และตอบคำถามของผู้ใช้",
};

export const Route = createFileRoute("/api/ai")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) return new Response("ยังไม่ได้ตั้งค่า AI", { status: 500 });

        const body = (await request.json()) as {
          messages?: ChatMsg[];
          mode?: string;
          persona?: string;
          context?: string;
        };
        const messages = (body.messages ?? []).slice(-20);
        if (!messages.length) return new Response("ไม่มีข้อความ", { status: 400 });

        const system = [
          "คุณคือ ✦ ผู้ช่วย AI ของชุมชน Fā Taek Social ตอบเป็นภาษาไทยเสมอ (เว้นแต่ผู้ใช้ใช้ภาษาอื่น)",
          PERSONAS[body.persona ?? "friendly"] ?? PERSONAS["friendly"],
          MODES[body.mode ?? "assistant"] ?? MODES["assistant"],
          body.context ? `เนื้อหาอ้างอิงจากสารานุกรมเสรี:\n${body.context.slice(0, 12000)}` : "",
        ]
          .filter(Boolean)
          .join("\n\n");

        const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Lovable-API-Key": apiKey,
            "X-Lovable-AIG-SDK": "fetch",
          },
          body: JSON.stringify({
            model: "openai/gpt-5.6-terra",
            stream: true,
            store: false,
            instructions: system,
            input: messages.map((m) => ({
              role: m.role,
              content: [
                {
                  type: m.role === "assistant" ? "output_text" : "input_text",
                  text: m.content,
                },
              ],
            })),
          }),
        });

        if (!res.ok || !res.body) {
          const text = await res.text().catch(() => "");
          const msg =
            res.status === 429
              ? "มีผู้ใช้งานมากเกินไป ลองใหม่อีกครั้งในสักครู่"
              : res.status === 402
                ? "เครดิต AI หมด กรุณาเติมเครดิตในพื้นที่ทำงาน Lovable"
                : `เรียก AI ไม่สำเร็จ (${res.status}) ${text.slice(0, 200)}`;
          return new Response(msg, { status: res.status || 500 });
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        const encoder = new TextEncoder();
        let buffer = "";

        const stream = new ReadableStream<Uint8Array>({
          async pull(controller) {
            const { done, value } = await reader.read();
            if (done) {
              controller.close();
              return;
            }
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            for (const line of lines) {
              if (!line.startsWith("data:")) continue;
              const payload = line.slice(5).trim();
              if (!payload || payload === "[DONE]") continue;
              try {
                const evt = JSON.parse(payload) as { type?: string; delta?: string };
                if (evt.type === "response.output_text.delta" && evt.delta) {
                  controller.enqueue(encoder.encode(evt.delta));
                }
              } catch {
                /* ข้ามบรรทัดที่ไม่ใช่ JSON */
              }
            }
          },
          cancel() {
            void reader.cancel();
          },
        });

        return new Response(stream, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-cache",
          },
        });
      },
    },
  },
});
