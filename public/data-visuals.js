// ARCHITECTURA — Bespoke Editorial Architectural Visuals, Technical Diagrams & Interactive World Map

window.ARCHITECTURA_VISUALS = (() => {
  // Architectural editorial SVG compositions for cards without raster photographs
  function posterSvg(key, label = "") {
    const palettes = {
      modern: ["#ECEAE4", "#111315", "#B66D50", "#A7A7A2"],
      contemporary: ["#1D2024", "#F5F4F0", "#D8C6A5", "#555C49"],
      brutalist: ["#2B2E31", "#E7E4DD", "#A7A7A2", "#B66D50"],
      minimalist: ["#F5F4F0", "#111315", "#D8C6A5", "#A7A7A2"],
      gothic: ["#191A1C", "#D8C6A5", "#B66D50", "#A7A7A2"],
      renaissance: ["#F2EBE0", "#111315", "#B66D50", "#D8C6A5"],
      classical: ["#E9E2D4", "#1F2224", "#555C49", "#B66D50"],
      sustainable: ["#1F261F", "#F5F4F0", "#D8C6A5", "#8FA07E"],
      parametric: ["#111315", "#F5F4F0", "#D8C6A5", "#B66D50"],
      vernacular: ["#EDE1D1", "#2A2420", "#B66D50", "#555C49"],
      futuristic: ["#111315", "#F5F4F0", "#B66D50", "#D8C6A5"],
      organic: ["#232822", "#F5F4F0", "#D8C6A5", "#B66D50"],
    };
    const [bg, fg, ac, sec] = palettes[key] || palettes.modern;

    const shapes = {
      modern: `
        <rect x="34" y="62" width="210" height="72" fill="${fg}" opacity="0.92"/>
        <rect x="64" y="42" width="160" height="22" fill="${ac}"/>
        <line x1="56" y1="134" x2="56" y2="178" stroke="${fg}" stroke-width="5"/>
        <line x1="110" y1="134" x2="110" y2="178" stroke="${fg}" stroke-width="5"/>
        <line x1="164" y1="134" x2="164" y2="178" stroke="${fg}" stroke-width="5"/>
        <line x1="218" y1="134" x2="218" y2="178" stroke="${fg}" stroke-width="5"/>
        <rect x="52" y="80" width="174" height="18" fill="${bg}" opacity="0.9"/>
        <circle cx="290" cy="60" r="24" fill="${sec}" opacity="0.35"/>`,
      contemporary: `
        <path d="M20 176 L110 56 L228 84 L320 42 L320 176 Z" fill="${ac}" opacity="0.22"/>
        <path d="M40 176 L124 72 L248 98 L302 176 Z" fill="none" stroke="${fg}" stroke-width="2.2"/>
        <path d="M90 176 L160 44 L280 120" fill="none" stroke="${ac}" stroke-width="3"/>
        <line x1="24" y1="176" x2="316" y2="176" stroke="${fg}" stroke-width="1.5"/>`,
      brutalist: `
        <rect x="44" y="34" width="90" height="142" fill="${fg}" opacity="0.14"/>
        <rect x="92" y="54" width="118" height="72" fill="${fg}" opacity="0.28"/>
        <rect x="176" y="76" width="94" height="100" fill="${ac}" opacity="0.65"/>
        <line x1="44" y1="100" x2="270" y2="100" stroke="${fg}" stroke-width="1" opacity="0.4"/>
        <rect x="108" y="72" width="44" height="22" fill="${bg}"/>`,
      minimalist: `
        <rect x="52" y="42" width="236" height="122" fill="none" stroke="${fg}" stroke-width="2"/>
        <path d="M126 42 L212 164 L288 164 L288 42 Z" fill="${ac}" opacity="0.38"/>
        <line x1="126" y1="42" x2="126" y2="164" stroke="${fg}" stroke-width="1.2" opacity="0.5"/>`,
      gothic: `
        <path d="M68 176 L68 106 Q68 48 122 26 Q176 48 176 106 L176 176" fill="none" stroke="${ac}" stroke-width="2.5"/>
        <path d="M138 176 L138 96 Q138 42 192 22 Q246 42 246 96 L246 176" fill="none" stroke="${fg}" stroke-width="1.8" opacity="0.7"/>
        <circle cx="122" cy="82" r="22" fill="none" stroke="${ac}" stroke-width="1.8"/>
        <path d="M100 82 H144 M122 60 V104 M106 66 L138 98 M138 66 L106 98" stroke="${fg}" stroke-width="1" opacity="0.6"/>`,
      renaissance: `
        <path d="M84 110 A86 78 0 0 1 256 110 Z" fill="${ac}" opacity="0.28" stroke="${fg}" stroke-width="2"/>
        <line x1="170" y1="32" x2="170" y2="16" stroke="${fg}" stroke-width="2"/>
        <rect x="72" y="110" width="196" height="66" fill="none" stroke="${fg}" stroke-width="2"/>
        <path d="M106 176 V136 A18 18 0 0 1 142 136 V176 M152 176 V136 A18 18 0 0 1 188 136 V176 M198 176 V136 A18 18 0 0 1 234 136 V176" fill="none" stroke="${fg}" stroke-width="1.6"/>`,
      classical: `
        <polygon points="48,76 170,28 292,76" fill="${ac}" opacity="0.25" stroke="${fg}" stroke-width="2"/>
        <rect x="56" y="76" width="228" height="14" fill="${fg}"/>
        <rect x="72" y="90" width="16" height="74" fill="${fg}" opacity="0.85"/>
        <rect x="118" y="90" width="16" height="74" fill="${fg}" opacity="0.85"/>
        <rect x="162" y="90" width="16" height="74" fill="${fg}" opacity="0.85"/>
        <rect x="206" y="90" width="16" height="74" fill="${fg}" opacity="0.85"/>
        <rect x="252" y="90" width="16" height="74" fill="${fg}" opacity="0.85"/>
        <rect x="46" y="164" width="248" height="12" fill="${fg}"/>`,
      sustainable: `
        <path d="M40 160 Q100 100 170 112 T300 58" fill="none" stroke="${sec}" stroke-width="3"/>
        <rect x="74" y="96" width="66" height="80" fill="${ac}" opacity="0.35" stroke="${fg}" stroke-width="1.5"/>
        <rect x="148" y="66" width="76" height="110" fill="${sec}" opacity="0.3" stroke="${fg}" stroke-width="1.5"/>
        <rect x="232" y="108" width="52" height="68" fill="${ac}" opacity="0.55"/>`,
      parametric: `
        <path d="M18 158 C88 46, 168 188, 250 68 C286 24, 314 78, 330 56" fill="none" stroke="${ac}" stroke-width="2.6"/>
        <path d="M18 172 C88 64, 168 202, 250 86 C286 42, 314 96, 330 74" fill="none" stroke="${fg}" stroke-width="1.3" opacity="0.65"/>
        <path d="M18 144 C88 30, 168 170, 250 52 C286 10, 314 60, 330 40" fill="none" stroke="${sec}" stroke-width="1.3" opacity="0.6"/>`,
      vernacular: `
        <rect x="42" y="76" width="110" height="100" fill="${ac}" opacity="0.65"/>
        <rect x="130" y="50" width="90" height="126" fill="${fg}" opacity="0.16" stroke="${fg}" stroke-width="1.5"/>
        <rect x="220" y="92" width="76" height="84" fill="${sec}" opacity="0.45"/>
        <path d="M158 176 V130 A16 16 0 0 1 190 130 V176" fill="${bg}"/>`,
      futuristic: `
        <ellipse cx="170" cy="112" rx="108" ry="58" fill="none" stroke="${ac}" stroke-width="2.2"/>
        <ellipse cx="170" cy="112" rx="68" ry="58" fill="none" stroke="${fg}" stroke-width="1.4" opacity="0.6"/>
        <line x1="62" y1="112" x2="278" y2="112" stroke="${fg}" stroke-width="1" opacity="0.4"/>
        <polygon points="170,32 238,162 102,162" fill="none" stroke="${sec}" stroke-width="1.5" opacity="0.8"/>`,
      organic: `
        <rect x="34" y="90" width="186" height="18" fill="${fg}"/>
        <rect x="92" y="64" width="166" height="16" fill="${ac}"/>
        <rect x="116" y="42" width="46" height="126" fill="${sec}" opacity="0.72"/>
        <path d="M22 146 Q110 128 190 150 T322 138" fill="none" stroke="${fg}" stroke-width="1.8" opacity="0.55"/>`,
    };

    return `
      <svg viewBox="0 0 340 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label || key} architectural composition">
        <rect width="340" height="200" fill="${bg}"/>
        <g opacity="0.14" stroke="${fg}" stroke-width="0.6">
          <line x1="0" y1="40" x2="340" y2="40"/><line x1="0" y1="80" x2="340" y2="80"/>
          <line x1="0" y1="120" x2="340" y2="120"/><line x1="0" y1="160" x2="340" y2="160"/>
          <line x1="68" y1="0" x2="68" y2="200"/><line x1="136" y1="0" x2="136" y2="200"/>
          <line x1="204" y1="0" x2="204" y2="200"/><line x1="272" y1="0" x2="272" y2="200"/>
        </g>
        ${shapes[key] || shapes.modern}
        <text x="16" y="24" font-family="DM Sans, sans-serif" font-size="9" letter-spacing="2" fill="${fg}" opacity="0.62">${String(key).toUpperCase()}</text>
      </svg>`;
  }

  // Returns a cohesive, unique editorial architectural SVG poster for every card
  // (keeping our real photos exclusively in their dedicated Hero, Materials Lab, and Pavilion slots with zero duplicates)
  function cardMedia(visualKey, altText = "") {
    return posterSvg(visualKey, altText);
  }

  const DIAGRAMS = [
    {
      id: "section",
      title: "Building Section Diagram",
      tag: "Drawing",
      caption: "A vertical cut exposing ceiling shifts, double-height volumes, clerestory daylighting, slab thickness, and ground anchoring.",
      svg: `
        <svg viewBox="0 0 420 230" xmlns="http://www.w3.org/2000/svg">
          <rect width="420" height="230" fill="#F5F4F0"/>
          <line x1="18" y1="186" x2="402" y2="186" stroke="#111315" stroke-width="2.5"/>
          <path d="M18 186 L402 186 L402 212 L18 212 Z" fill="#D8C6A5" opacity="0.45"/>
          <rect x="64" y="96" width="128" height="90" fill="none" stroke="#111315" stroke-width="3.5"/>
          <rect x="192" y="48" width="164" height="138" fill="none" stroke="#111315" stroke-width="3.5"/>
          <line x1="64" y1="142" x2="192" y2="142" stroke="#111315" stroke-width="2"/>
          <rect x="192" y="54" width="60" height="16" fill="#B66D50" opacity="0.45"/>
          <line x1="146" y1="24" x2="296" y2="124" stroke="#B66D50" stroke-width="1.6" stroke-dasharray="5 4"/>
          <line x1="40" y1="48" x2="40" y2="186" stroke="#555C49" stroke-width="1"/>
          <text x="12" y="122" font-size="9" fill="#555C49" transform="rotate(-90 22 122)">HEIGHT +7.2m</text>
          <text x="90" y="170" font-size="10" fill="#111315" font-weight="600">GALLERY</text>
          <text x="234" y="170" font-size="10" fill="#111315" font-weight="600">DOUBLE-HEIGHT ATRIUM</text>
          <text x="200" y="40" font-size="9" fill="#B66D50">CLERESTORY LIGHT</text>
          <circle cx="255" cy="176" r="4" fill="#111315"/><line x1="255" y1="180" x2="255" y2="186" stroke="#111315" stroke-width="2"/>
        </svg>`,
    },
    {
      id: "plan",
      title: "Floor Plan & Circulation",
      tag: "Drawing",
      caption: "Horizontal slice at +1.2 m mapping wall cuts, primary entry sequence, door swings, and spatial zoning.",
      svg: `
        <svg viewBox="0 0 420 230" xmlns="http://www.w3.org/2000/svg">
          <rect width="420" height="230" fill="#F5F4F0"/>
          <rect x="46" y="34" width="328" height="162" fill="none" stroke="#111315" stroke-width="5"/>
          <line x1="172" y1="34" x2="172" y2="132" stroke="#111315" stroke-width="4"/>
          <line x1="268" y1="98" x2="268" y2="196" stroke="#111315" stroke-width="4"/>
          <path d="M172 132 A30 30 0 0 1 202 162" fill="none" stroke="#555C49" stroke-width="1.3"/>
          <line x1="172" y1="132" x2="172" y2="162" stroke="#111315" stroke-width="1.5"/>
          <rect x="92" y="190" width="44" height="10" fill="#F5F4F0"/>
          <path d="M114 214 L114 148 L220 148 L220 68 L322 68" fill="none" stroke="#B66D50" stroke-width="2" stroke-dasharray="6 4"/>
          <polygon points="322,68 313,63 313,73" fill="#B66D50"/>
          <text x="68" y="88" font-size="10" fill="#111315" font-weight="600">STUDIO</text>
          <text x="196" y="114" font-size="10" fill="#111315" font-weight="600">COURTYARD</text>
          <text x="292" y="152" font-size="10" fill="#111315" font-weight="600">LIBRARY</text>
          <text x="128" y="218" font-size="9" fill="#B66D50">ENTRY AXIS</text>
        </svg>`,
    },
    {
      id: "structural",
      title: "Structural Load Path",
      tag: "Engineering",
      caption: "Visualizing how roof gravity and lateral wind loads travel cleanly through trusses, beams, columns, and foundations.",
      svg: `
        <svg viewBox="0 0 420 230" xmlns="http://www.w3.org/2000/svg">
          <rect width="420" height="230" fill="#111315"/>
          <polygon points="62,78 210,32 358,78" fill="none" stroke="#D8C6A5" stroke-width="2.5"/>
          <line x1="112" y1="62" x2="112" y2="78" stroke="#D8C6A5" stroke-width="1.5"/>
          <line x1="210" y1="32" x2="210" y2="78" stroke="#D8C6A5" stroke-width="1.5"/>
          <line x1="308" y1="62" x2="308" y2="78" stroke="#D8C6A5" stroke-width="1.5"/>
          <line x1="62" y1="78" x2="358" y2="78" stroke="#F5F4F0" stroke-width="4"/>
          <rect x="70" y="78" width="12" height="104" fill="#F5F4F0"/>
          <rect x="338" y="78" width="12" height="104" fill="#F5F4F0"/>
          <path d="M52 182 H100 V198 H52 Z M320 182 H368 V198 H320 Z" fill="#B66D50"/>
          <path d="M76 94 V168 M344 94 V168" stroke="#B66D50" stroke-width="2" stroke-dasharray="4 4"/>
          <text x="150" y="132" font-size="10" fill="#A7A7A2">CLEAR LONG-SPAN TRUSS</text>
          <text x="166" y="214" font-size="9" fill="#D8C6A5">LOAD TRANSFER TO FOOTINGS</text>
        </svg>`,
    },
    {
      id: "geometry",
      title: "Golden Ratio & Geometry",
      tag: "Proportion",
      caption: "Harmonic subdivisions (1 : 1.618) guide facade rhythm, portal sizing, and calm visual equilibrium.",
      svg: `
        <svg viewBox="0 0 420 230" xmlns="http://www.w3.org/2000/svg">
          <rect width="420" height="230" fill="#F5F4F0"/>
          <rect x="52" y="26" width="316" height="178" fill="none" stroke="#111315" stroke-width="2.2"/>
          <line x1="248" y1="26" x2="248" y2="204" stroke="#111315" stroke-width="1.6"/>
          <line x1="248" y1="136" x2="368" y2="136" stroke="#111315" stroke-width="1.6"/>
          <line x1="306" y1="136" x2="306" y2="204" stroke="#111315" stroke-width="1.6"/>
          <path d="M52 204 A196 196 0 0 1 248 26 A120 120 0 0 1 368 136 A62 62 0 0 1 306 204" fill="none" stroke="#B66D50" stroke-width="2.4"/>
          <text x="122" y="120" font-size="16" font-family="Playfair Display, serif" fill="#111315">φ = 1.618</text>
          <text x="272" y="88" font-size="10" fill="#555C49">1 : 1</text>
        </svg>`,
    },
    {
      id: "light",
      title: "Natural Daylighting",
      tag: "Climate",
      caption: "Diffused north skylights prevent harsh glare while deep southern eaves block high summer rays and welcome low winter sun.",
      svg: `
        <svg viewBox="0 0 420 230" xmlns="http://www.w3.org/2000/svg">
          <rect width="420" height="230" fill="#F5F4F0"/>
          <circle cx="84" cy="44" r="18" fill="#D8C6A5"/>
          <circle cx="52" cy="108" r="14" fill="#B66D50"/>
          <rect x="148" y="82" width="214" height="106" fill="none" stroke="#111315" stroke-width="3"/>
          <line x1="112" y1="82" x2="176" y2="82" stroke="#111315" stroke-width="5"/>
          <line x1="94" y1="54" x2="144" y2="82" stroke="#D8C6A5" stroke-width="2.2" stroke-dasharray="5 3"/>
          <line x1="66" y1="110" x2="294" y2="176" stroke="#B66D50" stroke-width="2.2" stroke-dasharray="5 3"/>
          <text x="18" y="34" font-size="9" fill="#555C49">SUMMER SUN (BLOCKED)</text>
          <text x="16" y="142" font-size="9" fill="#B66D50">WINTER SUN (WARMS SLAB)</text>
          <text x="200" y="138" font-size="10" fill="#111315" font-weight="600">DEEP OVERHANG</text>
        </svg>`,
    },
    {
      id: "ventilation",
      title: "Cross-Ventilation Flow",
      tag: "Climate",
      caption: "Staggered windward and leeward openings accelerate fresh airflow through occupied rooms without mechanical fans.",
      svg: `
        <svg viewBox="0 0 420 230" xmlns="http://www.w3.org/2000/svg">
          <rect width="420" height="230" fill="#111315"/>
          <rect x="88" y="72" width="244" height="104" fill="none" stroke="#F5F4F0" stroke-width="3"/>
          <rect x="84" y="114" width="8" height="32" fill="#111315"/>
          <rect x="328" y="90" width="8" height="44" fill="#111315"/>
          <path d="M24 128 C96 128, 128 110, 198 112 C264 114, 304 106, 392 98" fill="none" stroke="#D8C6A5" stroke-width="2.4"/>
          <path d="M24 140 C110 142, 150 130, 212 128 C272 126, 312 118, 392 116" fill="none" stroke="#8FA07E" stroke-width="2"/>
          <polygon points="392,98 381,94 382,104" fill="#D8C6A5"/>
          <text x="24" y="106" font-size="9" fill="#D8C6A5">COOL INLET (+)</text>
          <text x="318" y="62" font-size="9" fill="#8FA07E">OUTLET (−)</text>
        </svg>`,
    },
    {
      id: "passive",
      title: "Passive Stack Cooling",
      tag: "Sustainability",
      caption: "Warm stale air rises naturally and exits a solar chimney while shaded courtyard breezes draw cool replacement air inside.",
      svg: `
        <svg viewBox="0 0 420 230" xmlns="http://www.w3.org/2000/svg">
          <rect width="420" height="230" fill="#F5F4F0"/>
          <path d="M68 184 V98 H222 V42 H268 V98 H344 V184 Z" fill="none" stroke="#111315" stroke-width="3"/>
          <path d="M36 154 H158 Q245 154 245 86 V26" fill="none" stroke="#555C49" stroke-width="2.4"/>
          <polygon points="245,26 240,36 250,36" fill="#555C49"/>
          <path d="M254 114 Q264 90 254 62" fill="none" stroke="#B66D50" stroke-width="2"/>
          <text x="282" y="54" font-size="9" fill="#B66D50">WARM EXHAUST</text>
          <text x="34" y="144" font-size="9" fill="#555C49">SHADED INTAKE</text>
        </svg>`,
    },
    {
      id: "orientation",
      title: "Solar Orientation Compass",
      tag: "Site",
      caption: "Mapping east dawn, high south arc, and west afternoon heat dictates window placement and outdoor terrace shading.",
      svg: `
        <svg viewBox="0 0 420 230" xmlns="http://www.w3.org/2000/svg">
          <rect width="420" height="230" fill="#111315"/>
          <circle cx="210" cy="118" r="78" fill="none" stroke="#A7A7A2" stroke-width="1.2" stroke-dasharray="4 4"/>
          <path d="M138 118 A78 78 0 0 0 282 118" fill="none" stroke="#B66D50" stroke-width="3"/>
          <rect x="184" y="102" width="52" height="32" fill="#D8C6A5" opacity="0.85"/>
          <text x="206" y="30" font-size="11" fill="#F5F4F0" font-weight="700">N</text>
          <text x="206" y="216" font-size="11" fill="#B66D50" font-weight="700">S</text>
          <text x="304" y="122" font-size="11" fill="#D8C6A5" font-weight="700">E</text>
          <text x="108" y="122" font-size="11" fill="#D8C6A5" font-weight="700">W</text>
        </svg>`,
    },
    {
      id: "sustainable",
      title: "Circular Building Cycle",
      tag: "Sustainability",
      caption: "Designing for disassembly, mass timber carbon storage, rainwater capture, and adaptive reuse over demolition.",
      svg: `
        <svg viewBox="0 0 420 230" xmlns="http://www.w3.org/2000/svg">
          <rect width="420" height="230" fill="#555C49"/>
          <circle cx="210" cy="115" r="72" fill="none" stroke="#F5F4F0" stroke-width="2" stroke-dasharray="8 6"/>
          <circle cx="210" cy="43" r="18" fill="#D8C6A5"/><text x="200" y="47" font-size="8" fill="#111315" font-weight="700">BIO</text>
          <circle cx="282" cy="115" r="18" fill="#B66D50"/><text x="270" y="119" font-size="8" fill="#F5F4F0" font-weight="700">BUILD</text>
          <circle cx="210" cy="187" r="18" fill="#F5F4F0"/><text x="197" y="191" font-size="8" fill="#111315" font-weight="700">ADAPT</text>
          <circle cx="138" cy="115" r="18" fill="#111315"/><text x="124" y="119" font-size="8" fill="#F5F4F0" font-weight="700">REUSE</text>
          <text x="168" y="119" font-size="10" fill="#F5F4F0" font-weight="600">NET-ZERO LOOP</text>
        </svg>`,
    },
  ];

  // Simplified architectural editorial world map with clickable region nodes
  const REGIONS = [
    {
      id: "North America",
      x: 168, y: 92,
      identity: "Spanning indigenous earth lodges to Frank Lloyd Wright's prairie organic homes and soaring steel-frame skyscrapers.",
      landmarks: ["Fallingwater (USA)", "Guggenheim Museum (USA)", "Habitat 67 (Canada)"],
      traditional: "Adobe pueblos, timber longhouses & clapboard craft.",
      contemporary: "Mass-timber civic hubs & net-zero research labs."
    },
    {
      id: "South America",
      x: 248, y: 196,
      identity: "Expressive tropical modernism uniting raw sculptural concrete, vibrant daylight, and lush native landscapes.",
      landmarks: ["Brasília National Congress (Brazil)", "Casa de Vidro (Brazil)", "San Ignacio Miní (Argentina)"],
      traditional: "Inca dry-stone masonry & courtyard adobe haciendas.",
      contemporary: "Breezy cantilevered pavilions & porous brick towers."
    },
    {
      id: "Europe",
      x: 422, y: 80,
      identity: "A deep continuum from Classical orders, Gothic cathedrals, and Renaissance domes to Bauhaus and Minimalist precision.",
      landmarks: ["Villa Savoye (France)", "Sagrada Família (Spain)", "Louvre Pyramid (France)", "The Pantheon (Italy)"],
      traditional: "Stone vaults, timber half-frames & Mediterranean courtyards.",
      contemporary: "Adaptive reuse districts & carbon-negative timber housing."
    },
    {
      id: "Africa",
      x: 438, y: 162,
      identity: "Ingenious climate-adapted architecture driven by earthen thermal mass, carved light, and community-led craftsmanship.",
      landmarks: ["Great Mosque of Djenné (Mali)", "Gando Primary School (Burkina Faso)", "Zeitz MOCAA (South Africa)"],
      traditional: "Rammed earth compounds, coral stone & shaded wind-towers.",
      contemporary: "Award-winning low-carbon schools & sculpted silo museums."
    },
    {
      id: "Asia",
      x: 598, y: 108,
      identity: "Astonishing diversity from Mughal marble symmetry and Japanese timber joinery to ultra-tall megastructures and fluid shells.",
      landmarks: ["Taj Mahal (India)", "The Lotus Temple (India)", "Burj Khalifa (UAE)", "Heydar Aliyev Center (Azerbaijan)", "Marina Bay Sands (Singapore)"],
      traditional: "Stepwells (baolis), wooden pagodas, jalis & courtyard riads.",
      contemporary: "Biophilic vertical gardens, parametric shells & bamboo roofs."
    },
    {
      id: "Australia",
      x: 696, y: 210,
      identity: "Crisp pavilion living celebrating horizon views, cross-breezes, corrugated coastal steel, and sculptural harbor icons.",
      landmarks: ["Sydney Opera House (Australia)", "Marie Short House (Australia)", "One Central Park (Australia)"],
      traditional: "Elevated timber Queenslanders & deep shaded verandas.",
      contemporary: "Sun-responsive hanging gardens & passive coastal residences."
    },
  ];

  function worldMapSvg(activeRegionId) {
    const pins = REGIONS.map((r) => {
      const active = r.id === activeRegionId;
      return `
        <g class="map-pin ${active ? "active" : ""}" data-region="${r.id}" tabindex="0" role="button" aria-label="Explore ${r.id}">
          <circle cx="${r.x}" cy="${r.y}" r="${active ? 18 : 11}" fill="#B66D50" opacity="${active ? 0.28 : 0.16}" />
          <circle cx="${r.x}" cy="${r.y}" r="${active ? 7 : 5}" fill="${active ? "#B66D50" : "#F5F4F0"}" stroke="#111315" stroke-width="2" />
          <text x="${r.x}" y="${r.y - 16}" text-anchor="middle" font-size="10" fill="${active ? "#D8C6A5" : "#A7A7A2"}" font-weight="${active ? 700 : 500}">${r.id}</text>
        </g>`;
    }).join("");

    return `
      <svg viewBox="0 0 820 300" class="world-map-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Interactive world map of architectural regions">
        <defs>
          <pattern id="mapGrid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#F5F4F0" stroke-opacity="0.06" stroke-width="1"/>
          </pattern>
        </defs>
        <rect width="820" height="300" fill="url(#mapGrid)"/>
        <!-- Stylized geometric continents -->
        <g fill="#23272B" stroke="#555C49" stroke-width="1">
          <!-- North America -->
          <path d="M88,46 L232,42 L252,78 L216,118 L184,132 L152,148 L128,118 L92,98 Z"/>
          <!-- South America -->
          <path d="M210,148 L266,158 L286,196 L256,256 L224,250 L214,198 Z"/>
          <!-- Europe -->
          <path d="M368,52 L478,44 L486,88 L438,108 L378,102 Z"/>
          <!-- Africa -->
          <path d="M376,118 L478,120 L504,166 L464,234 L416,226 L388,166 Z"/>
          <!-- Asia -->
          <path d="M486,44 L718,48 L742,102 L682,146 L614,158 L544,142 L488,106 Z"/>
          <!-- Australia -->
          <path d="M642,188 L742,186 L752,232 L684,244 L638,220 Z"/>
        </g>
        <!-- Connecting subtle great-circle arcs -->
        <path d="M168,92 Q300,26 422,80 T598,108" fill="none" stroke="#D8C6A5" stroke-opacity="0.22" stroke-dasharray="4 5"/>
        <path d="M422,80 Q442,126 438,162 M598,108 Q664,150 696,210" fill="none" stroke="#D8C6A5" stroke-opacity="0.22" stroke-dasharray="4 5"/>
        ${pins}
      </svg>`;
  }

  return { posterSvg, cardMedia, DIAGRAMS, REGIONS, worldMapSvg };
})();
