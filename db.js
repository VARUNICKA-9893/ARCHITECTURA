const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");

const DATA_DIR = path.join(__dirname, "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, "architectura.db");
const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, keyHex] = String(stored || "").split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      title TEXT DEFAULT 'Architecture Enthusiast',
      studio TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS styles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      era TEXT NOT NULL,
      summary TEXT NOT NULL,
      history TEXT NOT NULL,
      philosophy TEXT NOT NULL,
      characteristics_json TEXT NOT NULL,
      architects_json TEXT NOT NULL,
      examples_json TEXT NOT NULL,
      palette TEXT NOT NULL,
      visual_key TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS modules (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      title TEXT NOT NULL,
      level TEXT NOT NULL,
      duration TEXT NOT NULL,
      summary TEXT NOT NULL,
      objectives_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL,
      title TEXT NOT NULL,
      order_index INTEGER NOT NULL,
      duration TEXT NOT NULL,
      overview TEXT NOT NULL,
      key_points_json TEXT NOT NULL,
      example TEXT NOT NULL,
      diagram_key TEXT NOT NULL,
      FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      user_id INTEGER NOT NULL,
      module_id TEXT NOT NULL,
      enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, module_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lesson_progress (
      user_id INTEGER NOT NULL,
      lesson_id TEXT NOT NULL,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, lesson_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS masterpieces (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      architect TEXT NOT NULL,
      location TEXT NOT NULL,
      region TEXT NOT NULL,
      year TEXT NOT NULL,
      style TEXT NOT NULL,
      concept TEXT NOT NULL,
      structure TEXT NOT NULL,
      materials_json TEXT NOT NULL,
      facts_json TEXT NOT NULL,
      drawing_note TEXT NOT NULL,
      visual_key TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS materials (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      summary TEXT NOT NULL,
      properties_json TEXT NOT NULL,
      applications_json TEXT NOT NULL,
      pros_json TEXT NOT NULL,
      cons_json TEXT NOT NULL,
      examples_json TEXT NOT NULL,
      swatch TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS journal (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      author TEXT NOT NULL,
      read_time TEXT NOT NULL,
      published_date TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      body TEXT NOT NULL,
      visual_key TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS showcase_projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      location TEXT NOT NULL,
      year TEXT NOT NULL,
      concept TEXT NOT NULL,
      materials TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS showcase_likes (
      user_id INTEGER NOT NULL,
      project_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, project_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (project_id) REFERENCES showcase_projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS showcase_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES showcase_projects(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS favorites (
      user_id INTEGER NOT NULL,
      item_type TEXT NOT NULL,
      item_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, item_type, item_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quiz_questions (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      prompt TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_index INTEGER NOT NULL,
      explanation TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      category TEXT NOT NULL,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      topic TEXT DEFAULT 'General Inquiry',
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

function seedIfEmpty() {
  const userCount = db.prepare("SELECT COUNT(*) AS count FROM users").get().count;
  if (userCount === 0) {
    const insertUser = db.prepare(
      "INSERT INTO users (name, email, password_hash, role, title, studio, bio) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    insertUser.run(
      "Maya Lindholm",
      "maya@architectura.org",
      hashPassword("Studio2026!"),
      "member",
      "M.Arch Student & Researcher",
      "Nordic Spatial Lab",
      "Exploring passive daylighting, cross-laminated timber, and adaptive civic spaces."
    );
    insertUser.run(
      "Elena Vance",
      "admin@architectura.org",
      hashPassword("Admin2026!"),
      "admin",
      "Editor-in-Chief & Curator",
      "ARCHITECTURA Editorial",
      "Curating architectural history, technical education, and global spatial innovation."
    );
  }

  const styleCount = db.prepare("SELECT COUNT(*) AS count FROM styles").get().count;
  if (styleCount === 0) {
    const styles = [
      {
        id: "modern",
        name: "Modern Architecture",
        era: "1900s – 1960s",
        summary: "Stripped back ornament in favor of clarity, industrial materials, and honest structure.",
        history: "Emerging from the Industrial Revolution and the Bauhaus movement, Modernism broke decisively from historical revivalism to address rapid urban growth, hygiene, and new structural possibilities of steel and reinforced concrete.",
        philosophy: "Form follows function — every wall, beam, and opening should serve human habitation transparently without nostalgic decoration.",
        characteristics: ["Open floor plans", "Ribbon and corner windows", "Flat roofs and cantilevers", "Pilotis elevating mass", "Minimal ornamentation"],
        architects: ["Le Corbusier", "Mies van der Rohe", "Walter Gropius", "Alvar Aalto"],
        examples: ["Villa Savoye", "Barcelona Pavilion", "Bauhaus Dessau", "Seagram Building"],
        palette: "#A7A7A2",
        visual_key: "modern"
      },
      {
        id: "contemporary",
        name: "Contemporary Architecture",
        era: "Late 20th C. – Present",
        summary: "Fluid, technology-driven buildings embracing light, sustainability, and sculptural form.",
        history: "Rather than a single rigid dogma, Contemporary architecture reflects the pluralism of today — combining digital fabrication, environmental responsiveness, and bold geometric expression.",
        philosophy: "Architecture as a living cultural response to climate, identity, digital craft, and evolving civic life.",
        characteristics: ["Asymmetrical compositions", "High-performance glazing", "Integration with landscape", "Smart environmental systems", "Mixed recycled & engineered materials"],
        architects: ["Bjarke Ingels", "Toyo Ito", "SANAA", "Kengo Kuma"],
        examples: ["Apple Park", "21st Century Museum", "Louvre Abu Dhabi", "Oslo Opera House"],
        palette: "#D8C6A5",
        visual_key: "contemporary"
      },
      {
        id: "brutalist",
        name: "Brutalist Architecture",
        era: "1950s – 1970s",
        summary: "Monumental geometries crafted in raw, expressive board-formed concrete (béton brut).",
        history: "Born from post-war reconstruction in Europe and spread globally for universities and civic halls, Brutalism prized structural honesty, durability, and sculptural mass over polished surfaces.",
        philosophy: "Truth to material: celebrate the weight, texture, and imprint of construction directly on the facade.",
        characteristics: ["Unfinished raw concrete", "Deep recessed windows", "Dramatic shadow play", "Blocky modular masses", "Strong civic presence"],
        architects: ["Paul Rudolph", "Alison & Peter Smithson", "Tadao Ando", "Moshe Safdie"],
        examples: ["Barbican Estate", "National Theatre London", "Habitat 67", "Church of the Light"],
        palette: "#5A5C5E",
        visual_key: "brutalist"
      },
      {
        id: "minimalist",
        name: "Minimalist Architecture",
        era: "1960s – Present",
        summary: "Quiet spatial purity where light, shadow, proportion, and silence become primary materials.",
        history: "Drawing from Japanese Zen aesthetics, De Stijl geometry, and Miesian restraint, Minimalism distills built form to its absolute sensory essence.",
        philosophy: "Less is more — remove visual noise so proportion, texture, and shifting daylight carry the emotional weight of a room.",
        characteristics: ["Monochromatic neutral palettes", "Hidden joints and flush details", "Generous negative space", "Controlled natural light", "Crisp horizontal & vertical datums"],
        architects: ["John Pawson", "Tadao Ando", "Alberto Campo Baeza", "Peter Zumthor"],
        examples: ["Therme Vals", "Novy Dvur Monastery", "Chichu Art Museum", "Gaspar House"],
        palette: "#E8E4DC",
        visual_key: "minimalist"
      },
      {
        id: "gothic",
        name: "Gothic Architecture",
        era: "12th – 16th Century",
        summary: "Soaring verticality, pointed arches, ribbed vaults, and luminous stained-glass walls.",
        history: "Originating in northern France around 1140, Gothic master masons engineered structural breakthroughs that freed cathedrals from thick Romanesque walls, replacing stone mass with light.",
        philosophy: "Architecture as divine geometry — directing human sight and spirit upward through engineered weightlessness and radiant color.",
        characteristics: ["Pointed arches", "Flying buttresses", "Ribbed groin vaults", "Rose windows & tracery", "Exaggerated vertical emphasis"],
        architects: ["Abbot Suger (Patron)", "William of Sens", "Robert de Luzarches", "Antoni Gaudí (Neo-Gothic)"],
        examples: ["Chartres Cathedral", "Notre-Dame de Paris", "Sainte-Chapelle", "Cologne Cathedral"],
        palette: "#6D5B4F",
        visual_key: "gothic"
      },
      {
        id: "renaissance",
        name: "Renaissance Architecture",
        era: "15th – 17th Century",
        summary: "Humanist harmony rooted in symmetry, golden ratios, classical orders, and soaring domes.",
        history: "Sparked in Florence by rediscovering Vitruvian treatises and Roman ruins, the Renaissance placed mathematical order and human scale at the center of architectural design.",
        philosophy: "Beauty arises from proportional harmony — where every room, arch, and facade obeys a serene geometric ratio.",
        characteristics: ["Bilateral symmetry", "Semicircular arches & domes", "Pilasters & classical orders", "Rusticated stone bases", "Modular square geometry"],
        architects: ["Filippo Brunelleschi", "Andrea Palladio", "Leon Battista Alberti", "Michelangelo"],
        examples: ["Florence Cathedral Dome", "Villa Rotonda", "St. Peter's Basilica", "Tempietto"],
        palette: "#B66D50",
        visual_key: "renaissance"
      },
      {
        id: "classical",
        name: "Classical Architecture",
        era: "5th C. BCE – 4th C. CE",
        summary: "Enduring grammar of columns, entablatures, pediments, and axial monumentality.",
        history: "Developed across Ancient Greece and Imperial Rome, Classical architecture codified structural logic into the Doric, Ionic, and Corinthian orders — shaping civic identity for millennia.",
        philosophy: "Firmness, commodity, and delight (Vitruvius): timeless balance between gravity, order, and public dignity.",
        characteristics: ["Doric, Ionic & Corinthian orders", "Triangular pediments", "Symmetrical colonnades", "Load-bearing stone masonry", "Optically refined entasis"],
        architects: ["Ictinus & Callicrates", "Vitruvius", "Apollodorus of Damascus"],
        examples: ["The Parthenon", "The Pantheon", "Temple of Athena Nike", "Maison Carrée"],
        palette: "#D8C6A5",
        visual_key: "classical"
      },
      {
        id: "sustainable",
        name: "Sustainable Architecture",
        era: "1990s – Present",
        summary: "Regenerative, low-carbon buildings designed to work in harmony with local ecosystems.",
        history: "Accelerated by climate urgency and passive building science, Sustainable architecture shifts focus from minimizing harm toward generating energy, storing carbon, and restoring biodiversity.",
        philosophy: "Design with nature, not against it — treat sunlight, wind, rain, and embodied carbon as primary design inputs.",
        characteristics: ["Passive solar orientation", "Mass timber & recycled steel", "Green roofs & living facades", "Rainwater harvesting", "Net-zero energy envelopes"],
        architects: ["Glenn Murcutt", "Anna Heringer", "Shigeru Ban", "Francis Kéré"],
        examples: ["Gando Primary School", "Bullitt Center", "Bosco Verticale", "Pixel Building"],
        palette: "#555C49",
        visual_key: "sustainable"
      },
      {
        id: "parametric",
        name: "Parametric Architecture",
        era: "2000s – Present",
        summary: "Algorithmically generated shells and organic structures sculpted by computational logic.",
        history: "Enabled by Rhino, Grasshopper, and robotic fabrication, Parametricism turns structural loads, solar angles, and pedestrian flows into dynamic, continuous geometric surfaces.",
        philosophy: "Relationships replace static shapes — when one parameter shifts, the entire building adapts smoothly as one interconnected system.",
        characteristics: ["Double-curved surfaces", "Algorithmic facade patterns", "Structural optimization", "Fluid seamless transitions", "CNC & robotic assembly"],
        architects: ["Zaha Hadid", "Patrik Schumacher", "Neri Oxman", "Greg Lynn"],
        examples: ["Heydar Aliyev Center", "Guangzhou Opera House", "The Vessel", "ICD/ITKE Pavilions"],
        palette: "#A7A7A2",
        visual_key: "parametric"
      },
      {
        id: "vernacular",
        name: "Vernacular Architecture",
        era: "Timeless / Indigenous",
        summary: "Place-specific craft using local earth, stone, timber, and centuries of climate wisdom.",
        history: "Built without formal academies by communities responding directly to terrain, monsoon, desert heat, or alpine snow, Vernacular architecture remains our deepest library of passive design.",
        philosophy: "Every climate already knows how to build — honor local materials, craftspeople, and cultural rituals.",
        characteristics: ["Hyper-local materials", "Courtyards & windcatchers", "Deep thermal mass walls", "Shaded verandas & eaves", "Cultural craftsmanship"],
        architects: ["Hassan Fathy", "Laurie Baker", "Yasmeen Lari", "Balkrishna Doshi"],
        examples: ["Yakhchal & Badgir Towers", "Santorini Cycladic Homes", "Shirakawa-go Gassho Houses", "New Gourna"],
        palette: "#B66D50",
        visual_key: "vernacular"
      },
      {
        id: "futuristic",
        name: "Futuristic Architecture",
        era: "Mid 20th C. – Tomorrow",
        summary: "Visionary habitats merging kinetic skins, AI optimization, and speculative urbanism.",
        history: "From Archigram's walking cities and Metabolist capsules to contemporary net-zero smart districts, Futurism challenges what a building even needs to be.",
        philosophy: "Prototype tomorrow's cities today — design resilient, adaptive, human-centered environments for rapid change.",
        characteristics: ["Aerodynamic & bionic forms", "Adaptive kinetic facades", "3D-printed structures", "Integrated renewable generation", "Multi-level civic ecosystems"],
        architects: ["Norman Foster", "MAD Architects", "Stefano Boeri", "Kisho Kurokawa"],
        examples: ["Museum of the Future", "Harbin Opera House", "Nakagin Capsule Tower", "The Crystal"],
        palette: "#2D3439",
        visual_key: "futuristic"
      },
      {
        id: "organic",
        name: "Organic Architecture",
        era: "Early 20th C. – Present",
        summary: "Buildings that grow organically out of their site, echoing natural geometry and flow.",
        history: "Championed by Frank Lloyd Wright and evolved by Antoni Gaudí and Toyo Ito, Organic architecture opposes rigid boxes disconnected from landscape.",
        philosophy: "A building should look as if it grew effortlessly from the rock, forest, and light around it.",
        characteristics: ["Site-integrated topography", "Deep projecting eaves", "Natural timber & stone", "Blurred indoor-outdoor edges", "Biomorphic structural ribs"],
        architects: ["Frank Lloyd Wright", "Antoni Gaudí", "Eero Saarinen", "Bruce Goff"],
        examples: ["Fallingwater", "Sagrada Família", "TWA Flight Center", "Guggenheim Museum"],
        palette: "#555C49",
        visual_key: "organic"
      }
    ];
    const insertStyle = db.prepare(`
      INSERT INTO styles (id, name, era, summary, history, philosophy, characteristics_json, architects_json, examples_json, palette, visual_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of styles) {
      insertStyle.run(
        s.id, s.name, s.era, s.summary, s.history, s.philosophy,
        JSON.stringify(s.characteristics), JSON.stringify(s.architects), JSON.stringify(s.examples),
        s.palette, s.visual_key
      );
    }
  }

  const moduleCount = db.prepare("SELECT COUNT(*) AS count FROM modules").get().count;
  if (moduleCount === 0) {
    const modules = [
      {
        id: "mod-01",
        code: "MODULE 01",
        title: "Fundamentals of Architecture",
        level: "Foundation",
        duration: "6 Lessons · 2.5 hrs",
        summary: "Build your spatial vocabulary: how mass, void, light, proportion, and rhythm shape human emotion.",
        objectives: ["Distinguish primary design elements from ordering principles", "Analyze spatial hierarchy in real buildings", "Apply proportion systems such as the Golden Ratio and human scale"],
        lessons: [
          ["m1-l1", "Introduction to Architecture", "20 min", "Architecture unites engineering, art, ecology, and cultural storytelling to shelter and elevate human life.", ["Firmness, Commodity, and Delight (Vitruvius)", "Difference between building and architecture", "Reading space through light and sequence"], "The Pantheon, Rome — interior light as a structural clock.", "geometry"],
          ["m1-l2", "Principles of Design", "25 min", "Core ordering systems transform raw rooms into coherent compositions.", ["Hierarchy, rhythm, repetition, and datum", "Transformation through addition and subtraction", "Axis and focal framing"], "Louvre courtyard axial procession.", "geometry"],
          ["m1-l3", "Elements of Architecture", "20 min", "Every building emerges from four primary elements: point, line, plane, and volume.", ["Points anchor movement and landmarks", "Linear columns and beams guide rhythm", "Planes define floors, walls, and roofs"], "Mies van der Rohe's Barcelona Pavilion floating planes.", "plan"],
          ["m1-l4", "Space and Form", "25 min", "Architecture sculpts negative space (void) as intentionally as solid mass.", ["Figure-ground relationships", "Compression and release thresholds", "Carved vs. assembled volumes"], "Tadao Ando's Church of the Light sanctuary.", "section"],
          ["m1-l5", "Proportion and Scale", "30 min", "Human-centered sizing ensures monuments inspire without alienating.", ["Intimate, human, and monumental scale", "Le Corbusier's Modulor system", "Golden section and Tatami mat modularity"], "Traditional Japanese machiya room proportions.", "geometry"],
          ["m1-l6", "Balance and Symmetry", "20 min", "Visual equilibrium anchors both serene classical temples and dynamic contemporary works.", ["Bilateral, radial, and asymmetrical balance", "Cantilever visual tension", "Weight vs. lightness composition"], "Fallingwater's asymmetrical rock-anchored cantilevers.", "structural"]
        ]
      },
      {
        id: "mod-02",
        code: "MODULE 02",
        title: "Architectural Drawing",
        level: "Foundation",
        duration: "6 Lessons · 3 hrs",
        summary: "Master the universal orthographic language used to think, draw, and communicate buildings.",
        objectives: ["Read and construct floor plans, sections, and elevations", "Use line weights to convey spatial depth", "Interpret standard architectural symbols and north arrows"],
        lessons: [
          ["m2-l1", "Technical Drawing", "25 min", "Line weight hierarchy translates 3D reality cleanly onto a 2D sheet.", ["Cut lines (heavy) vs. projection lines (light)", "Dimension chains and datum tags", "Standard metric & imperial scales (1:50, 1:100, 1:200)"], "Swiss editorial competition drawings.", "geometry"],
          ["m2-l2", "Floor Plans", "30 min", "A horizontal slice typically taken 1.2 meters above the finished floor.", ["Walls, doors, window swings, and glazing", "Primary vs. secondary circulation loops", "Room labels, area schedules, and furniture scale"], "Villa Savoye Piano Nobile open plan.", "plan"],
          ["m2-l3", "Elevations", "25 min", "Orthographic exterior projections revealing material rhythm, shadow, and roofline.", ["Facade proportion and fenestration ratios", "Ground-line anchoring and context silhouettes", "Cast shadows at 45° for depth"], "Palladio's Villa Rotonda symmetrical elevations.", "structural"],
          ["m2-l4", "Sections", "35 min", "Vertical slices unveiling spatial heights, structure, daylight, and ground contact.", ["Ceiling volume shifts and mezzanines", "Foundation, slab, wall, and roof buildup", "Human silhouettes for experiential scale"], "Sagrada Família nave vault section.", "section"],
          ["m2-l5", "Site Plans", "25 min", "Situating architecture inside topography, climate, streets, and vegetation.", ["Contour lines and drainage slope", "Sun path and prevailing wind overlays", "Setbacks, access points, and neighboring massing"], "Cliffside museum orientation study.", "orientation"],
          ["m2-l6", "Architectural Symbols", "20 min", "Shared graphic shorthand eliminates ambiguity across global teams.", ["North arrows, section markers, and level datums", "Hatching patterns for concrete, brick, timber, insulation", "Door/window schedule tags"], "Standard ISO architectural legend sheet.", "plan"]
        ]
      },
      {
        id: "mod-03",
        code: "MODULE 03",
        title: "Design and Planning",
        level: "Intermediate",
        duration: "6 Lessons · 3.5 hrs",
        summary: "Move from initial spark and site observation to resilient, climate-smart spatial planning.",
        objectives: ["Translate brief requirements into zoning bubbles and circulation", "Conduct sun, wind, and context site analysis", "Incorporate passive heating and cooling early in massing"],
        lessons: [
          ["m3-l1", "Concept Development", "30 min", "Parti diagrams distill the core idea behind a building into a single unforgettable sketch.", ["Analogy, geometry, and environmental drivers", "Iterative massing models", "Testing concepts against user rituals"], "Sydney Opera House spherical shell concept.", "geometry"],
          ["m3-l2", "Space Planning", "30 min", "Balancing utility, adaptability, adjacency, and delight inside every square meter.", ["Served vs. servant spaces (Louis Kahn)", "Clear furniture & accessibility envelopes", "Acoustic separation strategies"], "Kimbell Art Museum vaulted gallery bays.", "plan"],
          ["m3-l3", "Circulation", "25 min", "Movement is the choreography that reveals architecture over time.", ["Linear, radial, spiral, and courtyard flows", "Threshold compression and arrival plazas", "Vertical cores, ramps, and universal access"], "Guggenheim Museum continuous spiral ramp.", "section"],
          ["m3-l4", "Functional Zoning", "25 min", "Organizing programs from public buzz to private retreat.", ["Public / semi-public / private gradients", "Daytime vs. nighttime thermal zones", "Service access isolated from visitor routes"], "Contemporary library reading-room zoning.", "plan"],
          ["m3-l5", "Site Analysis", "35 min", "Listening to land, history, sound, ecology, and microclimate before drawing a wall.", ["Solar path diagrams and shadow studies", "Prevailing wind roses and acoustic buffers", "Cultural fabric and pedestrian desires"], "Desert courtyard microclimate analysis.", "orientation"],
          ["m3-l6", "Climate Responsive Design", "35 min", "Shaping eaves, apertures, and mass so buildings stay comfortable with minimal energy.", ["Deep shading overhangs for summer sun", "Cross-ventilation and stack effect chimneys", "Thermal mass night-flush cooling"], "Vernacular windcatcher & courtyard residences.", "passive"]
        ]
      },
      {
        id: "mod-04",
        code: "MODULE 04",
        title: "Materials and Construction",
        level: "Intermediate",
        duration: "6 Lessons · 3 hrs",
        summary: "Understand structural physics, tectonic honesty, and carbon footprints of core building materials.",
        objectives: ["Select materials for span, durability, acoustics, and climate", "Compare embodied carbon across concrete, steel, and timber", "Recognize load paths from roof to foundation"],
        lessons: [
          ["m4-l1", "Concrete", "30 min", "Liquid stone capable of monolithic shells, high compressive strength, and expressive textures.", ["Compression strength vs. steel rebar tension", "Formwork impressions (board-formed, smooth)", "Low-carbon supplementary cementitious mixes"], "Pantheon unreinforced coffered concrete dome.", "structural"],
          ["m4-l2", "Steel", "30 min", "Slender high-tensile frames enabling vast column-free spans and soaring towers.", ["Moment frames, trusses, and diagrids", "Prefabricated bolted speed on site", "Thermal bridging & fireproofing essentials"], "Seagram Building expressed bronze-steel facade.", "structural"],
          ["m4-l3", "Timber", "30 min", "Renewable, carbon-sequestering material entering a structural renaissance through mass timber.", ["CLT (cross-laminated timber) & Glulam", "Warm acoustic and biophilic comfort", "Moisture protection & charring fire resistance"], "Mjøstårnet mass-timber tower.", "sustainable"],
          ["m4-l4", "Glass", "25 min", "Transparent membrane balancing daylight access, thermal loss, and solar heat gain.", ["Double/triple low-E insulated glazing units", "Structural curtain walls and mullions", "Daylight glare & bird-safe frit patterns"], "Louvre Pyramid ultra-clear cable-net glazing.", "light"],
          ["m4-l5", "Stone", "25 min", "Geological permanence shaped into load-bearing blocks, dry walls, or ventilated cladding.", ["Granite, limestone, sandstone, and travertine", "Thermal inertia in arid climates", "Quarry transport and regional authenticity"], "Therme Vals layered quartzite slabs.", "section"],
          ["m4-l6", "Sustainable Materials", "30 min", "Circular assemblies, bio-based insulation, rammed earth, and bamboo innovation.", ["Life-cycle assessment (LCA) & embodied carbon", "Design for disassembly and reuse", "Mycelium, hempcrete, and reclaimed brick"], "Gando Library compressed earth & ventilated roof.", "sustainable"]
        ]
      },
      {
        id: "mod-05",
        code: "MODULE 05",
        title: "Digital Architecture",
        level: "Applied",
        duration: "7 Lessons · 4 hrs",
        summary: "Navigate the modern design toolchain from precision drafting to algorithmic BIM collaboration.",
        objectives: ["Choose the right digital tool for each project phase", "Understand Building Information Modeling (BIM) workflows", "Grasp parametric thinking and associative geometry"],
        lessons: [
          ["m5-l1", "AutoCAD", "25 min", "Industry-standard 2D precision drafting for construction documentation and detailing.", ["Layers, blocks, xrefs, and plot styles", "Scale accuracy and sheet sets", "When to pair CAD with BIM"], "Municipal permit drawing packages.", "plan"],
          ["m5-l2", "SketchUp", "25 min", "Rapid intuitive 3D massing for conceptual exploration and client storytelling.", ["Push/pull massing and component reuse", "Sun-shadow quick studies", "Clean diagram exports"], "Early-stage residential volume iterations.", "geometry"],
          ["m5-l3", "Revit", "35 min", "Data-rich parametric BIM platform linking plans, sections, schedules, and specifications.", ["Single source of truth modeling", "Smart families (walls, doors, mullions)", "Automatic quantity takeoffs"], "Hospital & civic coordination models.", "structural"],
          ["m5-l4", "Rhino 3D", "30 min", "NURBS modeling powerhouse built for complex curvilinear geometry and clean fabrication.", ["Smooth doubly-curved surfaces", "SubD conceptual sculpting", "Seamless plugin ecosystem"], "Cultural pavilion shell studies.", "geometry"],
          ["m5-l5", "Grasshopper", "40 min", "Visual algorithmic programming inside Rhino connecting data directly to geometry.", ["Parameters, sliders, and attractors", "Solar-responsive louver arrays", "Generative structural optimization"], "Heydar Aliyev-inspired panel rationalization.", "light"],
          ["m5-l6", "BIM", "30 min", "Collaborative methodology uniting architects, engineers, builders, and facility operators.", ["LOD 100–500 progression", "Clash detection prior to construction", "Digital twin lifecycle operations"], "Airport terminal multi-discipline federation.", "structural"],
          ["m5-l7", "Parametric Design", "35 min", "Designing rule systems instead of static objects for smarter, adaptive buildings.", ["Constraint-based exploration", "Performance-driven facades", "Direct-to-CNC digital craft"], "Shaded kinetic mashrabiya envelopes.", "ventilation"]
        ]
      },
      {
        id: "mod-06",
        code: "MODULE 06",
        title: "Advanced Architecture",
        level: "Mastery",
        duration: "6 Lessons · 4 hrs",
        summary: "Scale your thinking beyond single buildings to urban ecosystems, intelligence, and future cities.",
        objectives: ["Connect building design with urban mobility and ecology", "Evaluate smart building telemetry and adaptive reuse", "Imagine resilient net-positive cities"],
        lessons: [
          ["m6-l1", "Urban Planning", "35 min", "Shaping walkable, mixed-use neighborhoods around transit, public plazas, and civic equity.", ["15-minute city accessibility", "Block typologies and active ground floors", "Public transit oriented density"], "Barcelona Superblock pedestrian strategy.", "orientation"],
          ["m6-l2", "Landscape Architecture", "30 min", "Living infrastructure managing stormwater, urban heat, biodiversity, and collective joy.", ["Sponge city bioswales & wetlands", "Native canopy shade networks", "Threshold continuity with interiors"], "New York High Line linear civic park.", "sustainable"],
          ["m6-l3", "Sustainable Design", "35 min", "Holistic net-zero operational and embodied carbon frameworks.", ["Passive House airtightness principles", "On-site photovoltaics & district energy", "Circular adaptive reuse over demolition"], "Living Building Challenge certified offices.", "passive"],
          ["m6-l4", "Computational Architecture", "35 min", "Simulating daylight, CFD airflow, acoustics, and structural stress inside design loops.", ["Multi-objective optimization", "AI-assisted layout exploration", "Robotic timber & clay printing"], "Algorithmic canopy shade optimization.", "ventilation"],
          ["m6-l5", "Smart Buildings", "30 min", "Sensor-responsive environments tuning lighting, air quality, and energy dynamically.", ["Automated daylight dimming & CO2 ventilation", "Occupancy-aware HVAC zones", "Digital twins for predictive maintenance"], "The Edge, Amsterdam intelligent workspace.", "light"],
          ["m6-l6", "Future Cities", "35 min", "Speculative yet grounded visions for resilient, climate-adaptive metropolitan life.", ["Modular timber mid-rise districts", "Car-free green corridors", "Biophilic vertical neighborhoods"], "Forest-integrated urban regeneration.", "sustainable"]
        ]
      }
    ];

    const insertMod = db.prepare(
      "INSERT INTO modules (id, code, title, level, duration, summary, objectives_json) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    const insertLesson = db.prepare(
      "INSERT INTO lessons (id, module_id, title, order_index, duration, overview, key_points_json, example, diagram_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );

    for (const m of modules) {
      insertMod.run(m.id, m.code, m.title, m.level, m.duration, m.summary, JSON.stringify(m.objectives));
      m.lessons.forEach((l, idx) => {
        insertLesson.run(l[0], m.id, l[1], idx + 1, l[2], l[3], JSON.stringify(l[4]), l[5], l[6]);
      });
    }
  }

  const masterCount = db.prepare("SELECT COUNT(*) AS count FROM masterpieces").get().count;
  if (masterCount === 0) {
    const items = [
      ["fallingwater", "Fallingwater", "Frank Lloyd Wright", "Mill Run, Pennsylvania, USA", "North America", "1939", "Organic Architecture",
        "Rather than placing a house across from the waterfall to look at it, Wright cantilevered it directly over the rushing Bear Run cascade so residents live with the sound and movement of water.",
        "Reinforced concrete cantilevered trays anchored into native Pottsville sandstone bedrock, balancing sweeping horizontal planes against a vertical stone hearth core.",
        ["Reinforced concrete", "Native sandstone", "Steel-framed glazing", "Black walnut"],
        ["The hearth incorporates a real boulder from the site.", "Originally designed as a weekend retreat for the Kaufmann family.", "Named a UNESCO World Heritage Site in 2019."],
        "Stacked orthogonal trays project up to 4.5 m beyond rock bearings.", "organic"],
      ["burj-khalifa", "Burj Khalifa", "Adrian Smith (SOM)", "Dubai, UAE", "Asia", "2010", "Futuristic / Neo-Modern",
        "Inspired by the spiral geometry of the desert Hymenocallis flower, the Y-shaped footprint maximizes views, reduces wind vortices, and gracefully tapers toward the sky.",
        "Buttressed core concrete system where three wings brace a central hexagonal core against extreme lateral desert winds up to 828 meters high.",
        ["High-performance concrete", "Structural steel", "Reflective aluminum & glass"],
        ["Tallest freestanding structure on Earth at 828 m.", "Setbacks spiral upward to 'confuse' wind currents.", "Cladding reflects intense Gulf heat with silver-coated glass."],
        "Tripartite Y-plan creates 27 staggered setbacks rising to a steel spire.", "futuristic"],
      ["sydney-opera-house", "Sydney Opera House", "Jørn Utzon", "Sydney, Australia", "Australia", "1973", "Expressionist Modern",
        "Sculptural white sails echoing yachts in Sydney Harbour sit atop a monumental carved granite podium uniting civic ceremony with acoustic excellence.",
        "All roof shells derive mathematically from sections of a single sphere, prefabricated as precast concrete ribs clad in 1,056,000 glossy & matte ceramic tiles.",
        ["Precast concrete", "Swedish ceramic tiles", "Pink granite", "Brush box timber"],
        ["Spherical geometry solved complex fabrication challenges.", "Tiles self-clean with harbor rain.", "Became Australia's defining global architectural icon."],
        "Intersecting spherical shell ribs transfer load to massive podium piers.", "contemporary"],
      ["villa-savoye", "Villa Savoye", "Le Corbusier", "Poissy, France", "Europe", "1931", "Modern Architecture",
        "A manifesto of Le Corbusier's 'Five Points of Architecture' — elevating pure white living space above the meadow as a serene machine for modern living.",
        "Grid of slender reinforced concrete pilotis supports an open floor plan completely freed from load-bearing exterior walls, topped by a sculpted roof garden.",
        ["Reinforced concrete", "Stucco render", "Strip steel glazing"],
        ["Features a gentle central promenade ramp linking ground to sky.", "Ground floor curve matches the turning radius of a 1927 Citroën.", "Defined 20th-century residential Modernism."],
        "5-point matrix: pilotis, roof garden, free plan, free facade, ribbon windows.", "modern"],
      ["sagrada-familia", "Basílica de la Sagrada Família", "Antoni Gaudí", "Barcelona, Spain", "Europe", "1882 – Ongoing", "Organic / Neo-Gothic",
        "A stone forest where nature becomes structure: branching inclined columns soar upward to support vaulted canopies flooded with stained-glass color.",
        "Inverted catenary chain models guided pure compression arches and hyperbolic paraboloid vaults, eliminating the need for external flying buttresses.",
        ["Montjuïc sandstone", "Granite", "High-strength concrete", "Venetian glass mosaics"],
        ["Under construction for over 140 years.", "Columns branch like trees to divide roof loads efficiently.", "East facade celebrates dawn; west facade glows at sunset."],
        "Tree-like bifurcated columns route hyperbolic vault thrusts cleanly down.", "gothic"],
      ["louvre-pyramid", "Louvre Pyramid", "I. M. Pei", "Paris, France", "Europe", "1989", "Minimalist / Contemporary",
        "A luminous geometric prism anchoring the historic Cour Napoléon, resolving centuries of museum circulation with effortless modern transparency.",
        "Delicate stainless-steel cable-and-rod space frame holding 673 ultra-clear laminated glass panes beneath exact classical sightlines.",
        ["Low-iron laminated glass", "Stainless steel cables", "Cast steel nodes"],
        ["Matches the exact slope angle of the Great Pyramid of Giza (~51°).", "Initially controversial, now one of Paris's most photographed icons.", "Floods the underground museum lobby with natural daylight."],
        "Tensioned steel truss pyramid spans 35 m wide over sunken atrium.", "minimalist"],
      ["heydar-aliyev-center", "Heydar Aliyev Center", "Zaha Hadid Architects", "Baku, Azerbaijan", "Asia", "2012", "Parametric Architecture",
        "Rejecting monumental rigidity, the building rises from the plaza as a continuous, fluid fold — blurring floor, wall, roof, and public landscape.",
        "Complex 3D steel space frame wrapped in thousands of uniquely curved glass-fiber reinforced concrete (GFRC) and polyester panels.",
        ["GFRC panels", "Space-frame steel", "Curtain glazing", "White oak interiors"],
        ["Virtually no straight lines appear across the exterior envelope.", "Won the Design Museum's Design of the Year (2014).", "Smooth curves echo calligraphic traditions and regional topography."],
        "Double-curved shell rationalized into modular GFRC cladding matrix.", "parametric"],
      ["lotus-temple", "The Lotus Temple", "Fariborz Sahba", "New Delhi, India", "Asia", "1986", "Contemporary / Expressionist",
        "Twenty-seven freestanding marble-clad petals arranged in clusters of three evoke a blooming lotus flower floating calmly amid reflecting pools.",
        "Thin reinforced white concrete shells clad in Pentelic Greek marble curve inward to shelter a vast column-free central meditation hall.",
        ["White concrete shells", "Pentelic marble", "Reflective pool water", "Natural ventilation"],
        ["Open to people of all faiths and backgrounds.", "Nine surrounding pools cool incoming breezes naturally.", "Receives millions of visitors each year."],
        "Radial 9-sided symmetry with 3 concentric rings of concrete petals.", "contemporary"],
      ["taj-mahal", "Taj Mahal", "Ustad Ahmad Lahauri", "Agra, India", "Asia", "1653", "Mughal / Classical",
        "Ultimate architectural symmetry combining Persian gardens, Islamic geometry, and Indian marble craftsmanship into a glowing monument beside the Yamuna River.",
        "Brick core faced in gleaming Makrana white marble inlaid with semi-precious stones (pietra dura), crowned by a soaring double-shell onion dome.",
        ["Makrana white marble", "Red sandstone", "Jasper, jade & lapis inlay"],
        ["Four minarets tilt subtly outward so they fall away from the tomb if shaken.", "Color subtly shifts from pale pink at dawn to luminous pearl at moonlight.", "Charbagh garden mirrors cosmic harmony."],
        "Perfect bilateral plan framed by axial water mirror and flanking mosques.", "classical"],
      ["marina-bay-sands", "Marina Bay Sands", "Moshe Safdie", "Singapore", "Asia", "2010", "Futuristic / Urban Megastructure",
        "Three dramatic sloping hotel towers linked 200 meters aloft by the sweeping SkyPark terrace — creating an elevated urban deck with infinity horizon views.",
        "Inclined concrete tower blades braced by deep shear walls support a cantilevered steel truss deck projecting 67 meters past the northern tower.",
        ["Post-tensioned concrete", "Steel box girders", "Low-E glass", "Landscape decking"],
        ["SkyPark houses the world's largest elevated infinity pool (150 m).", "Expansion joints allow the towers to move independently in wind.", "Integrates transit, museum, convention, and public waterfront."],
        "3 paired towers converge under a 340 m steel cantilevered sky bridge.", "futuristic"]
    ];

    const stmt = db.prepare(`
      INSERT INTO masterpieces (id, name, architect, location, region, year, style, concept, structure, materials_json, facts_json, drawing_note, visual_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const m of items) {
      stmt.run(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], JSON.stringify(m[9]), JSON.stringify(m[10]), m[11], m[12]);
    }
  }

  const matCount = db.prepare("SELECT COUNT(*) AS count FROM materials").get().count;
  if (matCount === 0) {
    const mats = [
      ["concrete", "Concrete", "Structural & Monolithic", "Fluid composite stone renowned for compressive strength, durability, and sculptural freedom.",
        ["High compressive strength", "Thermal mass storage", "Moldable into fluid forms", "Excellent fire resistance"],
        ["Foundations & shear cores", "Cantilevered slabs", "Brutalist facades", "Thin shell roofs"],
        ["Extreme longevity & span versatility", "Locally mixable aggregate", "Rich raw surface texture"],
        ["High embodied carbon in Portland cement", "Weak in tension without steel rebar", "Heavy acoustic echo if untreated"],
        ["The Pantheon", "Fallingwater", "Church of the Light"], "#8C8D88"],
      ["brick", "Exposed Brick", "Masonry & Tactile", "Fired clay modular units delivering human scale, warmth, and timeless weathered patina.",
        ["Modular human proportion", "Thermal buffering", "Breathable envelope", "Acoustic diffusion"],
        ["Load-bearing walls", "Courtyard screens (jalis)", "Civic facades", "Adaptive reuse shells"],
        ["Ages gracefully with low maintenance", "Rich warm color variation", "Locally producible"],
        ["Labor-intensive assembly", "Kiln-firing energy footprint", "Limited seismic ductility unreinforced"],
        ["Louis Kahn's Dhaka Assembly", "Tate Modern", "Laurie Baker homes"], "#B66D50"],
      ["stone", "Natural Stone", "Geological & Enduring", "Quarried limestone, granite, sandstone, and marble prized for quiet permanence and mass.",
        ["Dense thermal inertia", "Unique geological veining", "Non-combustible", "Centuries-long durability"],
        ["Plinths & monuments", "Dry-stack walls", "Rain-screen cladding", "Interior monolithic floors"],
        ["Authentic connection to place", "Zero synthetic off-gassing", "Minimal operational wear"],
        ["Heavy transport & lifting weight", "High initial material cost", "Finite quarry resource"],
        ["Therme Vals", "Taj Mahal", "Barcelona Pavilion"], "#C9BDA6"],
      ["timber", "Timber (Mass & Solid)", "Renewable & Bio-Based", "Warm, lightweight, carbon-storing material revolutionizing low-carbon mid- and high-rise buildings.",
        ["Sequestered biogenic carbon", "High strength-to-weight ratio", "Warm acoustic absorption", "Fast CNC prefabrication"],
        ["CLT floor & wall panels", "Glulam long-span roofs", "Interior slats & joinery", "Modular housing"],
        ["Renewable & biophilic", "Dramatically faster quiet construction", "Reduces embodied carbon vs. steel"],
        ["Requires careful moisture detailing", "Acoustic vibration planning", "Long-term rot/pest protection"],
        ["Mjøstårnet Tower", "SunnyHills by Kengo Kuma", "Maggie's Leeds"], "#A9845B"],
      ["steel", "Steel", "Tensile & Long-Span", "Precision industrial alloy unlocking sky-piercing frames, delicate trusses, and vast civic roofs.",
        ["Superior tensile & compressive strength", "High recyclability (>85%)", "Rapid bolted assembly", "Slender structural profiles"],
        ["High-rise moment frames", "Stadium & airport trusses", "Curtain wall mullions", "Bridge & cantilever decks"],
        ["Enables dramatic open column-free plans", "High recycling loop", "Predictable engineering tolerances"],
        ["High embodied energy to produce", "Requires fireproofing & corrosion paint", "High thermal conductivity"],
        ["Seagram Building", "Centre Pompidou", "Louvre Pyramid"], "#495156"],
      ["glass", "Glass", "Envelope & Luminous", "Optically pure skin dissolving boundaries between shelter and sky while harvesting natural daylight.",
        ["High daylight transmittance", "Tunable low-E coatings", "Smooth weather barrier", "Recyclable mineral base"],
        ["Double-skin curtain walls", "Skylights & oculus roofs", "Structural balustrades", "Passive solar trombe walls"],
        ["Abundant natural light & views", "Visual expansion of compact spaces", "Sleek contemporary precision"],
        ["Heat loss/gain if poorly oriented", "Glare & bird collision risk", "Difficult to clean at height"],
        ["Farnsworth House", "Apple Park", "Louvre Pyramid"], "#B9C9C7"],
      ["bamboo", "Bamboo", "Fast-Growing & Tensile", "Often called 'vegetable steel' — rapid-growth giant grass curving effortlessly into vaulted pavilions.",
        ["Tensile strength rivals mild steel", "Harvestable in 3–5 years", "Exceptional earthquake flexibility", "Minimal carbon footprint"],
        ["Vaulted community roofs", "Tropical resorts & schools", "Scaffolding & shading screens", "Composite flooring"],
        ["Ultra-rapid regeneration", "Empowering local craft economies", "Organic expressive geometry"],
        ["Requires boron treatment against insects", "Joinery non-standardized", "Sensitive to prolonged standing rain"],
        ["Green School Bali", "Kontum Indochine Café", "Panyaden Sports Hall"], "#8F9A66"],
      ["recycled", "Recycled Materials", "Circular & Experimental", "Reclaimed brick, crushed concrete aggregate, ocean plastics, and salvaged timber closing the loop.",
        ["Diverts demolition landfill waste", "Lowers virgin extraction impact", "Distinct layered storytelling", "Growing code acceptance"],
        ["Interior acoustic panels", "Terrazzo & aggregate floors", "Facade louvers", "Reclaimed timber trusses"],
        ["Cuts embodied carbon significantly", "Honors material memory", "Inspires inventive detailing"],
        ["Variable supply & sizing", "Extra sorting & testing labor", "Requires flexible specifications"],
        ["Kamikatz Public House", "Resource Rows Copenhagen", "Upcycle Studios"], "#6B705C"]
    ];
    const stmt = db.prepare(`
      INSERT INTO materials (id, name, category, summary, properties_json, applications_json, pros_json, cons_json, examples_json, swatch)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const m of mats) {
      stmt.run(m[0], m[1], m[2], m[3], JSON.stringify(m[4]), JSON.stringify(m[5]), JSON.stringify(m[6]), JSON.stringify(m[7]), JSON.stringify(m[8]), m[9]);
    }
  }

  const journalCount = db.prepare("SELECT COUNT(*) AS count FROM journal").get().count;
  if (journalCount === 0) {
    const articles = [
      ["light-as-building-material", "Light as the Quietest Building Material", "Design Philosophy", "Elena Vance", "6 min read", "2026-12-10",
        "From Rome's Pantheon oculus to Tadao Ando's concrete slits, sunlight does more emotional work than any decorative molding.",
        "Across centuries and climates, master architects have treated daylight not as an afterthought supplied by window catalogs, but as a structural element shaped with deliberate geometry. When a beam of afternoon sun sweeps slowly across raw lime plaster, a static room turns into a living sundial.\n\nGreat light begins with darkness: deep reveals, calm matte surfaces, and strategic compression allow modest openings to feel radiant while eliminating harsh glare. In sustainable buildings today, sculpted skylights and north-facing clerestories simultaneously reduce electrical demand and reconnect occupants with natural circadian rhythms.",
        "minimalist"],
      ["mass-timber-revolution", "Why Mass Timber Is Redefining Urban Skylines", "Sustainability", "Marcus Chen", "7 min read", "2026-11-28",
        "Cross-laminated timber (CLT) allows architects to trade heavy steel-and-concrete carbon emissions for renewable, quiet forest engineering.",
        "Modern engineered timber behaves differently from dimensional framing lumber. By laminating kiln-dried boards crosswise under high pressure, CLT panels achieve structural predictability suitable for mid-rise and tall towers.\n\nCrucially, wood locks away atmospheric carbon captured during tree growth. On site, CNC-milled timber arrives like precision joinery — cutting crane times, reducing neighborhood noise, and leaving warm acoustic surfaces exposed inside finished apartments and offices.",
        "sustainable"],
      ["vernacular-passive-cooling", "Cooling Without Electricity: Lessons from Vernacular Craft", "History & Research", "Amara Okafor", "5 min read", "2026-11-14",
        "Desert windcatchers, shaded courtyards, and perforated brick screens cooled cities centuries before mechanical air conditioning.",
        "As global temperatures climb, contemporary architects are rediscovering low-tech brilliance refined over generations. In Yazd, tall badgir towers capture high-altitude breezes and channel them over subterranean water pools. Across South Asia, carved stone and brick jalis break harsh solar rays while accelerating cooling drafts via the Venturi effect.\n\nMarrying these timeless passive principles with modern energy modeling yields buildings that stay serene even during grid outages.",
        "vernacular"],
      ["parametric-logic-explained", "Parametric Design Demystified: Beyond Sweeping Curves", "Innovation", "Sora Takahashi", "8 min read", "2026-10-30",
        "Parametricism isn't just about futuristic blobs — it is about tying structure, shading, and fabrication to live environmental rules.",
        "Many students assume parametric design means sculpting arbitrary organic shells. In practice, its real power lies in rule-based relationships. An architect defines how facade louvers rotate relative to hourly solar altitude, or how truss depth adjusts to span bending moments.\n\nWhen the brief or site changes, the model updates gracefully instead of starting over — turning design into an intelligent dialogue between human intention and measurable performance.",
        "parametric"],
      ["reading-architectural-sections", "How to Read an Architectural Section Like a Pro", "Academy Guide", "Elena Vance", "5 min read", "2026-10-12",
        "Plans tell you where walls sit; sections tell you how a room feels, breathes, and meets the sky.",
        "Beginners often spend most of their studio hours perfecting floor plans. Yet experienced architects evaluate spatial brilliance in section first. Cutting vertically through a building instantly exposes ceiling height shifts, stair choreography, daylight penetration, roof drainage, and how architecture anchors into terrain.\n\nTry redrawing sections of your favorite museum with sun rays and human silhouettes — you'll immediately see why certain thresholds feel uplifting.",
        "brutalist"],
      ["adaptive-reuse-cities", "The Greenest Building Is the One Already Standing", "Urban Futures", "David Alvarez", "6 min read", "2026-09-25",
        "Transforming aging warehouses, silos, and offices into vibrant civic hubs preserves cultural memory while slashing embodied carbon.",
        "Demolishing a sturdy concrete structure erases decades of carbon investment and neighborhood storytelling. Adaptive reuse treats existing frames as generous armatures ready for new chapters: carving atrium light wells, wrapping leaky skins in breathable insulation, and threading public plazas through once-closed industrial footprints.\n\nFrom Tate Modern's turbine hall to creative housing inside former mills, reuse proves sustainability and soul reinforce one another.",
        "organic"]
    ];
    const stmt = db.prepare(`
      INSERT INTO journal (slug, title, category, author, read_time, published_date, excerpt, body, visual_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of articles) stmt.run(...a);
  }

  const showcaseCount = db.prepare("SELECT COUNT(*) AS count FROM showcase_projects").get().count;
  if (showcaseCount === 0) {
    const maya = db.prepare("SELECT id FROM users WHERE email = ?").get("maya@architectura.org");
    const admin = db.prepare("SELECT id FROM users WHERE email = ?").get("admin@architectura.org");
    const insertProj = db.prepare(
      "INSERT INTO showcase_projects (user_id, title, category, location, year, concept, materials, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    insertProj.run(
      maya.id,
      "Solstice Courtyard Library",
      "Civic & Cultural",
      "Gothenburg, Sweden",
      "2026",
      "A low-carbon timber community library wrapping a quiet mossy courtyard. Sawtooth north skylights bathe reading tables in glare-free daylight while passive stack vents refresh the stacks silently.",
      "Cross-laminated spruce, recycled terracotta louvers, honed limestone",
      "assets/parametric-cultural.jpg"
    );
    insertProj.run(
      admin.id,
      "Dune Rammed-Earth Pavilion",
      "Sustainable",
      "AlUla, Saudi Arabia",
      "2025",
      "Excavated local earth compacted into layered monolithic walls frames cool shaded galleries and an open oculus oriented to evening desert breezes.",
      "Stabilized rammed earth, oxidized steel, cedar soffits",
      "assets/brutalist-pavilion.jpg"
    );
    insertProj.run(
      maya.id,
      "Cascade Studio Retreat",
      "Residential",
      "Kyoto, Japan",
      "2026",
      "A 48 m² writer's studio lifted gently above forest ferns on slender steel pins, honoring traditional engawa thresholds and frameless garden transparency.",
      "Charred sugi cedar, triple low-E glass, basalt stepping stones",
      "assets/material-samples.jpg"
    );
    insertProj.run(
      admin.id,
      "Vertical Terrace Commons",
      "Urban Innovation",
      "Singapore",
      "2026",
      "Mid-rise co-living towers connected by sky-bridges, rainwater gardens, and breathable ceramic brise-soleil screens cutting cooling loads by 38%.",
      "Hybrid CLT-concrete, glazed terracotta, planted bioswales",
      ""
    );

    db.prepare("INSERT INTO showcase_comments (project_id, user_id, body) VALUES (?, ?, ?)").run(
      1, admin.id, "Remarkable control of northern daylight — the sawtooth section feels calm and generous."
    );
  }

  const quizCount = db.prepare("SELECT COUNT(*) AS count FROM quiz_questions").get().count;
  if (quizCount === 0) {
    const questions = [
      ["q1", "Styles", "Which architectural style emphasizes raw, unfinished board-formed concrete ('béton brut') and monumental geometries?", ["Minimalism", "Brutalism", "Renaissance", "Classical"], 1, "Brutalism derives from the French term béton brut (raw concrete)."],
      ["q2", "Buildings", "Who designed Fallingwater, cantilevered directly over Bear Run waterfall in Pennsylvania?", ["Le Corbusier", "Zaha Hadid", "Frank Lloyd Wright", "I. M. Pei"], 2, "Frank Lloyd Wright completed Fallingwater in 1939 as a masterwork of Organic architecture."],
      ["q3", "Terminology", "In architectural drawing, what is a vertical slice cut through a building to show floor heights and structure?", ["Floor Plan", "Elevation", "Section", "Site Plan"], 2, "A section cuts vertically through the building envelope to reveal interior volume and structure."],
      ["q4", "Materials", "What does CLT stand for in contemporary low-carbon structural design?", ["Concrete Load Truss", "Cross-Laminated Timber", "Composite Light Tile", "Carbon-Locked Terrazzo"], 1, "Cross-Laminated Timber bonds perpendicular wood layers into strong, carbon-storing panels."],
      ["q5", "Styles", "Which breakthrough structural element allowed Gothic cathedrals to replace thick stone walls with towering stained glass?", ["Pilotis", "Flying buttress", "Cantilever slab", "Onion dome"], 1, "Flying buttresses transfer lateral vault thrust outward to exterior piers, opening walls to light."],
      ["q6", "Buildings", "Which landmark features 27 marble-clad petals arranged radially around reflecting pools in New Delhi?", ["Sydney Opera House", "The Lotus Temple", "Heydar Aliyev Center", "Taj Mahal"], 1, "Fariborz Sahba designed the Lotus Temple (1986) using 27 thin concrete-and-marble petal shells."],
      ["q7", "Terminology", "What are Le Corbusier's slender ground-level columns that lift a building mass off the ground called?", ["Pediments", "Pilotis", "Purlins", "Cornices"], 1, "Pilotis are one of Le Corbusier's iconic Five Points of Architecture."],
      ["q8", "Materials", "Which renewable material is often nicknamed 'vegetable steel' due to its remarkable tensile strength and rapid growth?", ["Rammed Earth", "Limestone", "Bamboo", "Slate"], 2, "Giant structural bamboo matures in 3–5 years and excels under tension and seismic flex."]
    ];
    const stmt = db.prepare(
      "INSERT INTO quiz_questions (id, category, prompt, options_json, correct_index, explanation) VALUES (?, ?, ?, ?, ?, ?)"
    );
    for (const q of questions) stmt.run(q[0], q[1], q[2], JSON.stringify(q[3]), q[4], q[5]);
  }
}

initSchema();
seedIfEmpty();

module.exports = {
  db,
  hashPassword,
  verifyPassword,
};
