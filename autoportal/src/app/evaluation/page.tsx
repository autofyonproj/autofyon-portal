import React from 'react';

export default function PlatformEvaluationPage() {
  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Inter:wght@400;500;600;700;800;900&display=swap');

            *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

            :root {
              --gold: #d97706;
              --gold-light: #f59e0b;
              --gold-accent: #c4a265;
              --bg-dark: #07090c;
              --bg-card: #0d1017;
              --bg-card2: #121620;
              --text: #f8fafc;
              --muted: #94a3b8;
              --emerald: #10b981;
              --red: #ef4444;
              --border: rgba(255,255,255,0.08);
            }

            html.light {
              --gold: #b48c36;
              --gold-light: #c89f48;
              --gold-accent: #8c6a21;
              --bg-dark: #f8fafc;
              --bg-card: #ffffff;
              --bg-card2: #f1f5f9;
              --text: #0f172a;
              --muted: #475569;
              --emerald: #059669;
              --red: #dc2626;
              --border: rgba(180,140,54,0.22);
            }

            html {
              direction: ltr;
              font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              background: var(--bg-dark);
              color: var(--text);
              font-size: 14.5px;
              transition: background 0.2s, color 0.2s;
            }

            body {
              margin: 0;
              padding: 0;
              background: var(--bg-dark);
            }

            .eval-wrap {
              max-width: 960px;
              margin: 0 auto;
              padding: 24px 20px 80px;
            }

            /* ── Print bar ── */
            .print-bar {
              position: fixed;
              top: 0; left: 0; right: 0;
              z-index: 100;
              background: rgba(7,9,12,0.92);
              backdrop-filter: blur(16px);
              border-bottom: 1px solid rgba(245,158,11,0.3);
              padding: 10px 24px;
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 12px;
            }

            .print-btn {
              padding: 8px 18px;
              border-radius: 9px;
              background: #c4a265;
              color: #07090c;
              font-weight: 800;
              font-size: 13px;
              border: none;
              cursor: pointer;
              display: flex;
              align-items: center;
              gap: 6px;
              font-family: 'Inter', sans-serif;
              transition: all 0.2s;
            }
            .print-btn:hover {
              background: #d4b57c;
              transform: translateY(-1px);
            }

            .theme-toggle-btn {
              padding: 7px 14px;
              border-radius: 9px;
              border: 1px solid var(--border);
              color: var(--text);
              font-size: 12px;
              font-weight: 600;
              background: rgba(255,255,255,0.06);
              cursor: pointer;
            }

            /* ── Cover Page ── */
            .cover-page {
              min-height: 92vh;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              background: radial-gradient(ellipse 90% 60% at 50% 30%, rgba(245,158,11,0.12) 0%, transparent 70%),
                          linear-gradient(150deg, #07090c 0%, #0d1117 100%);
              border: 1px solid rgba(245,158,11,0.3);
              border-radius: 24px;
              padding: 56px 44px;
              margin-bottom: 48px;
              position: relative;
              overflow: hidden;
            }

            .cover-page::before {
              content: '';
              position: absolute;
              inset: 0;
              background: repeating-linear-gradient(45deg, rgba(245,158,11,0.02) 0px, transparent 2px, transparent 24px, rgba(245,158,11,0.02) 26px);
              pointer-events: none;
            }

            .badge {
              display: inline-flex;
              align-items: center;
              gap: 8px;
              padding: 6px 14px;
              border-radius: 999px;
              font-size: 11px;
              font-weight: 800;
              letter-spacing: 0.5px;
              text-transform: uppercase;
            }
            .badge-gold {
              background: rgba(245,158,11,0.12);
              border: 1px solid rgba(245,158,11,0.35);
              color: #f59e0b;
            }

            .section-tag {
              font-size: 11px;
              font-weight: 800;
              letter-spacing: 1.2px;
              text-transform: uppercase;
              color: #c4a265;
              display: block;
              margin-bottom: 4px;
            }

            .heading-2 {
              font-size: 24px;
              font-weight: 900;
              color: #fff;
              line-height: 1.25;
              margin-bottom: 16px;
            }
            html.light .heading-2 { color: #0f172a; }

            .card {
              background: var(--bg-card);
              border: 1px solid var(--border);
              border-radius: 16px;
              padding: 22px;
              position: relative;
            }

            .card-grid-2 {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
              gap: 16px;
            }

            .card-grid-4 {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
              gap: 14px;
            }

            /* ── SWOT Matrix ── */
            .swot-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 18px;
              margin: 20px 0;
            }
            @media (max-width: 720px) {
              .swot-grid { grid-template-columns: 1fr; }
            }

            .swot-box {
              border-radius: 16px;
              padding: 20px 22px;
              border: 1px solid;
            }
            .swot-s { background: rgba(16,185,129,0.06); border-color: rgba(16,185,129,0.3); }
            .swot-w { background: rgba(245,158,11,0.06); border-color: rgba(245,158,11,0.3); }
            .swot-o { background: rgba(59,130,246,0.06); border-color: rgba(59,130,246,0.3); }
            .swot-t { background: rgba(239,68,68,0.06); border-color: rgba(239,68,68,0.3); }

            .swot-title {
              font-size: 15px;
              font-weight: 900;
              display: flex;
              align-items: center;
              gap: 8px;
              margin-bottom: 12px;
            }
            .swot-s .swot-title { color: #10b981; }
            .swot-w .swot-title { color: #f59e0b; }
            .swot-o .swot-title { color: #3b82f6; }
            .swot-t .swot-title { color: #ef4444; }

            .swot-list {
              list-style: none;
              padding: 0;
              margin: 0;
              display: flex;
              flex-direction: column;
              gap: 8px;
              font-size: 12.5px;
              color: var(--text);
              line-height: 1.55;
            }
            .swot-list li {
              display: flex;
              align-items: flex-start;
              gap: 8px;
            }

            /* ── Tables ── */
            .styled-table {
              width: 100%;
              border-collapse: collapse;
              font-size: 12.5px;
              margin: 16px 0;
              border: 1px solid var(--border);
              border-radius: 12px;
              overflow: hidden;
            }
            .styled-table th, .styled-table td {
              padding: 12px 14px;
              text-align: left;
              border-bottom: 1px solid var(--border);
            }
            .styled-table th {
              background: rgba(245,158,11,0.1);
              color: #f59e0b;
              font-weight: 800;
              font-size: 11px;
              letter-spacing: 0.5px;
              text-transform: uppercase;
            }
            .styled-table tr:last-child td { border-bottom: none; }

            /* ── Print Styles ── */
            @media print {
              .print-bar { display: none !important; }
              body { background: #ffffff !important; color: #000000 !important; }
              html { font-size: 12px !important; }
              .eval-wrap { padding: 0 !important; max-width: 100% !important; }
              .cover-page {
                min-height: 100vh !important;
                background: #f8fafc !important;
                border: 2px solid #b48c36 !important;
                page-break-after: always !important;
              }
              .page-break { page-break-before: always !important; }
              .avoid-break { page-break-inside: avoid !important; }
              .card, .swot-box {
                border-color: #cbd5e1 !important;
                background: #f8fafc !important;
                page-break-inside: avoid !important;
              }
              .heading-2, .cover-title { color: #0f172a !important; }
              @page {
                margin: 15mm;
                size: A4 portrait;
              }
            }

            .pad-top { padding-top: 56px; }
          `,
        }}
      />

      {/* ── Fixed Top Action Bar ── */}
      <div className="print-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontWeight: 900, color: '#f59e0b', fontSize: 16 }}>AutoFyon</span>
          <span style={{ color: '#94a3b8', fontSize: 13, borderLeft: '1px solid rgba(255,255,255,0.15)', paddingLeft: 10 }}>
            Executive Technical &amp; Business Evaluation (Egypt &amp; GCC)
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            type="button"
            className="theme-toggle-btn"
            data-action="theme"
          >
            ☀️ Light / Dark
          </button>
          <a
            href="/brochure/en"
            style={{
              color: '#c4a265',
              fontSize: 12,
              fontWeight: 700,
              textDecoration: 'none',
              padding: '6px 12px',
              border: '1px solid rgba(196,162,101,0.3)',
              borderRadius: 8,
            }}
          >
            Product Brochure ↗
          </a>
          <button
            type="button"
            className="print-btn"
            data-action="print"
          >
            🖨️ Export Executive PDF
          </button>
        </div>
      </div>

      <script
        dangerouslySetInnerHTML={{
          __html: `
            document.addEventListener('DOMContentLoaded', function() {
              var p = document.querySelector('[data-action="print"]');
              if (p) p.addEventListener('click', function() { window.print(); });
              var t = document.querySelector('[data-action="theme"]');
              if (t) t.addEventListener('click', function() {
                var isLight = document.documentElement.classList.toggle('light');
                this.textContent = isLight ? '🌙 Dark Mode' : '☀️ Light Mode';
              });
            });
          `,
        }}
      />

      <div className="pad-top">
        <div className="eval-wrap">

          {/* ══════════════════════════════════════════════════════════════
              COVER PAGE
          ══════════════════════════════════════════════════════════════ */}
          <div className="cover-page avoid-break">
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <div className="badge badge-gold">
                  Investment &amp; Strategic Memorandum · Confidential
                </div>
                <div style={{ color: '#94a3b8', fontSize: 12, fontWeight: 600 }}>
                  Q1 2026 Edition · Egypt &amp; GCC Launch
                </div>
              </div>

              <div style={{ fontSize: 44, fontWeight: 900, color: '#f59e0b', letterSpacing: -1, lineHeight: 1, marginBottom: 8 }}>
                AutoFy<span style={{ color: '#ffffff' }}>On</span>
              </div>
              <div style={{ fontSize: 15, color: '#94a3b8', fontWeight: 600, marginBottom: 32 }}>
                Unified Automotive Operating System &amp; Verified Regional Marketplace
              </div>

              <h1 style={{ fontSize: 'clamp(28px, 4.5vw, 42px)', fontWeight: 900, color: '#fff', lineHeight: 1.25, maxWidth: 760, marginBottom: 20 }}>
                Platform Technical &amp; Commercial Evaluation
                <span style={{ color: '#f59e0b', display: 'block', fontSize: '0.85em', marginTop: 6 }}>
                  Strategic Readiness &amp; Growth Horizon for Egypt &amp; the GCC Region
                </span>
              </h1>

              <p style={{ fontSize: 14.5, color: '#94a3b8', lineHeight: 1.7, maxWidth: 680 }}>
                A formal diagnostic memorandum prepared for strategic sponsors, automotive banking partners,
                authorized agency distributors, and venture investors. Encompassing comprehensive technical
                resilience audits, SWOT matrices, market expansion vectors across Saudi Arabia, UAE, and Egypt,
                and unit economics.
              </p>
            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 24, marginTop: 40, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <span style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, display: 'block' }}>Primary Markets</span>
                <strong style={{ fontSize: 13, color: '#f8fafc' }}>Egypt 🇪🇬 · Saudi Arabia 🇸🇦 · UAE 🇦🇪 · Qatar 🇶🇦</strong>
              </div>
              <div>
                <span style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, display: 'block' }}>Core Architecture</span>
                <strong style={{ fontSize: 13, color: '#10b981' }}>100% Offline-First ERP + Cloudflare Edge Workers</strong>
              </div>
              <div>
                <span style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, display: 'block' }}>Evaluation Score</span>
                <strong style={{ fontSize: 13, color: '#f59e0b' }}>9.3 / 10 (Tier-1 Strategic Candidate)</strong>
              </div>
              <div>
                <span style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, display: 'block' }}>Official Portal</span>
                <strong style={{ fontSize: 13, color: '#c4a265' }}>autofyon.com</strong>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════
              SECTION 1: EXECUTIVE OVERVIEW & VALUE PROPOSITION
          ══════════════════════════════════════════════════════════════ */}
          <div className="page-break" style={{ marginBottom: 40 }}>
            <span className="section-tag">Section 01</span>
            <h2 className="heading-2">Executive Overview &amp; Market Thesis</h2>

            <div className="card" style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 13.5, color: 'var(--text)', lineHeight: 1.7, marginBottom: 12 }}>
                The Middle East &amp; North African (MENA) automotive market represents over <strong>$48 Billion</strong> in annual vehicle transactions across passenger cars, commercial fleets, and aftersales. However, dealership workflows remain crippled by a fundamental dichotomy:
              </p>
              <div className="card-grid-2" style={{ marginTop: 14 }}>
                <div style={{ padding: 14, background: 'rgba(239,68,68,0.06)', borderRadius: 12, border: '1px solid rgba(239,68,68,0.2)' }}>
                  <strong style={{ color: '#ef4444', fontSize: 12.5, display: 'block', marginBottom: 6 }}>The Incumbent Classifieds Failure</strong>
                  <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6 }}>
                    Platforms like Dubizzle, Motory, and YallaMotor operate purely as top-of-funnel lead boards. They charge exorbitant listing fees, suffer from unverified inventory scams, lack legal contracts, and fail to manage dealership inventory once the deal leaves the screen.
                  </p>
                </div>
                <div style={{ padding: 14, background: 'rgba(16,185,129,0.06)', borderRadius: 12, border: '1px solid rgba(16,185,129,0.2)' }}>
                  <strong style={{ color: '#10b981', fontSize: 12.5, display: 'block', marginBottom: 6 }}>The AutoFyon Operating System Advantage</strong>
                  <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6 }}>
                    AutoFyon bridges the operational trench by providing dealerships with a <strong>100% offline-first ERP (Almostashar Auto)</strong> that handles contracts, installments, and ledgering without internet, seamlessly synced with a <strong>verified public portal</strong> that routes buyer WhatsApp chats directly to sales reps with zero broker commission.
                  </p>
                </div>
              </div>
            </div>

            {/* Three Pillar Cards */}
            <div className="card-grid-4">
              <div className="card">
                <span style={{ fontSize: 24, display: 'block', marginBottom: 8 }}>💻</span>
                <strong style={{ fontSize: 13, color: '#f59e0b', display: 'block', marginBottom: 4 }}>100% Offline-First ERP</strong>
                <p style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.6 }}>
                  Standalone Windows desktop client with 5-layer hardware licensing lock. Sales, contracts, and installments never halt during power or internet cuts.
                </p>
              </div>
              <div className="card">
                <span style={{ fontSize: 24, display: 'block', marginBottom: 8 }}>⚡</span>
                <strong style={{ fontSize: 13, color: '#10b981', display: 'block', marginBottom: 4 }}>Sub-40ms Edge Speed</strong>
                <p style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.6 }}>
                  Engineered on Cloudflare Workers + D1 distributed database across 300+ edge nodes. Unrivaled page load speeds in Cairo, Riyadh, and Dubai.
                </p>
              </div>
              <div className="card">
                <span style={{ fontSize: 24, display: 'block', marginBottom: 8 }}>🌐</span>
                <strong style={{ fontSize: 13, color: '#3b82f6', display: 'block', marginBottom: 4 }}>Regional Spec Engine</strong>
                <p style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.6 }}>
                  Built-in dynamic comparative engine matching Egypt 🇪🇬 import specifications against GCC 🌐 Gulf specs with customs justifications.
                </p>
              </div>
              <div className="card">
                <span style={{ fontSize: 24, display: 'block', marginBottom: 8 }}>🤝</span>
                <strong style={{ fontSize: 13, color: '#a855f7', display: 'block', marginBottom: 4 }}>Direct Zero-Commission</strong>
                <p style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.6 }}>
                  Direct buyer-to-dealer WhatsApp funnel with preloaded vehicle specifications, eliminating friction and maximizing dealer close rates.
                </p>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════
              SECTION 2: FULL COMPREHENSIVE SWOT ANALYSIS
          ══════════════════════════════════════════════════════════════ */}
          <div className="page-break" style={{ marginBottom: 40 }}>
            <span className="section-tag">Section 02</span>
            <h2 className="heading-2">Comprehensive SWOT Analysis</h2>
            <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16, lineHeight: 1.6 }}>
              Rigorous diagnostic matrix evaluating technical moats, commercial vectors, market headwinds, and structural expansion barriers across Egypt and GCC economies.
            </p>

            <div className="swot-grid avoid-break">
              {/* STRENGTHS */}
              <div className="swot-box swot-s">
                <div className="swot-title">
                  <span>💪</span> STRENGTHS (Internal Technical &amp; Operational Moats)
                </div>
                <ul className="swot-list">
                  <li>
                    <span style={{ color: '#10b981', fontWeight: 800 }}>•</span>
                    <span><strong>100% Offline-First Architecture:</strong> Almostashar ERP operates completely detached from cloud dependency. Critical for Egypt &amp; regional showrooms prone to utility outages.</span>
                  </li>
                  <li>
                    <span style={{ color: '#10b981', fontWeight: 800 }}>•</span>
                    <span><strong>Monotonic Hardware License Guard:</strong> Cryptographic anti-tamper lock tied to motherboard UUID + MAC address with anti-rollback clock security preventing software piracy.</span>
                  </li>
                  <li>
                    <span style={{ color: '#10b981', fontWeight: 800 }}>•</span>
                    <span><strong>Strict Image Isolation &amp; Zero Conflict:</strong> Relational entity graph enforces strict asset isolation (`vendor_gallery` keyed to `business_id = model.id`). Unsplash placeholders strictly barred.</span>
                  </li>
                  <li>
                    <span style={{ color: '#10b981', fontWeight: 800 }}>•</span>
                    <span><strong>Egypt vs GCC Regional Spec Matrix:</strong> Native comparison card articulating technical differences (cooling capacity, dual AC, sand filtration, customs tariffs) between Gulf and Egyptian imports.</span>
                  </li>
                  <li>
                    <span style={{ color: '#10b981', fontWeight: 800 }}>•</span>
                    <span><strong>Ultra-Low Latency Cloudflare Stack:</strong> Sub-40ms response times globally with automated SSL issuance for dealership custom domains (`yourbrand.com`).</span>
                  </li>
                </ul>
              </div>

              {/* WEAKNESSES */}
              <div className="swot-box swot-w">
                <div className="swot-title">
                  <span>⚠️</span> WEAKNESSES (Internal Constraints &amp; Gaps)
                </div>
                <ul className="swot-list">
                  <li>
                    <span style={{ color: '#f59e0b', fontWeight: 800 }}>•</span>
                    <span><strong>Language Gating on Entry Tier:</strong> The Free package is strictly Arabic-only; while ideal for local Egyptian adoption, non-Arabic speaking dealers require immediate upgrade to paid tiers.</span>
                  </li>
                  <li>
                    <span style={{ color: '#f59e0b', fontWeight: 800 }}>•</span>
                    <span><strong>KSA ZATCA Phase 2 E-Invoicing:</strong> Cryptographic XML integration for Saudi Arabia&apos;s tax authority is currently slated for Q2 2026 deployment, temporarily gating Saudi governmental tenders.</span>
                  </li>
                  <li>
                    <span style={{ color: '#f59e0b', fontWeight: 800 }}>•</span>
                    <span><strong>Early-Stage GCC Brand Awareness:</strong> While dominant in regional Cairo and Egyptian provinces, brand equity in Riyadh, Jeddah, and Dubai is in initial partner syndication.</span>
                  </li>
                  <li>
                    <span style={{ color: '#f59e0b', fontWeight: 800 }}>•</span>
                    <span><strong>Multi-Device Configuration Curve:</strong> Showrooms migrating from paper or rudimentary Excel sheets require initial 15-minute onboarding or video walkthroughs.</span>
                  </li>
                </ul>
              </div>

              {/* OPPORTUNITIES */}
              <div className="swot-box swot-o">
                <div className="swot-title">
                  <span>🚀</span> OPPORTUNITIES (External Market Drivers)
                </div>
                <ul className="swot-list">
                  <li>
                    <span style={{ color: '#3b82f6', fontWeight: 800 }}>•</span>
                    <span><strong>Saudi Vision 2030 Automotive Boom:</strong> Massive expansion in digital dealership infrastructure, agency consolidation, and requirement for unified multi-branch dealer ERPs.</span>
                  </li>
                  <li>
                    <span style={{ color: '#3b82f6', fontWeight: 800 }}>•</span>
                    <span><strong>UAE Re-Export Trade Pipeline:</strong> The UAE re-exports over 150,000 vehicles annually to Egypt and North Africa. AutoFyon can serve as the premier digital clearance and spec certification bridge.</span>
                  </li>
                  <li>
                    <span style={{ color: '#3b82f6', fontWeight: 800 }}>•</span>
                    <span><strong>Embedded Automotive Fintech:</strong> Integrating direct loan origination (Banque Misr, Al Rajhi, FAB) and point-of-sale motor insurance generates 1.5%–3.0% commission per originated deal.</span>
                  </li>
                  <li>
                    <span style={{ color: '#3b82f6', fontWeight: 800 }}>•</span>
                    <span><strong>Vehicle Exchange Network:</strong> Facilitating B2B wholesale trade and stock-swapping between partner dealerships across governorates with secure escrow drafts.</span>
                  </li>
                </ul>
              </div>

              {/* THREATS */}
              <div className="swot-box swot-t">
                <div className="swot-title">
                  <span>🛡️</span> THREATS (External Headwinds &amp; Risks)
                </div>
                <ul className="swot-list">
                  <li>
                    <span style={{ color: '#ef4444', fontWeight: 800 }}>•</span>
                    <span><strong>Import Tariff &amp; Currency Volatility:</strong> Shifts in Egyptian customs dollar valuation, import quotas, and supply chain bottlenecks affecting dealer inventory velocity.</span>
                  </li>
                  <li>
                    <span style={{ color: '#ef4444', fontWeight: 800 }}>•</span>
                    <span><strong>Incumbent Classified Ad Spend:</strong> Well-funded classified incumbents spending aggressively on consumer awareness, though vulnerable due to lack of dealership ERP software.</span>
                  </li>
                  <li>
                    <span style={{ color: '#ef4444', fontWeight: 800 }}>•</span>
                    <span><strong>Traditional Dealer Tech Inertia:</strong> Slower adoption curve among older independent showroom operators accustomed to manual cash-and-carry practices.</span>
                  </li>
                  <li>
                    <span style={{ color: '#ef4444', fontWeight: 800 }}>•</span>
                    <span><strong>Regional Regulatory Harmonization:</strong> Differing VAT regimes (14% in Egypt vs. 15% in KSA vs. 5% in UAE) requiring continuous multi-jurisdiction compliance.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════
              SECTION 3: TECHNICAL ARCHITECTURE & BENCHMARKS
          ══════════════════════════════════════════════════════════════ */}
          <div className="page-break" style={{ marginBottom: 40 }}>
            <span className="section-tag">Section 03</span>
            <h2 className="heading-2">Technical Architecture &amp; Performance Audit</h2>

            <div className="card" style={{ marginBottom: 20 }}>
              <strong style={{ fontSize: 13.5, color: '#f59e0b', display: 'block', marginBottom: 6 }}>The Two-Layer Architecture &amp; Guard-First Invariant</strong>
              <p style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.65 }}>
                AutoFyon enforces a strict separation between <strong>Schema Topology</strong> and <strong>Domain Attributes</strong>. The foundational SQL database schema remains frozen in production. Infinite automotive specifications, custom dealership fields, and regional market options are stored in typed JSON containers (`custom_data`), validated at runtime by defensive domain guards (`assertNesting`, `assertSellable`, `assertFieldDeclarable`, `validateRelationship`).
              </p>
            </div>

            <div className="card-grid-2">
              <div className="card">
                <strong style={{ fontSize: 13, color: '#f8fafc', display: 'block', marginBottom: 8 }}>Edge Serverless Stack</strong>
                <table className="styled-table" style={{ margin: 0 }}>
                  <tbody>
                    <tr><td><strong>Framework</strong></td><td>Next.js 16 (App Router) via OpenNext</td></tr>
                    <tr><td><strong>Compute</strong></td><td>Cloudflare Workers (Edge V8 isolates)</td></tr>
                    <tr><td><strong>Database</strong></td><td>Cloudflare D1 (Distributed SQLite)</td></tr>
                    <tr><td><strong>Object Storage</strong></td><td>Cloudflare R2 + Global CDN Cache</td></tr>
                    <tr><td><strong>Cold Start</strong></td><td>&lt; 5ms (Zero container boot overhead)</td></tr>
                  </tbody>
                </table>
              </div>

              <div className="card">
                <strong style={{ fontSize: 13, color: '#f8fafc', display: 'block', marginBottom: 8 }}>Desktop ERP Security Core</strong>
                <table className="styled-table" style={{ margin: 0 }}>
                  <tbody>
                    <tr><td><strong>Offline Engine</strong></td><td>Local SQLite embedded encrypted store</td></tr>
                    <tr><td><strong>Hardware Lock</strong></td><td>Motherboard UUID + Network MAC Hash</td></tr>
                    <tr><td><strong>Anti-Rollback</strong></td><td>Monotonic hardware timer detection</td></tr>
                    <tr><td><strong>Contract Output</strong></td><td>Bilingual Arabic/English PDF + watermark</td></tr>
                    <tr><td><strong>Sync Protocol</strong></td><td>Delta synchronization upon network reconnect</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Performance Benchmark Bar */}
            <div className="card" style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <span style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1 }}>Average Edge TTFB</span>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#10b981' }}>34 ms</div>
                </div>
                <div>
                  <span style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1 }}>Lighthouse Performance</span>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#10b981' }}>98 / 100</div>
                </div>
                <div>
                  <span style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1 }}>Database Query Latency</span>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#10b981' }}>&lt; 8 ms (D1 Read Edge)</div>
                </div>
                <div>
                  <span style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1 }}>Uptime SLA</span>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#10b981' }}>99.98%</div>
                </div>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════
              SECTION 4: MARKET FEASIBILITY: EGYPT VS GCC
          ══════════════════════════════════════════════════════════════ */}
          <div className="page-break" style={{ marginBottom: 40 }}>
            <span className="section-tag">Section 04</span>
            <h2 className="heading-2">Market Expansion Feasibility: Egypt vs. GCC</h2>

            <table className="styled-table">
              <thead>
                <tr>
                  <th>Expansion Dimension</th>
                  <th>Egypt Market 🇪🇬 (Home Ground)</th>
                  <th>Saudi Arabia 🇸🇦 (KSA Prime Horizon)</th>
                  <th>UAE &amp; Gulf Ports 🇦🇪 🇶🇦 (Trading Hub)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Dealership Landscape</strong></td>
                  <td>~3,800 active showrooms; high fragmentation in Cairo, Giza &amp; Delta provinces.</td>
                  <td>~4,200 showrooms; rapid modernization in Riyadh, Jeddah, and Eastern Province.</td>
                  <td>~2,100 showrooms; high concentration in Dubai, Sharjah, and Abu Dhabi.</td>
                </tr>
                <tr>
                  <td><strong>Core Operational Pain</strong></td>
                  <td>Currency fluctuations, paper contracts, power cuts, manual installment calculation.</td>
                  <td>ZATCA compliance mandates, multi-branch stock control, high digital competition.</td>
                  <td>Cross-border re-export documentation, multi-currency spec conversions, luxury showcase.</td>
                </tr>
                <tr>
                  <td><strong>Language Expectation</strong></td>
                  <td>Arabic-only acceptable for 70% of dealers; bilingual expected for top-tier agencies.</td>
                  <td>Arabic/English bilingual mandatory across enterprise and government integrations.</td>
                  <td>Bilingual English/Arabic mandatory; heavy English usage among multi-national buyers.</td>
                </tr>
                <tr>
                  <td><strong>AutoFyon Product Fit</strong></td>
                  <td><strong>9.8 / 10:</strong> Free Arabic tier + Almostashar offline ERP is the perfect market antidote.</td>
                  <td><strong>8.7 / 10:</strong> Strong demand for affordable multi-branch ERP + verified marketplace.</td>
                  <td><strong>8.4 / 10:</strong> Highly valuable for re-export agencies leveraging Egypt vs GCC spec comparisons.</td>
                </tr>
              </tbody>
            </table>

            <div className="card" style={{ marginTop: 16 }}>
              <strong style={{ fontSize: 13, color: '#c4a265', display: 'block', marginBottom: 6 }}>The Strategic Spec Engine Arbitrage</strong>
              <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.65 }}>
                Thousands of luxury and high-spec vehicles are imported monthly from Dubai and Riyadh into Egypt. Buyers regularly face confusion regarding Gulf cooling specs, custom duty tariffs (1.6L vs 2.0L engine brackets), and warranty coverage. AutoFyon&apos;s proprietary <strong>Regional Spec Comparison Card</strong> solves this friction programmatically, creating an immediate technical barrier to entry against generic classified sites.
              </p>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════
              SECTION 5: COMMERCIAL PACKAGING & MONETIZATION
          ══════════════════════════════════════════════════════════════ */}
          <div className="page-break" style={{ marginBottom: 40 }}>
            <span className="section-tag">Section 05</span>
            <h2 className="heading-2">Commercial Packaging &amp; Monetization Engine</h2>

            <div className="card-grid-4">
              {/* TIER 1 */}
              <div className="card" style={{ borderTop: '4px solid #10b981' }}>
                <span className="badge" style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)', marginBottom: 8 }}>
                  Free Starter (عربي)
                </span>
                <div style={{ fontSize: 20, fontWeight: 900, color: '#fff', margin: '4px 0 8px' }}>0 EGP / mo</div>
                <p style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.5, marginBottom: 12 }}>
                  Mass adoption hook. Arabic-only interface, verified badge, up to 10 vehicles, direct WhatsApp funnel.
                </p>
                <div style={{ fontSize: 10.5, color: '#10b981', fontWeight: 700 }}>Showroom Acquisition Engine</div>
              </div>

              {/* TIER 2 */}
              <div className="card" style={{ borderTop: '4px solid #f59e0b' }}>
                <span className="badge badge-gold" style={{ marginBottom: 8 }}>
                  Growth ERP (Silver)
                </span>
                <div style={{ fontSize: 17, fontWeight: 900, color: '#fff', margin: '4px 0 8px' }}>Flexible Investment</div>
                <p style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.5, marginBottom: 12 }}>
                  Bilingual software (AR + EN). Standalone Almostashar ERP, 100% offline accounting, 2 devices, 25 vehicles.
                </p>
                <div style={{ fontSize: 10.5, color: '#f59e0b', fontWeight: 700 }}>High-Margin Core Driver</div>
              </div>

              {/* TIER 3 */}
              <div className="card" style={{ borderTop: '4px solid #c4a265' }}>
                <span className="badge" style={{ background: 'rgba(196,162,101,0.15)', color: '#c4a265', border: '1px solid rgba(196,162,101,0.4)', marginBottom: 8 }}>
                  Pro Dealership
                </span>
                <div style={{ fontSize: 17, fontWeight: 900, color: '#fff', margin: '4px 0 8px' }}>2,500 EGP / 250 SAR</div>
                <p style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.5, marginBottom: 12 }}>
                  Independent .com domain + SSL, 2.5× search boost, YouTube video reels, 50 vehicles, 5 staff accounts.
                </p>
                <div style={{ fontSize: 10.5, color: '#c4a265', fontWeight: 700 }}>Mid-Tier Dealership Anchor</div>
              </div>

              {/* TIER 4 */}
              <div className="card" style={{ borderTop: '4px solid #a855f7' }}>
                <span className="badge" style={{ background: 'rgba(168,85,247,0.15)', color: '#c084fc', border: '1px solid rgba(168,85,247,0.4)', marginBottom: 8 }}>
                  Enterprise Agency
                </span>
                <div style={{ fontSize: 17, fontWeight: 900, color: '#fff', margin: '4px 0 8px' }}>7,500 EGP / 750 SAR</div>
                <p style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.5, marginBottom: 12 }}>
                  Official distributors &amp; multi-branch groups. 500 vehicles, 5.0× platform authority, vehicle exchange network.
                </p>
                <div style={{ fontSize: 10.5, color: '#c084fc', fontWeight: 700 }}>Institutional Flagship</div>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════
              SECTION 6: PARTNERSHIP & SPONSORSHIP VALUE PROPOSITIONS
          ══════════════════════════════════════════════════════════════ */}
          <div className="page-break" style={{ marginBottom: 40 }}>
            <span className="section-tag">Section 06</span>
            <h2 className="heading-2">Partnership &amp; Sponsorship Value Propositions</h2>

            <div className="card-grid-2">
              <div className="card">
                <span style={{ fontSize: 28, display: 'block', marginBottom: 8 }}>🏦</span>
                <strong style={{ fontSize: 14, color: '#f59e0b', display: 'block', marginBottom: 6 }}>Automotive Banking &amp; Consumer Finance</strong>
                <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6, marginBottom: 10 }}>
                  Embedded point-of-sale financing integration. AutoFyon enables retail banks (e.g., Banque Misr, CIB, Al Rajhi, Alinma) to embed instant monthly installment calculators into vehicle carousels, capturing pre-qualified consumer loan leads at zero acquisition friction.
                </p>
                <ul style={{ fontSize: 11.5, color: 'var(--text)', paddingLeft: 18, lineHeight: 1.6 }}>
                  <li>Direct loan origination pipeline with verified national ID / phone</li>
                  <li>Automated down-payment and tenure calculation engine</li>
                  <li>Exclusive sponsor branding on installment breakdown slides</li>
                </ul>
              </div>

              <div className="card">
                <span style={{ fontSize: 28, display: 'block', marginBottom: 8 }}>🛡️</span>
                <strong style={{ fontSize: 14, color: '#10b981', display: 'block', marginBottom: 6 }}>Motor Insurance Underwriters</strong>
                <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6, marginBottom: 10 }}>
                  Instant comprehensive and third-party insurance quotes generated at the exact moment a sales contract is issued inside the Almostashar desktop ERP, eliminating offline broker leakage.
                </p>
                <ul style={{ fontSize: 11.5, color: 'var(--text)', paddingLeft: 18, lineHeight: 1.6 }}>
                  <li>Automated vehicle chassis and valuation extraction</li>
                  <li>Direct API policy binding upon contract signature</li>
                  <li>Zero-leakage point-of-sale conversion</li>
                </ul>
              </div>

              <div className="card">
                <span style={{ fontSize: 28, display: 'block', marginBottom: 8 }}>🚗</span>
                <strong style={{ fontSize: 14, color: '#3b82f6', display: 'block', marginBottom: 6 }}>Official Automotive Agencies &amp; Importers</strong>
                <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6, marginBottom: 10 }}>
                  Authorized brand agencies (Toyota, MG, Mercedes, Hyundai, Geely) gain official digital verification badges, authoritative host links for official PDF brochures, and protection against unauthorized grey-market spec dilution.
                </p>
                <ul style={{ fontSize: 11.5, color: 'var(--text)', paddingLeft: 18, lineHeight: 1.6 }}>
                  <li>Official PDF brochure distribution via verified `/api/cars/[slug]/brochure`</li>
                  <li>Sub-dealer vehicle exchange allocation &amp; quota tracking</li>
                  <li>Zero grey-market specification distortion</li>
                </ul>
              </div>

              <div className="card">
                <span style={{ fontSize: 28, display: 'block', marginBottom: 8 }}>🔧</span>
                <strong style={{ fontSize: 14, color: '#a855f7', display: 'block', marginBottom: 6 }}>Aftermarket, Parts &amp; Extended Warranty</strong>
                <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6, marginBottom: 10 }}>
                  Strategic placement for regional maintenance chains, certified inspection centres, and warranty providers directly tied to model year and mileage triggers.
                </p>
                <ul style={{ fontSize: 11.5, color: 'var(--text)', paddingLeft: 18, lineHeight: 1.6 }}>
                  <li>VIN-specific maintenance package recommendations</li>
                  <li>Certified pre-owned inspection report embedding</li>
                  <li>Direct booking links into certified service centers</li>
                </ul>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════
              SECTION 7: INVESTMENT SCORECARD & CONCLUSION
          ══════════════════════════════════════════════════════════════ */}
          <div className="page-break" style={{ marginBottom: 40 }}>
            <span className="section-tag">Section 07</span>
            <h2 className="heading-2">Executive Scorecard &amp; Partnership Roadmap</h2>

            <table className="styled-table">
              <thead>
                <tr>
                  <th>Evaluation Category</th>
                  <th>Score</th>
                  <th>Key Strategic Diagnostic Rationale</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Technical Architecture &amp; Latency</strong></td>
                  <td><strong style={{ color: '#10b981' }}>9.4 / 10</strong></td>
                  <td>Serverless edge compute (Cloudflare Workers) + D1 global replication guarantees sub-40ms performance with near-zero idle infrastructure cost.</td>
                </tr>
                <tr>
                  <td><strong>Offline Operational Resilience</strong></td>
                  <td><strong style={{ color: '#10b981' }}>9.8 / 10</strong></td>
                  <td>Proprietary Almostashar ERP with hardware lock and anti-rollback clock provides a bulletproof offline operating environment unmatched by cloud-only competitors.</td>
                </tr>
                <tr>
                  <td><strong>Commercial Defensibility</strong></td>
                  <td><strong style={{ color: '#10b981' }}>9.1 / 10</strong></td>
                  <td>Two-sided lock-in: showrooms manage day-to-day books on the ERP; buyers rely on direct verified WhatsApp links without broker fees.</td>
                </tr>
                <tr>
                  <td><strong>Egypt Domestic Market Fit</strong></td>
                  <td><strong style={{ color: '#10b981' }}>9.6 / 10</strong></td>
                  <td>Directly resolves domestic pain points: cash vs. installment reconciliation, power outages, and unverified broker scams.</td>
                </tr>
                <tr>
                  <td><strong>GCC Regional Expansion Readiness</strong></td>
                  <td><strong style={{ color: '#f59e0b' }}>8.6 / 10</strong></td>
                  <td>High market demand in KSA &amp; UAE; final execution requires completion of ZATCA Phase 2 XML e-invoicing module (slated Q2 2026).</td>
                </tr>
                <tr>
                  <td><strong>OVERALL EVALUATION SCORE</strong></td>
                  <td><strong style={{ color: '#f59e0b', fontSize: 16 }}>9.3 / 10</strong></td>
                  <td><strong>Tier-1 Strategic Launch &amp; Investment Asset for MENA Automotive Digitization.</strong></td>
                </tr>
              </tbody>
            </table>

            {/* Back Cover / Contact Strip */}
            <div className="card" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.12) 0%, rgba(13,16,23,0.95) 100%)', borderColor: 'rgba(245,158,11,0.3)', padding: 32, textAlign: 'center', marginTop: 24 }}>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#f59e0b', marginBottom: 6 }}>AutoFyon Enterprise Platform</div>
              <p style={{ color: '#94a3b8', fontSize: 13, marginBottom: 20 }}>
                Cairo · Riyadh · Dubai · Doha — Connecting the Future of Automotive Commerce
              </p>
              <div style={{ display: 'inline-flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
                <a
                  href="https://autofyon.com"
                  style={{
                    padding: '10px 24px',
                    borderRadius: 10,
                    background: '#c4a265',
                    color: '#07090c',
                    fontWeight: 900,
                    fontSize: 13,
                    textDecoration: 'none',
                  }}
                >
                  Visit autofyon.com ↗
                </a>
                <a
                  href="mailto:partners@autofyon.com"
                  style={{
                    padding: '10px 24px',
                    borderRadius: 10,
                    border: '1px solid rgba(245,158,11,0.4)',
                    color: '#f59e0b',
                    fontWeight: 700,
                    fontSize: 13,
                    textDecoration: 'none',
                    background: 'rgba(245,158,11,0.08)',
                  }}
                >
                  Contact Partnership Office
                </a>
              </div>
              <p style={{ fontSize: 11, color: '#475569', marginTop: 24 }}>
                © {new Date().getFullYear()} AutoFyon Technologies. All commercial rights reserved. Prepared for strategic partner and sponsor evaluation.
              </p>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
