const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const outDir = path.resolve('docs/diagrams/wireframes');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

function makeBadge(cx, cy, num) {
  return `
    <g>
      <circle cx="${cx}" cy="${cy}" r="15" fill="#0F172A" stroke="#FFFFFF" stroke-width="2.5" filter="drop-shadow(0px 2px 3px rgba(0,0,0,0.25))"/>
      <text x="${cx}" y="${cy}" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="bold" fill="#FFFFFF" text-anchor="middle" dominant-baseline="central">${num}</text>
    </g>`;
}

// ----------------------------------------------------
// 1. DYNAMIC FORM SKELETON WIREFRAME (1200 x 680)
// ----------------------------------------------------
const svgForm = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 680" width="1200" height="680">
  <rect width="1200" height="680" fill="#F8FAFC"/>
  
  <!-- Outer Window Frame -->
  <rect x="150" y="30" width="900" height="620" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" filter="drop-shadow(0 4px 6px -1px rgba(0,0,0,0.05))"/>
  
  <!-- Form Header Area -->
  <g transform="translate(190, 60)">
    <rect x="0" y="0" width="240" height="20" rx="4" fill="#64748B"/>
    <rect x="0" y="30" width="420" height="12" rx="3" fill="#CBD5E1"/>
    <line x1="0" y1="58" x2="820" y2="58" stroke="#E2E8F0" stroke-width="1.5"/>
  </g>
  ${makeBadge(170, 75, 1)}

  <!-- Grid Row 1: Field 1 (Text) & Field 2 (Select) -->
  <g transform="translate(190, 140)">
    <!-- Field 1: Text Input -->
    <rect x="0" y="0" width="100" height="12" rx="3" fill="#64748B"/>
    <rect x="106" y="0" width="8" height="8" rx="2" fill="#EF4444"/> <!-- Required star -->
    <rect x="0" y="20" width="390" height="42" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
    <rect x="16" y="34" width="140" height="14" rx="3" fill="#E2E8F0"/>
    
    <!-- Field 2: Select Dropdown -->
    <rect x="430" y="0" width="120" height="12" rx="3" fill="#64748B"/>
    <rect x="556" y="0" width="8" height="8" rx="2" fill="#EF4444"/>
    <rect x="430" y="20" width="390" height="42" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
    <rect x="446" y="34" width="110" height="14" rx="3" fill="#E2E8F0"/>
    <path d="M 795 38 L 802 46 L 809 38" fill="none" stroke="#94A3B8" stroke-width="2" stroke-linecap="round"/>
  </g>
  ${makeBadge(170, 150, 2)}
  ${makeBadge(600, 180, 3)}

  <!-- Grid Row 2: Field 3 (DatePicker) & Field 4 (Currency) -->
  <g transform="translate(190, 230)">
    <!-- Field 3: DatePicker -->
    <rect x="0" y="0" width="90" height="12" rx="3" fill="#64748B"/>
    <rect x="0" y="20" width="390" height="42" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
    <rect x="16" y="34" width="100" height="14" rx="3" fill="#E2E8F0"/>
    <!-- Calendar icon placeholder -->
    <rect x="360" y="31" width="18" height="18" rx="3" fill="none" stroke="#94A3B8" stroke-width="1.5"/>
    <line x1="360" y1="36" x2="378" y2="36" stroke="#94A3B8" stroke-width="1.5"/>

    <!-- Field 4: Currency Input -->
    <rect x="430" y="0" width="110" height="12" rx="3" fill="#64748B"/>
    <rect x="430" y="20" width="390" height="42" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
    <rect x="446" y="34" width="120" height="14" rx="3" fill="#E2E8F0"/>
    <rect x="780" y="30" width="28" height="20" rx="4" fill="#F1F5F9" stroke="#E2E8F0"/>
    <rect x="785" y="37" width="18" height="7" rx="2" fill="#94A3B8"/>
  </g>

  <!-- Grid Row 3: Field 5 (Validation Error) & Field 6 (Checkbox) -->
  <g transform="translate(190, 320)">
    <!-- Field 5: Phone with Validation Error -->
    <rect x="0" y="0" width="110" height="12" rx="3" fill="#64748B"/>
    <rect x="0" y="20" width="390" height="42" rx="8" fill="#FFF1F2" stroke="#F43F5E" stroke-width="1.5"/>
    <rect x="16" y="34" width="130" height="14" rx="3" fill="#FDA4AF"/>
    <!-- Inline validation message -->
    <rect x="4" y="68" width="180" height="10" rx="2" fill="#E11D48"/>
    
    <!-- Field 6: Switch / Checkbox -->
    <rect x="430" y="28" width="22" height="22" rx="6" fill="#0F172A"/>
    <path d="M 436 39 L 440 43 L 446 35" fill="none" stroke="#FFFFFF" stroke-width="2"/>
    <rect x="464" y="33" width="160" height="12" rx="3" fill="#64748B"/>
  </g>
  ${makeBadge(170, 395, 4)}

  <!-- Grid Row 4: Field 7 (Textarea spanning full width) -->
  <g transform="translate(190, 425)">
    <rect x="0" y="0" width="140" height="12" rx="3" fill="#64748B"/>
    <rect x="0" y="20" width="820" height="70" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
    <rect x="16" y="34" width="260" height="12" rx="3" fill="#E2E8F0"/>
    <rect x="16" y="54" width="180" height="12" rx="3" fill="#E2E8F0"/>
  </g>

  <!-- Form Footer Actions -->
  <g transform="translate(190, 545)">
    <line x1="0" y1="0" x2="820" y2="0" stroke="#E2E8F0" stroke-width="1.5"/>
    <!-- Cancel button -->
    <rect x="580" y="20" width="100" height="40" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
    <rect x="605" y="33" width="50" height="12" rx="3" fill="#64748B"/>
    <!-- Submit button -->
    <rect x="695" y="20" width="125" height="40" rx="8" fill="#0F172A"/>
    <rect x="720" y="33" width="75" height="12" rx="3" fill="#FFFFFF"/>
  </g>
  ${makeBadge(1020, 585, 5)}
</svg>`;

// ----------------------------------------------------
// 2. DYNAMIC TABLE SKELETON WIREFRAME (1200 x 680)
// ----------------------------------------------------
const svgTable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 680" width="1200" height="680">
  <rect width="1200" height="680" fill="#F8FAFC"/>
  
  <!-- Outer Window Container -->
  <rect x="80" y="30" width="1040" height="620" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" filter="drop-shadow(0 4px 6px -1px rgba(0,0,0,0.05))"/>

  <!-- Toolbar: Search Input + Record Counter -->
  <g transform="translate(120, 65)">
    <!-- Search Bar with Icon -->
    <rect x="0" y="0" width="300" height="40" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
    <circle cx="20" cy="20" r="6" fill="none" stroke="#94A3B8" stroke-width="2"/>
    <line x1="25" y1="25" x2="31" y2="31" stroke="#94A3B8" stroke-width="2"/>
    <rect x="42" y="14" width="120" height="12" rx="3" fill="#CBD5E1"/>
    
    <!-- Record Counter -->
    <rect x="810" y="14" width="150" height="14" rx="3" fill="#64748B"/>
  </g>
  ${makeBadge(100, 85, 1)}
  ${makeBadge(1100, 85, 2)}

  <!-- Table Container -->
  <g transform="translate(120, 130)">
    <rect x="0" y="0" width="960" height="440" rx="10" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
    
    <!-- Table Header Row -->
    <rect x="0" y="0" width="960" height="48" rx="10" fill="#F1F5F9"/>
    <!-- Checkbox header -->
    <rect x="20" y="16" width="16" height="16" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
    <!-- Col 1: Header + Sort -->
    <rect x="65" y="18" width="110" height="12" rx="3" fill="#475569"/>
    <path d="M 185 16 L 190 20 L 195 16 M 185 28 L 190 24 L 195 28" fill="none" stroke="#94A3B8" stroke-width="1.5"/>
    <!-- Col 2: Header + Sort -->
    <rect x="230" y="18" width="140" height="12" rx="3" fill="#475569"/>
    <path d="M 380 16 L 385 20 L 390 16 M 380 28 L 385 24 L 390 28" fill="none" stroke="#94A3B8" stroke-width="1.5"/>
    <!-- Col 3: Header + Sort -->
    <rect x="430" y="18" width="100" height="12" rx="3" fill="#475569"/>
    <path d="M 540 16 L 545 20 L 550 16 M 540 28 L 545 24 L 550 28" fill="none" stroke="#94A3B8" stroke-width="1.5"/>
    <!-- Col 4: Status -->
    <rect x="610" y="18" width="80" height="12" rx="3" fill="#475569"/>
    <!-- Col 5: Actions Header -->
    <rect x="850" y="18" width="60" height="12" rx="3" fill="#475569"/>

    <!-- Data Rows (5 rows) -->
    ${[1, 2, 3, 4, 5, 6].map((i) => {
      const y = 48 + (i - 1) * 64;
      const badgeFills = ['#E0F2FE', '#DCFCE7', '#FEF3C7', '#F3E8FF', '#DCFCE7', '#E0F2FE'];
      const badgeStrokes = ['#BAE6FD', '#BBF7D0', '#FDE68A', '#E9D5FF', '#BBF7D0', '#BAE6FD'];
      return `
        <g transform="translate(0, ${y})">
          <line x1="0" y1="0" x2="960" y2="0" stroke="#F1F5F9" stroke-width="1.5"/>
          <rect x="20" y="24" width="16" height="16" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
          <rect x="65" y="24" width="130" height="14" rx="3" fill="#64748B"/>
          <rect x="230" y="24" width="160" height="14" rx="3" fill="#94A3B8"/>
          <rect x="430" y="24" width="90" height="14" rx="3" fill="#94A3B8"/>
          <!-- Status pill badge -->
          <rect x="610" y="20" width="85" height="24" rx="12" fill="${badgeFills[i-1]}" stroke="${badgeStrokes[i-1]}"/>
          <rect x="625" y="27" width="55" height="10" rx="2" fill="#475569"/>
          <!-- Action Buttons (Edit & Delete) -->
          <rect x="840" y="18" width="28" height="28" rx="6" fill="#F8FAFC" stroke="#E2E8F0"/>
          <rect x="848" y="26" width="12" height="12" rx="2" fill="#64748B"/>
          <rect x="880" y="18" width="28" height="28" rx="6" fill="#FFF1F2" stroke="#FECDD3"/>
          <rect x="888" y="26" width="12" height="12" rx="2" fill="#E11D48"/>
        </g>`;
    }).join('')}
  </g>
  ${makeBadge(100, 155, 3)}
  ${makeBadge(100, 260, 4)}
  ${makeBadge(1070, 260, 5)}

  <!-- Pagination Controls Footer -->
  <g transform="translate(120, 595)">
    <rect x="0" y="6" width="130" height="14" rx="3" fill="#64748B"/>
    <g transform="translate(790, 0)">
      <rect x="0" y="0" width="75" height="32" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <rect x="18" y="11" width="40" height="10" rx="2" fill="#64748B"/>
      <rect x="85" y="0" width="85" height="32" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <rect x="105" y="11" width="45" height="10" rx="2" fill="#64748B"/>
    </g>
  </g>
  ${makeBadge(1085, 610, 6)}
</svg>`;

// ----------------------------------------------------
// 3. DYNAMIC KANBAN SKELETON WIREFRAME (1200 x 680)
// ----------------------------------------------------
const svgKanban = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 680" width="1200" height="680">
  <rect width="1200" height="680" fill="#F8FAFC"/>

  <!-- Outer Window Frame -->
  <rect x="60" y="30" width="1080" height="620" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" filter="drop-shadow(0 4px 6px -1px rgba(0,0,0,0.05))"/>

  <!-- Kanban Header -->
  <g transform="translate(95, 60)">
    <rect x="0" y="0" width="140" height="18" rx="4" fill="#0F172A"/>
    <rect x="0" y="26" width="280" height="11" rx="3" fill="#64748B"/>
    <rect x="910" y="10" width="80" height="12" rx="3" fill="#94A3B8"/>
  </g>
  ${makeBadge(75, 75, 1)}

  <!-- 3 Kanban Columns / Lanes Grid -->
  <g transform="translate(95, 125)">
    ${[
      { x: 0, title: 110, count: 4, cards: 3 },
      { x: 340, title: 130, count: 2, cards: 2 },
      { x: 680, title: 95, count: 5, cards: 3 }
    ].map((col, idx) => `
      <g transform="translate(${col.x}, 0)">
        <!-- Lane Container -->
        <rect x="0" y="0" width="320" height="485" rx="12" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>
        
        <!-- Lane Header -->
        <g transform="translate(16, 16)">
          <rect x="0" y="2" width="${col.title}" height="14" rx="3" fill="#0F172A"/>
          <rect x="250" y="0" width="34" height="20" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
          <rect x="262" y="5" width="10" height="10" rx="2" fill="#64748B"/>
        </g>
        
        <!-- Cards List -->
        <g transform="translate(14, 52)">
          ${Array.from({ length: col.cards }).map((_, cIdx) => `
            <g transform="translate(0, ${cIdx * 135})">
              <rect x="0" y="0" width="292" height="120" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" filter="drop-shadow(0 1px 2px rgba(0,0,0,0.05))"/>
              <!-- Drag Handle Bar -->
              <rect x="14" y="14" width="26" height="4" rx="2" fill="#CBD5E1"/>
              <!-- Card Title -->
              <rect x="14" y="28" width="180" height="15" rx="3" fill="#0F172A"/>
              <!-- Metadata Field 1 -->
              <rect x="14" y="56" width="60" height="10" rx="2" fill="#94A3B8"/>
              <rect x="180" y="56" width="95" height="10" rx="2" fill="#475569"/>
              <!-- Metadata Field 2 -->
              <rect x="14" y="74" width="75" height="10" rx="2" fill="#94A3B8"/>
              <rect x="195" y="74" width="80" height="10" rx="2" fill="#475569"/>
              <!-- Metadata Field 3 -->
              <rect x="14" y="92" width="50" height="10" rx="2" fill="#94A3B8"/>
              <rect x="210" y="92" width="65" height="10" rx="2" fill="#475569"/>
            </g>
          `).join('')}
        </g>
      </g>
    `).join('')}
  </g>
  ${makeBadge(75, 145, 2)}
  ${makeBadge(425, 145, 3)}
  ${makeBadge(375, 250, 4)}
  ${makeBadge(1055, 300, 5)}
</svg>`;

// ----------------------------------------------------
// 4. DYNAMIC DASHBOARD SKELETON WIREFRAME (1200 x 680)
// ----------------------------------------------------
const svgDashboard = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 680" width="1200" height="680">
  <rect width="1200" height="680" fill="#F8FAFC"/>

  <!-- Outer Window Frame -->
  <rect x="60" y="30" width="1080" height="620" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" filter="drop-shadow(0 4px 6px -1px rgba(0,0,0,0.05))"/>

  <!-- Top KPI Metric Cards Grid (4 Cards) -->
  <g transform="translate(95, 60)">
    ${[
      { label: 90, val: 70 },
      { label: 110, val: 95 },
      { label: 100, val: 80 },
      { label: 120, val: 85 }
    ].map((card, i) => `
      <g transform="translate(${i * 260}, 0)">
        <rect x="0" y="0" width="245" height="96" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" filter="drop-shadow(0 1px 3px rgba(0,0,0,0.05))"/>
        <rect x="18" y="18" width="${card.label}" height="11" rx="3" fill="#64748B"/>
        <!-- Icon placeholder -->
        <rect x="205" y="14" width="22" height="22" rx="6" fill="#F1F5F9" stroke="#E2E8F0"/>
        <!-- Big Metric Number -->
        <rect x="18" y="44" width="${card.val}" height="28" rx="5" fill="#0F172A"/>
      </g>
    `).join('')}
  </g>
  ${makeBadge(75, 110, 1)}

  <!-- Bottom Row: 2 Big Analytics Charts -->
  <g transform="translate(95, 185)">
    <!-- Left Chart: Bar Chart Card -->
    <g transform="translate(0, 0)">
      <rect x="0" y="0" width="490" height="425" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <!-- Header -->
      <g transform="translate(20, 20)">
        <rect x="0" y="0" width="20" height="20" rx="4" fill="#E2E8F0"/>
        <rect x="30" y="4" width="160" height="14" rx="3" fill="#0F172A"/>
        <rect x="30" y="24" width="220" height="10" rx="2" fill="#94A3B8"/>
      </g>
      <!-- Chart Canvas Grid -->
      <g transform="translate(50, 90)">
        <!-- Grid horizontal dashed lines -->
        <line x1="0" y1="40" x2="410" y2="40" stroke="#E2E8F0" stroke-dasharray="4 4" stroke-width="1"/>
        <line x1="0" y1="100" x2="410" y2="100" stroke="#E2E8F0" stroke-dasharray="4 4" stroke-width="1"/>
        <line x1="0" y1="160" x2="410" y2="160" stroke="#E2E8F0" stroke-dasharray="4 4" stroke-width="1"/>
        <line x1="0" y1="220" x2="410" y2="220" stroke="#E2E8F0" stroke-dasharray="4 4" stroke-width="1"/>
        <!-- Y-Axis & X-Axis -->
        <line x1="0" y1="0" x2="0" y2="250" stroke="#CBD5E1" stroke-width="1.5"/>
        <line x1="0" y1="250" x2="410" y2="250" stroke="#CBD5E1" stroke-width="1.5"/>
        <!-- 6 Bar Skeletons -->
        ${[
          { x: 30, h: 140 },
          { x: 95, h: 190 },
          { x: 160, h: 90 },
          { x: 225, h: 220 },
          { x: 290, h: 160 },
          { x: 355, h: 110 }
        ].map(b => `
          <rect x="${b.x}" y="${250 - b.h}" width="34" height="${b.h}" rx="4" fill="#475569"/>
          <rect x="${b.x + 4}" y="260" width="26" height="8" rx="2" fill="#94A3B8"/>
        `).join('')}
      </g>
    </g>

    <!-- Right Chart: Donut/Pie Chart Card -->
    <g transform="translate(520, 0)">
      <rect x="0" y="0" width="490" height="425" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <!-- Header -->
      <g transform="translate(20, 20)">
        <rect x="0" y="0" width="20" height="20" rx="4" fill="#E2E8F0"/>
        <rect x="30" y="4" width="140" height="14" rx="3" fill="#0F172A"/>
        <rect x="30" y="24" width="190" height="10" rx="2" fill="#94A3B8"/>
      </g>
      <!-- Donut Pie Chart Skeleton -->
      <g transform="translate(245, 210)">
        <!-- Donut slices simulated by thick stroke segments -->
        <circle cx="0" cy="0" r="95" fill="none" stroke="#334155" stroke-width="50" stroke-dasharray="190 600" stroke-dashoffset="0"/>
        <circle cx="0" cy="0" r="95" fill="none" stroke="#64748B" stroke-width="50" stroke-dasharray="160 600" stroke-dashoffset="-195"/>
        <circle cx="0" cy="0" r="95" fill="none" stroke="#94A3B8" stroke-width="50" stroke-dasharray="140 600" stroke-dashoffset="-360"/>
        <circle cx="0" cy="0" r="95" fill="none" stroke="#CBD5E1" stroke-width="50" stroke-dasharray="100 600" stroke-dashoffset="-505"/>
      </g>
      <!-- Legend Indicators Footer -->
      <g transform="translate(60, 360)">
        ${[
          { color: '#334155', x: 0 },
          { color: '#64748B', x: 100 },
          { color: '#94A3B8', x: 200 },
          { color: '#CBD5E1', x: 300 }
        ].map(leg => `
          <g transform="translate(${leg.x}, 0)">
            <rect x="0" y="2" width="12" height="12" rx="3" fill="${leg.color}"/>
            <rect x="18" y="3" width="55" height="10" rx="2" fill="#64748B"/>
          </g>
        `).join('')}
      </g>
    </g>
  </g>
  ${makeBadge(75, 300, 2)}
  ${makeBadge(595, 300, 3)}
  ${makeBadge(650, 565, 4)}
</svg>`;

// ----------------------------------------------------
// 5. SHARE MODAL & PUBLIC FORM WIREFRAME (1200 x 680)
// ----------------------------------------------------
const svgShare = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 680" width="1200" height="680">
  <rect width="1200" height="680" fill="#F1F5F9"/>

  <!-- Dimmed Background Overlay to represent modal context -->
  <rect x="0" y="0" width="1200" height="680" fill="#0F172A" opacity="0.25"/>

  <!-- Modal Dialog Container -->
  <rect x="330" y="40" width="540" height="600" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" filter="drop-shadow(0 20px 25px -5px rgba(0,0,0,0.15))"/>

  <!-- Dialog Header -->
  <g transform="translate(370, 75)">
    <rect x="0" y="0" width="220" height="18" rx="4" fill="#0F172A"/>
    <rect x="0" y="28" width="340" height="12" rx="3" fill="#64748B"/>
    <!-- Close Button (X) -->
    <rect x="435" y="0" width="24" height="24" rx="6" fill="#F8FAFC" stroke="#E2E8F0"/>
    <line x1="442" y1="7" x2="452" y2="17" stroke="#64748B" stroke-width="1.5"/>
    <line x1="452" y1="7" x2="442" y2="17" stroke="#64748B" stroke-width="1.5"/>
  </g>
  ${makeBadge(310, 85, 1)}

  <!-- Tab Switcher (Link & QR vs Embed) -->
  <g transform="translate(370, 145)">
    <rect x="0" y="0" width="460" height="42" rx="8" fill="#F1F5F9" stroke="#E2E8F0"/>
    <!-- Active Tab: Link & QR -->
    <rect x="4" y="4" width="224" height="34" rx="6" fill="#FFFFFF" filter="drop-shadow(0 1px 2px rgba(0,0,0,0.06))"/>
    <rect x="80" y="15" width="70" height="12" rx="3" fill="#0F172A"/>
    <!-- Inactive Tab: Embed -->
    <rect x="310" y="15" width="80" height="12" rx="3" fill="#94A3B8"/>
  </g>
  ${makeBadge(310, 165, 2)}

  <!-- Section 1: Public URL Copy Box -->
  <g transform="translate(370, 215)">
    <rect x="0" y="0" width="80" height="11" rx="2" fill="#64748B"/>
    <rect x="0" y="18" width="390" height="42" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
    <!-- URL String Skeleton -->
    <rect x="16" y="32" width="250" height="14" rx="3" fill="#64748B"/>
    <!-- Copy Action Button -->
    <rect x="405" y="18" width="55" height="42" rx="8" fill="#0F172A"/>
    <rect x="422" y="31" width="20" height="16" rx="3" fill="#FFFFFF"/>
  </g>
  ${makeBadge(310, 245, 3)}

  <!-- Section 2: QR Code Block -->
  <g transform="translate(370, 305)">
    <rect x="0" y="0" width="460" height="230" rx="12" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>
    
    <!-- QR Code Graphic Frame (140x140) -->
    <g transform="translate(160, 20)">
      <rect x="0" y="0" width="140" height="140" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <!-- QR Corner Eye 1 -->
      <rect x="12" y="12" width="32" height="32" fill="#0F172A"/>
      <rect x="16" y="16" width="24" height="24" fill="#FFFFFF"/>
      <rect x="20" y="20" width="16" height="16" fill="#0F172A"/>
      <!-- QR Corner Eye 2 -->
      <rect x="96" y="12" width="32" height="32" fill="#0F172A"/>
      <rect x="100" y="16" width="24" height="24" fill="#FFFFFF"/>
      <rect x="104" y="20" width="16" height="16" fill="#0F172A"/>
      <!-- QR Corner Eye 3 -->
      <rect x="12" y="96" width="32" height="32" fill="#0F172A"/>
      <rect x="16" y="100" width="24" height="24" fill="#FFFFFF"/>
      <rect x="20" y="104" width="16" height="16" fill="#0F172A"/>
      <!-- QR Inner Matrix Pixels Skeleton -->
      ${[
        [52, 16], [68, 20], [80, 16], [56, 32], [72, 36],
        [16, 56], [28, 64], [40, 52], [60, 60], [80, 64], [100, 56], [116, 68],
        [20, 80], [36, 84], [52, 76], [72, 84], [92, 80], [108, 88],
        [56, 100], [72, 108], [88, 96], [60, 120], [80, 116], [104, 124]
      ].map(([px, py]) => `<rect x="${px}" y="${py}" width="8" height="8" rx="1.5" fill="#475569"/>`).join('')}
    </g>

    <!-- Download QR Link -->
    <rect x="180" y="180" width="100" height="12" rx="3" fill="#64748B"/>
  </g>
  ${makeBadge(310, 380, 4)}

  <!-- Modal Action Footer: Open Link External Button -->
  <g transform="translate(370, 560)">
    <rect x="0" y="0" width="460" height="44" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
    <rect x="155" y="16" width="130" height="12" rx="3" fill="#0F172A"/>
    <!-- External link icon -->
    <rect x="295" y="14" width="16" height="16" rx="3" fill="none" stroke="#64748B" stroke-width="1.5"/>
  </g>
  ${makeBadge(890, 580, 5)}
</svg>`;

// Save all 5 SVGs
const files = [
  { name: 'wireframe_dynamic_form', svg: svgForm },
  { name: 'wireframe_dynamic_table', svg: svgTable },
  { name: 'wireframe_dynamic_kanban', svg: svgKanban },
  { name: 'wireframe_dynamic_dashboard', svg: svgDashboard },
  { name: 'wireframe_share_modal', svg: svgShare }
];

console.log('Writing 5 SVG wireframe files...');
files.forEach(f => {
  const p = path.join(outDir, `${f.name}.svg`);
  fs.writeFileSync(p, f.svg, 'utf-8');
  console.log(`Saved ${p}`);
});

// Render all 5 SVGs to PNG using Edge
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
console.log('Rendering 5 PNGs via Edge headless...');

files.forEach(f => {
  const svgPath = path.join(outDir, `${f.name}.svg`);
  const pngPath = path.join(outDir, `${f.name}.png`);
  const htmlPath = path.join(outDir, `${f.name}.html`);

  const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { background:#F8FAFC; overflow:hidden; }
    img { width:1200px; height:680px; display:block; }
  </style>
</head>
<body>
  <img src="${f.name}.svg" />
</body>
</html>`;
  fs.writeFileSync(htmlPath, htmlContent, 'utf-8');

  const cwd = process.cwd().replace(/\\/g, '/');
  const targetHtml = `file:///${outDir.replace(/\\/g, '/')}/${f.name}.html`;
  const targetPng = `${outDir.replace(/\\/g, '/')}/${f.name}.png`;

  const cmd = `"${edgePath}" --headless --disable-gpu --screenshot="${targetPng}" --window-size=1200,680 "${targetHtml}"`;
  execSync(cmd, { stdio: 'ignore' });
  console.log(`Rendered PNG: ${pngPath}, size: ${fs.statSync(pngPath).size} bytes`);
  
  if (fs.existsSync(htmlPath)) fs.unlinkSync(htmlPath);
});

console.log('All 5 Wireframes successfully generated as SVG and PNG!');

