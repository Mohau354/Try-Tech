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
    a: 'No. Learners can start exploring right away. If you contribute, your answers are shared without your name. See the Privacy Notice.' }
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
let currentDegreePage = 1;
let selectedCareerRoleId = null;
const DEGREES_PER_PAGE = 20;
const CAREERS_PER_PAGE = 10;
let currentCareerPage = 1;
let showAllFaqs = false;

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
    const known = ['degrees', 'universities'];
    navigateToView(known.includes(view) ? view : 'degrees', false);
  }
}

function navigateToView(viewName, pushHistory = true, options = {}) {
  const { resetPrepList = true } = options;
  if (pushHistory) setAddress(viewName);
  currentMainView = viewName;

  ['degrees', 'universities', 'role', 'prep', 'lessons'].forEach(id => {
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
    footer.classList.remove('hidden');
  }

  syncBodyScrollLock();
  window.scrollTo({ top: 0, behavior: 'smooth' });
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

  return DEGREES_DATA
    .filter(item => field === 'all' || item.fields.includes(field))
    .map(item => ({ item, score: courseScore(item.title, item.university, item.careers, query) }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(entry => entry.item);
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

// Course search: every related course shows, the closest first.
const SEARCH_SKIP_WORDS = new Set(['in', 'and', 'of', 'the', 'for', 'a', 'an', 'to', 'with', 'become']);
const SEARCH_DEGREE_WORDS = new Set(['bsc', 'bcom', 'beng', 'bachelor', 'diploma', 'degree', 'certificate', 'higher', 'national']);

function courseScore(title, institution, careers, query) {
  if (!query) return 1;
  const words = text => text.toLowerCase().split(/[^a-z0-9#+]+/).filter(word => word && !SEARCH_SKIP_WORDS.has(word));
  const squash = text => words(text).join('');
  const asked = words(query);
  const glued = squash(query);
  if (!glued) return 0;
  // Works with or without spaces between the words.
  const found = word => asked.some(q => q === word || (q.length >= 3 && word.startsWith(q) && !(q === 'java' && word.startsWith('javascript'))) ||
    (word.length >= 4 && q.length >= word.length + 2 && q.includes(word)));
  const points = (text, weight) => new Set(words(text)).size === 0 ? 0 :
    [...new Set(words(text))].filter(found).reduce((sum, word) => sum + (SEARCH_DEGREE_WORDS.has(word) ? 0.2 : weight), 0);
  let score = points(title, 10) + points(institution, 3);
  if (squash(title).includes(glued) || gluedMatch(title, query)) score += 100;
  if (score) {
    // Among close matches, the plainest title comes first.
    const core = words(title).filter(word => !SEARCH_DEGREE_WORDS.has(word)).join('');
    const forms = [core, core.replace('informationtechnology', 'it')];
    if (forms.includes(glued)) score += 80;
    else if (forms.some(form => form.startsWith(glued))) score += 40;
    score -= Math.min(words(title).length, 40) * 0.5;
  }
  if (!score && careers.some(career => textMatches(career, query) || gluedMatch(career, query))) score = 0.1;
  return score;
}

// Finds "computerscience" in "Computer Science", and "businessit" in "Business Information Technology".
function gluedMatch(text, query) {
  const glued = query.toLowerCase().replace(/[^a-z0-9#+]/g, '');
  if (glued.length < 4) return false;
  const lower = String(text || '').toLowerCase();
  return [lower, lower.replace(/information technology/g, 'it')].some(version => {
    const all = version.split(/[^a-z0-9#+]+/).filter(Boolean);
    return [all, all.filter(word => !SEARCH_SKIP_WORDS.has(word))].some(words =>
      words.some((word, start) => {
        const rest = words.slice(start).join('');
        return [glued, glued.replace(/and/g, '')].some(form => rest.startsWith(form)) && !(glued === 'java' && rest.startsWith('javascript'));
      }));
  });
}

// Higher scores show first: the career's name, then its other names, then the rest.
function careerScore(role, query) {
  if (!query) return 0;
  const name = String(role.name || '');
  if (name.toLowerCase() === query) return 4;
  if (textMatches(name, query) || gluedMatch(name, query)) return 3;
  const others = [].concat(role.otherNames || []);
  if (others.some(other => textMatches(other, query) || gluedMatch(other, query))) return 2;
  return 1;
}

function matchesCareerQuery(role, query) {
  if (!query) return true;
  const fields = Array.isArray(role.fields) ? role.fields.join(' ') : '';
  const otherNames = Array.isArray(role.otherNames)
    ? role.otherNames.join(' ')
    : (role.otherNames || '');
  const searchable = `${role.name || ''} ${role.summary || ''} ${role.pathways || ''} ${fields} ${otherNames}`.toLowerCase();
  return textMatches(searchable, query) || gluedMatch(searchable, query);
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
  }).sort((a, b) => careerScore(b, query) - careerScore(a, query));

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

// The subject a learner studies for a career: "Software Developer" -> "Software Development".
// If one reads badly, add it to LEARN_SUBJECT_FIXES with the career name exactly as in the data.
const LEARN_SUBJECT_FIXES = {
  'AI Research Scientist': 'AI Research',
  'NLP Research Scientist': 'NLP Research',
  'Quantum Research Scientist': 'Quantum Research',
  'IT Compliance Officer': 'IT Compliance',
  'Telecommunications Technician': 'Telecommunications Technology',
  'Fibre Optic Technician': 'Fibre Optics',
  'NOC (Network Operations Centre) Technician': 'Network Operations Centre (NOC) Operations',
  'Radio Frequency Technician': 'Radio Frequency Technology',
  'Wireless Network Specialist': 'Wireless Networking',
  'Electronic Equipment Technician': 'Electronic Equipment Maintenance',
  'Data Centre Technician': 'Data Centre Technology',
  'Data Centre Capacity Planner': 'Data Centre Capacity Planning',
  'Automation Technician': 'Automation Technology',
  'SCADA Technician': 'SCADA Systems',
  'Medical Equipment Technician': 'Medical Equipment Maintenance',
  'Biomedical Equipment Technician': 'Biomedical Equipment Maintenance',
  'Audio Visual (AV) Technician': 'Audio Visual (AV) Technology',
  'Digital Twin Specialist': 'Digital Twins',
  'Data Analyst': 'Data Analytics', 'Manual Tester': 'Manual Testing',
  'Game Developer': 'Game Development', 'Game Programmer': 'Game Programming', 'Game QA Tester': 'Game Quality Assurance Testing',
  'Quality Assurance (QA) Analyst': 'Quality Assurance (QA)', 'QA Lead / Test Manager': 'QA Leadership and Test Management',
  'Test Analyst': 'Test Analysis', 'Usability Tester': 'Usability Testing', 'Statistician': 'Statistics',
  'Quantitative Analyst (Quant)': 'Quantitative Analysis', 'Penetration Tester (Ethical Hacker)': 'Penetration Testing (Ethical Hacking)',
  'Chief Information Security Officer (CISO)': 'Information Security Leadership', 'POPIA / Data Privacy Officer': 'POPIA and Data Privacy',
  'IT Auditor': 'IT Auditing', 'Cybersecurity Consultant': 'Cybersecurity Consulting',
  'Site Reliability Engineer (SRE)': 'Site Reliability Engineering (SRE)',
  'Fibre Optic Splicer': 'Fibre Optic Splicing', 'Fibre Optic Installer': 'Fibre Optic Installation',
  'Fibre Network Planner': 'Fibre Network Planning', 'Radio Frequency Planner': 'Radio Frequency Planning',
  'Tower Technician': 'Telecoms Tower Work', 'Telecoms Network Planner': 'Telecoms Network Planning',
  'Helpdesk Support Agent': 'Helpdesk Support', 'Service Desk Analyst': 'Service Desk Support',
  'Product Manager': 'Product Management', 'Product Owner': 'Product Ownership', 'Scrum Master': 'Scrum Mastery',
  'Agile Coach': 'Agile Coaching', 'Technical Project Coordinator': 'Technical Project Coordination',
  'Enterprise Resource Planning Specialist': 'Enterprise Resource Planning',
  'Technical Writer': 'Technical Writing', 'Game Artist': 'Game Art', 'Game Environment Artist': 'Game Environment Art',
  'Game Technical Artist': 'Technical Art for Games', 'Animation Technical Director': 'Animation Technical Direction',
  'Creative Technologist': 'Creative Technology', 'Cartographic Technologist': 'Cartography', 'Geomatics Technologist': 'Geomatics',
  'Video Production Technologist': 'Video Production Technology', 'Online Learning Technologist': 'Online Learning Technology',
  'Instructional Technology Designer': 'Instructional Technology Design', 'PLC Programmer': 'PLC Programming',
  'Chief Information Officer (CIO)': 'IT Leadership (CIO)', 'Chief Technology Officer (CTO)': 'Technology Leadership (CTO)',
  'IT Director / IT Manager': 'IT Management', 'Head of IT': 'IT Leadership', 'Head of Engineering': 'Engineering Leadership',
  'Head of Data': 'Data Leadership', 'Head of Cybersecurity': 'Cybersecurity Leadership',
  'Chief Data Officer (CDO)': 'Data Leadership (CDO)', 'Chief Digital Officer (CDO)': 'Digital Leadership (CDO)',
  'Chief AI Officer (CAIO)': 'AI Leadership (CAIO)', 'Software Engineering Director': 'Software Engineering Leadership',
  'Pre-Sales Engineer / Solutions Consultant': 'Pre-Sales Engineering and Solutions Consulting',
  'Computer Vision Engineer': 'Computer Vision', 'Natural Language Processing (NLP) Engineer': 'Natural Language Processing (NLP)',
  'Prompt Engineer': 'Prompt Engineering', 'Core Banking Specialist': 'Core Banking Systems',
  'Digital Banking Specialist': 'Digital Banking', 'Digital Payments Specialist': 'Digital Payments'
};

const LEARN_ENDINGS = [
  [/\bDeveloper\b/, 'Development'], [/\bEngineer\b/, 'Engineering'], [/\bAnalyst\b/, 'Analysis'],
  [/\bAdministrator\b/, 'Administration'], [/\bArchitect\b/, 'Architecture'], [/\bDesigner\b/, 'Design'],
  [/\bConsultant\b/, 'Consulting'], [/\bManager\b/, 'Management'], [/\bTester\b/, 'Testing'],
  [/\bScientist\b/, 'Science'], [/\bResearcher\b/, 'Research'], [/\bInvestigator\b/, 'Investigation'],
  [/\bModeller\b/, 'Modelling'], [/\bSpecialist\b/, ''], [/\bTechnician\b/, '']
];

function learnSubject(name) {
  if (LEARN_SUBJECT_FIXES[name]) return LEARN_SUBJECT_FIXES[name];
  // Change the last job word in the name, and keep anything in brackets.
  let best = null;
  for (const [word, subject] of LEARN_ENDINGS) {
    const match = word.exec(name.replace(/\([^)]*\)/g, text => ' '.repeat(text.length)));
    if (match && (!best || match.index > best.index)) best = { index: match.index, length: match[0].length, subject };
  }
  if (!best) return name;
  return (name.slice(0, best.index) + best.subject + name.slice(best.index + best.length)).replace(/\s+/g, ' ').trim();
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
          Learn ${escapeHtml(learnSubject(role.name))}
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
      <h1 class="mt-2 text-3xl sm:text-4xl font-bold text-coursera-ink tracking-tight">Learn ${escapeHtml(learnSubject(role.name))}</h1>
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

// -----------------------------------------------------------------------
// SHARED DATABASE (Supabase). The publishable key is made to be public.
// -----------------------------------------------------------------------
const SUPABASE_URL = 'https://epuxrhxwlhfwqtnrfkfk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_7h42ReU4LBb2SVphU1hoJg_6tgW1B6c';
const OUTBOX_KEY = 'try_tech_outbox_v1';
const SHARED_CACHE_KEY = 'try_tech_shared_v1';
const DEVICE_ID_KEY = 'try_tech_device_id_v1';
let outboxSending = null;

function readStored(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch (error) {
    return fallback;
  }
}

function writeStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('Could not save on this device.', error);
    return false;
  }
}

// A random id for this device. It holds nothing about the person.
function getDeviceId() {
  let id = readStored(DEVICE_ID_KEY, null);
  if (!id) {
    id = '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c =>
      (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
    writeStored(DEVICE_ID_KEY, id);
  }
  return id;
}

function getQualificationId(course) {
  return getPrepCourseSlug(course).slice(0, 300);
}

function databaseRequest(path, body) {
  const options = { headers: { apikey: SUPABASE_KEY } };
  if (body) {
    options.method = 'POST';
    options.headers['Content-Type'] = 'application/json';
    options.headers.Prefer = 'return=minimal';
    options.body = JSON.stringify(body);
  }
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, options);
}

// -----------------------------------------------------------------------
// MATCHING TOOL: finds answers that mean the same thing (all-MiniLM-L6-v2).
// -----------------------------------------------------------------------
// The engine files (version 3.7.5) are kept in the project's lib folder.
const MATCHER_FOLDER = new URL('./lib/', document.baseURI).href;
const MATCHER_MODEL = 'Xenova/all-MiniLM-L6-v2';
const MATCHER_READY_KEY = 'try_tech_matcher_ready_v1';
// How alike two answers must be (0 to 1). Change these after testing with real answers.
const MATCH_LEVELS = { module_name: 0.72, textbook: 0.85, focus: 0.66, tools: 0.9 };
let matcherPromise = null;

function loadMatcher() {
  if (!matcherPromise) {
    matcherPromise = (async () => {
      const library = await import(`${MATCHER_FOLDER}transformers.min.js`);
      library.env.backends.onnx.wasm.wasmPaths = MATCHER_FOLDER;
      const extract = await library.pipeline('feature-extraction', MATCHER_MODEL, { dtype: 'q8' });
      writeStored(MATCHER_READY_KEY, true);
      return async texts => (await extract(texts.map(text => text.toLowerCase()), { pooling: 'mean', normalize: true })).tolist();
    })().catch(error => {
      matcherPromise = null;
      throw error;
    });
  }
  return matcherPromise;
}

// "Programming 1" and "Programming 2" are different modules.
function levelTag(text) {
  return (normalizeContributionText(text).match(/\d+|\b(?:i|ii|iii|iv)\b/g) || [])
    .map(part => ({ i: '1', ii: '2', iii: '3', iv: '4' }[part] || part))
    .join('.');
}

// "SSW 01A1" is a module code, not a module name.
function isModuleCode(text) {
  return /^[a-z]{2,6}[ -]?\d{1,4}[a-z]?\d{0,2}$/i.test(String(text).trim());
}

// Gives each waiting answer the same group as a saved answer that means the same.
async function matchAnswers(queue) {
  const embed = await loadMatcher();
  for (const qualificationId of new Set(queue.filter(row => !row.matched).map(row => row.qualification_id))) {
    const response = await databaseRequest(`answers?select=*&qualification_id=eq.${encodeURIComponent(qualificationId)}&order=created_at`);
    if (!response.ok) throw new Error(`Database answered ${response.status}`);
    const saved = await response.json();
    const waiting = queue.filter(row => !row.matched && row.qualification_id === qualificationId);

    const findSame = async (row, candidates) => {
      const exact = candidates.find(item => normalizeContributionText(item.value_text) === normalizeContributionText(row.value_text));
      if (exact) return exact;
      const usable = candidates.filter(item => row.field !== 'module_name' || levelTag(item.value_text) === levelTag(row.value_text));
      if (!usable.length) return null;
      const [mine, ...others] = await embed([row.value_text, ...usable.map(item => item.value_text)]);
      let best = null;
      let bestScore = MATCH_LEVELS[row.field];
      others.forEach((other, index) => {
        const score = other.reduce((sum, value, i) => sum + value * mine[i], 0);
        if (score >= bestScore) {
          best = usable[index];
          bestScore = score;
        }
      });
      return best;
    };

    // Modules first, because the other answers belong to a module.
    const renamed = new Map();
    const taken = new Set();
    for (const row of waiting.filter(item => item.field === 'module_name')) {
      const same = await findSame(row, saved.filter(item => item.field === 'module_name' && !taken.has(item.module_key)));
      let key = same ? same.module_key : null;
      // A code is matched by what the module focuses on.
      if (!key) {
        const focus = waiting.find(item => item.field === 'focus' && item.module_key === row.module_key);
        const others = saved.filter(item => item.field === 'focus' && !taken.has(item.module_key) &&
          saved.some(name => name.field === 'module_name' && name.module_key === item.module_key &&
            (isModuleCode(name.value_text) || isModuleCode(row.value_text))));
        const alike = focus ? await findSame(focus, others) : null;
        if (alike) key = alike.module_key;
      }
      key = key || row.module_key;
      renamed.set(row.module_key, key);
      taken.add(key);
    }
    for (const row of waiting) {
      if (row.field === 'hardest' || row.field === 'prepare_first') {
        row.group_key = renamed.get(row.group_key) || row.group_key;
      } else {
        row.module_key = renamed.get(row.module_key) || row.module_key;
        if (row.field === 'module_name') {
          row.group_key = row.module_key;
        } else {
          const same = await findSame(row, saved.filter(item => item.field === row.field && item.module_key === row.module_key));
          if (same) row.group_key = same.group_key;
        }
      }
      row.matched = true;
    }
  }
  return queue;
}

// Nobody contributes without the matching tool, so ask before downloading it.
async function startContribution(courseId) {
  const box = document.getElementById('prepContributionFlow');
  if (!box) return;
  const course = PREP_COURSES_DATA.find(item => item.id === courseId);
  if (course && hasContributed(course)) {
    showToast('You have already contributed.');
    return;
  }
  if (!navigator.onLine) {
    showToast('Connect to the internet to contribute.');
    return;
  }
  if (!document.getElementById('prepAdultCheck')?.checked) {
    showToast('Tick "I am 18 or older" to contribute.');
    return;
  }
  if (readStored(MATCHER_READY_KEY, false)) {
    await downloadAndContinue(courseId);
    return;
  }
  box.classList.remove('hidden');
  box.innerHTML = `
    <div class="mt-5 rounded-xl border border-coursera-border p-5">
      <h2 class="text-lg font-bold text-coursera-ink">One download before you contribute</h2>
      <p class="mt-2 text-sm text-coursera-inkSecondary">Try-Tech needs a free matching tool (up to about 45 MB). It compares your answers with other students' answers, so the same thing doesn't appear twice and the most agreed answer shows. It runs on your device, is downloaded once and uses your data.</p>
      <div class="mt-4 flex flex-wrap gap-2">
        <button type="button" data-action-click="action121" data-action-value="${escapeHtml(courseId)}" class="rounded-lg bg-coursera-blue px-4 py-2 text-sm font-semibold text-white">Download and continue</button>
        <button type="button" data-action-click="action122" class="rounded-lg border border-coursera-borderStrong px-4 py-2 text-sm font-semibold text-coursera-ink">Not now</button>
      </div>
    </div>
  `;
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function downloadAndContinue(courseId) {
  const box = document.getElementById('prepContributionFlow');
  if (!box) return;
  box.classList.remove('hidden');
  box.innerHTML = '<p class="mt-5 text-sm text-coursera-muted" role="status">Getting the matching tool ready. Please keep this page open.</p>';
  try {
    await loadMatcher();
  } catch (error) {
    console.error('Could not load the matching tool.', error);
    box.innerHTML = '<p class="mt-5 text-sm text-coursera-muted" role="alert">The download did not finish, so you cannot contribute yet. Check your connection and tap Contribute to try again.</p>';
    const reason = document.createElement('p');
    reason.className = 'mt-2 text-xs text-coursera-muted';
    reason.textContent = `Reason: ${error?.message || error}`;
    box.appendChild(reason);
    return;
  }
  if (document.getElementById('prepContributionFlow') === box) openPrepContribution(courseId);
}

function buildContributionRows(course, draft) {
  const base = { qualification_id: getQualificationId(course), contributor_id: getDeviceId() };
  const rows = [];
  const add = (field, value, moduleKey, semester, groupKey) => {
    const text = String(value || '').trim().replace(/\s+/g, ' ').slice(0, 150);
    if (!text) return;
    rows.push({
      ...base,
      field,
      value_text: text,
      module_key: moduleKey,
      semester: semester || null,
      group_key: (groupKey || normalizeContributionText(text)).slice(0, 150)
    });
  };
  const keyOf = name => normalizeContributionText(name).slice(0, 100);
  for (const module of draft.modules) {
    const key = keyOf(module.name);
    if (!key) continue;
    add('module_name', module.name, key, module.semester);
    if (module.alternative && rows.length) rows[rows.length - 1].is_alternative = true;
    add('textbook', module.textbook, key, module.semester);
    add('focus', module.focus, key, module.semester);
  }
  for (const [field, chosen] of [['hardest', draft.hardestModule], ['prepare_first', draft.prepareFirst]]) {
    const match = draft.modules.find(module => keyOf(module.name) === keyOf(chosen));
    if (match) add(field, match.name, '', null, keyOf(match.name));
  }
  add('tools', draft.tools, '', null);
  return rows;
}

// Sends waiting answers one at a time. Anything not sent stays for later.
function sendOutbox() {
  if (outboxSending) return outboxSending;
  outboxSending = (async () => {
    const result = { sent: 0, repeated: 0, rejected: 0, waiting: 0 };
    let queue = readStored(OUTBOX_KEY, []);
    while (queue.length && navigator.onLine) {
      let response;
      try {
        if (!queue[0].matched) {
          await matchAnswers(queue);
          writeStored(OUTBOX_KEY, queue);
        }
        const { matched, ...row } = queue[0];
        response = await databaseRequest('contributions', row);
      } catch (error) {
        console.error('Could not send yet.', error);
        break;
      }
      if (response.ok) result.sent += 1;
      else if (response.status === 409) result.repeated += 1;
      else if (response.status === 400 && !(await response.clone().text()).includes('is_alternative')) result.rejected += 1;
      else break;
      queue = readStored(OUTBOX_KEY, []).slice(1);
      writeStored(OUTBOX_KEY, queue);
    }
    result.waiting = queue.length;
    return result;
  })().finally(() => { outboxSending = null; });
  return outboxSending;
}

async function refreshSharedNotes(course) {
  if (!navigator.onLine) return;
  const id = getQualificationId(course);
  try {
    const response = await databaseRequest(`winners?select=*&qualification_id=eq.${encodeURIComponent(id)}`);
    if (!response.ok) throw new Error(`Database answered ${response.status}`);
    const rows = await response.json();
    const cache = readStored(SHARED_CACHE_KEY, {});
    cache[id] = { rows, updated: new Date().toISOString() };
    writeStored(SHARED_CACHE_KEY, cache);
    showSharedNotes(course, rows, cache[id].updated);
  } catch (error) {
    console.error('Could not load student notes.', error);
    showSharedNotes(course, null, null, true);
  }
}

function showSharedNotes(course, rows, updated, failed) {
  const section = document.getElementById('prepContributionDisplay');
  if (!section || section.dataset.qualification !== getQualificationId(course)) return;
  section.innerHTML = renderSharedNotes(course, rows, updated, failed);
}

function renderSharedNotes(course, rows, updated, failed) {
  const cached = readStored(SHARED_CACHE_KEY, {})[getQualificationId(course)];
  const list = rows || cached?.rows || [];
  const when = updated || cached?.updated;
  const header = '<h3 class="text-lg font-bold text-coursera-ink">Student contributions</h3><small class="mt-2 block text-sm text-coursera-muted">This comes from students, not from the university.</small>';
  const problem = failed
    ? '<p class="mt-2 text-sm text-coursera-muted">Could not reach the shared notes just now. Please try again later.</p>'
    : '';
  if (!list.length) {
    return `${header}${problem}<p class="mt-3 text-sm text-coursera-muted">${when ? 'No student contributions yet.' : 'Connect to the internet to load student notes.'}</p>`;
  }

  const modules = new Map();
  for (const row of list) {
    if (!['module_name', 'textbook', 'focus'].includes(row.field)) continue;
    const module = modules.get(row.module_key) || { name: row.module_key, semester: row.semester, details: [] };
    if (row.field === 'module_name') {
      module.name = row.value_text;
      module.semester = row.semester;
      module.alternative = row.is_alternative;
    } else {
      const label = row.field === 'textbook' ? 'Textbook' : 'Focus';
      module.details.push(`<li>${label}: ${escapeHtml(row.value_text)}</li>`);
    }
    modules.set(row.module_key, module);
  }
  const card = module => `<li class="rounded-lg bg-coursera-slateBg p-3"><h4 class="font-semibold text-coursera-ink">${escapeHtml(module.name)}</h4><ul class="mt-1 space-y-1 text-sm text-coursera-inkSecondary">${module.details.join('')}</ul></li>`;
  const all = Array.from(modules.values());
  const moduleList = [1, 2].map(semester => {
    const group = (alternative, title) => {
      const items = all.filter(module => module.semester === semester && Boolean(module.alternative) === alternative);
      return items.length ? `<h5 class="mt-3 text-sm font-semibold text-coursera-muted">${title}</h5><ul class="mt-2 space-y-3">${items.map(card).join('')}</ul>` : '';
    };
    const inner = group(false, 'Compulsory modules') + group(true, 'Alternative modules (you choose)');
    return inner ? `<div class="mt-4"><h4 class="font-bold text-coursera-ink">Semester ${semester}</h4>${inner}</div>` : '';
  }).join('');
  const labels = { hardest: 'Often challenging', prepare_first: 'Suggested to prepare first', tools: 'Tools used' };
  const summary = list
    .filter(row => labels[row.field])
    .map(row => `<p class="mt-2 text-sm"><strong>${labels[row.field]}:</strong> ${escapeHtml(row.value_text)}</p>`)
    .join('');
  const count = Number(list[0].contributors);
  return `${header}${problem}<p class="mt-2 text-xs text-coursera-muted">Based on ${count} ${count === 1 ? 'student' : 'students'}. Last updated: ${escapeHtml(new Date(when).toLocaleDateString('en-ZA'))}</p>${moduleList}${summary}`;
}

// One contribution for each qualification on each device.
const CONTRIBUTED_KEY = 'try_tech_contributed_v1';

function hasContributed(course) {
  return readStored(CONTRIBUTED_KEY, []).includes(getQualificationId(course));
}

function setContributed(course, yes) {
  const id = getQualificationId(course);
  const list = readStored(CONTRIBUTED_KEY, []).filter(item => item !== id);
  writeStored(CONTRIBUTED_KEY, yes ? list.concat(id) : list);
}

// Also covers people who contributed before this was added.
async function checkContributed(course) {
  if (hasContributed(course) || !navigator.onLine) return;
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/has_contributed`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ qualification: getQualificationId(course), device: getDeviceId() })
    });
    if (response.ok && await response.json() === true) {
      setContributed(course, true);
      updateContributeButton();
    }
  } catch (error) {
    console.error('Could not check for an earlier contribution.', error);
  }
}

function updateContributeButton() {
  const button = document.getElementById('prepContributeButton');
  if (!button) return;
  const offline = !navigator.onLine;
  const course = PREP_COURSES_DATA.find(item => item.id === button.dataset.actionValue);
  const done = Boolean(course) && hasContributed(course);
  button.textContent = done ? 'You have already contributed' : 'Contribute';
  button.disabled = done;
  button.setAttribute('aria-disabled', String(done || offline));
  button.classList.toggle('opacity-40', done || offline);
  document.getElementById('prepAdultCheck')?.closest('label')?.classList.toggle('hidden', done);
  document.getElementById('prepContributeMessage').textContent =
    done ? 'Thank you for helping other students.' : offline ? 'Connect to the internet to contribute.' : '';
}

// One list of modules for each semester: compulsory ones and alternatives.
function sameGroup(module, semester, alternative) {
  return module.semester === semester && Boolean(module.alternative) === Boolean(alternative);
}

function countKey(semester, alternative) {
  return alternative ? `${semester}a` : String(semester);
}

function moduleExample(semester) {
  return semester === 2 ? 'System Software 01B1' : 'System Software 01A1';
}

function sortModules(a, b) {
  return a.semester - b.semester || Number(Boolean(a.alternative)) - Number(Boolean(b.alternative));
}

function currentContributionStep() {
  return getPrepContributionSteps()[prepContributionStepIndex];
}

function getContributionModuleNames(semester, alternative) {
  return prepContributionDraft.modules
    .filter(module => sameGroup(module, semester, alternative) && module.name.trim())
    .map(module => module.name.trim().replace(/\s+/g, ' '));
}

function getPrepContributionSteps() {
  const steps = [
    { type: 'semester', semester: 1, alternative: false },
    { type: 'semester', semester: 1, alternative: true },
    { type: 'semester', semester: 2, alternative: false },
    { type: 'semester', semester: 2, alternative: true }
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
  const alternative = currentContributionStep()?.alternative;
  const existing = prepContributionDraft.modules.filter(module => sameGroup(module, semester, alternative));
  container.innerHTML = Array.from({ length: count }, (_, index) => {
    const currentName = existing[index]?.name || previousNames[index] || '';
    return `<label class="block text-sm font-medium text-coursera-ink">Module ${index + 1}<input type="text" placeholder="e.g. ${moduleExample(semester)}" maxlength="80" value="${escapeHtml(currentName)}" data-action-input="action99" data-semester="${semester}" data-module-index="${index}" class="mt-1 w-full rounded-lg border border-coursera-borderStrong px-3 py-2 text-sm focus:outline-none focus:border-coursera-blue" /></label>`;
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
  prepContributionDraft.moduleCounts[countKey(semester, currentContributionStep()?.alternative)] = count;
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
    question = step.alternative
      ? `How many alternative modules are you doing in semester ${semester}? Enter 0 if none.`
      : `How many modules are you doing in semester ${semester}, excluding alternative modules?`;
    control = `
      <label for="prepContributionModuleCount" class="block text-sm font-medium text-coursera-ink">Number of modules</label>
      <input id="prepContributionModuleCount" type="number" min="0" max="40" step="1" value="${prepContributionDraft.moduleCounts[countKey(semester, step.alternative)] || 0}" data-action-input="action98" data-semester="${semester}" class="mt-1 w-full rounded-lg border border-coursera-borderStrong px-3 py-2 text-sm focus:outline-none focus:border-coursera-blue" />
      <div id="prepContributionCountError" class="mt-1 text-sm text-red-600" role="alert"></div>
      <p class="mt-2 text-sm text-coursera-muted">Write the full module name, not the code. For example, ${moduleExample(semester)}.</p>
      <div id="prepContributionModuleNames" class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">${getContributionModuleNames(semester, step.alternative).map((name, index) => `<label class="block text-sm font-medium text-coursera-ink">Module ${index + 1}<input type="text" placeholder="e.g. ${moduleExample(semester)}" maxlength="80" value="${escapeHtml(name)}" data-action-input="action99" data-semester="${semester}" data-module-index="${index}" class="mt-1 w-full rounded-lg border border-coursera-borderStrong px-3 py-2 text-sm focus:outline-none focus:border-coursera-blue" /></label>`).join('')}</div>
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
        ${prepContributionStepIndex > 0 ? '<button type="button" data-action-click="action123" class="rounded-lg border border-coursera-borderStrong px-4 py-2 text-sm font-semibold text-coursera-ink">Previous</button>' : ''}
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
    moduleCounts: {},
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
    prepContributionDraft.moduleCounts[countKey(semester, step.alternative)] = count;
    const existingBySemester = prepContributionDraft.modules.filter(module => sameGroup(module, semester, step.alternative));
    const updatedSemesterModules = names.map((name, index) => ({
      semester,
      alternative: step.alternative,
      name,
      textbook: existingBySemester[index]?.textbook || '',
      focus: existingBySemester[index]?.focus || ''
    }));
    prepContributionDraft.modules = [
      ...prepContributionDraft.modules.filter(module => !sameGroup(module, semester, step.alternative)),
      ...updatedSemesterModules
    ].sort(sortModules);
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
    prepContributionDraft.moduleCounts[countKey(step.semester, step.alternative)] = 0;
    prepContributionDraft.modules = prepContributionDraft.modules.filter(module => !sameGroup(module, step.semester, step.alternative));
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

// Goes back one question and keeps what was typed.
function previousPrepContribution() {
  if (!prepContributionDraft || prepContributionStepIndex === 0) return;
  const step = getPrepContributionSteps()[prepContributionStepIndex];
  // Module names are saved as they are typed, so only the other answers need saving here.
  if (step && step.type !== 'semester') captureContributionStepValue();
  prepContributionStepIndex -= 1;
  renderPrepContributionStep();
}

async function finishPrepContribution() {
  const draft = prepContributionDraft;
  const course = activePrepContributionCourse;
  if (!draft || !course) return;
  const rows = buildContributionRows(course, draft);
  if (!rows.length) {
    showToast('No contribution to save.');
    cancelPrepContribution();
    return;
  }
  if (!writeStored(OUTBOX_KEY, readStored(OUTBOX_KEY, []).concat(rows))) {
    showToast('Could not save your contribution on this device.');
    prepContributionStepIndex = Math.max(0, getPrepContributionSteps().length - 1);
    renderPrepContributionStep();
    return;
  }
  cancelPrepContribution();
  setContributed(course, true);
  updateContributeButton();
  showToast('Sending your notes...');
  const result = await sendOutbox();
  // If nothing was accepted, let them try again.
  if (result.rejected && !result.sent && !result.repeated && !result.waiting) {
    setContributed(course, false);
    updateContributeButton();
  }
  if (result.waiting) showToast('Saved. Your notes will be sent when the connection is back.');
  else if (result.rejected) showToast('Some answers were not accepted. Web links are not allowed.');
  else if (result.sent) showToast('Thank you. Your notes are shared.');
  else showToast('You have already answered these questions from this device.');
  refreshSharedNotes(course);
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
  const alternative = Boolean(currentContributionStep()?.alternative);
  const modules = prepContributionDraft.modules.filter(module => sameGroup(module, semester, alternative));
  while (modules.length <= index) {
    modules.push({ semester, alternative, name: '', textbook: '', focus: '' });
  }
  modules[index].name = input.value;
  prepContributionDraft.modules = [
    ...prepContributionDraft.modules.filter(module => !sameGroup(module, semester, alternative)),
    ...modules
  ].sort(sortModules);
}

function renderPrepCourses() {
  const grid = document.getElementById('prepCoursesGrid');
  if (!grid) return;

  const query = (document.getElementById('prepCourseSearch')?.value || '').trim().toLowerCase();
  const filteredCourses = PREP_COURSES_DATA
    .map(course => ({ course, score: courseScore(course.title, course.institution, course.careers, query) }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(entry => entry.course);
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
      <label class="mt-5 flex items-center gap-2 text-sm text-coursera-ink"><input type="checkbox" id="prepAdultCheck" /> I am 18 or older.</label>
      <button type="button" id="prepContributeButton" data-action-click="action97" data-action-value="${escapeHtml(course.id)}" class="mt-3 rounded-lg bg-coursera-blue px-4 py-2.5 text-sm font-semibold text-white">Contribute</button>
      <p id="prepContributeMessage" class="mt-2 text-sm text-coursera-muted" role="status"></p>
      <section id="prepContributionDisplay" data-qualification="${escapeHtml(getQualificationId(course))}" class="mt-6 border-t border-coursera-border pt-5">${renderSharedNotes(course)}</section>
      <section id="prepContributionFlow" class="hidden"></section>
    `;
  }
  updateContributeButton();
  checkContributed(course);
  refreshSharedNotes(course);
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
// 7. SEARCH OVERLAY
// -----------------------------------------------------------------------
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
  for (const role of [...CAREER_ROLES].sort((a, b) => careerScore(b, query) - careerScore(a, query))) {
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
  const rankedCourses = PREP_COURSES_DATA
    .map(course => ({ course, score: courseScore(course.title, course.institution, course.careers, query) }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score);
  for (const { course } of rankedCourses) {
    {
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
  const initial = cleanName.charAt(0).toUpperCase() || 'T';

  const drawerNameEl = document.getElementById('drawerUserName');
  const drawerInitialEl = document.getElementById('drawerAvatarInitial');

  if (drawerNameEl) drawerNameEl.textContent = cleanName;
  if (drawerInitialEl) {
    drawerInitialEl.textContent = initial;
    drawerInitialEl.style.backgroundColor = getAvatarColorForLetter(initial);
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
  renderTrendingPills();
  if (!location.hash) history.replaceState(null, '', '#degrees');
  renderRoute();
});

window.addEventListener('popstate', renderRoute);
window.addEventListener('online', () => { updateContributeButton(); sendOutbox(); });
window.addEventListener('offline', updateContributeButton);
window.addEventListener('load', () => sendOutbox());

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

const PRIVACY_NOTICE = `Who we are: Try-Tech is a free student project run by Mohau. Contact: mohauBtech@gmail.com.

Saved on your device: your first name, a random ID, your contribution status, pages for offline use, and the matching tool if you download it. Clearing your browser data removes these.

Shared when you contribute: your answers about a course, the random ID and the time. Other people can see the answers. We don't send your name. Answers are stored with Supabase.

Other services: GitHub hosts the app and Hugging Face provides the matching tool. They can see technical details such as your IP address.

Your choice: you don't have to contribute. Once you send your answers, you can't edit or delete them in the app. For questions about your information, email us. You may also complain to South Africa's Information Regulator.

Last updated: 30/12/2026.`;

const TERMS_OF_USE = `Try-Tech is a free guide run by Mohau. It is not a university and does not give qualifications.

Course information and student notes may be wrong or out of date, so confirm with the institution.

You must be 18 or older to contribute. Share only honest information about your course. Don't include names, contact details, links or anything offensive. We may remove any answer.

Contact: mohauBtech@gmail.com

Last updated: 30/12/2026.`;

function showLegalNotice(title, text) {
  let modal = document.getElementById('legalNoticeModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'legalNoticeModal';
    modal.className = 'fixed inset-0 z-[95] bg-coursera-ink/40 p-4 flex items-center justify-center';
    modal.innerHTML = `
      <div role="dialog" aria-modal="true" aria-labelledby="legalNoticeTitle" class="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <h2 id="legalNoticeTitle" class="text-xl font-bold text-coursera-ink"></h2>
        <p id="legalNoticeText" class="mt-3 text-sm leading-relaxed whitespace-pre-line text-coursera-inkSecondary"></p>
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
  action11: function () { openSearchOverlay(); },
  action12: function () { openCareerExplorer(); },
  action13: function () { applyDegreeFilters(); },
  action14: function () { resetDegreeFilters(); },
  action15: function () { changeDegreePage(currentDegreePage - 1); },
  action16: function () { changeDegreePage(currentDegreePage + 1); },
  action17: function () { navigateToView('prep'); },
  action19: function () { quickFilterByField('IT Support & Hardware Operations'); },
  action20: function () { quickFilterByField('Software & Application Development'); },
  action21: function () { quickFilterByField('Data, Analytics & Artificial Intelligence'); },
  action22: function () { quickFilterByField('Networking & Telecommunications'); },
  action23: function () { toggleAllFaqs(); },
  action39: function (event) {
    event.preventDefault();
    showLegalNotice('Try-Tech Privacy Notice', PRIVACY_NOTICE);
  },
  action40: function () { navigateToView('prep'); },
  action44: function (event) { event.preventDefault(); showToast('About Try-Tech'); },
  action45: function (event) { event.preventDefault(); navigateToView('degrees'); },
  action46: function (event) { event.preventDefault(); navigateToView('prep'); },
  action48: function (event) { event.preventDefault(); showToast('Learners'); },
  action49: function (event) { event.preventDefault(); showToast('Student & Career Guides'); },
  action50: function (event) {
    event.preventDefault();
    showLegalNotice('Terms of Use', TERMS_OF_USE);
  },
  action51: function (event) {
    event.preventDefault();
    showLegalNotice('Try-Tech Privacy Notice', PRIVACY_NOTICE);
  },
  action52: function (event) { event.preventDefault(); showToast('Help Center'); },
  action53: function (event) { event.preventDefault(); showToast('Accessibility'); },
  action54: function (event, element) { if (event.target === element) closeNavDrawer(); },
  action55: function () { closeNavDrawer(); },
  action56: function () { closeNavDrawer(); openOnboardingModal(true); },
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
  action97: function (event, element) { startContribution(element.dataset.actionValue); },
  action121: function (event, element) { downloadAndContinue(element.dataset.actionValue); },
  action122: function () { cancelPrepContribution(); },
  action98: function (event, element) { updateContributionModuleCount(element); },
  action99: function (event, element) { updateContributionModuleName(element); },
  action100: function () { advancePrepContribution(false); },
  action101: function () { advancePrepContribution(true); },
  action102: function () { cancelPrepContribution(); },
  action94: function () { updatePrepCourseSearch(); },
  action95: function () { changePrepCoursePage(-1); },
  action96: function () { changePrepCoursePage(1); },
  action79: function (event, element) { toggleSingleFaq(Number(element.dataset.actionValue)); },
  action84: function (event, element) { applyTrendingKeyword(element.dataset.actionValue); },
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
  action123: function () { previousPrepContribution(); },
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