// -----------------------------------------------------------------------
// 1. STRUCTURED DATA
// -----------------------------------------------------------------------
const CAREER_DATA_OK = Array.isArray(window.CAREER_ROLES);
if (!CAREER_DATA_OK) console.error('Career role data failed to load.');
const CAREER_ROLES = CAREER_DATA_OK ? window.CAREER_ROLES : [];
const PREP_INSTITUTION_ALIASES = Object.freeze({
  UJ: 'University of Johannesburg (UJ)',
  UP: 'University of Pretoria (UP)',
  UCT: 'University of Cape Town (UCT)',
  Wits: 'University of the Witwatersrand (Wits)',
  SU: 'Stellenbosch University (SU)',
  NWU: 'North-West University (NWU)',
  UWC: 'University of the Western Cape (UWC)',
  UKZN: 'University of KwaZulu-Natal (UKZN)',
  UFS: 'University of the Free State (UFS)',
  NMU: 'Nelson Mandela University (NMU)',
  Rhodes: 'Rhodes University',
  UFH: 'University of Fort Hare (UFH)',
  UL: 'University of Limpopo (UL)',
  UNIVEN: 'University of Venda (UNIVEN)',
  UNIZULU: 'University of Zululand (UNIZULU)',
  SPU: 'Sol Plaatje University (SPU)',
  UMP: 'University of Mpumalanga (UMP)',
  UNISA: 'University of South Africa (UNISA)',
  TUT: 'Tshwane University of Technology (TUT)',
  VUT: 'Vaal University of Technology (VUT)',
  CPUT: 'Cape Peninsula University of Technology (CPUT)',
  DUT: 'Durban University of Technology (DUT)',
  MUT: 'Mangosuthu University of Technology (MUT)',
  CUT: 'Central University of Technology (CUT)',
  WSU: 'Walter Sisulu University (WSU)'
});

function formatPrepInstitutionName(provider) {
  let name = provider.trim();
  for (const [abbreviation, fullName] of Object.entries(PREP_INSTITUTION_ALIASES)) {
    const officialName = fullName.replace(/\s*\([^)]+\)$/, '');
    if (!name.toLowerCase().includes(officialName.toLowerCase())) {
      name = name.replace(new RegExp(`\\b${abbreviation}\\b`, 'gi'), fullName);
    }
  }
  return name;
}

function buildPrepCoursesFromCareerData() {
  const courses = new Map();
  const invalidProvider = /^(?:\(note\b|provider not specified|all computing|all public|public universit|public tvet|various\b|multiple\b|unknown\b|qcto[- ]accredited (?:technical )?providers$|qcto providers$)/i;
  const invalidQualification = /^(?:advanced diploma\b|(?:all|other|public|various|multiple)\s+.*universit|(?:degrees?|diplomas?|higher certificates?)\s*(?:,|and\b)|relevant\b|foundational\b|\(?no .*\boffers?\b|.*\bdoes not offer\b)/i;
  const institutionOnly = /^(?:university of .+|.+\b(?:university|college|school|campus))(?:\s*\([^)]+\))?$/i;
  const institutionList = /^(?:Eduvos|Emeris|STADIO|Belgium Campus|IIE Rosebank College|Vega School|Red & Yellow|CTU Training Solutions|Wheelset Academy|DAM Training|Melsoft Academy|False Bay TVET College|Richfield|Boston City Campus)\s*(?:,|&)/i;
  const institutionPrefix = /\b(?:university|college|campus|academy|training solutions|institute|school|providers)\b/i;
  const qualificationPrefix = /^(?:bachelor\b|bsc\b|bcom\b|beng\b|bengtech\b|bengsc\b|btech\b|bict\b|bit\b|bis\b|bcis\b|bbus\b|ba\b|bdes\b|bed\b|bmus\b|llb\b|diploma\b|advanced diploma\b|higher certificate\b|certificate\b|national certificate\b|nc\s*\(v\)|qcto\b|occupational certificate\b|professional certificate\b|honours?\b|postgraduate\b|master\b|doctorate\b|iie\s+(?:bachelor|diploma|higher certificate|bcis|ba)\b)/i;
  const normalize = value => value.toLowerCase().replace(/[^a-z0-9]/g, '');

  for (const role of CAREER_ROLES) {
    for (const [type, pathways] of [
      ['University', role.universities],
      ['College', role.colleges]
    ]) {
      if (!Array.isArray(pathways)) continue;

      for (const pathway of pathways) {
        const provider = typeof pathway?.provider === 'string' ? pathway.provider.trim() : '';
        if (!provider || invalidProvider.test(provider) || typeof pathway?.qualifications !== 'string') continue;
        const defaultInstitution = formatPrepInstitutionName(provider);
        const qualifications = pathway.qualifications.split(/[;\r\n]+/);

        for (const qualification of qualifications) {
          let title = qualification.replace(/^[\s-]+|[.\s]+$/g, '').trim();
          if (!title || invalidQualification.test(title)) continue;
          let institution = defaultInstitution;

          const providerAndQualification = /^([^:]+):\s*(.+)$/.exec(title);
          if (
            providerAndQualification &&
            institutionPrefix.test(providerAndQualification[1]) &&
            !invalidProvider.test(providerAndQualification[1]) &&
            qualificationPrefix.test(providerAndQualification[2])
          ) {
            institution = formatPrepInstitutionName(providerAndQualification[1]);
            title = providerAndQualification[2].trim();
          }

          title = title
            .replace(/\s*\([^)]*\badvanced diplomas?\b[^)]*\)/gi, '')
            .replace(/\bDiploma\s*\/\s*Advanced Diploma\b/gi, 'Diploma')
            .replace(/\s*(?:\/|or|and)\s*Advanced Diploma\b.*$/i, '')
            .trim();
          if (!title || invalidQualification.test(title) || institutionOnly.test(title) ||
              institutionList.test(title) || /&\s*$/.test(title)) continue;

          title = title.replace(
            /\s*\((?=[^)]*\b(?:includ\w*|cover\w*|teach\w*|focus\w*|explicit\w*|provid\w*|requir\w*|need\w*|offer\w*|compris\w*|consist\w*|equip\w*|prepar\w*|module\w*|curricul\w*|learn\w*|train\w*|content\w*|skill\w*)\b)[^)]*\)/gi,
            ''
          ).trim();
          if (!title || invalidQualification.test(title)) continue;

          const key = `${type}:${normalize(institution)}:${normalize(title)}`;
          const existingCourse = courses.get(key);
          if (existingCourse) {
            if (!existingCourse.careers.includes(role.name)) existingCourse.careers.push(role.name);
          } else {
            courses.set(key, {
              id: `prep-course-${courses.size}`,
              type,
              institution,
              title,
              careers: [role.name]
            });
          }
        }
      }
    }
  }

  return Array.from(courses.values());
}

const PREP_COURSES_DATA = buildPrepCoursesFromCareerData();
const CAREER_ROLES_BY_NAME = new Map(CAREER_ROLES.map(role => [role.name, role]));
const DEGREES_DATA = PREP_COURSES_DATA
  .filter(course => course.type === 'University')
  .map(course => {
    const fields = [];
    for (const careerName of course.careers) {
      const role = CAREER_ROLES_BY_NAME.get(careerName);
      if (!role || !Array.isArray(role.fields)) continue;
      for (const field of role.fields) {
        if (!fields.includes(field)) fields.push(field);
      }
    }

    const abbreviation = /\(([A-Z0-9]{2,5})\)\s*$/.exec(course.institution);
    const badgeWords = course.institution
      .split(/\s+/)
      .filter(word => word && !/^(?:of|the|and|at)$/i.test(word))
      .slice(0, 3);
    const badge = abbreviation
      ? abbreviation[1].toUpperCase()
      : badgeWords.map(word => word.charAt(0)).join('').toUpperCase();
    const careerSummary = course.careers.slice(0, 3).join(', ');
    const additionalCareers = course.careers.length - 3;

    return {
      id: course.id,
      university: course.institution,
      title: course.title,
      summary: `Listed as a university pathway for ${careerSummary}${additionalCareers > 0 ? ` +${additionalCareers} related careers` : ''}. Confirm current programme availability and admission requirements with ${course.institution}.`,
      careers: course.careers,
      fields,
      badge
    };
  })
  .sort((first, second) =>
    first.university.localeCompare(second.university) || first.title.localeCompare(second.title)
  );
const PREP_COURSES_PER_PAGE = 30;
let currentPrepCoursePage = 1;
const PREP_CONTRIBUTIONS_STORAGE_KEY = 'try_tech_prep_contributions_v1';
let activePrepContributionCourse = null;
let prepContributionDraft = null;
let prepContributionStepIndex = 0;

const FACULTY_DATA = [
  {
    university: 'University Student Insight · First-Year Perspective',
    degree: '1st Year Prep Guide',
    name: 'First-Year & Second-Year Contributors',
    role: 'Practical notes on what first-year modules expect and what to practise early',
    initials: 'TT',
    avatarBg: 'bg-coursera-blue'
  },
  {
    university: 'Free Open Curriculum · Web & Python',
    degree: 'freeCodeCamp & MDN Web Docs',
    name: 'Verified Open Resources',
    role: 'Free browser-based coding tutorials, HTML/CSS/JS references, and video lessons',
    initials: 'FC',
    avatarBg: 'bg-coursera-navy'
  },
  {
    university: 'Free Open Curriculum · IT & Networking',
    degree: 'Cisco Networking Academy & Professor Messer',
    name: 'IT Support & Network Basics',
    role: 'Free introductory courses and exam-aligned videos for A+, Network+, and Security+',
    initials: 'CN',
    avatarBg: 'bg-emerald-800'
  },
  {
    university: 'Free Open Curriculum · Computer Science & Data',
    degree: 'Harvard CS50, SQLBolt & Kaggle Learn',
    name: 'Foundational CS & SQL Guides',
    role: 'Free interactive SQL exercises, Python introductions, and computer science lectures',
    initials: 'CS',
    avatarBg: 'bg-amber-700'
  }
];

const FAQ_DATA = [
  { q: 'Is Try-Tech completely free for learners?',
    a: 'Yes. Try-Tech is completely free with no payments or hidden costs, designed to work on phones and low-data connections.' },
  { q: 'Can I use Try-Tech on a phone without owning a laptop?',
    a: 'Yes. You can explore careers, university qualifications and first-year notes right from your phone browser.' },
  { q: 'Why does Try-Tech ask for my name?',
    a: 'Your name is only used to greet you. It is saved on your device.' },
  { q: 'Does Try-Tech work offline when I have no data?',
    a: 'Yes. Open Try-Tech once while you have data, and the app, the career guides and the university pages are saved on your phone. Sharing first-year notes and getting new updates still need an internet connection.' },
  { q: 'Do I need to create an account to use Try-Tech?',
    a: 'No. Learners can start exploring right away. Only your name is saved, on your own device.' }
];

const CATEGORIES_LIST = [
  { name: 'Arts and Humanities', icon: `<path stroke-linecap="round" stroke-linejoin="round" d="M12 19l7-7 3 3-7 7-3-3zM18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />` },
  { name: 'Business', icon: `<rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2" />` },
  { name: 'Computer Science', icon: `<path stroke-linecap="round" stroke-linejoin="round" d="M16 18l6-6-6-6M8 6l-6 6 6 6" />` },
  { name: 'Data Science', icon: `<path stroke-linecap="round" stroke-linejoin="round" d="M3 3v18h18M7 15l4-4 4 3 5-6" />` },
  { name: 'Health', icon: `<circle cx="12" cy="12" r="9" /><path stroke-linecap="round" d="M12 8v8M8 12h8" />` },
  { name: 'Information Technology', icon: `<rect x="2" y="4" width="20" height="14" rx="2" /><path stroke-linecap="round" d="M8 21h8M12 18v3" />` },
  { name: 'Language Learning', icon: `<path stroke-linecap="round" stroke-linejoin="round" d="M4 5h7M7.5 3v2m0 0c0 4-2 7-4 9m2-4c1.5 2 3.5 3.5 5.5 4M14 19l3.5-9 3.5 9m-6-2.5h5" />` },
  { name: 'Math and Logic', icon: `<path stroke-linecap="round" stroke-linejoin="round" d="M4 7h6M7 4v6M14 7h6M4 17h6M14 15h6M14 19h6" />` },
  { name: 'Personal Development', icon: `<path stroke-linecap="round" stroke-linejoin="round" d="M12 2a7 7 0 017 7c0 2.6-1.4 4.8-3.5 6v2H8.5v-2C6.4 13.8 5 11.6 5 9a7 7 0 017-7zM9 21h6" />` },
  { name: 'Physical Science and Engineering', icon: `<circle cx="12" cy="12" r="2" /><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(30 12 12)" /><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-30 12 12)" />` },
  { name: 'Social Sciences', icon: `<circle cx="12" cy="12" r="9" /><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />` }
];

const POPULAR_COURSES = [
  {
    title: 'Digital & Computer Basics',
    provider: 'Track 1',
    badge: 'T1',
    category: 'Information Technology',
    meta: 'Beginner · Free Track',
    bannerBg: 'bg-slate-900',
    keywords: 'digital computer basics word excel internet'
  },
  {
    title: 'Technical Support Fundamentals',
    provider: 'Track 2',
    badge: 'T2',
    category: 'Information Technology',
    meta: 'Beginner · Free Track',
    bannerBg: 'bg-blue-900',
    keywords: 'it support computer networking hardware'
  },
  {
    title: 'Web & Programming Basics',
    provider: 'Track 6',
    badge: 'T6',
    category: 'Computer Science',
    meta: 'Beginner · Free Track',
    bannerBg: 'bg-sky-900',
    keywords: 'html css javascript python code programming'
  },
  {
    title: 'Spreadsheets & Data Tables',
    provider: 'Track 1 & 7',
    badge: 'T7',
    category: 'Data Science',
    meta: 'Beginner · Free Track',
    bannerBg: 'bg-emerald-900',
    keywords: 'excel spreadsheets sql data tables'
  },
  {
    title: 'Business & Systems Analysis',
    provider: 'Track 8',
    badge: 'T8',
    category: 'Business',
    meta: 'Beginner · Free Track',
    bannerBg: 'bg-indigo-950',
    keywords: 'business it systems analysis process diagrams'
  },
  {
    title: 'Networking & Security Basics',
    provider: 'Track 3 & 4',
    badge: 'T3',
    category: 'Information Technology',
    meta: 'Beginner · Free Track',
    bannerBg: 'bg-coursera-navy',
    keywords: 'networking cybersecurity ip dns wifi'
  }
];

const TRENDING_KEYWORDS = [
  'python',
  'html & css',
  'business it',
  'it support',
  'sql',
  'networking',
  '1st year prep',
  'spreadsheets'
];

// -----------------------------------------------------------------------
// 2. APPLICATION STATE
// -----------------------------------------------------------------------
let currentMainView = 'degrees';
let previousMainView = 'degrees';
let currentDegreePage = 1;
let selectedCareerRoleId = null;
const DEGREES_PER_PAGE = 20;
const CAREERS_PER_PAGE = 10;
let currentCareerPage = 1;
let showAllFaqs = false;
let activePopularCategory = 'All';
let lastAssistantMessage = "Hi! I'm Try-Tech Coach, your personal learning guide.";

// -----------------------------------------------------------------------
// 3. VIEW NAVIGATION & DRAWER CONTROLS
// -----------------------------------------------------------------------
function syncBodyScrollLock() {
  const anyOverlayOpen = [
    'legalNoticeModal',
    'searchOverlay',
    'navDrawerOverlay',
    'onboardingOverlay'
  ].some(id => {
    const el = document.getElementById(id);
    return el && !el.classList.contains('hidden');
  });
  document.body.classList.toggle('overflow-hidden', anyOverlayOpen);
}

// Each screen has its own address, so Back and refresh return to the right place.
function setAddress(path) {
  if (location.hash !== `#${path}`) history.pushState(null, '', `#${path}`);
}

function getPrepCourseSlug(course) {
  return getPrepCourseKey(course).replace(/[^a-z0-9]+/g, '-');
}

function showCareerList() {
  selectedCareerRoleId = null;
  document.getElementById('careerListView')?.classList.remove('hidden');
  document.getElementById('careerDetailView')?.classList.add('hidden');
  navigateToView('role');
  renderCareerRoleList();
}

function renderRoute() {
  const [view, id] = location.hash.slice(1).split('/');
  closeSearchOverlay();
  closeNavDrawer();
  if (view === 'role') {
    if (CAREER_ROLES.some(role => role.id === id)) openCareerRole(id);
    else showCareerList();
  } else if (view === 'lessons' && CAREER_ROLES.some(role => role.id === id)) {
    selectedCareerRoleId = id;
    openCareerLessons();
  } else if (view === 'prep') {
    const course = PREP_COURSES_DATA.find(item => getPrepCourseSlug(item) === id);
    if (course) openPrepCourseContent(course.id);
    else navigateToView('prep', false);
  } else {
    const known = ['degrees', 'universities', 'categories', 'ai'];
    navigateToView(known.includes(view) ? view : 'degrees', false);
  }
}

function navigateToView(viewName, pushHistory = true, options = {}) {
  const { resetPrepList = true } = options;
  if (pushHistory) setAddress(viewName);
  if (viewName !== 'ai') {
    previousMainView = viewName;
  }
  currentMainView = viewName;

  ['degrees', 'universities', 'role', 'categories', 'ai', 'prep', 'lessons'].forEach(id => {
    const el = document.getElementById(`view-${id}`);
    if (el) el.classList.add('hidden');
  });

  const targetView = document.getElementById(`view-${viewName}`);
  if (targetView) targetView.classList.remove('hidden');

  if (viewName === 'prep' && resetPrepList) {
    showPrepCoursesList();
  }

  const footer = document.getElementById('mainFooter');
  if (footer) {
    footer.classList.toggle('hidden', viewName === 'ai');
  }

  const headerAiBtn = document.getElementById('headerAiBtn');
  if (headerAiBtn) {
    if (viewName === 'ai') {
      headerAiBtn.classList.remove('text-coursera-blue', 'hover:bg-coursera-slateBg');
      headerAiBtn.classList.add('bg-coursera-blue', 'text-white');
    } else {
      headerAiBtn.classList.add('text-coursera-blue', 'hover:bg-coursera-slateBg');
      headerAiBtn.classList.remove('bg-coursera-blue', 'text-white');
    }
  }

  syncBodyScrollLock();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleAiView() {
  if (currentMainView === 'ai') {
    navigateToView(previousMainView || 'degrees');
  } else {
    navigateToView('ai');
  }
}

document.getElementById('openDrawerBtn')?.addEventListener('click', () => openDrawer());

function openDrawer() {
  const saved = getSavedLearnerProfile();
  if (saved) {
    applyLearnerProfileToUI(saved);
  }
  const drawer = document.getElementById('navDrawerOverlay');
  if (drawer) drawer.classList.remove('hidden');
  syncBodyScrollLock();
}

function closeNavDrawer() {
  const drawer = document.getElementById('navDrawerOverlay');
  if (drawer) drawer.classList.add('hidden');
  syncBodyScrollLock();
}

// -----------------------------------------------------------------------
// 4. CATALOG FILTERING, RENDERING & PAGINATION
// -----------------------------------------------------------------------
function applyDegreeFilters() {
  currentDegreePage = 1;
  renderDegreeList(getFilteredDegrees());
}

function getFilteredDegrees() {
  const field = document.getElementById('filterField')?.value || 'all';
  const query = (document.getElementById('degreeSearchInput')?.value || '').trim().toLowerCase();

  return DEGREES_DATA.filter(item => {
    const matchesField = field === 'all' || item.fields.includes(field);
    const matchesSearch = !query ||
      textMatches(item.title, query) ||
      textMatches(item.university, query) ||
      item.careers.some(career => textMatches(career, query));
    return matchesField && matchesSearch;
  });
}

function resetDegreeFilters() {
  const fieldEl = document.getElementById('filterField');
  const searchEl = document.getElementById('degreeSearchInput');
  if (fieldEl) fieldEl.value = 'all';
  if (searchEl) searchEl.value = '';
  applyDegreeFilters();
}

function quickFilterByField(fieldValue) {
  const searchEl = document.getElementById('degreeSearchInput');
  const fieldEl = document.getElementById('filterField');
  if (searchEl) searchEl.value = '';
  if (fieldEl) fieldEl.value = fieldValue;
  applyDegreeFilters();
  document.getElementById('degreeListContainer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderDegreeList(items) {
  const container = document.getElementById('degreeListContainer');
  if (!container) return;

  const pageCount = Math.max(1, Math.ceil(items.length / DEGREES_PER_PAGE));
  currentDegreePage = Math.min(Math.max(currentDegreePage, 1), pageCount);
  const start = (currentDegreePage - 1) * DEGREES_PER_PAGE;
  const count = document.getElementById('degreeCount');
  if (count) {
    const first = items.length ? start + 1 : 0;
    const last = Math.min(start + DEGREES_PER_PAGE, items.length);
    count.textContent = `Showing ${first}-${last} of ${items.length} university qualifications`;
  }

  if (!items.length) {
    container.innerHTML = `
      <div class="border border-coursera-border rounded-xl p-8 text-center">
        <p class="text-base font-semibold text-coursera-ink">No university qualifications match those filters</p>
        <p class="mt-1 text-sm text-coursera-muted">Change your search or clear the filters to browse all qualifications.</p>
        <button type="button" data-action-click="action14" class="mt-4 bg-coursera-blue text-white text-sm font-semibold px-4 py-2 rounded-lg">
          Reset filters
        </button>
      </div>
    `;
    renderPagination(pageCount);
    return;
  }

  container.innerHTML = items.slice(start, start + DEGREES_PER_PAGE).map(deg => `
    <article
      data-action-click="action105" data-action-value="${escapeHtml(deg.id)}"
      class="degree-row p-4 sm:p-5 cursor-pointer flex items-start gap-4 sm:gap-5"
    >
      <div class="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-lg bg-coursera-navy text-white font-bold text-lg flex items-center justify-center shrink-0">
        ${escapeHtml(deg.badge)}
      </div>
      <div class="min-w-0 flex-1">
        <div class="text-xs sm:text-sm text-coursera-muted font-normal">${escapeHtml(deg.university)}</div>
        <h3 class="mt-0.5 text-base sm:text-lg font-bold text-coursera-ink leading-snug">
          ${escapeHtml(deg.title)}
        </h3>
        <p class="mt-1.5 text-sm text-coursera-muted line-clamp-2 leading-relaxed">
          ${escapeHtml(deg.summary)}
        </p>
      </div>
    </article>
  `).join('');
  renderPagination(pageCount);
}

function renderPagination(pageCount) {
  const container = document.getElementById('paginationNumbers');
  const previous = document.getElementById('degreePrevPage');
  const next = document.getElementById('degreeNextPage');

  if (container) {
    let html = '';
    const visiblePageCount = Math.min(5, pageCount);
    const firstPage = Math.max(1, Math.min(currentDegreePage - 2, pageCount - visiblePageCount + 1));
    const lastPage = Math.min(pageCount, firstPage + visiblePageCount - 1);
    for (let page = firstPage; page <= lastPage; page++) {
      const isActive = page === currentDegreePage;
      html += `
        <button
          type="button"
          data-action-click="action77" data-action-value="${escapeHtml(page)}"
          aria-current="${isActive ? 'page' : 'false'}"
          class="px-2 py-1.5 text-sm sm:text-base transition-colors border-b-2 ${
            isActive
              ? 'font-bold text-coursera-ink border-coursera-ink'
              : 'font-medium text-coursera-muted border-transparent hover:text-coursera-ink'
          }"
        >
          ${page}
        </button>
      `;
    }
    container.innerHTML = html;
  }

  if (previous) {
    previous.disabled = currentDegreePage <= 1;
    previous.classList.toggle('opacity-40', previous.disabled);
    previous.classList.toggle('cursor-not-allowed', previous.disabled);
  }
  if (next) {
    next.disabled = currentDegreePage >= pageCount;
    next.classList.toggle('opacity-40', next.disabled);
    next.classList.toggle('cursor-not-allowed', next.disabled);
  }
}

function changeDegreePage(page) {
  const filtered = getFilteredDegrees();
  const pageCount = Math.max(1, Math.ceil(filtered.length / DEGREES_PER_PAGE));
  if (page < 1 || page > pageCount) return;
  currentDegreePage = page;
  renderDegreeList(filtered);
}

// Matches from the start of a word. Very short searches (like "it" or "c") must be the whole word.
function textMatches(text, query) {
  if (!query) return true;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const start = /^[a-z0-9]/.test(query) ? '(^|[^a-z0-9])' : '';
  let end = query.length <= 2 ? '(?![a-z0-9+#])' : '';
  if (query === 'java') end = '(?![a-z0-9]|[ -]?script)';
  return new RegExp(start + escaped + end, 'i').test(String(text || ''));
}

function matchesCareerQuery(role, query) {
  if (!query) return true;
  const fields = Array.isArray(role.fields) ? role.fields.join(' ') : '';
  const otherNames = Array.isArray(role.otherNames)
    ? role.otherNames.join(' ')
    : (role.otherNames || '');
  const searchable = `${role.name || ''} ${role.summary || ''} ${role.pathways || ''} ${fields} ${otherNames}`.toLowerCase();
  return textMatches(searchable, query);
}

function renderCareerRoleList() {
  const input = document.getElementById('careerSearchInput');
  const fieldFilter = document.getElementById('careerFieldFilter');
  const grid = document.getElementById('careerRoleGrid');
  const paginationWrapper = document.getElementById('careerLoadMoreWrapper');
  if (!input || !fieldFilter || !grid) return;

  const query = input.value.trim().toLowerCase();
  const field = fieldFilter.value;
  const roles = CAREER_ROLES.filter(role => {
    const roleFields = Array.isArray(role.fields) ? role.fields : [];
    const matchesField = field === 'all' || roleFields.includes(field);
    return matchesField && matchesCareerQuery(role, query);
  });

  const countEl = document.getElementById('careerRoleCount');
  if (countEl) {
    countEl.textContent = `${roles.length} ${roles.length === 1 ? 'career' : 'careers'}`;
  }

  if (!roles.length) {
    grid.innerHTML = `
      <div class="sm:col-span-2 lg:col-span-3 border border-coursera-border rounded-xl p-8 text-center">
        <p class="text-base font-semibold text-coursera-ink">No careers match the selected filters</p>
        <p class="mt-1 text-sm text-coursera-muted">Try another field or clear the search.</p>
      </div>
    `;
    if (paginationWrapper) paginationWrapper.innerHTML = '';
    return;
  }

  const pageCount = Math.max(1, Math.ceil(roles.length / CAREERS_PER_PAGE));
  currentCareerPage = Math.min(Math.max(currentCareerPage, 1), pageCount);
  const start = (currentCareerPage - 1) * CAREERS_PER_PAGE;
  const visibleRoles = roles.slice(start, start + CAREERS_PER_PAGE);
  if (countEl) {
    const first = start + 1;
    const last = Math.min(start + CAREERS_PER_PAGE, roles.length);
    countEl.textContent = `Showing ${first}-${last} of ${roles.length} ${roles.length === 1 ? 'career' : 'careers'}`;
  }
  grid.innerHTML = visibleRoles.map(role => {
    const roleFields = Array.isArray(role.fields) ? role.fields : [];
    const badgeLabel = field === 'all' ? (roleFields[0] || 'Tech career') : field;
    return `
      <button
        type="button"
        data-action-click="action88"
        data-action-value="${escapeHtml(role.id)}"
        class="text-left border border-coursera-border rounded-xl p-5 bg-white hover:border-coursera-blue hover:shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-coursera-blue"
      >
        <span class="inline-flex bg-coursera-iceSelected text-coursera-blue text-xs font-semibold px-2.5 py-1 rounded-full">
          ${escapeHtml(badgeLabel)}
        </span>
        <h2 class="mt-3 text-lg font-bold text-coursera-ink leading-snug">${escapeHtml(role.name)}</h2>
        <p class="mt-2 text-sm text-coursera-muted leading-relaxed line-clamp-3">${escapeHtml(role.summary)}</p>
        <span class="mt-4 inline-flex text-sm font-semibold text-coursera-blue">View career pathways <span aria-hidden="true" class="ml-1">&rarr;</span></span>
      </button>
    `;
  }).join('');
  if (paginationWrapper) {
    paginationWrapper.innerHTML = `
      <nav aria-label="Careers pagination" class="flex items-center justify-center gap-4">
        <button
          type="button"
          data-action-click="action104"
          class="rounded-lg border border-coursera-borderStrong px-4 py-2 text-sm font-semibold text-coursera-ink hover:bg-coursera-slateBg disabled:opacity-40 disabled:cursor-not-allowed"
          ${currentCareerPage <= 1 ? 'disabled' : ''}
        >
          Previous
        </button>
        <span class="text-sm text-coursera-muted">Page ${currentCareerPage} of ${pageCount}</span>
        <button
          type="button"
          data-action-click="action108"
          class="rounded-lg border border-coursera-borderStrong px-4 py-2 text-sm font-semibold text-coursera-ink hover:bg-coursera-slateBg disabled:opacity-40 disabled:cursor-not-allowed"
          ${currentCareerPage >= pageCount ? 'disabled' : ''}
        >
          Next
        </button>
      </nav>
    `;
  }
}

function changeCareerPage(delta) {
  const input = document.getElementById('careerSearchInput');
  const fieldFilter = document.getElementById('careerFieldFilter');
  const query = input?.value.trim().toLowerCase() || '';
  const field = fieldFilter?.value || 'all';
  const roles = CAREER_ROLES.filter(role => {
    const roleFields = Array.isArray(role.fields) ? role.fields : [];
    const matchesField = field === 'all' || roleFields.includes(field);
    return matchesField && matchesCareerQuery(role, query);
  });
  const pageCount = Math.max(1, Math.ceil(roles.length / CAREERS_PER_PAGE));
  const nextPage = currentCareerPage + delta;
  if (nextPage < 1 || nextPage > pageCount) return;
  currentCareerPage = nextPage;
  renderCareerRoleList();
  document.getElementById('careerRoleGrid')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

function syncCareerFieldOptions() {
  const target = document.getElementById('careerFieldFilter');
  const source = document.getElementById('filterField');
  if (target && source) {
    target.innerHTML = source.innerHTML;
  }
}

function renderCareerProviderList(items) {
  if (!Array.isArray(items)) return '';
  return items.map(item => item?.provider
    ? `<li><strong class="text-coursera-ink">${escapeHtml(item.provider)}:</strong> ${escapeHtml(item.qualifications)}</li>`
    : `<li class="list-none -ml-5 mt-3 font-semibold text-coursera-ink">${escapeHtml(item?.qualifications || '')}</li>`
  ).join('');
}

function openCareerExplorer() {
  selectedCareerRoleId = null;
  currentCareerPage = 1;
  document.getElementById('careerListView')?.classList.remove('hidden');
  document.getElementById('careerDetailView')?.classList.add('hidden');
  navigateToView('role');
  renderCareerRoleList();
}

function openCareerRole(roleId) {
  const role = CAREER_ROLES.find(item => item.id === roleId);
  if (!role) {
    showToast('That career profile could not be found.');
    return;
  }

  navigateToView('role', false);
  setAddress(`role/${role.id}`);
  selectedCareerRoleId = role.id;
  const universities = Array.isArray(role.universities) ? role.universities : [];
  const colleges = Array.isArray(role.colleges) ? role.colleges : [];
  const bootcamps = Array.isArray(role.bootcamps) ? role.bootcamps : [];

  const detailEl = document.getElementById('careerDetailContent');
  if (detailEl) {
    detailEl.innerHTML = `
      <button type="button" data-action-click="action89" class="inline-flex items-center gap-2 text-sm font-semibold text-coursera-blue hover:underline">
        <span aria-hidden="true">&larr;</span> All careers
      </button>
      <header class="mt-5 border-b border-coursera-border pb-6">
        <p class="text-xs font-semibold uppercase tracking-wide text-coursera-blue">South African tech career guide</p>
        <h1 class="mt-2 text-3xl sm:text-4xl font-bold text-coursera-ink tracking-tight">${escapeHtml(role.name)}</h1>
        <p class="mt-4 text-base sm:text-lg text-coursera-inkSecondary leading-relaxed">${escapeHtml(role.summary)}</p>
        <div class="mt-4 rounded-lg bg-coursera-slateBg border border-coursera-border p-4">
          <h2 class="text-sm font-bold text-coursera-ink">Entry pathways</h2>
          <p class="mt-1 text-sm text-coursera-inkSecondary leading-relaxed">${escapeHtml(role.pathways)}</p>
        </div>
      </header>
      <section class="mt-8">
        <h2 class="text-xl sm:text-2xl font-bold text-coursera-ink">Study and training options</h2>
        <p class="mt-1 text-sm text-coursera-muted">Examples from the supplied career guide. Programme names, admissions, and availability can change; confirm details directly with each institution or provider.</p>
        <div class="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section class="border border-coursera-border rounded-xl p-5">
            <h3 class="text-lg font-bold text-coursera-ink">Universities</h3>
            <ul class="mt-3 space-y-3 pl-5 list-disc text-sm text-coursera-inkSecondary leading-relaxed">${renderCareerProviderList(universities)}</ul>
          </section>
          <section class="border border-coursera-border rounded-xl p-5">
            <h3 class="text-lg font-bold text-coursera-ink">Colleges</h3>
            <ul class="mt-3 space-y-3 pl-5 list-disc text-sm text-coursera-inkSecondary leading-relaxed">${renderCareerProviderList(colleges)}</ul>
          </section>
          ${bootcamps.length ? `
            <section class="border border-coursera-border rounded-xl p-5 lg:col-span-2">
              <h3 class="text-lg font-bold text-coursera-ink">Bootcamps and short courses</h3>
              <ul class="mt-3 space-y-3 pl-5 list-disc text-sm text-coursera-inkSecondary leading-relaxed">${renderCareerProviderList(bootcamps)}</ul>
            </section>
          ` : ''}
        </div>
      </section>
      <div class="mt-8 rounded-xl bg-coursera-navy text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 class="text-lg font-bold">Ready to explore this career?</h2>
          <p class="mt-1 text-sm text-blue-100">Open the starter learning page for ${escapeHtml(role.name)}.</p>
        </div>
        <button type="button" data-action-click="action90" class="shrink-0 rounded-lg bg-white px-5 py-3 text-sm font-bold text-coursera-blue hover:bg-blue-50">
          Learn ${escapeHtml(role.name)}
        </button>
      </div>
    `;
  }
  document.getElementById('careerListView')?.classList.add('hidden');
  document.getElementById('careerDetailView')?.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openCareerLessons() {
  const role = CAREER_ROLES.find(item => item.id === selectedCareerRoleId);
  if (!role) {
    showToast('Choose a career before opening its learning page.');
    return;
  }

  const lessonEl = document.getElementById('careerLessonContent');
  if (lessonEl) {
    lessonEl.innerHTML = `
      <button type="button" data-action-click="action91" class="inline-flex items-center gap-2 text-sm font-semibold text-coursera-blue hover:underline">
        <span aria-hidden="true">&larr;</span> Back to ${escapeHtml(role.name)}
      </button>
      <p class="mt-6 text-xs font-semibold uppercase tracking-wide text-coursera-blue">Try-Tech learning page</p>
      <h1 class="mt-2 text-3xl sm:text-4xl font-bold text-coursera-ink tracking-tight">Learn ${escapeHtml(role.name)}</h1>
      <div class="mt-6 rounded-xl border border-coursera-border bg-white p-5 sm:p-6">
        <span class="inline-flex rounded-full bg-coursera-iceSelected px-3 py-1 text-xs font-semibold text-coursera-blue">Starter lesson</span>
        <h2 class="mt-4 text-xl font-bold text-coursera-ink">What does a ${escapeHtml(role.name)} do?</h2>
        <p class="mt-2 text-sm sm:text-base leading-relaxed text-coursera-inkSecondary">${escapeHtml(role.summary)}</p>
        <div class="mt-5 border-t border-coursera-border pt-4">
          <h3 class="font-bold text-coursera-ink">A good first step</h3>
          <p class="mt-1 text-sm text-coursera-inkSecondary leading-relaxed">Explore the entry pathways and beginner skills for this role. Full lessons and activities are coming soon.</p>
        </div>
      </div>
      <p class="mt-5 text-sm text-coursera-muted">This is a placeholder learning page while Try-Tech lessons for this career are being prepared.</p>
    `;
  }
  navigateToView('lessons', false);
  setAddress(`lessons/${role.id}`);
}

function returnToCareerDetail() {
  if (selectedCareerRoleId) openCareerRole(selectedCareerRoleId);
  else showCareerList();
}

// -----------------------------------------------------------------------
// 5. 1ST YEAR PREP GUIDE
// -----------------------------------------------------------------------
function normalizeContributionText(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function getPrepCourseKey(course) {
  return normalizeContributionText(`${course.type}|${course.institution}|${course.title}`);
}

function getSavedPrepContributions() {
  let raw;
  try {
    raw = localStorage.getItem(PREP_CONTRIBUTIONS_STORAGE_KEY);
  } catch (error) {
    console.error('Could not read saved course contributions.', error);
    return null;
  }
  if (!raw) return [];
  try {
    const contributions = JSON.parse(raw);
    if (!Array.isArray(contributions)) {
      throw new TypeError('Saved course contributions must be an array.');
    }
    return contributions.filter(contribution =>
      contribution &&
      typeof contribution.qualification === 'string' &&
      Array.isArray(contribution.modules)
    );
  } catch (error) {
    console.error('Could not read saved course contributions.', error);
    return null;
  }
}

function getMergedPrepContributionData(course) {
  const contributions = getSavedPrepContributions();
  if (!contributions) return { storageError: true, modules: [], tools: [], hardest: null, prepareFirst: null };
  const qualificationKey = normalizeContributionText(course.title);
  const modules = new Map();
  const tools = new Map();
  const hardestVotes = new Map();
  const prepareVotes = new Map();
  const addVote = (votes, value, label) => {
    const key = normalizeContributionText(value);
    if (!key) return;
    const current = votes.get(key) || { label: label || value, count: 0 };
    current.count += 1;
    votes.set(key, current);
  };

  for (const contribution of contributions) {
    if (contribution.courseKey) {
      if (contribution.courseKey !== getPrepCourseKey(course)) continue;
    } else {
      // Older notes have only a title. Show them only if that title is unique.
      if (normalizeContributionText(contribution.qualification) !== qualificationKey) continue;
      if (PREP_COURSES_DATA.filter(item => normalizeContributionText(item.title) === qualificationKey).length > 1) continue;
    }

    for (const module of contribution.modules) {
      if (!module || typeof module.name !== 'string' || !module.name.trim()) continue;
      const key = normalizeContributionText(module.name);
      let merged = modules.get(key);
      if (!merged) {
        merged = {
          name: module.name.trim().replace(/\s+/g, ' '),
          semesters: new Set(),
          textbooks: new Map(),
          focuses: new Map()
        };
        modules.set(key, merged);
      }
      if (module.semester === 1 || module.semester === 2) merged.semesters.add(module.semester);
      for (const [field, values] of [['textbook', merged.textbooks], ['focus', merged.focuses]]) {
        const value = typeof module[field] === 'string' ? module[field].trim() : '';
        const valueKey = normalizeContributionText(value);
        if (valueKey && !values.has(valueKey)) values.set(valueKey, value);
      }
    }

    const moduleLabels = new Map(
      contribution.modules
        .filter(module => module && typeof module.name === 'string')
        .map(module => [normalizeContributionText(module.name), module.name.trim().replace(/\s+/g, ' ')])
    );
    addVote(hardestVotes, contribution.hardestModule, moduleLabels.get(normalizeContributionText(contribution.hardestModule)));
    addVote(prepareVotes, contribution.prepareFirst, moduleLabels.get(normalizeContributionText(contribution.prepareFirst)));
    if (typeof contribution.tools === 'string') {
      const tool = contribution.tools.trim();
      const toolKey = normalizeContributionText(tool);
      if (toolKey && !tools.has(toolKey)) tools.set(toolKey, tool);
    }
  }

  const mostVoted = votes => Array.from(votes.values()).sort((first, second) => second.count - first.count)[0] || null;
  return {
    modules: Array.from(modules.values()),
    tools: Array.from(tools.values()),
    hardest: mostVoted(hardestVotes),
    prepareFirst: mostVoted(prepareVotes)
  };
}

function renderMergedPrepContributions(course) {
  const merged = getMergedPrepContributionData(course);
  if (merged.storageError) {
    return '<h3 class="text-lg font-bold text-coursera-ink">Student contributions</h3><small class="mt-2 block text-sm text-coursera-muted">This comes from students, not from the university.</small><div class="mt-3 text-sm text-red-600">Saved contributions could not be loaded.</div>';
  }
  if (!merged.modules.length && !merged.tools.length && !merged.hardest && !merged.prepareFirst) {
    return '<h3 class="text-lg font-bold text-coursera-ink">Student contributions</h3><small class="mt-2 block text-sm text-coursera-muted">This comes from students, not from the university.</small><div class="mt-3 text-sm text-coursera-muted">No student contributions yet.</div>';
  }

  const moduleList = merged.modules.length
    ? `<ul class="mt-3 space-y-3">${merged.modules.map(module => {
      const semesters = Array.from(module.semesters).sort().map(semester => `Semester ${semester}`).join(', ');
      const details = [
        ...Array.from(module.textbooks.values()).map(value => `Textbook: ${escapeHtml(value)}`),
        ...Array.from(module.focuses.values()).map(value => `Focus: ${escapeHtml(value)}`)
      ];
      return `<li class="rounded-lg bg-coursera-slateBg p-3"><h4 class="font-semibold text-coursera-ink">${escapeHtml(module.name)}${semesters ? ` <span class="font-normal text-coursera-muted">(${escapeHtml(semesters)})</span>` : ''}</h4>${details.length ? `<ul class="mt-1 space-y-1 text-sm text-coursera-inkSecondary">${details.map(detail => `<li>${detail}</li>`).join('')}</ul>` : ''}</li>`;
    }).join('')}</ul>`
    : '';
  const summary = [
    merged.hardest ? `<div class="mt-3 text-sm"><strong>Often challenging:</strong> ${escapeHtml(merged.hardest.label)} (${merged.hardest.count})</div>` : '',
    merged.prepareFirst ? `<div class="mt-1 text-sm"><strong>Suggested to prepare first:</strong> ${escapeHtml(merged.prepareFirst.label)} (${merged.prepareFirst.count})</div>` : '',
    merged.tools.length ? `<div class="mt-2 text-sm"><strong>Tools mentioned:</strong> ${merged.tools.map(escapeHtml).join(', ')}</div>` : ''
  ].join('');
  return `<h3 class="text-lg font-bold text-coursera-ink">Student contributions</h3><small class="mt-2 block text-sm text-coursera-muted">This comes from students, not from the university.</small>${moduleList}${summary}`;
}

function getContributionModuleNames(semester) {
  return prepContributionDraft.modules
    .filter(module => module.semester === semester && module.name.trim())
    .map(module => module.name.trim().replace(/\s+/g, ' '));
}

function getPrepContributionSteps() {
  const steps = [
    { type: 'semester', semester: 1 },
    { type: 'semester', semester: 2 }
  ];
  for (const module of prepContributionDraft.modules) {
    if (!module.name.trim()) continue;
    steps.push({ type: 'textbook', module });
    steps.push({ type: 'focus', module });
  }
  steps.push({ type: 'hardest' }, { type: 'prepareFirst' }, { type: 'tools' });
  return steps;
}

function renderContributionModuleNameInputs(semester, count) {
  const container = document.getElementById('prepContributionModuleNames');
  if (!container) return;
  const previousNames = Array.from(container.querySelectorAll('input')).map(input => input.value);
  const existing = prepContributionDraft.modules.filter(module => module.semester === semester);
  container.innerHTML = Array.from({ length: count }, (_, index) => {
    const currentName = existing[index]?.name || previousNames[index] || '';
    return `<label class="block text-sm font-medium text-coursera-ink">Module ${index + 1}<input type="text" maxlength="80" value="${escapeHtml(currentName)}" data-action-input="action99" data-semester="${semester}" data-module-index="${index}" class="mt-1 w-full rounded-lg border border-coursera-borderStrong px-3 py-2 text-sm focus:outline-none focus:border-coursera-blue" /></label>`;
  }).join('');
}

function updateContributionModuleCount(input) {
  if (!prepContributionDraft) return;
  const semester = Number(input.dataset.semester);
  const rawCount = input.value.trim();
  const count = rawCount ? Number(rawCount) : 0;
  const errEl = document.getElementById('prepContributionCountError');
  if (!Number.isSafeInteger(count) || count < 0 || count > 40) {
    if (errEl) errEl.textContent = 'Enter a whole number from 0 to 40.';
    return;
  }
  if (errEl) errEl.textContent = '';
  prepContributionDraft.moduleCounts[semester] = count;
  renderContributionModuleNameInputs(semester, count);
}

function renderPrepContributionStep() {
  const container = document.getElementById('prepContributionFlow');
  if (!container || !prepContributionDraft || !activePrepContributionCourse) return;
  const steps = getPrepContributionSteps();
  if (prepContributionStepIndex >= steps.length) {
    finishPrepContribution();
    return;
  }

  const step = steps[prepContributionStepIndex];
  const totalQuestions = steps.length;
  let question = '';
  let control = '';
  if (step.type === 'semester') {
    const semester = step.semester;
    question = `How many modules are in semester ${semester}?`;
    control = `
      <label for="prepContributionModuleCount" class="block text-sm font-medium text-coursera-ink">Number of modules</label>
      <input id="prepContributionModuleCount" type="number" min="0" max="40" step="1" value="${prepContributionDraft.moduleCounts[semester] || 0}" data-action-input="action98" data-semester="${semester}" class="mt-1 w-full rounded-lg border border-coursera-borderStrong px-3 py-2 text-sm focus:outline-none focus:border-coursera-blue" />
      <div id="prepContributionCountError" class="mt-1 text-sm text-red-600" role="alert"></div>
      <div id="prepContributionModuleNames" class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">${getContributionModuleNames(semester).map((name, index) => `<label class="block text-sm font-medium text-coursera-ink">Module ${index + 1}<input type="text" maxlength="80" value="${escapeHtml(name)}" data-action-input="action99" data-semester="${semester}" data-module-index="${index}" class="mt-1 w-full rounded-lg border border-coursera-borderStrong px-3 py-2 text-sm focus:outline-none focus:border-coursera-blue" /></label>`).join('')}</div>
    `;
  } else if (step.type === 'textbook' || step.type === 'focus') {
    const label = step.type === 'textbook' ? 'What textbook does this module use?' : 'What does this module focus on?';
    const currentValue = step.module[step.type] || '';
    question = `${label} ${step.module.name}`;
    control = `<label for="prepContributionAnswer" class="sr-only">${escapeHtml(label)}</label><input id="prepContributionAnswer" type="text" maxlength="${step.type === 'focus' ? 150 : 160}" value="${escapeHtml(currentValue)}" data-contribution-field="${step.type}" class="w-full rounded-lg border border-coursera-borderStrong px-3 py-2 text-sm focus:outline-none focus:border-coursera-blue" />`;
  } else if (step.type === 'hardest' || step.type === 'prepareFirst') {
    const options = Array.from(new Map(
      prepContributionDraft.modules
        .filter(module => module.name.trim())
        .map(module => [normalizeContributionText(module.name), module.name.trim().replace(/\s+/g, ' ')])
    ));
    question = step.type === 'hardest'
      ? 'Which module do most students struggle with?'
      : 'Which module should a new student prepare for first?';
    const currentValue = prepContributionDraft[step.type === 'hardest' ? 'hardestModule' : 'prepareFirst'] || '';
    control = `<label for="prepContributionAnswer" class="sr-only">${escapeHtml(question)}</label><select id="prepContributionAnswer" data-contribution-field="${step.type}" class="w-full rounded-lg border border-coursera-borderStrong px-3 py-2 text-sm focus:outline-none focus:border-coursera-blue"><option value="">Choose a module</option>${options.map(([key, name]) => `<option value="${escapeHtml(key)}" ${currentValue === key ? 'selected' : ''}>${escapeHtml(name)}</option>`).join('')}</select>`;
  } else {
    question = 'Which tools did you use?';
    control = `<label for="prepContributionAnswer" class="sr-only">${escapeHtml(question)}</label><input id="prepContributionAnswer" type="text" maxlength="40" value="${escapeHtml(prepContributionDraft.tools)}" data-contribution-field="tools" class="w-full rounded-lg border border-coursera-borderStrong px-3 py-2 text-sm focus:outline-none focus:border-coursera-blue" />`;
  }

  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="mt-5 border-t border-coursera-border pt-5">
      <h2 class="text-lg font-bold text-coursera-ink">Contribute to ${escapeHtml(activePrepContributionCourse.title)}</h2>
      <small class="mt-1 block text-sm text-coursera-muted">This comes from students, not from the university.</small>
      <div class="mt-4 text-xs font-semibold uppercase tracking-wide text-coursera-muted">Question ${prepContributionStepIndex + 1} of ${totalQuestions}</div>
      <h3 class="mt-2 text-base font-semibold text-coursera-ink">${escapeHtml(question)}</h3>
      <div class="mt-3">${control}</div>
      <div class="mt-5 flex flex-wrap gap-2">
        <button type="button" data-action-click="action100" class="rounded-lg bg-coursera-blue px-4 py-2 text-sm font-semibold text-white">${prepContributionStepIndex === steps.length - 1 ? 'Save' : 'Next'}</button>
        <button type="button" data-action-click="action101" class="rounded-lg border border-coursera-borderStrong px-4 py-2 text-sm font-semibold text-coursera-ink">Skip</button>
        <button type="button" data-action-click="action102" class="rounded-lg px-4 py-2 text-sm font-semibold text-coursera-muted">Cancel</button>
      </div>
    </div>
  `;
}

function openPrepContribution(courseId) {
  const course = PREP_COURSES_DATA.find(item => item.id === courseId);
  if (!course) return;
  activePrepContributionCourse = course;
  prepContributionDraft = {
    qualification: course.title,
    courseKey: getPrepCourseKey(course),
    moduleCounts: { 1: 0, 2: 0 },
    modules: [],
    hardestModule: '',
    prepareFirst: '',
    tools: ''
  };
  prepContributionStepIndex = 0;
  renderPrepContributionStep();
  document.getElementById('prepContributionFlow')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function captureContributionStepValue() {
  const step = getPrepContributionSteps()[prepContributionStepIndex];
  if (!step) return true;
  if (step.type === 'semester') {
    const semester = step.semester;
    const input = document.getElementById('prepContributionModuleCount');
    const count = Number(input?.value || 0);
    const errEl = document.getElementById('prepContributionCountError');
    if (!Number.isSafeInteger(count) || count < 0 || count > 40) {
      if (errEl) errEl.textContent = 'Enter a whole number from 0 to 40.';
      return false;
    }
    const nameInputs = Array.from(document.querySelectorAll('#prepContributionModuleNames input'));
    const names = nameInputs.map(nameInput => nameInput.value.trim().replace(/\s+/g, ' '));
    if (count > 0 && (names.length !== count || names.some(name => !name))) {
      if (errEl) errEl.textContent = 'Enter a name for each module, or skip this question.';
      return false;
    }
    prepContributionDraft.moduleCounts[semester] = count;
    const existingBySemester = prepContributionDraft.modules.filter(module => module.semester === semester);
    const updatedSemesterModules = names.map((name, index) => ({
      semester,
      name,
      textbook: existingBySemester[index]?.textbook || '',
      focus: existingBySemester[index]?.focus || ''
    }));
    prepContributionDraft.modules = [
      ...prepContributionDraft.modules.filter(module => module.semester !== semester),
      ...updatedSemesterModules
    ].sort((a, b) => a.semester - b.semester);
    return true;
  }

  const input = document.querySelector('[data-contribution-field]');
  const value = input ? input.value.trim() : '';
  if (step.type === 'textbook' || step.type === 'focus') {
    step.module[step.type] = value;
  } else if (step.type === 'hardest' || step.type === 'prepareFirst') {
    prepContributionDraft[step.type === 'hardest' ? 'hardestModule' : 'prepareFirst'] = value;
  } else {
    prepContributionDraft.tools = value.slice(0, 40);
  }
  return true;
}

function advancePrepContribution(skip) {
  if (!prepContributionDraft) return;
  const step = getPrepContributionSteps()[prepContributionStepIndex];
  if (!step) return;
  if (skip && step.type === 'semester') {
    prepContributionDraft.moduleCounts[step.semester] = 0;
    prepContributionDraft.modules = prepContributionDraft.modules.filter(module => module.semester !== step.semester);
  } else if (!skip && !captureContributionStepValue()) {
    return;
  } else if (skip && (step.type === 'hardest' || step.type === 'prepareFirst')) {
    prepContributionDraft[step.type === 'hardest' ? 'hardestModule' : 'prepareFirst'] = '';
  } else if (skip && step.type === 'tools') {
    prepContributionDraft.tools = '';
  }
  prepContributionStepIndex += 1;
  renderPrepContributionStep();
}

function finishPrepContribution() {
  const draft = prepContributionDraft;
  if (!draft) return;
  const hasData = draft.modules.length || draft.hardestModule || draft.prepareFirst || draft.tools;
  if (!hasData) {
    showToast('No contribution to save.');
    cancelPrepContribution();
    return;
  }
  const contributions = getSavedPrepContributions();
  if (!contributions) {
    showToast('Could not load saved contributions. Your entry was not saved.');
    prepContributionStepIndex = Math.max(0, getPrepContributionSteps().length - 1);
    renderPrepContributionStep();
    return;
  }
  contributions.push({
    qualification: draft.qualification,
    courseKey: draft.courseKey,
    modules: draft.modules,
    hardestModule: draft.hardestModule,
    prepareFirst: draft.prepareFirst,
    tools: draft.tools
  });
  try {
    localStorage.setItem(PREP_CONTRIBUTIONS_STORAGE_KEY, JSON.stringify(contributions));
  } catch (error) {
    console.error('Could not save course contribution.', error);
    showToast('Could not save your contribution on this device.');
    prepContributionStepIndex = Math.max(0, getPrepContributionSteps().length - 1);
    renderPrepContributionStep();
    return;
  }
  const courseId = activePrepContributionCourse?.id;
  activePrepContributionCourse = null;
  prepContributionDraft = null;
  prepContributionStepIndex = 0;
  if (courseId) openPrepCourseContent(courseId);
  showToast('Contribution saved on this device.');
}

function cancelPrepContribution() {
  activePrepContributionCourse = null;
  prepContributionDraft = null;
  prepContributionStepIndex = 0;
  const container = document.getElementById('prepContributionFlow');
  if (container) {
    container.classList.add('hidden');
    container.innerHTML = '';
  }
}

function updateContributionModuleName(input) {
  if (!prepContributionDraft) return;
  const semester = Number(input.dataset.semester);
  const index = Number(input.dataset.moduleIndex);
  const modules = prepContributionDraft.modules.filter(module => module.semester === semester);
  while (modules.length <= index) {
    modules.push({ semester, name: '', textbook: '', focus: '' });
  }
  modules[index].name = input.value;
  prepContributionDraft.modules = [
    ...prepContributionDraft.modules.filter(module => module.semester !== semester),
    ...modules
  ].sort((a, b) => a.semester - b.semester);
}

function renderPrepCourses() {
  const grid = document.getElementById('prepCoursesGrid');
  if (!grid) return;

  const query = (document.getElementById('prepCourseSearch')?.value || '').trim().toLowerCase();
  const filteredCourses = query
    ? PREP_COURSES_DATA.filter(course =>
        textMatches(course.title, query) ||
        textMatches(course.institution, query) ||
        course.careers.some(career => textMatches(career, query)) ||
        textMatches(course.type, query)
      )
    : PREP_COURSES_DATA;
  const pageCount = Math.max(1, Math.ceil(filteredCourses.length / PREP_COURSES_PER_PAGE));
  currentPrepCoursePage = Math.min(currentPrepCoursePage, pageCount);
  const pageStart = (currentPrepCoursePage - 1) * PREP_COURSES_PER_PAGE;
  const pageCourses = filteredCourses.slice(pageStart, pageStart + PREP_COURSES_PER_PAGE);

  grid.innerHTML = pageCourses.length
    ? pageCourses.map(course => `
      <article
        data-action-click="action78" data-action-value="${escapeHtml(course.id)}"
        role="button"
        tabindex="0"
        aria-label="Open ${escapeHtml(course.title)}"
        class="cursor-pointer bg-white border border-coursera-border rounded-xl overflow-hidden hover:shadow-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-coursera-blue"
      >
        <div class="h-16 ${course.type === 'University' ? 'bg-coursera-navy' : 'bg-coursera-blue'} px-4 flex items-center">
          <span class="text-xs font-semibold uppercase tracking-wider text-white">${escapeHtml(course.type)} pathway</span>
        </div>
        <div class="p-4">
          <div class="text-xs font-semibold text-coursera-muted">${escapeHtml(course.institution)}</div>
          <h3 class="mt-1 text-base font-bold text-coursera-ink leading-snug">${escapeHtml(course.title)}</h3>
          <p class="mt-2 text-xs text-coursera-muted line-clamp-2">Career pathways: ${escapeHtml(course.careers.slice(0, 3).join(', '))}${course.careers.length > 3 ? ` +${course.careers.length - 3} more` : ''}</p>
          <p class="mt-3 text-xs text-coursera-muted">Open to read or add first-year notes.</p>
        </div>
      </article>
    `).join('')
    : `<p class="col-span-full rounded-xl border border-coursera-border p-5 text-sm text-coursera-muted">No university or college courses match that search.</p>`;

  const count = document.getElementById('prepCoursesCount');
  if (count) {
    const first = filteredCourses.length ? pageStart + 1 : 0;
    const last = Math.min(pageStart + PREP_COURSES_PER_PAGE, filteredCourses.length);
    count.textContent = `Showing ${first}-${last} of ${filteredCourses.length} courses`;
  }

  const pageStatus = document.getElementById('prepCoursePageStatus');
  if (pageStatus) pageStatus.textContent = `Page ${currentPrepCoursePage} of ${pageCount}`;
  const previousButton = document.getElementById('prepCoursePreviousPage');
  const nextButton = document.getElementById('prepCourseNextPage');
  if (previousButton) {
    previousButton.disabled = currentPrepCoursePage <= 1;
    previousButton.classList.toggle('opacity-40', previousButton.disabled);
    previousButton.classList.toggle('cursor-not-allowed', previousButton.disabled);
  }
  if (nextButton) {
    nextButton.disabled = currentPrepCoursePage >= pageCount;
    nextButton.classList.toggle('opacity-40', nextButton.disabled);
    nextButton.classList.toggle('cursor-not-allowed', nextButton.disabled);
  }
}

function updatePrepCourseSearch() {
  currentPrepCoursePage = 1;
  renderPrepCourses();
}

function changePrepCoursePage(delta) {
  currentPrepCoursePage += delta;
  renderPrepCourses();
}

function showPrepCoursesList() {
  document.getElementById('prepCoursesListSection')?.classList.remove('hidden');
  document.getElementById('prepCourseContentSection')?.classList.add('hidden');
  document.getElementById('prepBreadcrumbSep')?.classList.add('hidden');
  document.getElementById('prepBreadcrumbCurrent')?.classList.add('hidden');
}

function openPrepCourseContent(courseId) {
  const course = PREP_COURSES_DATA.find(item => item.id === courseId);
  if (!course) return;

  navigateToView('prep', false, { resetPrepList: false });
  setAddress(`prep/${getPrepCourseSlug(course)}`);
  document.getElementById('prepCoursesListSection')?.classList.add('hidden');
  document.getElementById('prepCourseContentSection')?.classList.remove('hidden');
  document.getElementById('prepBreadcrumbSep')?.classList.remove('hidden');
  const breadcrumb = document.getElementById('prepBreadcrumbCurrent');
  if (breadcrumb) {
    breadcrumb.textContent = course.title;
    breadcrumb.classList.remove('hidden');
  }

  const bodyEl = document.getElementById('prepCourseContentBody');
  if (bodyEl) {
    bodyEl.innerHTML = `
      <div class="text-xs font-semibold uppercase tracking-wider text-coursera-blue">${escapeHtml(course.type)} pathway</div>
      <h1 class="mt-2 text-2xl sm:text-3xl font-bold text-coursera-ink tracking-tight">${escapeHtml(course.title)}</h1>
      <div class="mt-2 text-sm text-coursera-muted">${escapeHtml(course.institution)}</div>
      <div class="mt-3 text-sm text-coursera-muted">Career pathways: ${escapeHtml(course.careers.slice(0, 5).join(', '))}${course.careers.length > 5 ? ` +${course.careers.length - 5} more` : ''}</div>
      <button type="button" data-action-click="action97" data-action-value="${escapeHtml(course.id)}" class="mt-5 rounded-lg bg-coursera-blue px-4 py-2.5 text-sm font-semibold text-white">Contribute</button>
      <section id="prepContributionDisplay" class="mt-6 border-t border-coursera-border pt-5">${renderMergedPrepContributions(course)}</section>
      <section id="prepContributionFlow" class="hidden"></section>
    `;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// -----------------------------------------------------------------------
// 6. GUIDES, FAQS & ROLE CONFIRMATION
// -----------------------------------------------------------------------
function renderFacultyGrid() {
  const grid = document.getElementById('facultyGrid');
  if (!grid) return;

  grid.innerHTML = FACULTY_DATA.map(item => `
    <article class="bg-white border border-coursera-border rounded-xl p-5 flex flex-col justify-between">
      <div>
        <div class="text-xs font-semibold text-coursera-muted">${escapeHtml(item.university)}</div>
        <h3 class="mt-1 text-base sm:text-lg font-bold text-coursera-ink leading-snug">
          ${escapeHtml(item.degree)}
        </h3>
      </div>
      <div class="mt-5 pt-4 border-t border-coursera-border flex items-center gap-3.5">
        <div class="w-11 h-11 rounded-full ${escapeHtml(item.avatarBg)} text-white font-bold text-sm flex items-center justify-center shrink-0">
          ${escapeHtml(item.initials)}
        </div>
        <div class="min-w-0">
          <div class="text-sm font-bold text-coursera-ink truncate">${escapeHtml(item.name)}</div>
          <div class="text-xs text-coursera-muted line-clamp-2 leading-snug">${escapeHtml(item.role)}</div>
        </div>
      </div>
    </article>
  `).join('');
}

function renderFaqs() {
  const container = document.getElementById('faqListContainer');
  if (!container) return;

  const visibleFaqs = showAllFaqs ? FAQ_DATA : FAQ_DATA.slice(0, 3);

  container.innerHTML = visibleFaqs.map((item, idx) => `
    <div class="bg-white">
      <button
        type="button"
        data-action-click="action79" data-action-value="${escapeHtml(idx)}"
        aria-expanded="false"
        id="faq-btn-${idx}"
        class="w-full px-5 py-4 flex items-center gap-3.5 text-left hover:bg-coursera-iceBg transition-colors"
      >
        <svg id="faq-icon-${idx}" class="w-4 h-4 text-coursera-inkSecondary shrink-0 transition-transform" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
        <span class="text-sm sm:text-base font-medium text-coursera-ink">${escapeHtml(item.q)}</span>
      </button>
      <div id="faq-panel-${idx}" class="hidden px-5 pb-4 pl-12 text-sm text-coursera-muted leading-relaxed">
        ${escapeHtml(item.a)}
      </div>
    </div>
  `).join('');

  const labelEl = document.getElementById('toggleAllFaqsLabel');
  if (labelEl) {
    labelEl.textContent = showAllFaqs
      ? 'Show fewer frequently asked questions'
      : 'Show all frequently asked questions';
  }
  document.getElementById('toggleAllFaqsChevron')?.classList.toggle('rotate-180', showAllFaqs);
}

function toggleSingleFaq(index) {
  const panel = document.getElementById(`faq-panel-${index}`);
  const icon = document.getElementById(`faq-icon-${index}`);
  const btn = document.getElementById(`faq-btn-${index}`);
  if (!panel) return;

  const isHidden = panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !isHidden);
  if (icon) icon.classList.toggle('rotate-180', isHidden);
  if (btn) btn.setAttribute('aria-expanded', String(isHidden));
}

function toggleAllFaqs() {
  showAllFaqs = !showAllFaqs;
  renderFaqs();
}

// -----------------------------------------------------------------------
// 7. CATEGORIES VIEW & SEARCH OVERLAY
// -----------------------------------------------------------------------
function renderCategoriesView() {
  const pillsContainer = document.getElementById('categoryPillsContainer');
  if (pillsContainer) {
    pillsContainer.innerHTML = CATEGORIES_LIST.map(cat => `
      <button
        type="button"
        data-action-click="action81" data-action-value="${escapeHtml(cat.name)}"
        class="inline-flex items-center gap-2 bg-white hover:bg-coursera-slateBg border border-coursera-borderStrong rounded-full px-4 py-2 text-sm font-medium text-coursera-ink transition-colors"
      >
        <svg class="w-4 h-4 text-coursera-inkSecondary shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          ${cat.icon}
        </svg>
        <span>${escapeHtml(cat.name)}</span>
      </button>
    `).join('');
  }

  renderPopularFilterBar();
  renderPopularCourses();
}

function renderPopularFilterBar() {
  const filters = ['All', 'Business', 'Data Science', 'Information Technology', 'Computer Science'];
  const bar = document.getElementById('popularFilterBar');
  if (!bar) return;

  bar.innerHTML = filters.map(f => {
    const isActive = f === activePopularCategory;
    return `
      <button
        type="button"
        data-action-click="action82" data-action-value="${escapeHtml(f)}"
        class="px-4 py-2 rounded-full text-sm font-medium transition-colors border ${
          isActive
            ? 'bg-coursera-ink text-white border-coursera-ink'
            : 'bg-white text-coursera-ink border-coursera-borderStrong hover:bg-coursera-slateBg'
        }"
      >
        ${escapeHtml(f)}
      </button>
    `;
  }).join('');
}

function selectPopularCategory(categoryName) {
  const supported = ['All', 'Business', 'Data Science', 'Information Technology', 'Computer Science'];
  activePopularCategory = supported.includes(categoryName) ? categoryName : 'All';
  renderPopularFilterBar();
  renderPopularCourses();
}

function renderPopularCourses() {
  const grid = document.getElementById('popularCoursesGrid');
  if (!grid) return;

  const items = activePopularCategory === 'All'
    ? POPULAR_COURSES
    : POPULAR_COURSES.filter(c => c.category === activePopularCategory);

  grid.innerHTML = items.map(course => `
    <article
      data-action-click="action83" data-action-value="${escapeHtml(course.title)}"
      class="cursor-pointer bg-white border border-coursera-border rounded-xl overflow-hidden hover:shadow-sm transition-shadow flex flex-col"
    >
      <div class="h-28 ${escapeHtml(course.bannerBg)} p-4 flex items-end justify-between text-white">
        <span class="text-xs font-semibold uppercase tracking-wider text-white/80">${escapeHtml(course.category)}</span>
        <span class="w-8 h-8 rounded-lg bg-white text-coursera-ink font-bold text-xs flex items-center justify-center">${escapeHtml(course.badge)}</span>
      </div>
      <div class="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div class="text-xs text-coursera-muted font-medium">${escapeHtml(course.provider)}</div>
          <h3 class="mt-1 text-sm font-bold text-coursera-ink leading-snug">${escapeHtml(course.title)}</h3>
        </div>
        <div class="mt-4 text-xs text-coursera-muted">${escapeHtml(course.meta)}</div>
      </div>
    </article>
  `).join('');
}

function openSearchOverlay() {
  const overlay = document.getElementById('searchOverlay');
  if (overlay) overlay.classList.remove('hidden');
  syncBodyScrollLock();
  setTimeout(() => document.getElementById('overlaySearchInput')?.focus(), 50);
}

function closeSearchOverlay() {
  const overlay = document.getElementById('searchOverlay');
  if (overlay) overlay.classList.add('hidden');
  syncBodyScrollLock();
}

function renderTrendingPills() {
  const row = document.getElementById('trendingPillsRow');
  if (!row) return;

  row.innerHTML = TRENDING_KEYWORDS.map(kw => `
    <button
      type="button"
      data-action-click="action84" data-action-value="${escapeHtml(kw)}"
      class="shrink-0 bg-white hover:bg-coursera-slateBg border border-coursera-borderStrong rounded-lg px-3.5 py-2 text-sm text-coursera-ink transition-colors"
    >
      ${escapeHtml(kw)}
    </button>
  `).join('');
}

function applyTrendingKeyword(keyword) {
  const input = document.getElementById('overlaySearchInput');
  if (!input) return;
  input.value = keyword;
  handleOverlaySearchInput();
}

function clearOverlaySearch() {
  const input = document.getElementById('overlaySearchInput');
  if (!input) return;
  input.value = '';
  handleOverlaySearchInput();
  input.focus();
}

function handleOverlaySearchInput() {
  const input = document.getElementById('overlaySearchInput');
  const clearBtn = document.getElementById('clearSearchTextBtn');
  const resultsSection = document.getElementById('liveSearchResultsSection');
  const resultsGrid = document.getElementById('liveSearchResultsGrid');
  const heading = document.getElementById('liveSearchHeading');
  if (!input || !resultsSection || !resultsGrid) return;

  const query = input.value.trim().toLowerCase();
  if (clearBtn) clearBtn.classList.toggle('hidden', query.length === 0);

  if (!query) {
    resultsSection.classList.add('hidden');
    return;
  }

  resultsSection.classList.remove('hidden');
  const careerMatches = [];
  const courseMatches = [];
  for (const role of CAREER_ROLES) {
    if (matchesCareerQuery(role, query)) {
      const fields = Array.isArray(role.fields) ? role.fields : [];
      careerMatches.push({
        provider: 'Career',
        title: role.name,
        meta: fields[0] || 'Tech career',
        kind: 'career',
        value: role.id
      });
    }
  }
  for (const course of PREP_COURSES_DATA) {
    const searchable = `${course.title} ${course.institution} ${course.careers.join(' ')}`.toLowerCase();
    if (textMatches(searchable, query)) {
      courseMatches.push({
        provider: `${course.type} pathway`,
        title: course.title,
        meta: course.institution,
        kind: 'prep',
        value: course.id
      });
    }
  }
  const total = careerMatches.length + courseMatches.length;
  // Up to 10 of each. If one group is short, the other fills the space.
  const careerLimit = Math.max(10, 20 - courseMatches.length);
  const shownCareers = careerMatches.slice(0, careerLimit);
  const matches = shownCareers.concat(courseMatches.slice(0, 20 - shownCareers.length));

  if (heading) {
    heading.textContent = `Results for "${query}" (showing ${matches.length} of ${total})`;
  }

  if (!matches.length) {
    resultsGrid.innerHTML = `
      <div class="col-span-full border border-coursera-border rounded-xl p-5 text-sm text-coursera-muted">
        No exact matches found. Try searching for <strong>python</strong>, <strong>business it</strong>, <strong>sql</strong>, or <strong>it support</strong>.
      </div>
    `;
    return;
  }

  resultsGrid.innerHTML = matches.map(m => `
    <button
      type="button"
      data-action-click="action103"
      data-action-value="${escapeHtml(m.value)}"
      data-action-kind="${escapeHtml(m.kind)}"
      class="text-left bg-white border border-coursera-border rounded-xl p-4 hover:shadow-sm transition-shadow"
    >
      <div class="text-xs text-coursera-muted">${escapeHtml(m.provider)}</div>
      <div class="mt-1 text-sm font-bold text-coursera-ink">${escapeHtml(m.title)}</div>
      <div class="mt-2 text-xs text-coursera-muted">${escapeHtml(m.meta)}</div>
    </button>
  `).join('');
}

// -----------------------------------------------------------------------
// 8. AI ASSISTANT CHAT LOGIC
// -----------------------------------------------------------------------
function updateAiSendButtonState() {
  const input = document.getElementById('aiPromptInput');
  const btn = document.getElementById('aiSendBtn');
  if (!input || !btn) return;
  const hasText = input.value.trim().length > 0;

  btn.disabled = !hasText;
  if (hasText) {
    btn.classList.remove('bg-slate-300');
    btn.classList.add('bg-coursera-blue', 'hover:bg-coursera-blueDark');
  } else {
    btn.classList.add('bg-slate-300');
    btn.classList.remove('bg-coursera-blue', 'hover:bg-coursera-blueDark');
  }
}

function handleChatSubmit(event) {
  event.preventDefault();
  const input = document.getElementById('aiPromptInput');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  updateAiSendButtonState();
  sendChatPrompt(text);
}

function sendChatPrompt(promptText) {
  const thread = document.getElementById('chatThreadContainer');
  if (!thread) return;

  const userNode = document.createElement('div');
  userNode.className = 'flex justify-end';
  userNode.innerHTML = `
    <div class="bg-coursera-slateBg text-coursera-ink text-sm sm:text-base rounded-xl px-4 py-3 max-w-md">
      ${escapeHtml(promptText)}
    </div>
  `;
  thread.appendChild(userNode);

  const replyText = generateCoachReply(promptText);
  appendBotMessageToThread(replyText);
}

function appendBotMessageToThread(textContent) {
  const thread = document.getElementById('chatThreadContainer');
  if (!thread) return;
  lastAssistantMessage = String(textContent || '').replace(/\s+/g, ' ').trim();

  const botNode = document.createElement('div');
  botNode.className = 'space-y-3';
  botNode.innerHTML = `
    <p class="text-base text-coursera-ink leading-relaxed">${escapeHtml(lastAssistantMessage)}</p>
    <div class="flex items-center gap-4 text-coursera-inkSecondary">
      <button type="button" data-action-click="action33" data-copy-text="${escapeHtml(lastAssistantMessage)}" aria-label="Copy response" class="p-1.5 hover:text-coursera-ink rounded">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
        </svg>
      </button>
      <button type="button" data-action-click="action34" aria-label="Helpful" class="p-1.5 hover:text-coursera-ink rounded">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3" />
        </svg>
      </button>
      <button type="button" data-action-click="action35" aria-label="Not helpful" class="p-1.5 hover:text-coursera-ink rounded">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M10 15v4a3 3 0 003 3l4-9V2H5.72a2 2 0 00-2 1.7l-1.38 9a2 2 0 002 2.3H10zM17 2h3a2 2 0 012 2v7a2 2 0 01-2 2h-3" />
        </svg>
      </button>
    </div>
  `;
  thread.appendChild(botNode);
  scrollChatToBottom();
}

function generateCoachReply(prompt) {
  const lower = prompt.toLowerCase();
  const asksAboutBusinessIt =
    (lower.includes('business it') || lower.includes('business information technology')) &&
    (lower.includes('course') || lower.includes('qualification') || lower.includes('available') || lower.includes('study'));
  const mentionsContributionDetails =
    lower.includes('specific practical task') ||
    lower.includes('lecturers expect') ||
    lower.includes('beyond the basics');

  if (mentionsContributionDetails) {
    return 'Thanks for sharing your Diploma in Business Information Technology details, to avoid the exact same basics, can you please tell me what specific practical task, assignment, or tool did your lecturers expect you to do that goes beyond the basics?';
  }
  if (asksAboutBusinessIt) {
    if (!CAREER_DATA_OK || !PREP_COURSES_DATA.length) {
      return 'The career and qualification data is not loaded right now, so I cannot list specific Business IT programmes yet. Check that your career data file loaded, or try again later.';
    }
    const matchingCourses = PREP_COURSES_DATA.filter(course =>
      course.institution.toLowerCase().includes('university of johannesburg') &&
      (course.title.toLowerCase().includes('business information technology') ||
      (course.title.toLowerCase().includes('bcom') && course.title.toLowerCase().includes('information systems')))
    ).slice(0, 6);
    if (matchingCourses.length) {
      return `At the University of Johannesburg, common relevant options include ${matchingCourses.map(course => course.title).join(', ')}. Open the 1st Year Prep Guide to see institutions and compare the qualification details.`;
    }
    return 'I could not find a Business IT qualification for the University of Johannesburg in my list. Check the 1st Year Prep Guide or the university website.';
  }
  if (lower.includes('phone') || lower.includes('laptop')) {
    return 'You can start right on your phone! Digital basics, spreadsheets, business & systems concepts, and introductory web notes can all be read on a phone using minimal data.';
  }
  if (lower.includes('careers') || lower.includes('programming')) {
    return 'Tech includes roles beyond programming—such as IT support, networking, cybersecurity, data analysis, business/systems analysis, UI/UX design, and software testing.';
  }
  if (lower.includes('first year') || lower.includes('february')) {
    return 'Before your first year starts, practise organizing files, working with documents and spreadsheets, and learning basic logic so lectures feel familiar.';
  }
  if (lower.includes('certificate') || lower.includes('accredited')) {
    return 'No. Try-Tech is a free guide and practice space. It does not give accredited qualifications.';
  }
  return 'I can help you explore learning tracks, prepare for first year at university, or discover tech career paths. What would you like to check next?';
}

function scrollChatToBottom() {
  const thread = document.getElementById('chatThreadContainer');
  thread?.lastElementChild?.scrollIntoView({ block: 'end', behavior: 'smooth' });
}

function copyAssistantReply(element) {
  const text = element?.dataset.copyText || lastAssistantMessage;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(text)
      .then(() => showToast('Response copied to clipboard'))
      .catch(() => fallbackCopyText(text));
  } else {
    fallbackCopyText(text);
  }
}

function fallbackCopyText(text) {
  const temp = document.createElement('textarea');
  temp.value = text;
  temp.setAttribute('readonly', '');
  temp.style.position = 'fixed';
  temp.style.opacity = '0';
  document.body.appendChild(temp);
  try {
    temp.focus();
    temp.select();
    document.execCommand('copy');
    showToast('Response copied to clipboard');
  } catch (error) {
    console.error('Could not copy response.', error);
    showToast('Could not copy response');
  } finally {
    temp.remove();
  }
}

// -----------------------------------------------------------------------
// 9. ONBOARDING, LETTER AVATARS, CALENDAR PICKER & TOAST UTILITIES
// -----------------------------------------------------------------------
const LEARNER_STORAGE_KEY = 'try_tech_learner_profile_v1';

const LETTER_AVATAR_COLORS = {
  A: '#D93025', B: '#1A73E8', C: '#0F9D58', D: '#E37400', E: '#188038',
  F: '#8E24AA', G: '#00897B', H: '#3949AB', I: '#4338CA', J: '#039BE5',
  K: '#C2185B', L: '#689F38', M: '#7B1FA2', N: '#0056D2', O: '#EF6C00',
  P: '#6A1B9A', Q: '#00838F', R: '#C62828', S: '#2E7D32', T: '#00695C',
  U: '#283593', V: '#5E35B1', W: '#4E342E', X: '#AD1457', Y: '#B45309',
  Z: '#37474F'
};

function getAvatarColorForLetter(letter) {
  const upper = (letter || 'T').toUpperCase();
  return LETTER_AVATAR_COLORS[upper] || '#0056D2';
}

function getSavedLearnerProfile() {
  try {
    const raw = localStorage.getItem(LEARNER_STORAGE_KEY);
    if (!raw) return null;
    const profile = JSON.parse(raw);
    if (profile && Object.prototype.hasOwnProperty.call(profile, 'dob')) {
      delete profile.dob;
      localStorage.setItem(LEARNER_STORAGE_KEY, JSON.stringify(profile));
    }
    return profile;
  } catch (e) {
    return null;
  }
}

function applyLearnerProfileToUI(profile) {
  if (!profile || !profile.name) return;
  const cleanName = profile.name.trim();
  const firstName = cleanName.split(/\s+/)[0] || cleanName;
  const initial = cleanName.charAt(0).toUpperCase() || 'T';

  const drawerNameEl = document.getElementById('drawerUserName');
  const drawerInitialEl = document.getElementById('drawerAvatarInitial');
  const aiGreetingEl = document.getElementById('aiGreetingText');

  if (drawerNameEl) drawerNameEl.textContent = cleanName;
  if (drawerInitialEl) {
    drawerInitialEl.textContent = initial;
    drawerInitialEl.style.backgroundColor = getAvatarColorForLetter(initial);
  }

  if (aiGreetingEl) {
    const updatedGreeting = `Hi ${firstName}! I'm Try-Tech Coach, your personal learning guide. Ask me about learning tracks, university preparation, or tech careers. What would you like to explore today?`;
    aiGreetingEl.textContent = updatedGreeting;
    lastAssistantMessage = updatedGreeting;
  }
}

function openOnboardingModal(prefillExisting = false) {
  const overlay = document.getElementById('onboardingOverlay');
  if (!overlay) return;
  const existing = getSavedLearnerProfile();
  const nameInput = document.getElementById('onboardNameInput');
  if (nameInput) {
    nameInput.value = prefillExisting && existing ? (existing.name || '').slice(0, 40) : '';
  }
  overlay.classList.remove('hidden');
  syncBodyScrollLock();
  setTimeout(() => nameInput?.focus(), 50);
}

function completeLearnerOnboarding(event) {
  event.preventDefault();
  const nameInput = document.getElementById('onboardNameInput');
  const errEl = document.getElementById('onboardingErrorMsg');
  const nameVal = (nameInput?.value || '').trim().slice(0, 40);

  if (!nameVal) {
    if (errEl) {
      errEl.textContent = 'Please enter your name.';
      errEl.classList.remove('hidden');
    }
    return;
  }
  errEl?.classList.add('hidden');

  const profile = { name: nameVal };
  try {
    localStorage.setItem(LEARNER_STORAGE_KEY, JSON.stringify(profile));
  } catch (e) {
    // Ignore storage errors
  }

  applyLearnerProfileToUI(profile);
  document.getElementById('onboardingOverlay')?.classList.add('hidden');
  syncBodyScrollLock();
  showToast(`Welcome to Try-Tech, ${nameVal.split(/\s+/)[0]}!`);
}

let toastTimeout = null;
function showToast(message) {
  const banner = document.getElementById('toastBanner');
  const msgEl = document.getElementById('toastMessage');
  if (!banner || !msgEl) return;
  msgEl.textContent = message;
  banner.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    banner.classList.add('hidden');
  }, 3000);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// -----------------------------------------------------------------------
// 10. SPLASH SCREEN & INITIALIZATION
// -----------------------------------------------------------------------
let splashFadeTimer = null;
let splashHideTimer = null;
let splashTypingStartTimer = null;
let splashTypingInterval = null;

function hideSplashScreen() {
  const splash = document.getElementById('splashScreen');
  if (!splash) return;
  clearTimeout(splashFadeTimer);
  clearTimeout(splashHideTimer);
  clearTimeout(splashTypingStartTimer);
  clearInterval(splashTypingInterval);
  if (!getSavedLearnerProfile()) {
    openOnboardingModal(false);
  }
  splash.classList.add('fade-out');
  splashHideTimer = setTimeout(() => splash.classList.add('hidden'), 460);
}
window.hideSplashScreen = hideSplashScreen;

function playSplashAnimation() {
  const splash = document.getElementById('splashScreen');
  const typedEl = document.getElementById('splashTypedText');
  if (!splash) return;

  clearTimeout(splashFadeTimer);
  clearTimeout(splashHideTimer);
  clearTimeout(splashTypingStartTimer);
  clearInterval(splashTypingInterval);

  const sloganText = 'Build your future, one try at a time.';
  if (typedEl) {
    typedEl.textContent = '';
  }

  splash.classList.remove('hidden', 'fade-out');

  splashTypingStartTimer = setTimeout(() => {
    let charIndex = 0;
    const stepDelayMs = Math.max(36, Math.floor(1750 / sloganText.length));
    splashTypingInterval = setInterval(() => {
      charIndex += 1;
      if (typedEl) {
        typedEl.textContent = sloganText.slice(0, charIndex);
      }
      if (charIndex >= sloganText.length) {
        clearInterval(splashTypingInterval);

        splashFadeTimer = setTimeout(() => {
          if (!getSavedLearnerProfile()) {
            openOnboardingModal(false);
          }
          splash.classList.add('fade-out');
          splashHideTimer = setTimeout(() => {
            splash.classList.add('hidden');
          }, 460);
        }, 1000);
      }
    }, stepDelayMs);
  }, 420);
}

window.addEventListener('DOMContentLoaded', () => {
  const savedProfile = getSavedLearnerProfile();
  if (savedProfile) {
    applyLearnerProfileToUI(savedProfile);
  }
  playSplashAnimation();
  renderDegreeList(DEGREES_DATA);
  syncCareerFieldOptions();
  document.getElementById('degreeSearchInput')?.addEventListener('input', applyDegreeFilters);
  renderCareerRoleList();
  document.getElementById('careerSearchInput')?.addEventListener('input', () => {
    currentCareerPage = 1;
    renderCareerRoleList();
  });
  document.getElementById('careerFieldFilter')?.addEventListener('change', () => {
    currentCareerPage = 1;
    renderCareerRoleList();
  });
  renderPrepCourses();
  renderFacultyGrid();
  renderFaqs();
  renderCategoriesView();
  renderTrendingPills();
  if (!location.hash) history.replaceState(null, '', '#degrees');
  renderRoute();
});

window.addEventListener('popstate', renderRoute);

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    const legalModal = document.getElementById('legalNoticeModal');
    const searchOverlay = document.getElementById('searchOverlay');
    const splashScreen = document.getElementById('splashScreen');
    const navDrawer = document.getElementById('navDrawerOverlay');
    const onboardingOverlay = document.getElementById('onboardingOverlay');

    if (legalModal && !legalModal.classList.contains('hidden')) {
      legalModal.classList.add('hidden');
      syncBodyScrollLock();
    } else if (searchOverlay && !searchOverlay.classList.contains('hidden')) {
      closeSearchOverlay();
    } else if (splashScreen && !splashScreen.classList.contains('hidden')) {
      hideSplashScreen();
    } else if (navDrawer && !navDrawer.classList.contains('hidden')) {
      closeNavDrawer();
    } else if (onboardingOverlay && !onboardingOverlay.classList.contains('hidden') && getSavedLearnerProfile()) {
      onboardingOverlay.classList.add('hidden');
      syncBodyScrollLock();
    }
  }
  if ((event.key === 'Enter' || event.key === ' ') && event.target?.matches?.('[role="button"][data-action-click="action78"]')) {
    event.preventDefault();
    event.target.click();
  }
});

function showLegalNotice(title, text) {
  let modal = document.getElementById('legalNoticeModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'legalNoticeModal';
    modal.className = 'fixed inset-0 z-[95] bg-coursera-ink/40 p-4 flex items-center justify-center';
    modal.innerHTML = `
      <div role="dialog" aria-modal="true" aria-labelledby="legalNoticeTitle" class="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <h2 id="legalNoticeTitle" class="text-xl font-bold text-coursera-ink"></h2>
        <p id="legalNoticeText" class="mt-3 text-sm leading-relaxed text-coursera-inkSecondary"></p>
        <button type="button" id="closeLegalNoticeBtn" class="mt-5 rounded-lg bg-coursera-blue px-4 py-2 text-sm font-semibold text-white">Close</button>
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', event => {
      if (event.target === modal) {
        modal.classList.add('hidden');
        syncBodyScrollLock();
      }
    });
    document.getElementById('closeLegalNoticeBtn').addEventListener('click', () => {
      modal.classList.add('hidden');
      syncBodyScrollLock();
    });
  }
  document.getElementById('legalNoticeTitle').textContent = title;
  document.getElementById('legalNoticeText').textContent = text;
  modal.classList.remove('hidden');
  syncBodyScrollLock();
}

const PAGE_EVENT_ACTIONS = Object.freeze({
  action0: function (event) { completeLearnerOnboarding(event); },
  action7: function () { navigateToView('degrees'); },
  action9: function () { toggleAiView(); },
  action11: function () { openSearchOverlay(); },
  action12: function () { openCareerExplorer(); },
  action13: function () { applyDegreeFilters(); },
  action14: function () { resetDegreeFilters(); },
  action15: function () { changeDegreePage(currentDegreePage - 1); },
  action16: function () { changeDegreePage(currentDegreePage + 1); },
  action17: function () { navigateToView('prep'); },
  action18: function () { navigateToView('categories'); },
  action19: function () { quickFilterByField('IT Support & Hardware Operations'); },
  action20: function () { quickFilterByField('Software & Application Development'); },
  action21: function () { quickFilterByField('Data, Analytics & Artificial Intelligence'); },
  action22: function () { quickFilterByField('Networking & Telecommunications'); },
  action23: function () { toggleAllFaqs(); },
  action27: function () { navigateToView(previousMainView || 'degrees'); },
  action28: function () { sendChatPrompt('What courses are available in Business IT at University of Johannesburg?'); },
  action29: function () { sendChatPrompt('I only have a phone and no laptop. What can I learn first?'); },
  action30: function () { sendChatPrompt('What IT careers exist besides programming?'); },
  action31: function () { sendChatPrompt('What should I practise before first year at university?'); },
  action33: function (event, element) { copyAssistantReply(element); },
  action34: function () { showToast('Thanks for your feedback!'); },
  action35: function () { showToast('Feedback recorded. We will improve this answer.'); },
  action36: function () { scrollChatToBottom(); },
  action37: function (event) { handleChatSubmit(event); },
  action38: function () { updateAiSendButtonState(); },
  action39: function (event) {
    event.preventDefault();
    showLegalNotice('Try-Tech Privacy Notice', 'Try-Tech saves only the first name entered during onboarding on this device. Study contributions are saved on this device until internet sharing is enabled. No account or date of birth is required.');
  },
  action40: function () { navigateToView('prep'); },
  action44: function (event) { event.preventDefault(); showToast('About Try-Tech'); },
  action45: function (event) { event.preventDefault(); navigateToView('degrees'); },
  action46: function (event) { event.preventDefault(); navigateToView('prep'); },
  action47: function (event) { event.preventDefault(); navigateToView('categories'); },
  action48: function (event) { event.preventDefault(); showToast('Learners'); },
  action49: function (event) { event.preventDefault(); showToast('Student & Career Guides'); },
  action50: function (event) {
    event.preventDefault();
    showLegalNotice('Terms of Use', 'Try-Tech is a free educational guide. Programme details and admission requirements can change; confirm current information directly with the institution. Learning content is provided for guidance and is not a formal qualification.');
  },
  action51: function (event) {
    event.preventDefault();
    showLegalNotice('Try-Tech Privacy Notice', 'Your first name is saved only in browser storage on this device. You can change or remove it through the profile controls. Contributed student notes are stored locally until a future online sharing service is connected.');
  },
  action52: function (event) { event.preventDefault(); showToast('Help Center'); },
  action53: function (event) { event.preventDefault(); showToast('Accessibility'); },
  action54: function (event, element) { if (event.target === element) closeNavDrawer(); },
  action55: function () { closeNavDrawer(); },
  action56: function () { closeNavDrawer(); openOnboardingModal(true); },
  action57: function () { closeNavDrawer(); navigateToView('categories'); },
  action59: function () { closeNavDrawer(); navigateToView('prep'); },
  action60: function () { closeNavDrawer(); openOnboardingModal(true); },
  action61: function () { closeNavDrawer(); openSearchOverlay(); },
  action62: function () { closeNavDrawer(); openCareerExplorer(); },
  action63: function () { closeNavDrawer(); navigateToView('universities'); },
  action70: function () { handleOverlaySearchInput(); },
  action71: function () { clearOverlaySearch(); },
  action72: function () { closeSearchOverlay(); },
  action77: function (event, element) { changeDegreePage(Number(element.dataset.actionValue)); },
  action78: function (event, element) { openPrepCourseContent(element.dataset.actionValue); },
  action97: function (event, element) { openPrepContribution(element.dataset.actionValue); },
  action98: function (event, element) { updateContributionModuleCount(element); },
  action99: function (event, element) { updateContributionModuleName(element); },
  action100: function () { advancePrepContribution(false); },
  action101: function () { advancePrepContribution(true); },
  action102: function () { cancelPrepContribution(); },
  action94: function () { updatePrepCourseSearch(); },
  action95: function () { changePrepCoursePage(-1); },
  action96: function () { changePrepCoursePage(1); },
  action79: function (event, element) { toggleSingleFaq(Number(element.dataset.actionValue)); },
  action81: function (event, element) { selectPopularCategory(element.dataset.actionValue); },
  action82: function (event, element) { selectPopularCategory(element.dataset.actionValue); },
  action83: function (event, element) { showToast(`Selected: ${element.dataset.actionValue}`); },
  action84: function (event, element) { applyTrendingKeyword(element.dataset.actionValue); },
  action85: function () { closeSearchOverlay(); navigateToView('categories'); },
  action88: function (event, element) { openCareerRole(element.dataset.actionValue); },
  action89: function () { showCareerList(); },
  action90: function () { openCareerLessons(); },
  action91: function () { returnToCareerDetail(); },
  action103: function (event, element) {
    closeSearchOverlay();
    if (element.dataset.actionKind === 'career') {
      openCareerRole(element.dataset.actionValue);
    } else {
      openPrepCourseContent(element.dataset.actionValue);
    }
  },
  action105: function (event, element) {
    openPrepCourseContent(element.dataset.actionValue);
  },
  action106: function (event) { event.preventDefault(); navigateToView('prep'); },
  action107: function () { closeNavDrawer(); navigateToView('categories'); },
  action104: function () {
    changeCareerPage(-1);
  },
  action108: function () { changeCareerPage(1); },
  action92: function () { renderCareerRoleList(); }
});

['click', 'change', 'input', 'submit'].forEach(eventName => {
  document.addEventListener(eventName, event => {
    const element = event.target && typeof event.target.closest === 'function'
      ? event.target.closest(`[data-action-${eventName}]`)
      : null;
    if (!element) return;
    const action = PAGE_EVENT_ACTIONS[element.getAttribute(`data-action-${eventName}`)];
    if (action) action(event, element);
  });
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js')
      .catch((error) => console.error('Service worker registration failed.', error));
  });
}

window.addEventListener('offline', () => showToast('You are offline. The app and career guides still work.'));
window.addEventListener('online', () => showToast('You are back online.'));