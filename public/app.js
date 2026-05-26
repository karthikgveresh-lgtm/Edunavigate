import { api } from './api.js';

// ==========================================================================
// APPLICATION STATE
// ==========================================================================
const state = {
  currentUser: api.getCurrentUser(),
  activeRoute: '#/colleges',
  compareIds: [], // array of college IDs (numbers)
  collegesFilter: {
    search: '',
    stream: '',
    state: '',
    minFees: '',
    maxFees: '',
    minRating: '',
    sort: 'rating_desc',
    page: 1,
    limit: 6
  },
  availableStates: []
};

// ==========================================================================
// TOAST ALERTS & NOTIFICATIONS SYSTEM
// ==========================================================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let iconClass = 'fa-circle-info';
  if (type === 'success') iconClass = 'fa-circle-check';
  if (type === 'error') iconClass = 'fa-circle-exclamation';
  if (type === 'warning') iconClass = 'fa-triangle-exclamation';

  toast.innerHTML = `
    <i class="fa-solid ${iconClass}"></i>
    <span class="toast-msg">${message}</span>
  `;

  container.appendChild(toast);

  // Auto remove
  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ==========================================================================
// ROUTER INITIALIZATION
// ==========================================================================
async function router() {
  const rawHash = window.location.hash || '#/colleges';
  state.activeRoute = rawHash;

  // Collapse sidebar on mobile upon navigation
  document.body.classList.remove('sidebar-open');

  // Parse path
  let view = 'colleges';
  let routeParam = null;

  if (rawHash.startsWith('#/colleges')) {
    view = 'colleges';
  } else if (rawHash.startsWith('#/college/')) {
    view = 'college-detail';
    routeParam = rawHash.split('#/college/')[1];
  } else if (rawHash.startsWith('#/predictor')) {
    view = 'predictor';
  } else if (rawHash.startsWith('#/compare')) {
    view = 'compare';
  } else if (rawHash.startsWith('#/saved')) {
    view = 'saved';
  }

  // Toggle active view sections in HTML
  document.querySelectorAll('.content-view').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

  // Update navigation styles and page header title
  const titleEl = document.getElementById('page-title');

  if (view === 'colleges') {
    document.getElementById('view-colleges').classList.add('active');
    document.getElementById('nav-colleges').classList.add('active');
    titleEl.textContent = 'Explore Colleges';
    await loadColleges();
  } else if (view === 'college-detail') {
    document.getElementById('view-college-detail').classList.add('active');
    titleEl.textContent = 'College Profile';
    if (routeParam) {
      await loadCollegeDetail(routeParam);
    }
  } else if (view === 'predictor') {
    document.getElementById('view-predictor').classList.add('active');
    document.getElementById('nav-predictor').classList.add('active');
    titleEl.textContent = 'Admission Predictor';
    renderPredictorInitial();
  } else if (view === 'compare') {
    document.getElementById('view-compare').classList.add('active');
    titleEl.textContent = 'Side-by-Side Comparison';
    await loadCompareMatrix();
  } else if (view === 'saved') {
    document.getElementById('view-saved').classList.add('active');
    document.getElementById('nav-saved').classList.add('active');
    titleEl.textContent = 'Saved & Bookmarks';
    await loadSavedTab();
  }

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==========================================================================
// AUTHENTICATION UI SYNC
// ==========================================================================
function updateAuthUI() {
  const sidebarUser = document.getElementById('sidebar-user-section');
  const headerUserMenu = document.getElementById('header-user-menu');
  state.currentUser = api.getCurrentUser();

  if (state.currentUser) {
    // Sidebar Footer User Card
    sidebarUser.innerHTML = `
      <div class="sidebar-user-card">
        <div class="user-avatar">${state.currentUser.username.substring(0, 2).toUpperCase()}</div>
        <div class="user-details">
          <span class="user-name">${state.currentUser.username}</span>
          <span class="user-email">${state.currentUser.email}</span>
        </div>
        <button class="btn-logout" id="btn-sidebar-logout" title="Sign Out">
          <i class="fa-solid fa-right-from-bracket"></i>
        </button>
      </div>
    `;
    
    // Header Avatar Icon
    headerUserMenu.innerHTML = `
      <div class="user-avatar" title="${state.currentUser.username}">
        ${state.currentUser.username.substring(0, 2).toUpperCase()}
      </div>
    `;

    // Hook logout action
    document.getElementById('btn-sidebar-logout')?.addEventListener('click', () => {
      api.logout();
      showToast('Logged out successfully', 'success');
      updateAuthUI();
      router(); // Reload view to clear session-dependent states
    });
  } else {
    // Sidebar Login Trigger
    sidebarUser.innerHTML = `
      <button class="btn btn-primary btn-block btn-login-trigger">
        <i class="fa-solid fa-arrow-right-to-bracket"></i> Sign In
      </button>
    `;
    
    // Header empty trigger
    headerUserMenu.innerHTML = `
      <button class="btn btn-outline btn-sm btn-login-trigger">Sign In</button>
    `;

    // Hook login modal openers
    document.querySelectorAll('.btn-login-trigger').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('auth-modal').classList.remove('hide');
      });
    });
  }
}

// ==========================================================================
// FEATURE 1: COLLEGE LISTING, SEARCH, FILTERS & PAGINATION
// ==========================================================================
async function loadColleges(page = 1) {
  const loader = document.getElementById('colleges-loader');
  const grid = document.getElementById('colleges-grid');
  const countText = document.getElementById('results-count-text');
  const paginator = document.getElementById('pagination-controls');

  loader.classList.remove('hide');
  grid.innerHTML = '';
  paginator.innerHTML = '';

  state.collegesFilter.page = page;

  try {
    const data = await api.getColleges(state.collegesFilter);
    loader.classList.add('hide');

    countText.textContent = `Found ${data.total} college${data.total === 1 ? '' : 's'}`;

    // Populate Location (State) dropdown filter if empty
    const stateFilterDropdown = document.getElementById('filter-state');
    if (stateFilterDropdown && stateFilterDropdown.options.length <= 1 && data.availableStates) {
      data.availableStates.forEach(st => {
        const opt = document.createElement('option');
        opt.value = st;
        opt.textContent = st;
        stateFilterDropdown.appendChild(opt);
      });
    }

    if (data.colleges.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1/-1;">
          <div class="empty-icon"><i class="fa-regular fa-folder-open"></i></div>
          <h3>No Colleges Found</h3>
          <p>Try refining your search terms or relaxing filter options.</p>
        </div>
      `;
      return;
    }

    // Render College Cards
    data.colleges.forEach(col => {
      const card = document.createElement('div');
      card.className = 'college-card';
      
      const isBookmarked = col.is_bookmarked;
      const isChecked = state.compareIds.includes(col.id);

      card.innerHTML = `
        <div class="card-header-img">
          <img src="${col.image_url || 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=600&auto=format&fit=crop&q=60'}" alt="${col.name}">
          <span class="stream-badge ${col.stream.toLowerCase()}">${col.stream}</span>
          <button class="bookmark-btn ${isBookmarked ? 'active' : ''}" data-id="${col.id}" title="Save College">
            <i class="fa-solid fa-bookmark"></i>
          </button>
          <div class="card-logo">
            <img src="${col.logo_url || 'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100'}" alt="logo">
          </div>
        </div>
        <div class="card-body">
          <div class="card-location"><i class="fa-solid fa-location-dot"></i> ${col.location_city}, ${col.location_state}</div>
          <h3 class="card-title"><a href="#/college/${col.id}">${col.name}</a></h3>
          
          <div class="card-rating-row">
            <span class="rating-badge"><i class="fa-solid fa-star"></i> ${col.rating}</span>
            <span class="text-muted">(Verified Institute)</span>
          </div>

          <div class="card-stats-grid">
            <div class="stat-box">
              <span class="stat-lbl">Annual Fees</span>
              <span class="stat-val">₹${(col.fees_annual / 100000).toFixed(2)}L</span>
            </div>
            <div class="stat-box">
              <span class="stat-lbl">Average Package</span>
              <span class="stat-val">${col.placement_avg_package} LPA</span>
            </div>
          </div>

          <div class="card-footer">
            <label class="compare-checkbox-wrapper">
              <input type="checkbox" class="compare-chk" data-id="${col.id}" data-name="${col.name}" data-thumb="${col.logo_url}" ${isChecked ? 'checked' : ''}>
              <span>Add to Compare</span>
            </label>
            <a href="#/college/${col.id}" class="btn btn-secondary btn-sm" style="margin-left: auto;">View Details</a>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });

    // Hook Bookmark buttons
    grid.querySelectorAll('.bookmark-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        e.preventDefault();
        
        if (!state.currentUser) {
          showToast('Sign in to bookmark colleges', 'warning');
          document.getElementById('auth-modal').classList.remove('hide');
          return;
        }

        const colId = parseInt(btn.dataset.id);
        const isActive = btn.classList.contains('active');

        try {
          if (isActive) {
            await api.removeBookmark(colId);
            btn.classList.remove('active');
            showToast('College removed from bookmarks', 'info');
          } else {
            await api.addBookmark(colId);
            btn.classList.add('active');
            showToast('College saved successfully!', 'success');
          }
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    // Hook Compare Checkboxes
    grid.querySelectorAll('.compare-chk').forEach(chk => {
      chk.addEventListener('change', (e) => {
        const id = parseInt(chk.dataset.id);
        const name = chk.dataset.name;
        const thumb = chk.dataset.thumb;

        if (chk.checked) {
          const added = addToCompare(id, name, thumb);
          if (!added) {
            chk.checked = false; // reset check
          }
        } else {
          removeFromCompare(id);
        }
      });
    });

    // Render Pagination Controls
    if (data.totalPages > 1) {
      // Prev Button
      const prevBtn = document.createElement('button');
      prevBtn.className = 'page-btn';
      prevBtn.disabled = data.page === 1;
      prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left"></i>';
      prevBtn.addEventListener('click', () => loadColleges(data.page - 1));
      paginator.appendChild(prevBtn);

      // Page numbers
      for (let i = 1; i <= data.totalPages; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.className = `page-btn ${data.page === i ? 'active' : ''}`;
        pageBtn.textContent = i;
        pageBtn.addEventListener('click', () => loadColleges(i));
        paginator.appendChild(pageBtn);
      }

      // Next Button
      const nextBtn = document.createElement('button');
      nextBtn.className = 'page-btn';
      nextBtn.disabled = data.page === data.totalPages;
      nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right"></i>';
      nextBtn.addEventListener('click', () => loadColleges(data.page + 1));
      paginator.appendChild(nextBtn);
    }

  } catch (err) {
    loader.classList.add('hide');
    showToast(err.message, 'error');
  }
}

// Handle filters events
function setupFiltersHandlers() {
  // Search Form Submit
  const searchBtn = document.getElementById('search-submit-btn');
  const searchInput = document.getElementById('search-input');
  
  const triggerSearch = () => {
    state.collegesFilter.search = searchInput.value.trim();
    loadColleges(1);
  };

  searchBtn?.addEventListener('click', triggerSearch);
  searchInput?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') triggerSearch();
  });

  // Stream Chips Selection
  document.querySelectorAll('.stream-chips .chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.stream-chips .chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      state.collegesFilter.stream = chip.dataset.stream;
      loadColleges(1);
    });
  });

  // State Dropdown
  document.getElementById('filter-state')?.addEventListener('change', (e) => {
    state.collegesFilter.state = e.target.value;
    loadColleges(1);
  });

  // Fees Range Inputs
  const minFeesInput = document.getElementById('filter-fees-min');
  const maxFeesInput = document.getElementById('filter-fees-max');
  
  const handleFeesChange = () => {
    state.collegesFilter.minFees = minFeesInput.value;
    state.collegesFilter.maxFees = maxFeesInput.value;
    loadColleges(1);
  };

  minFeesInput?.addEventListener('change', handleFeesChange);
  maxFeesInput?.addEventListener('change', handleFeesChange);

  // Rating Filter
  document.getElementById('filter-rating')?.addEventListener('change', (e) => {
    state.collegesFilter.minRating = e.target.value;
    loadColleges(1);
  });

  // Sorting Control
  document.getElementById('results-sort')?.addEventListener('change', (e) => {
    state.collegesFilter.sort = e.target.value;
    loadColleges(1);
  });

  // Reset Filters Button
  document.getElementById('btn-reset-filters')?.addEventListener('click', () => {
    searchInput.value = '';
    state.collegesFilter = {
      search: '',
      stream: '',
      state: '',
      minFees: '',
      maxFees: '',
      minRating: '',
      sort: 'rating_desc',
      page: 1,
      limit: 6
    };

    // Reset UI nodes
    document.querySelectorAll('.stream-chips .chip').forEach(c => c.classList.remove('active'));
    document.querySelector('.stream-chips .chip[data-stream=""]')?.classList.add('active');
    document.getElementById('filter-state').value = '';
    minFeesInput.value = '';
    maxFeesInput.value = '';
    document.getElementById('filter-rating').value = '';
    document.getElementById('results-sort').value = 'rating_desc';

    loadColleges(1);
  });
}

// ==========================================================================
// FEATURE 2: COLLEGE DETAILED PROFILE (OVERVIEW, COURSES, PLACEMENTS, REVIEWS, DISCUSSION)
// ==========================================================================
async function loadCollegeDetail(id) {
  const container = document.getElementById('college-detail-container');
  container.innerHTML = `
    <div class="view-loader">
      <div class="spinner"></div>
      <p>Gathering campus details...</p>
    </div>
  `;

  try {
    const col = await api.getCollegeDetail(id);
    const isBookmarked = col.is_bookmarked;
    const isChecked = state.compareIds.includes(col.id);

    container.innerHTML = `
      <!-- Cover banner -->
      <div class="detail-cover">
        <img src="${col.image_url || 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1200'}" alt="cover">
        <div class="detail-cover-overlay"></div>
      </div>

      <!-- Header Card -->
      <div class="detail-header-card card">
        <div class="detail-header-main">
          <div class="detail-logo">
            <img src="${col.logo_url || 'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=200'}" alt="logo">
          </div>
          <div class="detail-title-block">
            <h2>${col.name}</h2>
            <div class="detail-meta-row">
              <span><i class="fa-solid fa-location-dot"></i> ${col.location_city}, ${col.location_state}</span>
              <span class="rating-badge"><i class="fa-solid fa-star"></i> ${col.rating}</span>
              <span class="status-badge" style="background: rgba(99,102,241,0.05); color: var(--primary); border: 1px solid rgba(99,102,241,0.2);">${col.stream}</span>
            </div>
          </div>
        </div>
        <div class="detail-actions">
          <label class="btn btn-secondary" style="margin: 0; cursor: pointer;">
            <input type="checkbox" class="compare-chk" data-id="${col.id}" data-name="${col.name}" data-thumb="${col.logo_url}" ${isChecked ? 'checked' : ''} style="margin-right: 8px; accent-color: var(--primary);">
            Compare
          </label>
          <button class="btn ${isBookmarked ? 'btn-accent' : 'btn-outline'} btn-bookmark-detail" data-id="${col.id}">
            <i class="fa-solid fa-bookmark"></i> ${isBookmarked ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>

      <!-- Tabs Bar -->
      <div class="detail-tabs-bar">
        <button class="detail-tab-btn active" data-tab="tab-overview">Overview</button>
        <button class="detail-tab-btn" data-tab="tab-courses">Courses & Fees</button>
        <button class="detail-tab-btn" data-tab="tab-placements">Placements</button>
        <button class="detail-tab-btn" data-tab="tab-reviews">Reviews</button>
        <button class="detail-tab-btn" data-tab="tab-qa">Q&A Discussions</button>
      </div>

      <!-- TAB 1: OVERVIEW -->
      <div class="tab-panel active" id="tab-overview">
        <div class="detail-grid">
          <div>
            <h3 class="section-title">About the Institute</h3>
            <p class="detail-text-block">${col.overview_text}</p>
            
            <h3 class="section-title" style="margin-top: 30px;">Campus Infrastructure</h3>
            <div class="features-list">
              <div class="feature-item"><i class="fa-solid fa-wifi"></i> <span>Campus Wide High-speed Wi-Fi</span></div>
              <div class="feature-item"><i class="fa-solid fa-book"></i> <span>Modern Digital Library</span></div>
              <div class="feature-item"><i class="fa-solid fa-flask"></i> <span>State-of-the-Art Labs</span></div>
              <div class="feature-item"><i class="fa-solid fa-dumbbell"></i> <span>Sports Complex & Gymnasium</span></div>
              <div class="feature-item"><i class="fa-solid fa-hotel"></i> <span>Premium Hostels (A/C available)</span></div>
              <div class="feature-item"><i class="fa-solid fa-utensils"></i> <span>Multi-cuisine Cafeterias</span></div>
            </div>
          </div>
          <div class="card">
            <h3 style="font-size: 16px; margin-bottom: 20px; border-bottom: 1px solid var(--glass-border); padding-bottom: 10px;">Quick Facts</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
              <tr style="border-bottom: 1px solid var(--glass-border);">
                <td style="padding: 10px 0; color: var(--text-secondary);">Established</td>
                <td style="padding: 10px 0; font-weight: 700; text-align: right;">1958 (State Recognized)</td>
              </tr>
              <tr style="border-bottom: 1px solid var(--glass-border);">
                <td style="padding: 10px 0; color: var(--text-secondary);">Student-Teacher Ratio</td>
                <td style="padding: 10px 0; font-weight: 700; text-align: right;">${col.student_teacher_ratio}:1</td>
              </tr>
              <tr style="border-bottom: 1px solid var(--glass-border);">
                <td style="padding: 10px 0; color: var(--text-secondary);">Average Annual Fees</td>
                <td style="padding: 10px 0; font-weight: 700; text-align: right;">₹${col.fees_annual.toLocaleString('en-IN')}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; color: var(--text-secondary);">Median Placements</td>
                <td style="padding: 10px 0; font-weight: 700; text-align: right; color: var(--accent);">${col.placement_avg_package} LPA</td>
              </tr>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 2: COURSES & FEES -->
      <div class="tab-panel" id="tab-courses">
        <h3 class="section-title">Offered Academic Courses</h3>
        <div class="courses-table-container">
          <table class="courses-table">
            <thead>
              <tr>
                <th>Course Name</th>
                <th>Duration</th>
                <th>Annual Tuition Fees</th>
              </tr>
            </thead>
            <tbody>
              ${col.courses.map(crs => `
                <tr>
                  <td><strong>${crs.name}</strong></td>
                  <td>${crs.duration_years} Years</td>
                  <td style="font-weight: 700;">₹${crs.fees_annual.toLocaleString('en-IN')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 3: PLACEMENTS -->
      <div class="tab-panel" id="tab-placements">
        <div class="card chart-card">
          <div class="chart-header">
            <h3 class="section-title" style="margin: 0;">Salary Packages (LPA)</h3>
            <span class="status-badge live" style="background: rgba(16,185,129,0.05); color: var(--accent);">Recruitment 2025/2026</span>
          </div>

          <div class="placement-stats-row">
            <div class="placement-stat-card">
              <h4>Average Package</h4>
              <div class="package-value">${col.placement_avg_package} LPA</div>
            </div>
            <div class="placement-stat-card">
              <h4>Highest Package</h4>
              <div class="package-value">${col.placement_highest_package} LPA</div>
            </div>
          </div>

          <div class="placement-bars-container">
            <div class="placement-bar-item">
              <span class="bar-label">Average Salary</span>
              <div class="bar-track">
                <!-- Scale relative to highest package (max 160) -->
                <div class="bar-fill" id="avg-bar-fill" style="width: 0%"></div>
              </div>
              <span class="bar-value">${col.placement_avg_package} LPA</span>
            </div>
            <div class="placement-bar-item">
              <span class="bar-label">Highest Salary</span>
              <div class="bar-track">
                <div class="bar-fill" id="high-bar-fill" style="width: 0%; background: linear-gradient(90deg, var(--accent) 0%, #34d399 100%);"></div>
              </div>
              <span class="bar-value">${col.placement_highest_package} LPA</span>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 4: REVIEWS -->
      <div class="tab-panel" id="tab-reviews">
        <h3 class="section-title">Student Reviews & Rating Breakdown</h3>
        
        <div class="reviews-summary">
          <div class="rating-total-box">
            <div class="rating-big-num">${col.rating}</div>
            <div class="stars-row">
              ${renderStars(col.rating)}
            </div>
            <span>Based on ${col.reviews.length} reviews</span>
          </div>

          <div class="ratings-breakdown">
            <!-- Calculate mock distribution percentages based on reviews -->
            <div class="breakdown-row">
              <span class="breakdown-lbl">Infrastructure</span>
              <div class="breakdown-bar">
                <div class="breakdown-fill" style="width: ${calcAvgSubRating(col.reviews, 'infra') * 20}%"></div>
              </div>
              <span class="breakdown-val">${calcAvgSubRating(col.reviews, 'infra')} ★</span>
            </div>
            <div class="breakdown-row">
              <span class="breakdown-lbl">Placement</span>
              <div class="breakdown-bar">
                <div class="breakdown-fill" style="width: ${calcAvgSubRating(col.reviews, 'placement') * 20}%"></div>
              </div>
              <span class="breakdown-val">${calcAvgSubRating(col.reviews, 'placement')} ★</span>
            </div>
            <div class="breakdown-row">
              <span class="breakdown-lbl">Faculty</span>
              <div class="breakdown-bar">
                <div class="breakdown-fill" style="width: ${calcAvgSubRating(col.reviews, 'faculty') * 20}%"></div>
              </div>
              <span class="breakdown-val">${calcAvgSubRating(col.reviews, 'faculty')} ★</span>
            </div>
          </div>
        </div>

        <div class="reviews-list">
          ${col.reviews.map(rev => `
            <div class="review-item">
              <div class="review-item-header">
                <div class="review-user-info">
                  <div class="review-avatar">${rev.username.substring(0, 2).toUpperCase()}</div>
                  <div>
                    <div class="review-username">${rev.username}</div>
                    <div class="stars-row" style="font-size: 11px; margin: 0;">${renderStars(rev.rating_overall)}</div>
                  </div>
                </div>
                <span class="review-date">${new Date(rev.created_at).toLocaleDateString()}</span>
              </div>
              <div class="review-subratings">
                <span class="subrating-tag">Infra: ${rev.rating_infra}★</span>
                <span class="subrating-tag">Placements: ${rev.rating_placement}★</span>
                <span class="subrating-tag">Faculty: ${rev.rating_faculty}★</span>
              </div>
              <p class="review-text">${rev.comment}</p>
            </div>
          `).join('')}
        </div>

        <!-- Write Review Card -->
        <div class="card review-form-card">
          <h3 style="font-size: 18px; margin-bottom: 20px; border-bottom: 1px solid var(--glass-border); padding-bottom: 10px;">Post a Verified Review</h3>
          <form id="add-review-form">
            <div class="rating-input-group">
              
              <div class="rating-select-box">
                <label>Overall</label>
                <div class="rating-stars-picker" data-rating-type="overall">
                  ${renderStarsPicker('overall')}
                </div>
              </div>

              <div class="rating-select-box">
                <label>Infrastructure</label>
                <div class="rating-stars-picker" data-rating-type="infra">
                  ${renderStarsPicker('infra')}
                </div>
              </div>

              <div class="rating-select-box">
                <label>Placements</label>
                <div class="rating-stars-picker" data-rating-type="placement">
                  ${renderStarsPicker('placement')}
                </div>
              </div>

              <div class="rating-select-box">
                <label>Faculty</label>
                <div class="rating-stars-picker" data-rating-type="faculty">
                  ${renderStarsPicker('faculty')}
                </div>
              </div>

            </div>

            <div class="form-group">
              <label for="review-comment" class="form-label">Review Details</label>
              <textarea id="review-comment" class="form-control" rows="4" placeholder="Share your experience regarding campus labs, faculty quality, and placement supports..." required></textarea>
            </div>

            <button type="submit" class="btn btn-primary">Submit Review</button>
          </form>
        </div>
      </div>

      <!-- TAB 5: DISCUSSION Q&A -->
      <div class="tab-panel" id="tab-qa">
        <div class="qa-header">
          <h3 class="section-title" style="margin: 0;">Discussion Board</h3>
          <span class="results-count">${col.questions.length} Active Threads</span>
        </div>

        <div class="card" style="margin-bottom: 30px;">
          <h4 style="font-size: 15px; margin-bottom: 15px;">Ask a new question</h4>
          <form id="ask-question-form">
            <div class="form-group" style="margin-bottom: 14px;">
              <textarea id="question-text" class="form-control" rows="2" placeholder="e.g. Is hostels fee included in admission tuition? What is the cutoff for general category in CSE?" required></textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Post Question</button>
          </form>
        </div>

        <div class="qa-list" id="qa-threads-list">
          ${col.questions.length === 0 ? `
            <div class="empty-state">
              <div class="empty-icon"><i class="fa-regular fa-comments"></i></div>
              <h3>No Discussions Yet</h3>
              <p>Be the first to ask a query about ${col.name}!</p>
            </div>
          ` : col.questions.map(q => `
            <div class="question-card" data-question-id="${q.id}">
              <div class="question-title-row">
                <div class="question-q-badge">Q</div>
                <div class="question-content">
                  <div class="question-text-val">${q.question_text}</div>
                  <div class="question-meta">Asked by <strong>${q.username}</strong> on ${new Date(q.created_at).toLocaleDateString()}</div>
                </div>
              </div>

              <!-- Answers -->
              <div class="answers-section" id="answers-for-${q.id}">
                ${q.answers.map(ans => `
                  <div class="answer-item">
                    <div class="answer-a-badge">A</div>
                    <div class="answer-content">
                      <div class="answer-text-val">${ans.answer_text}</div>
                      <div class="answer-meta">Answered by <strong>${ans.username}</strong> on ${new Date(ans.created_at).toLocaleDateString()}</div>
                    </div>
                  </div>
                `).join('')}
              </div>

              <!-- Post Answer Form -->
              <form class="answer-form" data-q-id="${q.id}">
                <input type="text" class="form-control form-control-sm answer-input-field" placeholder="Reply to this thread..." required>
                <button type="submit" class="btn btn-secondary btn-sm">Answer</button>
              </form>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    // Hook tab toggling
    setupDetailTabs();

    // Trigger placement chart animation after slight delay
    setTimeout(() => {
      const avgFill = document.getElementById('avg-bar-fill');
      const highFill = document.getElementById('high-bar-fill');
      
      // Calculate width percentage relative to a max scale of 160 LPA
      if (avgFill) avgFill.style.width = `${(col.placement_avg_package / 160) * 100}%`;
      if (highFill) highFill.style.width = `${(col.placement_highest_package / 160) * 100}%`;
    }, 100);

    // Bookmark trigger
    container.querySelector('.btn-bookmark-detail')?.addEventListener('click', async (e) => {
      if (!state.currentUser) {
        showToast('Sign in to bookmark colleges', 'warning');
        document.getElementById('auth-modal').classList.remove('hide');
        return;
      }
      const btn = e.currentTarget;
      const colId = parseInt(btn.dataset.id);
      const isBookmarkedDetail = btn.classList.contains('btn-accent');

      try {
        if (isBookmarkedDetail) {
          await api.removeBookmark(colId);
          btn.className = 'btn btn-outline btn-bookmark-detail';
          btn.innerHTML = `<i class="fa-solid fa-bookmark"></i> Save`;
          showToast('Removed from bookmarks', 'info');
        } else {
          await api.addBookmark(colId);
          btn.className = 'btn btn-accent btn-bookmark-detail';
          btn.innerHTML = `<i class="fa-solid fa-bookmark"></i> Saved`;
          showToast('Added to bookmarks!', 'success');
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Hook Compare inside details page
    container.querySelector('.compare-chk')?.addEventListener('change', (e) => {
      const chk = e.target;
      const colId = parseInt(chk.dataset.id);
      if (chk.checked) {
        const added = addToCompare(colId, col.name, col.logo_url);
        if (!added) chk.checked = false;
      } else {
        removeFromCompare(colId);
      }
    });

    // Stars rating stars hover/selection event hook
    setupReviewStarsHandlers();

    // Post Review Submit Event Handler
    document.getElementById('add-review-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      if (!state.currentUser) {
        showToast('Sign in to submit a review', 'warning');
        document.getElementById('auth-modal').classList.remove('hide');
        return;
      }

      const getRatingVal = (type) => {
        let selectedStar = 0;
        document.querySelectorAll(`.rating-stars-picker[data-rating-type="${type}"] .star-lbl`).forEach(lbl => {
          if (lbl.classList.contains('active')) {
            selectedStar = parseInt(lbl.dataset.val);
          }
        });
        return selectedStar || 5; // default 5 if not selected
      };

      const reviewData = {
        rating_overall: getRatingVal('overall'),
        rating_infra: getRatingVal('infra'),
        rating_placement: getRatingVal('placement'),
        rating_faculty: getRatingVal('faculty'),
        comment: document.getElementById('review-comment').value.trim()
      };

      try {
        const res = await api.postReview(col.id, reviewData);
        showToast(res.message, 'success');
        await loadCollegeDetail(col.id); // Refresh college page
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Ask Question Form Handler
    document.getElementById('ask-question-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      if (!state.currentUser) {
        showToast('Sign in to ask questions', 'warning');
        document.getElementById('auth-modal').classList.remove('hide');
        return;
      }

      const qText = document.getElementById('question-text').value.trim();

      try {
        const res = await api.postQuestion(col.id, qText);
        showToast(res.message, 'success');
        
        // prepend question locally or refresh details
        await loadCollegeDetail(col.id);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Post Answer Forms Handler
    container.querySelectorAll('.answer-form').forEach(form => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!state.currentUser) {
          showToast('Sign in to post replies', 'warning');
          document.getElementById('auth-modal').classList.remove('hide');
          return;
        }

        const qId = parseInt(form.dataset.qId);
        const inputField = form.querySelector('.answer-input-field');
        const ansText = inputField.value.trim();

        try {
          const res = await api.postAnswer(qId, ansText);
          showToast(res.message, 'success');
          
          // Append answer to DOM instantly without full reload
          const ansSection = document.getElementById(`answers-for-${qId}`);
          const newAns = document.createElement('div');
          newAns.className = 'answer-item';
          newAns.innerHTML = `
            <div class="answer-a-badge">A</div>
            <div class="answer-content">
              <div class="answer-text-val">${res.answer.answer_text}</div>
              <div class="answer-meta">Answered by <strong>${res.answer.username}</strong> on Just Now</div>
            </div>
          `;
          ansSection.appendChild(newAns);
          inputField.value = '';
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon" style="color: var(--danger);"><i class="fa-solid fa-circle-xmark"></i></div>
        <h3>Failed to load college profiles</h3>
        <p>${err.message}</p>
        <button class="btn btn-primary" onclick="window.history.back()">Go Back</button>
      </div>
    `;
  }
}

// Helpers details page
function setupDetailTabs() {
  document.querySelectorAll('.detail-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.detail-tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const tabId = btn.dataset.tab;
      document.getElementById(tabId)?.classList.add('active');
    });
  });
}

function renderStars(rating) {
  const fullStars = Math.floor(rating);
  const halfStar = rating % 1 >= 0.5;
  let html = '';
  
  for (let i = 1; i <= 5; i++) {
    if (i <= fullStars) {
      html += '<i class="fa-solid fa-star"></i>';
    } else if (i === fullStars + 1 && halfStar) {
      html += '<i class="fa-solid fa-star-half-stroke"></i>';
    } else {
      html += '<i class="fa-regular fa-star"></i>';
    }
  }
  return html;
}

function renderStarsPicker(type) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `
      <label class="star-lbl" data-type="${type}" data-val="${i}"><i class="fa-solid fa-star"></i></label>
    `;
  }
  return html;
}

function setupReviewStarsHandlers() {
  document.querySelectorAll('.rating-stars-picker').forEach(picker => {
    const type = picker.dataset.ratingType;
    const stars = picker.querySelectorAll('.star-lbl');

    stars.forEach(star => {
      // Hover effect
      star.addEventListener('mouseenter', () => {
        const val = parseInt(star.dataset.val);
        stars.forEach(s => {
          if (parseInt(s.dataset.val) <= val) s.style.color = 'var(--warning)';
          else s.style.color = 'var(--text-muted)';
        });
      });

      picker.addEventListener('mouseleave', () => {
        stars.forEach(s => {
          if (s.classList.contains('active')) s.style.color = 'var(--warning)';
          else s.style.color = ''; // reset back to css
        });
      });

      // Click select
      star.addEventListener('click', () => {
        const val = parseInt(star.dataset.val);
        stars.forEach(s => {
          if (parseInt(s.dataset.val) <= val) {
            s.classList.add('active');
            s.style.color = 'var(--warning)';
          } else {
            s.classList.remove('active');
            s.style.color = 'var(--text-muted)';
          }
        });
      });
    });

    // select 5 stars by default initially
    const lastStar = stars[4];
    if (lastStar) lastStar.click();
  });
}

function calcAvgSubRating(reviews, key) {
  if (reviews.length === 0) return 0;
  let field = 'rating_overall';
  if (key === 'infra') field = 'rating_infra';
  if (key === 'placement') field = 'rating_placement';
  if (key === 'faculty') field = 'rating_faculty';

  const sum = reviews.reduce((s, r) => s + r[field], 0);
  return (sum / reviews.length).toFixed(1);
}

// ==========================================================================
// FEATURE 3: COMPARE COLLEGES & FLOATING COMPARE DRAWER
// ==========================================================================
function addToCompare(id, name, logo) {
  if (state.compareIds.length >= 3) {
    showToast('You can compare a maximum of 3 colleges side-by-side', 'warning');
    return false;
  }
  if (!state.compareIds.includes(id)) {
    state.compareIds.push(id);
    updateCompareDrawer();
  }
  return true;
}

function removeFromCompare(id) {
  state.compareIds = state.compareIds.filter(item => item !== id);
  
  // Uncheck corresponding checkboxes in views if rendered
  document.querySelectorAll(`.compare-chk[data-id="${id}"]`).forEach(chk => chk.checked = false);

  updateCompareDrawer();
}

function updateCompareDrawer() {
  const drawer = document.getElementById('comparison-drawer');
  const count = document.getElementById('compare-count');
  const slots = document.getElementById('compare-slots');
  const triggerBtn = document.getElementById('btn-trigger-compare');

  count.textContent = state.compareIds.length;
  slots.innerHTML = '';

  if (state.compareIds.length > 0) {
    drawer.classList.add('open');
    triggerBtn.disabled = state.compareIds.length < 2; // Need at least 2 colleges to compare
    
    // Render filled slots
    state.compareIds.forEach(id => {
      // Find name and logo from active chks or cache
      const chk = document.querySelector(`.compare-chk[data-id="${id}"]`);
      const name = chk ? chk.dataset.name : `College #${id}`;
      const thumb = chk ? chk.dataset.thumb : '';

      const slot = document.createElement('div');
      slot.className = 'compare-slot filled';
      slot.innerHTML = `
        <div class="slot-thumb">
          <img src="${thumb || 'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100'}" alt="thumb">
        </div>
        <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-right: 15px;">${name.split(' (')[0]}</span>
        <button class="slot-remove" data-id="${id}"><i class="fa-solid fa-circle-xmark"></i></button>
      `;
      slots.appendChild(slot);
    });

    // Render empty slots up to 3
    for (let i = state.compareIds.length; i < 3; i++) {
      const slot = document.createElement('div');
      slot.className = 'compare-slot';
      slot.innerHTML = `<span>+ Add College</span>`;
      slots.appendChild(slot);
    }

    // Hook remove slot triggers
    slots.querySelectorAll('.slot-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        removeFromCompare(parseInt(btn.dataset.id));
      });
    });

  } else {
    drawer.classList.remove('open');
  }
}

// Load Side-by-Side comparison views
async function loadCompareMatrix() {
  const container = document.getElementById('compare-matrix-container');
  container.innerHTML = `
    <div class="view-loader">
      <div class="spinner"></div>
      <p>Performing metrics validation...</p>
    </div>
  `;

  if (state.compareIds.length < 2) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i class="fa-solid fa-code-compare"></i></div>
        <h3>Select Colleges to Compare</h3>
        <p>Choose at least 2 colleges to generate a comprehensive comparison table.</p>
        <a href="#/colleges" class="btn btn-primary">Browse Colleges</a>
      </div>
    `;
    return;
  }

  try {
    const data = await api.compareColleges(state.compareIds);
    const colleges = data.colleges;

    // Build the dynamic compare matrix table
    // Highlight better metrics: lower fees (green), higher average package (green), higher rating (green)
    const minFees = Math.min(...colleges.map(c => c.fees_annual));
    const maxPkg = Math.max(...colleges.map(c => c.placement_avg_package));
    const maxRating = Math.max(...colleges.map(c => c.rating));

    let html = `
      <!-- Save comparison header if logged in -->
      <div class="save-compare-banner">
        <span style="font-size: 14px; font-weight: 600;">Do you want to save this comparison matrix to your dashboard?</span>
        <div style="display: flex; gap: 10px;">
          <input type="text" id="save-compare-name" class="form-control-sm" placeholder="e.g. Top Engineering B.Tech" style="width: 200px;">
          <button class="btn btn-primary btn-sm" id="btn-save-compare-action">Save to Profile</button>
        </div>
      </div>

      <table class="compare-table">
        <thead>
          <tr>
            <th class="col-feature">Parameter</th>
            ${colleges.map(col => `
              <th>
                <div class="compare-col-header">
                  <img src="${col.logo_url || 'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100'}" alt="logo">
                  <span class="compare-col-name">${col.name}</span>
                  <div class="compare-col-actions">
                    <button class="btn btn-link btn-sm btn-remove-compare-row" data-id="${col.id}"><i class="fa-solid fa-trash"></i> Remove</button>
                  </div>
                </div>
              </th>
            `).join('')}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="col-feature">Stream</td>
            ${colleges.map(col => `<td><span class="status-badge" style="font-size: 11px;">${col.stream}</span></td>`).join('')}
          </tr>
          <tr>
            <td class="col-feature">Location</td>
            ${colleges.map(col => `<td><strong>${col.location_city}, ${col.location_state}</strong></td>`).join('')}
          </tr>
          <tr>
            <td class="col-feature">Overall Rating</td>
            ${colleges.map(col => {
              const isBest = col.rating === maxRating;
              return `<td class="${isBest ? 'metric-highlight-green' : ''}">
                <i class="fa-solid fa-star" style="color: var(--warning);"></i> ${col.rating} / 5.0
                ${isBest ? '<div style="font-size: 10px; text-transform: uppercase;">Highest Rated</div>' : ''}
              </td>`;
            }).join('')}
          </tr>
          <tr>
            <td class="col-feature">Annual Tuition Fees</td>
            ${colleges.map(col => {
              const isBest = col.fees_annual === minFees;
              return `<td class="${isBest ? 'metric-highlight-green' : ''}">
                ₹${col.fees_annual.toLocaleString('en-IN')}
                ${isBest ? '<div style="font-size: 10px; text-transform: uppercase;">Most Affordable</div>' : ''}
              </td>`;
            }).join('')}
          </tr>
          <tr>
            <td class="col-feature">Avg. Placements Salary</td>
            ${colleges.map(col => {
              const isBest = col.placement_avg_package === maxPkg;
              return `<td class="${isBest ? 'metric-highlight-green' : ''}">
                <strong>${col.placement_avg_package} LPA</strong>
                ${isBest ? '<div style="font-size: 10px; text-transform: uppercase;">Best Return on Investment</div>' : ''}
              </td>`;
            }).join('')}
          </tr>
          <tr>
            <td class="col-feature">Highest Package</td>
            ${colleges.map(col => `<td><strong style="color: var(--text-primary);">${col.placement_highest_package} LPA</strong></td>`).join('')}
          </tr>
          <tr>
            <td class="col-feature">Student-Teacher Ratio</td>
            ${colleges.map(col => `<td><strong>${col.student_teacher_ratio}:1</strong></td>`).join('')}
          </tr>
          <tr>
            <td class="col-feature">Key Courses Available</td>
            ${colleges.map(col => `
              <td style="font-size: 12px; text-align: left;">
                <ul style="padding-left: 14px; margin: 0; color: var(--text-secondary);">
                  ${col.courses.slice(0, 3).map(crs => `<li>${crs.name}</li>`).join('')}
                  ${col.courses.length > 3 ? '<li>...and more</li>' : ''}
                </ul>
              </td>
            `).join('')}
          </tr>
        </tbody>
      </table>
    `;
    container.innerHTML = html;

    // Hook remove row buttons
    container.querySelectorAll('.btn-remove-compare-row').forEach(btn => {
      btn.addEventListener('click', () => {
        removeFromCompare(parseInt(btn.dataset.id));
        loadCompareMatrix(); // refresh this table
      });
    });

    // Save comparison logic
    document.getElementById('btn-save-compare-action')?.addEventListener('click', async () => {
      if (!state.currentUser) {
        showToast('Sign in to save comparisons to your profile', 'warning');
        document.getElementById('auth-modal').classList.remove('hide');
        return;
      }

      const nameVal = document.getElementById('save-compare-name').value.trim();
      if (!nameVal) {
        showToast('Please enter a comparison title', 'warning');
        return;
      }

      try {
        await api.saveComparison(nameVal, state.compareIds);
        showToast('Comparison checklist saved successfully!', 'success');
        document.getElementById('save-compare-name').value = '';
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon" style="color: var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div>
        <h3>Comparison Failed</h3>
        <p>${err.message}</p>
      </div>
    `;
  }
}

// ==========================================================================
// FEATURE 4: ADMISSION CUTOFF PREDICTOR TOOL
// ==========================================================================
function renderPredictorInitial() {
  document.getElementById('predictor-empty-state').classList.remove('hide');
  document.getElementById('predictor-results').classList.add('hide');
  document.getElementById('predictor-loader').classList.add('hide');
}

async function handlePredictorForm(e) {
  e.preventDefault();

  const exam = document.getElementById('pred-exam').value;
  const rank = document.getElementById('pred-rank').value;
  const category = document.getElementById('pred-category').value;
  const stream = document.getElementById('pred-stream').value;

  const emptyState = document.getElementById('predictor-empty-state');
  const loader = document.getElementById('predictor-loader');
  const resultsDiv = document.getElementById('predictor-results');
  const listContainer = document.getElementById('predictor-cards-list');

  emptyState.classList.add('hide');
  resultsDiv.classList.add('hide');
  loader.classList.remove('hide');
  listContainer.innerHTML = '';

  try {
    const data = await api.predictColleges(exam, rank, category, stream);
    loader.classList.add('hide');
    resultsDiv.classList.remove('hide');

    const total = data.results.length;
    const safe = data.results.filter(r => r.probability === 'Safe').length;
    const match = data.results.filter(r => r.probability === 'Match').length;

    document.getElementById('pred-stat-total').textContent = total;
    document.getElementById('pred-stat-safe').textContent = safe;
    document.getElementById('pred-stat-match').textContent = match;

    if (total === 0) {
      listContainer.innerHTML = `
        <div class="empty-state" style="border: none;">
          <div class="empty-icon"><i class="fa-regular fa-face-frown"></i></div>
          <h3>No matching options found</h3>
          <p>We couldn't find any institutions matching rank ${rank} for ${exam} category ${category}. Try entering a different rank or category.</p>
        </div>
      `;
      return;
    }

    // Render predictor result items
    data.results.forEach(res => {
      const col = res.college;
      const card = document.createElement('div');
      card.className = 'predictor-card';

      card.innerHTML = `
        <div class="pred-card-left">
          <div class="pred-card-logo">
            <img src="${col.logo_url || 'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100'}" alt="logo">
          </div>
          <div class="pred-card-info">
            <h4><a href="#/college/${col.id}">${col.name}</a></h4>
            <p><i class="fa-solid fa-location-dot"></i> ${col.location_city}, ${col.location_state} • <strong>${col.stream}</strong></p>
          </div>
        </div>
        <div class="pred-card-right">
          <div class="pred-cutoff-info">
            <strong>${res.cutoff_closing_rank}</strong>
            <span>Closing Cutoff</span>
          </div>
          <div class="chance-badge ${res.badgeColor}">
            ${res.probability} Chance
          </div>
          <a href="#/college/${col.id}" class="btn btn-secondary btn-sm">Explore</a>
        </div>
      `;
      listContainer.appendChild(card);
    });

  } catch (err) {
    loader.classList.add('hide');
    showToast(err.message, 'error');
  }
}

// ==========================================================================
// FEATURE 5: SAVED ITEMS / BOOKMARKS TAB VIEWS
// ==========================================================================
async function loadSavedTab() {
  const collegesGrid = document.getElementById('saved-colleges-grid');
  const comparesList = document.getElementById('saved-comparisons-list');
  const collegesEmpty = document.getElementById('saved-colleges-empty');
  const comparesEmpty = document.getElementById('saved-compares-empty');

  collegesGrid.innerHTML = '';
  comparesList.innerHTML = '';
  collegesEmpty.classList.add('hide');
  comparesEmpty.classList.add('hide');

  if (!state.currentUser) {
    collegesGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1/-1;">
        <div class="empty-icon"><i class="fa-solid fa-lock"></i></div>
        <h3>Authentication Required</h3>
        <p>Please log in or register an account to view and access your bookmarked colleges and saved comparisons.</p>
        <button class="btn btn-primary btn-login-trigger">Sign In / Register</button>
      </div>
    `;
    // Re-hook login openers
    collegesGrid.querySelector('.btn-login-trigger').addEventListener('click', () => {
      document.getElementById('auth-modal').classList.remove('hide');
    });
    return;
  }

  // Load Saved Colleges
  try {
    const dataColleges = await api.getBookmarks();
    if (dataColleges.colleges.length === 0) {
      collegesEmpty.classList.remove('hide');
    } else {
      dataColleges.colleges.forEach(col => {
        const card = document.createElement('div');
        card.className = 'college-card';
        card.innerHTML = `
          <div class="card-header-img">
            <img src="${col.image_url || 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=600'}" alt="${col.name}">
            <span class="stream-badge ${col.stream.toLowerCase()}">${col.stream}</span>
            <button class="bookmark-btn active" data-id="${col.id}" title="Remove Bookmark">
              <i class="fa-solid fa-bookmark"></i>
            </button>
            <div class="card-logo">
              <img src="${col.logo_url || 'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100'}" alt="logo">
            </div>
          </div>
          <div class="card-body">
            <div class="card-location"><i class="fa-solid fa-location-dot"></i> ${col.location_city}, ${col.location_state}</div>
            <h3 class="card-title"><a href="#/college/${col.id}">${col.name}</a></h3>
            <div class="card-rating-row">
              <span class="rating-badge"><i class="fa-solid fa-star"></i> ${col.rating}</span>
            </div>
            <div class="card-stats-grid">
              <div class="stat-box">
                <span class="stat-lbl">Fees (Annual)</span>
                <span class="stat-val">₹${(col.fees_annual/100000).toFixed(2)}L</span>
              </div>
              <div class="stat-box">
                <span class="stat-lbl">Avg Salary</span>
                <span class="stat-val">${col.placement_avg_package} LPA</span>
              </div>
            </div>
            <div class="card-footer">
              <a href="#/college/${col.id}" class="btn btn-secondary btn-sm btn-block">View Profile Details</a>
            </div>
          </div>
        `;
        collegesGrid.appendChild(card);
      });

      // Hook Bookmark buttons on saved tab for removal
      collegesGrid.querySelectorAll('.bookmark-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          e.preventDefault();
          const colId = parseInt(btn.dataset.id);
          try {
            await api.removeBookmark(colId);
            showToast('College removed from bookmarks', 'info');
            loadSavedTab(); // refresh tab
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    }
  } catch (err) {
    showToast('Failed to fetch bookmarks: ' + err.message, 'error');
  }

  // Load Saved Comparisons
  try {
    const dataCompares = await api.getSavedComparisons();
    if (dataCompares.comparisons.length === 0) {
      comparesEmpty.classList.remove('hide');
    } else {
      dataCompares.comparisons.forEach(comp => {
        const card = document.createElement('div');
        card.className = 'saved-compare-card';
        card.innerHTML = `
          <div class="compare-card-info">
            <h3>${comp.name}</h3>
            <div class="compare-card-colleges">
              ${comp.colleges.map(col => `
                <span class="mini-college-pill" title="${col.name}">
                  <img src="${col.logo_url || 'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=50'}" style="width: 14px; height: 14px; object-fit: contain; margin-right: 6px; vertical-align: middle;">
                  ${col.name.split(',')[0]} (${col.rating}★)
                </span>
              `).join('')}
            </div>
          </div>
          <button class="btn btn-primary btn-sm btn-load-saved-compare" data-ids="${comp.college_ids}">
            <i class="fa-solid fa-arrow-up-right-from-square"></i> Load Compare
          </button>
        `;
        comparesList.appendChild(card);
      });

      // Hook load saved compare matrix
      comparesList.querySelectorAll('.btn-load-saved-compare').forEach(btn => {
        btn.addEventListener('click', () => {
          const ids = btn.dataset.ids.split(',').map(id => parseInt(id));
          state.compareIds = ids;
          window.location.hash = '#/compare';
        });
      });
    }
  } catch (err) {
    showToast('Failed to load comparisons: ' + err.message, 'error');
  }
}

// Saved Tab togglers
function setupSavedTabToggler() {
  document.querySelectorAll('.saved-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.saved-tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.saved-tab-content').forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      const tabId = btn.dataset.tab;
      document.getElementById(tabId).classList.add('active');
    });
  });
}

// ==========================================================================
// AUTH MODAL & FORM CONTROL HANDLERS
// ==========================================================================
function setupAuthHandlers() {
  const modal = document.getElementById('auth-modal');
  const btnClose = document.getElementById('btn-close-auth');
  const tabLogin = document.getElementById('modal-tab-login');
  const tabReg = document.getElementById('modal-tab-register');
  const formLogin = document.getElementById('login-form');
  const formReg = document.getElementById('register-form');

  // Close Modal
  const closeModal = () => modal.classList.add('hide');
  btnClose?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // Switch tabs
  tabLogin?.addEventListener('click', () => {
    tabLogin.classList.add('active');
    tabReg.classList.remove('active');
    formLogin.classList.remove('hide');
    formReg.classList.add('hide');
  });

  tabReg?.addEventListener('click', () => {
    tabReg.classList.add('active');
    tabLogin.classList.remove('active');
    formReg.classList.remove('hide');
    formLogin.classList.add('hide');
  });

  // Login Submit
  formLogin?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userVal = document.getElementById('login-username').value.trim();
    const passVal = document.getElementById('login-password').value;

    try {
      const res = await api.login(userVal, passVal);
      showToast(res.message, 'success');
      closeModal();
      formLogin.reset();
      updateAuthUI();
      router(); // Refresh current page with auth states
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Register Submit
  formReg?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userVal = document.getElementById('reg-username').value.trim();
    const emailVal = document.getElementById('reg-email').value.trim();
    const passVal = document.getElementById('reg-password').value;

    try {
      const res = await api.register(userVal, emailVal, passVal);
      showToast(res.message, 'success');
      closeModal();
      formReg.reset();
      updateAuthUI();
      router();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ==========================================================================
// SYSTEM ONSTART BOOTSTRAP
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  // Setup responsive sidebar mobile toggles
  const sidebar = document.getElementById('app-sidebar');
  const sidebarToggle = document.getElementById('sidebar-toggle-btn');
  
  sidebarToggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.body.classList.toggle('sidebar-open');
  });

  document.addEventListener('click', (e) => {
    if (document.body.classList.contains('sidebar-open') && !sidebar.contains(e.target) && e.target !== sidebarToggle) {
      document.body.classList.remove('sidebar-open');
    }
  });

  // Setup routing hash changes listeners
  window.addEventListener('hashchange', router);

  // Setup Floating Compare drawer CTA triggers
  document.getElementById('btn-clear-compare')?.addEventListener('click', () => {
    state.compareIds = [];
    document.querySelectorAll('.compare-chk').forEach(chk => chk.checked = false);
    updateCompareDrawer();
  });

  document.getElementById('btn-trigger-compare')?.addEventListener('click', () => {
    window.location.hash = '#/compare';
  });

  // Setup drawer expand/collapse toggler
  document.getElementById('btn-toggle-drawer')?.addEventListener('click', (e) => {
    const icon = e.currentTarget.querySelector('i');
    const drawer = document.getElementById('comparison-drawer');
    if (drawer.style.height === '80px') {
      drawer.style.height = '';
      icon.className = 'fa-solid fa-chevron-up';
    } else {
      drawer.style.height = '80px';
      icon.className = 'fa-solid fa-chevron-down';
    }
  });

  // Bootstrap individual modules
  updateAuthUI();
  setupFiltersHandlers();
  setupAuthHandlers();
  setupSavedTabToggler();

  // Predictor submit Form hook
  document.getElementById('predictor-form')?.addEventListener('submit', handlePredictorForm);

  // Run initial router check
  router();
});
