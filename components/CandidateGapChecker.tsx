"use client";

import React, { useState } from "react";

export default function CandidateGapChecker() {
  const [input, setInput] = useState("");
  const [gaps, setGaps] = useState<string | null>(null);
  const [edu, setEdu] = useState<string | null>(null);
  const [changes, setChanges] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null); // "gaps" | "edu" | "changes"

  /* ------------------ 解析メイン ------------------ */
  const analyze = () => {
    const lines = input.split(/\n+/).map((l) => l.trim()).filter(Boolean);

    /* 1️⃣ 空白期間判定 */
    const periodRegex = /(\d{4})[./年-]?(\d{1,2})?\s*[-~〜－–—ー]\s*(\d{4}|現在|今)[./年-]?(\d{1,2})?/;
    const today = new Date();
    const periods: { start: Date; end: Date }[] = [];
    lines.forEach((l) => {
      const m = l.match(periodRegex);
      if (m) {
        const sY = parseInt(m[1]);
        const sM = m[2] ? parseInt(m[2]) : 1;
        const isNow = m[3] === "現在" || m[3] === "今";
        const eY = isNow ? today.getFullYear() : parseInt(m[3]);
        const eM = isNow ? today.getMonth() + 1 : m[4] ? parseInt(m[4]) : 12;
        periods.push({ start: new Date(sY, sM - 1), end: new Date(eY, eM - 1) });
      }
    });

    let gapText = "判定できる期間が2件以上必要です。";
    if (periods.length >= 2) {
      periods.sort((a, b) => a.start.getTime() - b.start.getTime());
      const arr: string[] = [];
      const monthsBetween = (a: Date, b: Date) => (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) - 1;
      for (let i = 1; i < periods.length; i++) {
        const diff = monthsBetween(periods[i - 1].end, periods[i].start);
        if (diff > 0) {
          arr.push(`${periods[i - 1].end.getFullYear()}/${periods[i - 1].end.getMonth() + 1} 〜 ${periods[i].start.getFullYear()}/${periods[i].start.getMonth() + 1} に ${diff}ヶ月の空白`);
        }
      }
      gapText = arr.length ? arr.join("\n") : "空白期間は見つかりませんでした 🎉";
    }
    setGaps(gapText);

    /* 2️⃣ 学歴推定 */
    const birthMatch = input.match(/生年月日[:：]?\s*(\d{4})[./年-]?(\d{1,2})?/);
    let eduText = "生年月日が見つかりませんでした。";
    if (birthMatch) {
      const by = parseInt(birthMatch[1]);
      eduText = `高校: ${by + 15}年〜${by + 18}年\n大学: ${by + 18}年〜${by + 22}年`;
    }
    setEdu(eduText);

    /* 3️⃣ 転職回数 */
    const companyRegex = /(株式会社|有限会社|合同会社)[^\s]*/g;
    const comps = input.match(companyRegex) || [];
    const changeText = comps.length > 1 ? `転職回数: ${comps.length - 1} 回` : "転職はありません";
    setChanges(changeText);
  };

  /* ------------------ クリップボード ------------------ */
  const handleCopy = async (type: "gaps" | "edu" | "changes") => {
    const map: Record<string, string | null> = { gaps, edu, changes };
    const txt = map[type];
    if (txt) {
      await navigator.clipboard.writeText(txt);
      setCopied(type);
      setTimeout(() => setCopied(null), 1500);
    }
  };

  /* ------------------ UI ------------------ */
  const Card = ({ title, text, type }: { title: string; text: string | null; type: "gaps" | "edu" | "changes" }) => (
    <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 8, padding: "1rem", boxShadow: "0 1px 3px rgba(0,0,0,.05)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{title}</h2>
        {text && (
          <button
            onClick={() => handleCopy(type)}
            style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: 4, padding: "0.3rem 0.6rem", cursor: "pointer", fontSize: "0.8rem" }}
          >
            {copied === type ? "✔ copied" : "コピー"}
          </button>
        )}
      </div>
      <pre style={{ whiteSpace: "pre-wrap", marginTop: "0.5rem", fontSize: "0.95rem", lineHeight: 1.5 }}>{text || "―"}</pre>
    </div>
  );

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "2rem", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" }}>
      <h1 style={{ fontSize: "1.8rem", marginBottom: "1rem", fontWeight: 600, color: "#111" }}>経歴アナライザー</h1>

      <textarea
        rows={10}
        style={{ width: "100%", padding: "1rem", borderRadius: 8, border: "1px solid #d1d5db", fontSize: "1rem", lineHeight: 1.6, marginBottom: "1rem" }}
        placeholder={`生年月日: 1990年04月\n2014/04 - 2018/03 株式会社ABC\n2018/04 - 2020/03 株式会社XYZ\n2021/04 - 2023/03 株式会社GHI`}
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />

      <button
        onClick={analyze}
        style={{ background: "#10b981", color: "#fff", border: "none", borderRadius: 6, padding: "0.7rem 1.4rem", fontSize: "1rem", cursor: "pointer", fontWeight: 600, boxShadow: "0 2px 4px rgba(0,0,0,.1)" }}
      >
        解析する
      </button>

      {gaps && (
        <div style={{ display: "grid", gap: "1rem", marginTop: "1.5rem" }}>
          <Card title="空白期間" text={gaps} type="gaps" />
          <Card title="学歴推定" text={edu} type="edu" />
          <Card title="転職回数" text={changes} type="changes" />
        </div>
      )}
    </div>
  );
}
