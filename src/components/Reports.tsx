import React, { useEffect, useState, useRef } from "react";
import { Sparkles, FileText, Shield, Download, TrendingUp } from "lucide-react";
import { reportsAPI } from "../services/api";

interface ReportsProps {
  language: "en" | "tr";
}

export function Reports({ language }: ReportsProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<
    "week" | "month" | "year"
  >("week");
  const [isExporting, setIsExporting] = useState(false);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [aiComment, setAiComment] = useState("");
  const [stats, setStats] = useState<any>(null);
  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null);
  const [animationProgress, setAnimationProgress] = useState(0);
  const chartMounted = useRef(false);

  const t = {
    en: {
      description:
        "Track your progress with personalized AI reports. Access detailed feedback based on your chat history and quiz results to understand your strengths and areas for improvement.",
      title: "AI Reports",
      howItWorksTitle: "How it works",
      howItWorksBody: "Pick a period and export a PDF report generated from your recent activity.",
      whatIncludedTitle: "What’s included",
      whatIncludedBody: "Executive summary, strengths & improvement areas, chat session insights, and quiz/grammar statistics.",
      privacyTitle: "Privacy",
      privacyBody: "Reports are generated for your account based on your saved activity and are exported as a PDF.",
      week: "This Week",
      month: "This Month",
      year: "This Year",
      exportReport: "Export Report",
      exporting: "Exporting...",
      failed: "Failed to generate report.",
    },
    tr: {
      description: "Seçilen dönem için AI ilerleme raporunu dışa aktar.",
      title: "AI Raporları",
      howItWorksTitle: "Nasıl çalışır",
      howItWorksBody: "Dönemi seç ve son aktivitelerine göre oluşturulan raporu PDF olarak dışa aktar.",
      whatIncludedTitle: "Neler var",
      whatIncludedBody: "Genel özet, güçlü yönler ve gelişim alanları, chat içgörüleri ve quiz/gramer istatistikleri.",
      privacyTitle: "Gizlilik",
      privacyBody: "Raporlar, hesabına ait kayıtlı aktiviteler üzerinden oluşturulur ve PDF olarak dışa aktarılır.",
      week: "Bu Hafta",
      month: "Bu Ay",
      year: "Bu Yıl",
      exportReport: "Raporu Dışa Aktar",
      exporting: "Dışa aktarılıyor...",
      failed: "Rapor üretilemedi.",
    },
  };

  const fmtScore = (n: any) => {
    const x = typeof n === "number" ? n : Number(n);
    if (!Number.isFinite(x)) return 0;
    return Math.max(0, Math.min(100, Math.round(x)));
  };

  const makeDemoSkills = () => {
    const rand = (min: number, max: number) =>
      Math.round(min + Math.random() * (max - min));
    return {
      pronunciation: rand(45, 85),
      fluency: rand(45, 85),
      grammar: rand(45, 85),
      vocabulary: rand(45, 85),
    };
  };

  const pieData = (() => {
    const skills = stats?.skills || {};
    const rows = [
      {
        key: "pronunciation",
        label: language === "en" ? "Pronunciation" : "Telaffuz",
        value: fmtScore(skills.pronunciation),
        color: "#F4E3B5",
      },
      {
        key: "fluency",
        label: language === "en" ? "Fluency" : "Akıcılık",
        value: fmtScore(skills.fluency),
        color: "#C8A2FF",
      },
      {
        key: "grammar",
        label: language === "en" ? "Grammar" : "Dilbilgisi",
        value: fmtScore(skills.grammar),
        color: "#FF6B4A",
      },
      {
        key: "vocabulary",
        label: language === "en" ? "Vocabulary" : "Kelime",
        value: fmtScore(skills.vocabulary),
        color: "#A8326A",
      },
    ];

    // Add coherence and accuracy if available from database analysis
    if (skills.coherence && fmtScore(skills.coherence) > 0) {
      rows.push({
        key: "coherence",
        label: language === "en" ? "Coherence" : "Tutarlılık",
        value: fmtScore(skills.coherence),
        color: "#4A90E2",
      });
    }
    if (skills.accuracy && fmtScore(skills.accuracy) > 0) {
      rows.push({
        key: "accuracy",
        label: language === "en" ? "Accuracy" : "Doğruluk",
        value: fmtScore(skills.accuracy),
        color: "#50C878",
      });
    }

    const sum = rows.reduce((a, r) => a + (r.value || 0), 0);
    const safeSum = sum > 0 ? sum : 1;
    return rows.map((r) => ({
      ...r,
      pct: Math.round((r.value / safeSum) * 100),
    }));
  })();

  const hasAnySkillData = pieData.some((d) => (d.value || 0) > 0);

  const piePaths = (() => {
    const cx = 120;
    const cy = 120;
    const r = 105;

    const polar = (centerX: number, centerY: number, radius: number, angleDeg: number) => {
      const rad = ((angleDeg - 90) * Math.PI) / 180.0;
      return {
        x: centerX + radius * Math.cos(rad),
        y: centerY + radius * Math.sin(rad),
      };
    };

    const arc = (startAngle: number, endAngle: number) => {
      const start = polar(cx, cy, r, endAngle);
      const end = polar(cx, cy, r, startAngle);
      const large = endAngle - startAngle <= 180 ? "0" : "1";
      return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y} Z`;
    };

    const fullCircle = () => {
      const a0 = polar(cx, cy, r, 0);
      const a180 = polar(cx, cy, r, 180);
      return `M ${cx} ${cy} L ${a0.x} ${a0.y} A ${r} ${r} 0 1 0 ${a180.x} ${a180.y} A ${r} ${r} 0 1 0 ${a0.x} ${a0.y} Z`;
    };

    let a = 0;
    return pieData.map((d) => {
      const start = a;
      const span = (d.pct / 100) * 360;
      const end = a + span;
      a = end;
      const path = span <= 0 ? "" : (span >= 359.9 ? fullCircle() : arc(start, end));
      return { key: d.key, path, color: d.color };
    });
  })();

  const content = t[language];

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setIsLoadingStats(true);
      setAnimationProgress(0);
      chartMounted.current = false;
      try {
        const res = await reportsAPI.getPerformanceStats(selectedPeriod);
        if (!mounted) return;

        if (res.success && res.data) {
          const incomingSkills = res.data?.skills || {};
          const sumIncomingSkills =
            fmtScore(incomingSkills.pronunciation) +
            fmtScore(incomingSkills.fluency) +
            fmtScore(incomingSkills.grammar) +
            fmtScore(incomingSkills.vocabulary);
          const nextStats =
            sumIncomingSkills > 0
              ? res.data
              : { ...res.data, skills: { ...makeDemoSkills(), ...incomingSkills } };

          setStats(nextStats);
          setAiComment(res.data.comment || "");
          
          // Trigger animation after data loads
          setTimeout(() => {
            chartMounted.current = true;
            animateChart();
          }, 100);
        } else {
          setStats(null);
          setAiComment("");
        }
      } finally {
        if (mounted) setIsLoadingStats(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [selectedPeriod]);

  const animateChart = () => {
    let progress = 0;
    const duration = 1200;
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      progress = Math.min(elapsed / duration, 1);
      
      // Easing function for smooth animation
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimationProgress(eased);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const res = await reportsAPI.getAiFeedbackReport(selectedPeriod, language);
      const feedbackText = res.success ? res.data?.feedbackText : undefined;

      if (!feedbackText || typeof feedbackText !== "string") {
        window.alert(content.failed);
        return;
      }

      try {
        const mod: any = await import("jspdf");
        const JsPDF = mod?.jsPDF;
        if (!JsPDF) throw new Error("Missing jsPDF export");

        const doc = new JsPDF({ unit: "pt", format: "a4" });
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 40;
        const maxWidth = pageWidth - margin * 2;

        const lineHeight = 14;
        let y = 60;

        const ensureSpace = (needed: number) => {
          if (y + needed <= pageHeight - margin) return;
          doc.addPage();
          y = 60;
        };

        const writeWrapped = (
          text: string,
          fontSize: number,
          fontStyle: "normal" | "bold",
          fontName: "helvetica" | "courier" = "helvetica"
        ) => {
          doc.setFont(fontName, fontStyle);
          doc.setFontSize(fontSize);
          const wrapped: string[] = doc.splitTextToSize(text, maxWidth);
          for (const line of wrapped) {
            ensureSpace(lineHeight);
            doc.text(line, margin, y);
            y += lineHeight;
          }
        };

        const isTableLine = (text: string) => {
          const t = text.trim();
          return t.startsWith("|") && t.includes("|");
        };

        const rawLines = feedbackText.split(/\r?\n/);
        let inTable = false;
        for (const raw of rawLines) {
          const line = raw ?? "";
          if (!line.trim()) {
            ensureSpace(lineHeight);
            y += lineHeight;
            continue;
          }

          const tableLine = isTableLine(line);
          if (tableLine && !inTable) {
            ensureSpace(lineHeight);
            y += 4;
            inTable = true;
          }
          if (!tableLine && inTable) {
            ensureSpace(lineHeight);
            y += 6;
            inTable = false;
          }

          if (line.startsWith("## ")) {
            ensureSpace(lineHeight * 2);
            y += 6;
            writeWrapped(line.replace(/^##\s+/, ""), 16, "bold");
            y += 6;
            continue;
          }

          if (line.startsWith("### ")) {
            ensureSpace(lineHeight * 2);
            y += 4;
            writeWrapped(line.replace(/^###\s+/, ""), 13, "bold");
            y += 4;
            continue;
          }

          if (tableLine) {
            writeWrapped(line, 9, "normal", "courier");
            continue;
          }

          writeWrapped(line, 11, "normal");
        }

        const today = new Date().toISOString().split("T")[0];
        doc.save(`report-${selectedPeriod}-${today}.pdf`);
      } catch {
        window.alert(
          language === "en"
            ? "PDF export requires jsPDF. Please install it (npm i jspdf) and restart the dev server."
            : "PDF dışa aktarma için jsPDF gerekiyor. Lütfen kur (npm i jspdf) ve dev server'ı yeniden başlat."
        );
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl overflow-hidden shadow-sm">
        <div className="bg-gradient-to-br from-[#4A6CF7] to-purple-600 text-white p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div
                  className="text-white"
                  style={{ fontFamily: "Inter, sans-serif", fontSize: "20px", fontWeight: 800 }}
                >
                  {(content as any).title}
                </div>
                <div
                  className="text-white/80"
                  style={{ fontFamily: "Inter, sans-serif", fontSize: "14px", lineHeight: "20px" }}
                >
                  {content.description}
                </div>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2 bg-white/10 rounded-xl px-3 py-2">
              <span className="text-xs font-semibold" style={{ fontFamily: "Inter, sans-serif" }}>
                {language === "en" ? "AI-powered" : "AI destekli"}
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-xl bg-white/10 p-4">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <div className="text-sm font-semibold" style={{ fontFamily: "Inter, sans-serif" }}>
                  {(content as any).howItWorksTitle}
                </div>
              </div>
              <div className="mt-2 text-sm text-white/80" style={{ fontFamily: "Inter, sans-serif", lineHeight: "20px" }}>
                {(content as any).howItWorksBody}
              </div>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4" />
                <div className="text-sm font-semibold" style={{ fontFamily: "Inter, sans-serif" }}>
                  {(content as any).whatIncludedTitle}
                </div>
              </div>
              <div className="mt-2 text-sm text-white/80" style={{ fontFamily: "Inter, sans-serif", lineHeight: "20px" }}>
                {(content as any).whatIncludedBody}
              </div>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                <div className="text-sm font-semibold" style={{ fontFamily: "Inter, sans-serif" }}>
                  {(content as any).privacyTitle}
                </div>
              </div>
              <div className="mt-2 text-sm text-white/80" style={{ fontFamily: "Inter, sans-serif", lineHeight: "20px" }}>
                {(content as any).privacyBody}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[var(--card)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(["week", "month", "year"] as const).map((period) => (
                <button
                  key={period}
                  onClick={() => setSelectedPeriod(period)}
                  className={`px-4 py-2 rounded-lg transition-all ${
                    selectedPeriod === period
                      ? "bg-[#4A6CF7] text-white shadow-lg"
                      : "bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)]"
                  }`}
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 600,
                    fontSize: "14px",
                  }}
                >
                  {content[period]}
                </button>
              ))}
            </div>

            <button
              onClick={handleExport}
              disabled={isExporting}
              className="px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all disabled:opacity-60 flex items-center gap-2"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 700,
                fontSize: "14px",
              }}
            >
              <Download className="w-4 h-4" />
              {isExporting ? (content as any).exporting : content.exportReport}
            </button>
          </div>

          {aiComment && (
            <div className="mt-5 rounded-xl bg-[var(--muted)] p-4">
              <div
                className="text-sm font-semibold text-[var(--foreground)]"
                style={{ fontFamily: "Inter, sans-serif" }}
              >
                {language === "en" ? "AI Insight" : "AI İçgörü"}
              </div>
              <div
                className="mt-2 text-sm text-[var(--muted-foreground)] leading-relaxed"
                style={{ fontFamily: "Inter, sans-serif" }}
              >
                {aiComment}
              </div>
            </div>
          )}

          <div className="mt-5 rounded-xl border border-[var(--border)] bg-gradient-to-br from-[var(--card)] to-[var(--muted)] p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div
                className="text-base font-bold text-[var(--foreground)] flex items-center gap-2"
                style={{ fontFamily: "Inter, sans-serif" }}
              >
                <TrendingUp className="w-5 h-5 text-[#4A6CF7]" />
                {language === "en" ? "AI Performance Analysis" : "AI Performans Analizi"}
              </div>
              {stats && (
                <div className="text-xs text-[var(--muted-foreground)] bg-[var(--card)] px-3 py-1 rounded-full">
                  {stats.sessionsCompleted || 0} {language === "en" ? "sessions" : "oturum"}
                </div>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="flex items-center justify-center">
                <div className="relative" style={{ width: 280, height: 280 }}>
                  <svg width="280" height="280" viewBox="0 0 280 280" className="transform transition-transform duration-300 hover:scale-105">
                    <defs>
                      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                        <feMerge>
                          <feMergeNode in="coloredBlur"/>
                          <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                      </filter>
                      <radialGradient id="bgGradient" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" style={{ stopColor: "#1F2937", stopOpacity: 1 }} />
                        <stop offset="100%" style={{ stopColor: "#111827", stopOpacity: 1 }} />
                      </radialGradient>
                    </defs>
                    
                    {/* Background circle */}
                    <circle cx="140" cy="140" r="120" fill="url(#bgGradient)" stroke="#374151" strokeWidth={2} />
                    
                    {hasAnySkillData ? (
                      <>
                        {piePaths.map((p, idx) => {
                          const isHovered = hoveredSkill === p.key;
                          const scale = isHovered ? 1.05 : 1;
                          const opacity = hoveredSkill && !isHovered ? 0.6 : 1;
                          
                          // Calculate path with animation
                          const animatedPath = (() => {
                            if (animationProgress === 0) return "";
                            
                            const cx = 140;
                            const cy = 140;
                            const r = 115;
                            const data = pieData[idx];
                            
                            const polar = (centerX: number, centerY: number, radius: number, angleDeg: number) => {
                              const rad = ((angleDeg - 90) * Math.PI) / 180.0;
                              return {
                                x: centerX + radius * Math.cos(rad),
                                y: centerY + radius * Math.sin(rad),
                              };
                            };
                            
                            let startAngle = 0;
                            for (let i = 0; i < idx; i++) {
                              startAngle += (pieData[i].pct / 100) * 360;
                            }
                            
                            const span = (data.pct / 100) * 360 * animationProgress;
                            const endAngle = startAngle + span;
                            
                            if (span <= 0) return "";
                            if (span >= 359.9) {
                              const a0 = polar(cx, cy, r, 0);
                              const a180 = polar(cx, cy, r, 180);
                              return `M ${cx} ${cy} L ${a0.x} ${a0.y} A ${r} ${r} 0 1 0 ${a180.x} ${a180.y} A ${r} ${r} 0 1 0 ${a0.x} ${a0.y} Z`;
                            }
                            
                            const start = polar(cx, cy, r, endAngle);
                            const end = polar(cx, cy, r, startAngle);
                            const large = endAngle - startAngle <= 180 ? "0" : "1";
                            return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y} Z`;
                          })();
                          
                          return (
                            <g key={p.key} style={{ transformOrigin: "140px 140px", transform: `scale(${scale})`, transition: "all 0.3s ease" }}>
                              <path
                                d={animatedPath}
                                fill={p.color}
                                stroke="#000"
                                strokeWidth={2}
                                opacity={opacity}
                                filter={isHovered ? "url(#glow)" : "none"}
                                style={{ 
                                  cursor: "pointer",
                                  transition: "opacity 0.3s ease"
                                }}
                                onMouseEnter={() => setHoveredSkill(p.key)}
                                onMouseLeave={() => setHoveredSkill(null)}
                              />
                            </g>
                          );
                        })}
                        
                        {/* Center text */}
                        <text
                          x="140"
                          y="130"
                          textAnchor="middle"
                          fill="#E5E7EB"
                          fontSize="24"
                          fontWeight="bold"
                          fontFamily="Inter, sans-serif"
                        >
                          {Math.round((stats?.averageScore || 0) * animationProgress)}
                        </text>
                        <text
                          x="140"
                          y="150"
                          textAnchor="middle"
                          fill="#9CA3AF"
                          fontSize="12"
                          fontFamily="Inter, sans-serif"
                        >
                          {language === "en" ? "Overall Score" : "Genel Skor"}
                        </text>
                      </>
                    ) : (
                      <>
                        <circle cx="140" cy="140" r="115" fill="#1F2937" stroke="#374151" strokeWidth={2} />
                        <text
                          x="140"
                          y="135"
                          textAnchor="middle"
                          fill="#9CA3AF"
                          fontSize="14"
                          fontFamily="Inter, sans-serif"
                          fontWeight="600"
                        >
                          {language === "en" ? "No data yet" : "Henüz veri yok"}
                        </text>
                        <text
                          x="140"
                          y="155"
                          textAnchor="middle"
                          fill="#6B7280"
                          fontSize="11"
                          fontFamily="Inter, sans-serif"
                        >
                          {language === "en" ? "Start practicing!" : "Pratik yapmaya başla!"}
                        </text>
                      </>
                    )}
                  </svg>
                </div>
              </div>

              <div className="space-y-3">
                {isLoadingStats ? (
                  <div className="text-sm text-[var(--muted-foreground)] text-center py-8">
                    {language === "en" ? "Analyzing your performance..." : "Performansınız analiz ediliyor..."}
                  </div>
                ) : (
                  pieData.map((d) => {
                    const isHovered = hoveredSkill === d.key;
                    const animatedValue = Math.round(d.value * animationProgress);
                    
                    return (
                      <div 
                        key={d.key} 
                        className="group cursor-pointer transition-all duration-300 rounded-lg p-3 hover:bg-[var(--muted)] border border-transparent hover:border-[var(--border)]"
                        onMouseEnter={() => setHoveredSkill(d.key)}
                        onMouseLeave={() => setHoveredSkill(null)}
                        style={{
                          transform: isHovered ? "translateX(4px)" : "translateX(0)",
                          transition: "all 0.3s ease"
                        }}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <span
                              className="inline-block w-4 h-4 rounded-md shadow-sm transition-transform duration-300"
                              style={{ 
                                backgroundColor: d.color,
                                transform: isHovered ? "scale(1.2)" : "scale(1)"
                              }}
                            />
                            <span className="text-sm font-semibold text-[var(--foreground)] truncate">{d.label}</span>
                          </div>
                          <div className="flex items-center gap-4 flex-shrink-0">
                            <div className="flex items-center gap-2">
                              <div className="w-24 h-2 bg-[var(--muted)] rounded-full overflow-hidden">
                                <div 
                                  className="h-full rounded-full transition-all duration-1000 ease-out"
                                  style={{ 
                                    width: `${d.pct * animationProgress}%`,
                                    backgroundColor: d.color
                                  }}
                                />
                              </div>
                              <span className="text-xs text-[var(--muted-foreground)] w-8 text-right">{Math.round(d.pct * animationProgress)}%</span>
                            </div>
                            <span 
                              className="text-base font-bold text-[var(--foreground)] w-10 text-right"
                              style={{ color: isHovered ? d.color : "inherit" }}
                            >
                              {animatedValue}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                
                {stats && stats.improvementRate !== undefined && (
                  <div className="mt-4 pt-4 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[var(--muted-foreground)] font-medium">
                        {language === "en" ? "Improvement Rate" : "Gelişim Oranı"}
                      </span>
                      <span className={`font-bold flex items-center gap-1 ${
                        stats.improvementRate >= 0 ? "text-green-500" : "text-red-500"
                      }`}>
                        <TrendingUp className="w-4 h-4" />
                        {stats.improvementRate >= 0 ? "+" : ""}{Math.round(stats.improvementRate * animationProgress)}%
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
