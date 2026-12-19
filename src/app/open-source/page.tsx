import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Contribuições Open Source | Rafael Soje",
  description:
    "Histórico técnico de contribuições upstream aceitas e em revisão em projetos globais de segurança defensiva, auditoria Linux e documentação canônica.",
};

interface Contribution {
  project: string;
  repo: string;
  pr: string;
  url: string;
  status: "Merged" | "Approved" | "Em Revisão";
  summary: string;
  tags: string[];
}

const CONTRIBUTIONS: Contribution[] = [
  {
    project: "Fail2ban",
    repo: "fail2ban/fail2ban",
    pr: "PR #4259",
    url: "https://github.com/fail2ban/fail2ban/pull/4259",
    status: "Merged",
    summary:
      "Filtro e jail oficial para o portal de autenticação Authelia (Issue #4005), com suporte dual a logs em texto e JSON estruturado, testes unitários e otimização de regex contra backtracking.",
    tags: ["IPS", "Python", "Regex", "Authelia"],
  },
  {
    project: "ProjectDiscovery Nuclei-Templates",
    repo: "projectdiscovery/nuclei-templates",
    pr: "PR #17604",
    url: "https://github.com/projectdiscovery/nuclei-templates/pull/17604",
    status: "Merged",
    summary:
      "Template oficial de detecção para painéis expostos do gerenciador de credenciais Infisical via DSL matchers de alta precisão e extração de versão.",
    tags: ["AppSec", "Nuclei", "YAML", "Attack Surface"],
  },
  {
    project: "tldr-pages",
    repo: "tldr-pages/tldr",
    pr: "PR #24929 / #24928 / #24930",
    url: "https://github.com/tldr-pages/tldr/pull/24929",
    status: "Merged",
    summary:
      "Tradução, padronização técnica e localização pt_BR das páginas canônicas de fail2ban-client, lynis e nuclei.",
    tags: ["Documentação", "CLI", "Linux"],
  },
  {
    project: "tldr-pages",
    repo: "tldr-pages/tldr",
    pr: "PR #24941",
    url: "https://github.com/tldr-pages/tldr/pull/24941",
    status: "Approved",
    summary:
      "Inclusão do comando global de auditoria fail2ban-client status e refinamento conceitual na documentação canônica em inglês.",
    tags: ["Fail2ban", "Documentação"],
  },
  {
    project: "Fail2ban",
    repo: "fail2ban/fail2ban",
    pr: "PR #4258",
    url: "https://github.com/fail2ban/fail2ban/pull/4258",
    status: "Em Revisão",
    summary:
      "Suporte à captura de logs no formato systemd-journal para o filtro nginx-bad-request (Issue #3732), com matriz completa de CI aprovada.",
    tags: ["Fail2ban", "Systemd", "Nginx"],
  },
  {
    project: "SigmaHQ",
    repo: "SigmaHQ/sigma",
    pr: "PR #6542",
    url: "https://github.com/SigmaHQ/sigma/pull/6542",
    status: "Em Revisão",
    summary:
      "Regra de detecção SIEM para abuso do utilitário tar na execução de comandos e quebra de shells (MITRE ATT&CK T1059.004 e T1548.003).",
    tags: ["SIEM", "Detection Engineering", "MITRE ATT&CK"],
  },
  {
    project: "CrowdSec Hub",
    repo: "crowdsecurity/hub",
    pr: "PR #1951",
    url: "https://github.com/crowdsecurity/hub/pull/1951",
    status: "Em Revisão",
    summary:
      "Parser Grok e cenário de detecção para falhas de autenticação no PostgreSQL através do pooler PgBouncer com suporte a SASL/SCRAM.",
    tags: ["CrowdSec", "PostgreSQL", "PgBouncer"],
  },
  {
    project: "CISOfy Lynis",
    repo: "CISOfy/lynis",
    pr: "PR #1789 / #1805",
    url: "https://github.com/CISOfy/lynis/pull/1789",
    status: "Em Revisão",
    summary:
      "Suporte a caminhos modernos do Chrony (/usr/etc e conf.d) e correção de lógica de auditoria em loops de cron (SCHD-7704).",
    tags: ["Hardening", "CIS", "Shell"],
  },
];

export default function OpenSourcePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-20">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12">
            <span className="text-xs font-mono text-teal-400 uppercase tracking-wider block mb-2">
              Código Aberto &amp; Segurança Global
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Contribuições Open Source Upstream
            </h1>
            <p className="text-slate-400 text-sm sm:text-base mt-4 leading-relaxed">
              Colaborações técnicas em projetos de segurança defensiva, detecção de ameaças,
              auditoria de conformidade Linux e documentação canônica utilizados em escala global.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="https://github.com/rafaelsoje"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-4 py-2 rounded-lg bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-mono hover:bg-teal-500/20 transition-colors"
              >
                Perfil no GitHub &rarr;
              </a>
              <Link
                href="/blog/fail2ban-filtro-oficial-authelia-upstream"
                className="inline-flex items-center px-4 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs font-mono hover:border-slate-700 transition-colors"
              >
                Ler estudo de caso Fail2ban + Authelia
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CONTRIBUTIONS.map((item) => (
              <div
                key={`${item.repo}-${item.pr}`}
                className="p-6 rounded-xl border border-slate-800 bg-slate-900/40 flex flex-col justify-between space-y-4 hover:border-slate-700 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-teal-400 font-bold">{item.repo}</span>
                    <span
                      className={`px-2 py-0.5 rounded border ${
                        item.status === "Merged"
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                          : item.status === "Approved"
                          ? "bg-sky-500/10 border-sky-500/30 text-sky-300"
                          : "bg-slate-800 border-slate-700 text-slate-300"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-white">
                    {item.project} — {item.pr}
                  </h2>

                  <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-slate-400">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-mono text-teal-400 hover:text-teal-300 transition-colors"
                  >
                    Ver PR &rarr;
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
