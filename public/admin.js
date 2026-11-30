// ============================================================================
// CINAHSK QUẢN TRỊ VIÊN (/quantrivien) — QUẢN LÝ /BOOKS & BIÊN TẬP TRỰC QUAN
// ============================================================================

let adminState = {
  adminToken: sessionStorage.getItem('hsk_super_admin_session') || null,
  students: [],
  levelGroups: [],
  courses: [],
  booksPackages: [],
  syncSettings: {},
  editingLesson: null
};

function escAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function switchAdminTab(tabName) {
  document.querySelectorAll('[data-atab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.atab === tabName);
  });
  ['students', 'books', 'editor', 'storage'].forEach(t => {
    const panel = document.getElementById(`admin-tab-${t}`);
    if (panel) panel.classList.toggle('active', t === tabName);
  });
}

function switchVisualEditorSubtab(subtab) {
  document.querySelectorAll('[data-vetab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.vetab === subtab);
  });
  ['vocab', 'dialogues', 'slides', 'reading', 'writing', 'quizzes'].forEach(p => {
    const el = document.getElementById(`ve-panel-${p}`);
    if (el) el.classList.toggle('hidden', p !== subtab);
  });
}

async function loginSuperAdmin() {
  const username = document.getElementById('admin-login-user').value.trim();
  const password = document.getElementById('admin-login-pass').value;
  const errBox = document.getElementById('admin-login-error');

  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (data.success) {
      adminState.adminToken = data.adminToken;
      sessionStorage.setItem('hsk_super_admin_session', data.adminToken);
      document.getElementById('admin-login-pass').value = '';
      errBox.classList.add('hidden');
      await loadAdminOverview();
    } else {
      errBox.classList.remove('hidden');
      errBox.textContent = data.error || 'Sai thông tin đăng nhập';
    }
  } catch (e) {
    errBox.classList.remove('hidden');
    errBox.textContent = e.message;
  }
}

function logoutSuperAdmin() {
  adminState.adminToken = null;
  sessionStorage.removeItem('hsk_super_admin_session');
  document.getElementById('super-admin-lock-screen').classList.remove('hidden');
  document.getElementById('super-admin-dashboard').classList.add('hidden');
  document.getElementById('admin-topbar-actions').classList.add('hidden');
}

async function loadAdminOverview() {
  if (!adminState.adminToken) {
    logoutSuperAdmin();
    return;
  }
  try {
    const res = await fetch('/api/admin/overview', {
      headers: { 'X-Admin-Token': adminState.adminToken }
    });
    if (res.status === 401) {
      logoutSuperAdmin();
      return;
    }
    const data = await res.json();
    if (!data.success) return;

    document.getElementById('super-admin-lock-screen').classList.add('hidden');
    document.getElementById('super-admin-dashboard').classList.remove('hidden');
    document.getElementById('admin-topbar-actions').classList.remove('hidden');

    adminState.students = data.students || [];
    adminState.levelGroups = data.levelGroups || [];
    adminState.courses = data.courses || [];
    adminState.booksPackages = data.booksPackages || [];
    adminState.syncSettings = data.syncSettings || {};

    document.getElementById('kpi-total-students').textContent = data.stats.totalStudents;
    document.getElementById('kpi-total-minutes').textContent = `${data.stats.totalStudyMinutes} phút`;
    document.getElementById('kpi-total-courses').textContent = data.stats.totalCourses;
    document.getElementById('kpi-total-books').textContent = data.stats.totalBooksFolders;

    if (adminState.syncSettings.wpSiteUrl) {
      const wpInp = document.getElementById('admin-wp-url');
      if (wpInp) wpInp.value = adminState.syncSettings.wpSiteUrl;
    }
    if (adminState.syncSettings.r2Config?.publicCdnUrl) {
      const cdnInp = document.getElementById('r2-cdn-url');
      if (cdnInp) cdnInp.value = adminState.syncSettings.r2Config.publicCdnUrl;
    }

    renderStudentsTable();
    renderBooksAndCourseCreator();
    renderLevelGroupsAndCoursesManager();
    renderEditorSelector();
  } catch (e) {
    console.error(e);
  }
}

// ============================================================================
// TAB 1: QUẢN LÝ HỌC VIÊN & XÁC THỰC SỐ ĐIỆN THOẠI
// ============================================================================
function renderStudentsTable() {
  const tbody = document.getElementById('admin-students-tbody');
  if (!tbody) return;

  tbody.innerHTML = adminState.students.map(st => {
    const mins = Math.round((st.totalStudySeconds || 0) / 60);
    const doneCount = (st.completedLessons || []).length;
    const isActive = st.accountStatus !== 'suspended';
    const isPhoneVerified = st.phoneVerified === 'verified';

    return `
      <tr>
        <td>
          <strong>${escAttr(st.studentName)}</strong>
          <div style="font-size:12px;color:var(--ink-muted);">${escAttr(st.email || st.userId)}</div>
        </td>
        <td><strong style="color:var(--cinnabar);font-size:14px;">${escAttr(st.phone || 'Chưa cập nhật')}</strong></td>
        <td>
          <span class="badge-ink" style="background:${isPhoneVerified ? '#dcfce7' : '#fef3c7'};color:${isPhoneVerified ? '#166534' : '#92400e'};border:none;">
            ${isPhoneVerified ? '✓ Đã gọi xác thực' : '⏳ Chờ gọi xác thực'}
          </span>
        </td>
        <td><span class="badge-cinnabar">${escAttr(st.selectedLevel || 'HSK 1')}</span></td>
        <td><strong>${mins} phút</strong> (${st.xp || 0} XP)</td>
        <td><strong style="color:var(--jade);">${st.averageScore || 95}/100</strong></td>
        <td>${doneCount} bài</td>
        <td>
          <span class="badge-ink" style="color:${isActive ? 'var(--jade)' : 'var(--cinnabar)'};">
            ${isActive ? '● Hoạt động' : '● Tạm khóa'}
          </span>
        </td>
        <td>
          <button class="btn btn-outline-ink btn-sm" onclick="inspectStudent('${escAttr(st.userId)}')">
            Xác thực / Sửa
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function inspectStudent(userId) {
  const st = adminState.students.find(s => s.userId === userId);
  if (!st) return;

  document.getElementById('student-detail-panel').classList.remove('hidden');
  document.getElementById('detail-student-title').textContent = `Hồ Sơ Học Viên: ${st.studentName} (${st.userId})`;
  document.getElementById('edit-stu-id').value = st.userId;
  document.getElementById('edit-stu-phone').value = st.phone || '';
  document.getElementById('edit-stu-phone-verified').value = st.phoneVerified || 'pending_call';
  document.getElementById('edit-stu-level').value = st.selectedLevel || 'HSK 1';
  document.getElementById('edit-stu-minutes').value = Math.round((st.totalStudySeconds || 0) / 60);
  document.getElementById('edit-stu-xp').value = st.xp || 0;
  document.getElementById('edit-stu-status').value = st.accountStatus || 'active';

  const historyBox = document.getElementById('detail-student-history');
  const logs = st.historyLogs || [];
  if (logs.length === 0) {
    historyBox.innerHTML = `<div style="color:var(--ink-muted);">Chưa có nhật ký hoạt động.</div>`;
  } else {
    historyBox.innerHTML = logs.map(l => `
      <div class="raw-file-row" style="display:block;">
        <div><strong>${escAttr(l.activity_detail)}</strong></div>
        <div style="font-size:12px;color:var(--ink-muted);">
          Điểm: ${l.score || 100}/100 • +${l.xp_earned || 0} XP • Thời gian: ${escAttr(l.created_at || '')}
        </div>
      </div>
    `).join('');
  }
}

async function saveStudentControlChanges() {
  const userId = document.getElementById('edit-stu-id').value;
  const phone = document.getElementById('edit-stu-phone').value.trim();
  const phoneVerified = document.getElementById('edit-stu-phone-verified').value;
  const selectedLevel = document.getElementById('edit-stu-level').value;
  const totalStudyMinutes = Number(document.getElementById('edit-stu-minutes').value);
  const xp = Number(document.getElementById('edit-stu-xp').value);
  const accountStatus = document.getElementById('edit-stu-status').value;

  const res = await fetch('/api/admin/students/update', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminState.adminToken
    },
    body: JSON.stringify({ userId, phone, phoneVerified, selectedLevel, totalStudyMinutes, xp, accountStatus })
  });
  const data = await res.json();
  if (data.success) {
    adminState.students = data.students;
    renderStudentsTable();
    inspectStudent(userId);
    alert(
      phoneVerified === 'verified'
        ? '✅ Đã duyệt xác thực SĐT! Học viên này đã được mở khóa toàn bộ bài học.'
        : '⏳ Đã chuyển trạng thái về Chờ gọi xác thực (Học viên chỉ được học thử Bài 1).'
    );
  }
}

// ============================================================================
// TAB 2: QUẢN LÝ KHO /BOOKS (ĐỔI TÊN / XÓA THƯ MỤC & FILE LẺ) & TẠO KHÓA HỌC
// ============================================================================
function renderBooksAndCourseCreator() {
  const booksContainer = document.getElementById('books-directory-list');
  const bookSelect = document.getElementById('create-course-book-source');

  if (booksContainer) {
    if (adminState.booksPackages.length === 0) {
      booksContainer.innerHTML = `<div class="raw-files-summary">Thư mục <code>/books</code> hiện đang trống.</div>`;
    } else {
      booksContainer.innerHTML = adminState.booksPackages.map(pkg => `
        <div class="book-folder-card">
          <div class="book-folder-top">
            <div>
              <strong style="font-size:15px;">📁 /books/${escAttr(pkg.folderName)}</strong>
              <span class="badge-ink" style="margin-left:6px;">${pkg.pdfCount} PDF • ${pkg.mp3Count} MP3</span>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-outline-ink btn-sm" onclick="renameBookFolder('${escAttr(pkg.folderName)}')">
                ✏️ Đổi tên
              </button>
              <button type="button" class="btn btn-cinnabar btn-sm" onclick="deleteBookFolder('${escAttr(pkg.folderName)}')">
                🗑️ Xóa thư mục
              </button>
            </div>
          </div>

          ${(pkg.pdfs && pkg.pdfs.length > 0) ? `
            <div style="margin-top:8px;">
              <div style="font-size:11.5px;color:var(--ink-muted);font-weight:700;margin-bottom:3px;">📄 Các file Sách PDF (${pkg.pdfCount}):</div>
              ${pkg.pdfs.map(p => `
                <span class="book-file-chip">
                  📄 ${escAttr(p.name)} (${p.sizeMB})
                  <button type="button" style="border:none;background:none;color:var(--cinnabar);cursor:pointer;font-weight:bold;"
                          title="Xóa file PDF này"
                          onclick="deleteBookSingleFile('${escAttr(pkg.folderName)}', '${escAttr(p.name)}')">✕</button>
                </span>
              `).join('')}
            </div>
          ` : ''}

          ${(pkg.subFolders && pkg.subFolders.length > 0) ? `
            <div style="margin-top:8px;">
              <div style="font-size:11.5px;color:var(--jade);font-weight:700;margin-bottom:3px;">🎵 Các thư mục con chứa File Nghe MP3 (${pkg.subFolders.length} thư mục • Tổng ${pkg.mp3Count} file MP3):</div>
              ${pkg.subFolders.map(sf => `
                <span class="book-file-chip" style="background:var(--jade-soft);border-color:var(--jade);color:var(--jade);font-weight:600;">
                  📁 ${escAttr(sf.name)} (${sf.mp3Count} file MP3)
                  <button type="button" style="border:none;background:none;color:var(--cinnabar);cursor:pointer;font-weight:bold;"
                          title="Xóa thư mục âm thanh này"
                          onclick="deleteBookSingleFile('${escAttr(pkg.folderName)}', '${escAttr(sf.name)}')">✕</button>
                </span>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `).join('');
    }
  }

  if (bookSelect) {
    bookSelect.innerHTML = adminState.booksPackages.map(pkg =>
      `<option value="${escAttr(pkg.folderName)}">/books/${escAttr(pkg.folderName)} (${pkg.pdfCount} PDF, ${pkg.mp3Count} MP3)</option>`
    ).join('');
  }

  // Đổ danh sách Nhóm Trình Độ vào ô chọn khi tạo khóa học mới
  const levelSelect = document.getElementById('create-course-level');
  if (levelSelect && adminState.levelGroups.length > 0) {
    levelSelect.innerHTML = adminState.levelGroups.map(g =>
      `<option value="${escAttr(g.name)}">${escAttr(g.name)} — ${escAttr(g.badge)}</option>`
    ).join('');
  }
}

// ============================================================================
// QUẢN LÝ PHÂN LOẠI NHÓM TRÌNH ĐỘ (LEVEL GROUPS) & DANH SÁCH KHÓA HỌC THEO TRÌNH ĐỘ
// ============================================================================
function renderLevelGroupsAndCoursesManager() {
  const lgListEl = document.getElementById('level-groups-manager-list');
  const coursesGroupedEl = document.getElementById('courses-grouped-by-level-list');
  const badgeEl = document.getElementById('total-courses-badge');

  if (badgeEl) {
    badgeEl.textContent = `${adminState.courses.length} Khóa học • ${adminState.levelGroups.length} Nhóm trình độ`;
  }

  // 1. Vẽ danh sách các Nhóm Trình Độ
  if (lgListEl) {
    lgListEl.innerHTML = adminState.levelGroups.map(g => {
      const countInGroup = adminState.courses.filter(c => (c.level || '').toUpperCase() === g.name.toUpperCase()).length;
      return `
        <div class="book-folder-card" style="padding:10px 12px;">
          <div class="book-folder-top">
            <div>
              <strong style="color:var(--cinnabar);">${escAttr(g.name)}</strong>
              <span class="badge-ink" style="margin-left:6px;">${escAttr(g.badge)}</span>
              <span class="badge-cinnabar" style="margin-left:4px;">${countInGroup} khóa học</span>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-outline-ink btn-sm" onclick="editLevelGroupItem('${escAttr(g.id)}')">✏️ Sửa</button>
              <button type="button" class="btn btn-outline-ink btn-sm" style="color:var(--cinnabar);" onclick="deleteLevelGroupItem('${escAttr(g.id)}')">🗑️ Xóa</button>
            </div>
          </div>
          <div style="font-size:12px;color:var(--ink-muted);margin-top:4px;">
            ${escAttr(g.description)} (Tốc độ âm thanh: ${g.recommendedSpeed || 0.85}x)
          </div>
        </div>
      `;
    }).join('');
  }

  // 2. Vẽ danh sách các Khóa Học được gom theo từng Nhóm Trình Độ (1 trình độ có thể có nhiều khóa học)
  if (coursesGroupedEl) {
    const levelOptionsHtml = adminState.levelGroups.map(g =>
      `<option value="${escAttr(g.name)}">${escAttr(g.name)}</option>`
    ).join('');

    coursesGroupedEl.innerHTML = adminState.courses.map((c, idx) => {
      const lessonsCount = (c.lessons || []).length;
      return `
        <div class="ve-item-card" style="margin-bottom:12px;padding:14px;">
          <div class="ve-item-header" style="margin-bottom:8px;">
            <div>
              <span class="seal-tag">${escAttr(c.level || 'HSK 1')}</span>
              <strong style="font-size:15px;margin-left:6px;">${escAttr(c.title)}</strong>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-outline-ink btn-sm" onclick="openCourseInVisualEditor('${escAttr(c.id)}')">
                ✍️ Biên tập ${lessonsCount} bài
              </button>
              <button type="button" class="btn btn-cinnabar btn-sm" onclick="deleteEntireCourse('${escAttr(c.id)}', '${escAttr(c.title)}')">
                🗑️ Xóa khóa học
              </button>
            </div>
          </div>

          <div class="ve-grid-3" style="align-items:end;">
            <div>
              <label style="font-size:11.5px;font-weight:700;">Tên khóa học:</label>
              <input type="text" id="course-title-inp-${idx}" class="form-control" value="${escAttr(c.title)}" />
            </div>
            <div>
              <label style="font-size:11.5px;font-weight:700;">Thuộc Nhóm Trình Độ:</label>
              <select id="course-level-sel-${idx}" class="form-control">
                ${levelOptionsHtml}
                ${!adminState.levelGroups.some(g => g.name === c.level) ? `<option value="${escAttr(c.level)}" selected>${escAttr(c.level)}</option>` : ''}
              </select>
            </div>
            <div>
              <button type="button" class="btn btn-bamboo btn-block" onclick="saveCourseMetadata('${escAttr(c.id)}', ${idx})">
                💾 Lưu Đổi Tên / Đổi Trình Độ
              </button>
            </div>
          </div>
          <div style="font-size:11.5px;color:var(--ink-muted);margin-top:6px;">
            Nguồn: <code>/books/${escAttr(c.sourceFolder || 'HSK1')}</code> • Số lượng: <strong>${lessonsCount} bài học</strong>
          </div>
        </div>
      `;
    }).join('');

    // Đặt đúng giá trị select cho từng khóa học
    adminState.courses.forEach((c, idx) => {
      const sel = document.getElementById(`course-level-sel-${idx}`);
      if (sel && c.level) sel.value = c.level;
    });
  }
}

function editLevelGroupItem(id) {
  const g = adminState.levelGroups.find(x => x.id === id);
  if (!g) return;
  document.getElementById('lg-edit-id').value = g.id;
  document.getElementById('lg-edit-name').value = g.name;
  document.getElementById('lg-edit-badge').value = g.badge || '';
  document.getElementById('lg-edit-desc').value = g.description || '';
  document.getElementById('lg-edit-speed').value = String(g.recommendedSpeed || 0.85);
}

function resetLevelGroupForm() {
  document.getElementById('lg-edit-id').value = '';
  document.getElementById('lg-edit-name').value = '';
  document.getElementById('lg-edit-badge').value = '';
  document.getElementById('lg-edit-desc').value = '';
  document.getElementById('lg-edit-speed').value = '0.85';
}

async function saveLevelGroupItem() {
  const id = document.getElementById('lg-edit-id').value.trim();
  const name = document.getElementById('lg-edit-name').value.trim();
  const badge = document.getElementById('lg-edit-badge').value.trim();
  const description = document.getElementById('lg-edit-desc').value.trim();
  const recommendedSpeed = Number(document.getElementById('lg-edit-speed').value || 0.85);

  if (!name) {
    alert('Vui lòng nhập tên Nhóm trình độ (VD: HSK 2, HSK 2 Giao Tiếp...)');
    return;
  }

  const res = await fetch('/api/admin/level-groups/save', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminState.adminToken
    },
    body: JSON.stringify({ id, name, badge, description, recommendedSpeed })
  });
  const data = await res.json();
  if (data.success) {
    adminState.levelGroups = data.levelGroups;
    resetLevelGroupForm();
    renderBooksAndCourseCreator();
    renderLevelGroupsAndCoursesManager();
  } else {
    alert(data.error || 'Lỗi khi lưu nhóm trình độ');
  }
}

async function deleteLevelGroupItem(id) {
  if (!confirm('Xóa nhóm trình độ này? (Các khóa học bên trong vẫn được giữ nguyên)')) return;
  const res = await fetch('/api/admin/level-groups/delete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminState.adminToken
    },
    body: JSON.stringify({ id })
  });
  const data = await res.json();
  if (data.success) {
    adminState.levelGroups = data.levelGroups;
    renderBooksAndCourseCreator();
    renderLevelGroupsAndCoursesManager();
  }
}

async function saveCourseMetadata(courseId, idx) {
  const title = document.getElementById(`course-title-inp-${idx}`).value.trim();
  const level = document.getElementById(`course-level-sel-${idx}`).value;

  const res = await fetch('/api/admin/courses/update', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminState.adminToken
    },
    body: JSON.stringify({ courseId, title, level, badge: level })
  });
  const data = await res.json();
  if (data.success) {
    await loadAdminOverview();
    alert(`✅ Đã cập nhật khóa học "${title}" vào nhóm trình độ [${level}]!`);
  } else {
    alert(data.error || 'Lỗi cập nhật khóa học');
  }
}

async function deleteEntireCourse(courseId, courseTitle) {
  if (!confirm(`⚠️ Bạn có chắc chắn muốn XÓA toàn bộ khóa học "${courseTitle}" không?`)) return;
  const res = await fetch('/api/admin/courses/delete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminState.adminToken
    },
    body: JSON.stringify({ courseId })
  });
  const data = await res.json();
  if (data.success) {
    await loadAdminOverview();
  } else {
    alert(data.error || 'Không thể xóa khóa học');
  }
}

function openCourseInVisualEditor(courseId) {
  const course = adminState.courses.find(c => c.id === courseId);
  if (!course || !course.lessons || course.lessons.length === 0) return;
  switchAdminTab('editor');
  const sel = document.getElementById('editor-lesson-select');
  if (sel) {
    sel.value = `${course.id}::${course.lessons[0].id}`;
    loadLessonIntoEditor();
  }
}

async function deleteCurrentEditingLesson() {
  const sel = document.getElementById('editor-lesson-select');
  if (!sel || !sel.value) return;
  const [courseId, lessonId] = sel.value.split('::');
  const title = document.getElementById('edit-lesson-title').value;
  if (!confirm(`⚠️ Bạn có chắc chắn muốn xóa bài học "${title}" khỏi khóa học này không?`)) return;

  const res = await fetch('/api/admin/courses/delete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminState.adminToken
    },
    body: JSON.stringify({ courseId, lessonId })
  });
  const data = await res.json();
  if (data.success) {
    await loadAdminOverview();
  } else {
    alert(data.error || 'Không thể xóa bài học');
  }
}

async function renameBookFolder(oldName) {
  const newName = prompt(`Nhập tên mới cho thư mục "/books/${oldName}":`, oldName);
  if (!newName || newName.trim() === '' || newName.trim() === oldName) return;

  const res = await fetch('/api/admin/books/rename', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminState.adminToken
    },
    body: JSON.stringify({ oldName, newName: newName.trim() })
  });
  const data = await res.json();
  if (data.success) {
    adminState.booksPackages = data.booksPackages;
    document.getElementById('kpi-total-books').textContent = data.booksPackages.length;
    renderBooksAndCourseCreator();
  } else {
    alert(data.error || 'Không thể đổi tên thư mục');
  }
}

async function deleteBookFolder(folderName) {
  if (!confirm(`⚠️ Bạn có chắc chắn muốn xóa thư mục "/books/${folderName}" để dọn dẹp dung lượng không?`)) {
    return;
  }
  const res = await fetch('/api/admin/books/delete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminState.adminToken
    },
    body: JSON.stringify({ folderName })
  });
  const data = await res.json();
  if (data.success) {
    adminState.booksPackages = data.booksPackages;
    document.getElementById('kpi-total-books').textContent = data.booksPackages.length;
    renderBooksAndCourseCreator();
  } else {
    alert(data.error || 'Không thể xóa thư mục');
  }
}

async function deleteBookSingleFile(folderName, fileName) {
  if (!confirm(`Xóa file "${fileName}" khỏi thư mục "/books/${folderName}"?`)) return;
  const res = await fetch('/api/admin/books/delete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminState.adminToken
    },
    body: JSON.stringify({ folderName, fileName })
  });
  const data = await res.json();
  if (data.success) {
    adminState.booksPackages = data.booksPackages;
    renderBooksAndCourseCreator();
  } else {
    alert(data.error || 'Không thể xóa file');
  }
}

function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  const step = 32768;
  for (let i = 0; i < len; i += step) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

async function uploadAndExtractBookZip() {
  const folderName = document.getElementById('zip-folder-name').value.trim() || 'HSK_Giao_Trinh_Moi';
  const fileInput = document.getElementById('zip-file-input');
  const logBox = document.getElementById('zip-upload-log');
  const btnUpload = document.getElementById('btn-upload-book-zip');

  const progWrap = document.getElementById('zip-progress-wrapper');
  const progStatus = document.getElementById('zip-progress-status');
  const progPct = document.getElementById('zip-progress-percent');
  const progBar = document.getElementById('zip-progress-bar');
  const progDetail = document.getElementById('zip-progress-detail');

  if (!fileInput.files || !fileInput.files[0]) {
    logBox.classList.remove('hidden');
    logBox.textContent = `⚠️ Vui lòng chọn một file .zip trước khi bấm Upload!`;
    return;
  }

  const file = fileInput.files[0];
  const CHUNK_SIZE = 2 * 1024 * 1024; // 2MB mỗi gói
  const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
  const uploadId = Date.now().toString(36);
  const totalMB = (file.size / (1024 * 1024)).toFixed(1);

  if (btnUpload) {
    btnUpload.disabled = true;
    btnUpload.textContent = '⏳ Đang tải lên & giải nén...';
  }

  progWrap.classList.remove('hidden');
  logBox.classList.remove('hidden');
  progBar.style.width = '0%';
  progPct.textContent = '0%';
  progStatus.textContent = `📦 Đang tải lên "${file.name}"...`;
  progDetail.textContent = `0.0 MB / ${totalMB} MB (Gói 0/${totalChunks})`;
  logBox.textContent = `📦 Bắt đầu tải lên "${file.name}" (${totalMB} MB) vào /books/${folderName}...`;

  try {
    for (let idx = 0; idx < totalChunks; idx++) {
      const start = idx * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const blobSlice = file.slice(start, end);
      const arrayBuf = await blobSlice.arrayBuffer();
      const chunkBase64 = arrayBufferToBase64(arrayBuf);

      const isLastChunk = idx + 1 === totalChunks;
      const uploadedMB = (end / (1024 * 1024)).toFixed(1);
      const pct = isLastChunk ? 95 : Math.round(((idx + 1) / totalChunks) * 95);

      progBar.style.width = `${pct}%`;
      progPct.textContent = `${pct}%`;
      progStatus.textContent = isLastChunk
        ? `🔄 Đã tải xong 100% dung lượng — Đang giải nén file .zip trên Server...`
        : `⏳ Đang tải gói ${idx + 1}/${totalChunks}...`;
      progDetail.textContent = `${uploadedMB} MB / ${totalMB} MB (Gói ${idx + 1}/${totalChunks})`;

      const res = await fetch('/api/admin/upload-book-chunk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Token': adminState.adminToken
        },
        body: JSON.stringify({
          folderName,
          uploadId,
          chunkIndex: idx,
          totalChunks,
          chunkBase64
        })
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`HTTP ${res.status}: ${errText.slice(0, 120)}`);
      }

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Lỗi khi tải gói dữ liệu');
      }

      if (data.completed) {
        progBar.style.width = '100%';
        progPct.textContent = '100%';
        progPct.style.color = 'var(--jade)';
        progStatus.textContent = `✅ Hoàn tất tải lên & giải nén vào /books/${folderName}!`;
        progDetail.textContent = `${totalMB} MB / ${totalMB} MB (Hoàn thành ${totalChunks}/${totalChunks} gói)`;

        adminState.booksPackages = data.booksPackages;
        document.getElementById('kpi-total-books').textContent = data.booksPackages.length;
        renderBooksAndCourseCreator();
        logBox.textContent = `✅ 100% HOÀN TẤT! ${data.message}`;
      }
    }
  } catch (err) {
    progStatus.textContent = `❌ Tải lên thất bại!`;
    progPct.style.color = 'var(--cinnabar)';
    logBox.textContent = `❌ Lỗi tải lên: ${err.message}`;
  } finally {
    if (btnUpload) {
      btnUpload.disabled = false;
      btnUpload.textContent = '📦 Upload & Giải Nén Vào /books';
    }
  }
}

let currentCourseBlueprint = null;

async function previewCourseBlueprint() {
  const sourceBookFolder = document.getElementById('create-course-book-source').value;
  const hskLevel = document.getElementById('create-course-level').value;
  const courseTitle = document.getElementById('create-course-title').value.trim() || `Khóa học ${hskLevel} (${sourceBookFolder})`;
  const previewBox = document.getElementById('course-blueprint-preview-box');

  const res = await fetch('/api/admin/preview-course-structure', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminState.adminToken
    },
    body: JSON.stringify({ courseTitle, hskLevel, sourceBookFolder })
  });
  const data = await res.json();
  if (!data.success || !data.blueprint) {
    alert(data.error || 'Không thể phân tích cấu trúc học liệu');
    return;
  }

  const bp = data.blueprint;
  currentCourseBlueprint = bp;
  previewBox.classList.remove('hidden');

  document.getElementById('bp-title').textContent = `${bp.courseTitle} — [${bp.hskLevel}]`;
  document.getElementById('bp-badge').textContent = `${bp.totalLessons} Bài • ${bp.totalSessions} Buổi`;

  document.getElementById('bp-summary-metrics').innerHTML = `
    <div class="raw-file-row">
      <span>📂 Nguồn học liệu gốc:</span>
      <strong>/books/${escAttr(bp.sourceBookFolder)} (${bp.pdfCount} Sách PDF • ${bp.mp3Count} File MP3)</strong>
    </div>
    <div class="raw-file-row">
      <span>📚 Tổng số Bài học & Buổi học dự kiến:</span>
      <strong style="color:var(--cinnabar);">${bp.totalLessons} Bài học lớn (${bp.totalSessions} Buổi học × 20 phút)</strong>
    </div>
    <div class="raw-file-row">
      <span>🔤 Khối lượng từ vựng & Kỹ năng:</span>
      <strong>~${bp.estimatedVocab} từ vựng • Đủ 4 kỹ năng: Nghe, Nói, Đọc, Viết</strong>
    </div>
    <div class="raw-file-row">
      <span>🐢 Tốc độ âm thanh chuẩn hóa cho cấp độ ${escAttr(bp.hskLevel)}:</span>
      <strong style="color:var(--jade);">${escAttr(bp.recommendedAudioSpeed)}</strong>
    </div>
  `;

  document.getElementById('bp-lessons-list').innerHTML = bp.proposedLessons.map(item => `
    <label style="display:flex;align-items:flex-start;gap:10px;padding:8px 6px;border-bottom:1px dashed var(--paper-border);cursor:pointer;font-size:13px;">
      <input type="checkbox" class="bp-lesson-checkbox" value="${item.lessonNumber}" checked style="margin-top:4px;" />
      <div style="flex:1;">
        <div>
          <strong>Bài ${item.lessonNumber}: ${escAttr(item.title)} (${escAttr(item.pinyin)})</strong> — ${escAttr(item.vietnamese)}
          <span class="badge-ink" style="margin-left:6px;font-size:11px;">${item.sessionsCount} buổi</span>
        </div>
        <div style="font-size:11.5px;color:var(--ink-muted);">
          📄 ${escAttr(item.pdfPages)} &nbsp;|&nbsp; 🎵 Băng nghe: ${escAttr(item.audioFiles)} &nbsp;|&nbsp; 🎯 ${escAttr(item.skillsIncluded)}
        </div>
      </div>
    </label>
  `).join('');
}

async function approveAndGenerateCourseLessons() {
  const sourceBookFolder = document.getElementById('create-course-book-source').value;
  const hskLevel = document.getElementById('create-course-level').value;
  const courseTitle = document.getElementById('create-course-title').value.trim() || `Khóa học ${hskLevel} (${sourceBookFolder})`;
  const teacherVideoUrl = document.getElementById('create-course-video').value.trim();

  const checkedBoxes = Array.from(document.querySelectorAll('.bp-lesson-checkbox:checked'));
  const selectedLessonNumbers = checkedBoxes.map(cb => Number(cb.value));

  if (selectedLessonNumbers.length === 0) {
    alert('Vui lòng tích chọn ít nhất 1 bài học trong danh sách cấu trúc khóa học!');
    return;
  }

  const progWrap = document.getElementById('course-gen-progress-wrapper');
  const progStatus = document.getElementById('course-gen-status');
  const progCounter = document.getElementById('course-gen-counter');
  const progBar = document.getElementById('course-gen-bar');
  const progDetail = document.getElementById('course-gen-detail');
  const logBox = document.getElementById('create-course-log');
  const btnApprove = document.getElementById('btn-approve-create-course');

  const total = selectedLessonNumbers.length;
  const courseId = `course-${Date.now()}`;

  progWrap.classList.remove('hidden');
  logBox.classList.remove('hidden');
  if (btnApprove) {
    btnApprove.disabled = true;
    btnApprove.textContent = '⏳ Đang tạo từng bài học...';
  }

  progBar.style.width = '0%';
  progCounter.textContent = `0 / ${total} bài (0%)`;
  progStatus.textContent = `🤖 Bắt đầu khởi tạo khóa học "${courseTitle}"...`;
  logBox.textContent = `🚀 Bắt đầu tạo ${total} bài học từ thư mục /books/${sourceBookFolder}:`;

  try {
    for (let i = 0; i < total; i++) {
      const lessonNum = selectedLessonNumbers[i];
      progStatus.textContent = `⏳ Đang trích xuất PDF, ghép MP3 & sinh học liệu Bài ${lessonNum}...`;
      progDetail.textContent = `Đang xử lý Bài ${lessonNum} (Tiến độ: ${i}/${total} bài hoàn tất)`;

      const res = await fetch('/api/admin/generate-course-lesson-step', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Token': adminState.adminToken
        },
        body: JSON.stringify({
          courseId,
          courseTitle,
          hskLevel,
          sourceBookFolder,
          teacherVideoUrl,
          lessonNumber: lessonNum,
          totalLessons: total
        })
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || `Lỗi khi tạo Bài ${lessonNum}`);
      }

      const doneCount = i + 1;
      const pct = Math.round((doneCount / total) * 100);
      progBar.style.width = `${pct}%`;
      progCounter.textContent = `${doneCount} / ${total} bài (${pct}%)`;
      const cdnInfo = data.r2UploadedFilesCount > 0
        ? ` (Đã đẩy ${data.r2UploadedFilesCount} file Audio/Ảnh lên CDN ${data.cdnBaseUrl})`
        : ` (Đã gắn link Audio CDN ${data.cdnBaseUrl || 'https://cdn.cinahsk.edu.vn'})`;
      progDetail.textContent = `Vừa tạo xong Bài ${lessonNum}: ${data.lessonTitle}${cdnInfo}`;
      logBox.textContent += `\n✅ [${doneCount}/${total}] Đã tạo xong Bài ${lessonNum}: ${data.lessonTitle}${cdnInfo}`;
    }

    progStatus.textContent = `🎉 Đã tạo hoàn tất ${total}/${total} bài học của khóa "${courseTitle}"!`;
    progCounter.style.color = 'var(--jade)';
    await loadAdminOverview();

    // Đưa khóa học vừa tạo vào Trình Biên Tập Trực Quan (Tab 3)
    const sel = document.getElementById('editor-lesson-select');
    if (sel) {
      sel.value = `${courseId}::${courseId}-lesson-${selectedLessonNumbers[0]}`;
      loadLessonIntoEditor();
    }
  } catch (err) {
    progStatus.textContent = `❌ Quá trình tạo bài học bị gián đoạn`;
    logBox.textContent += `\n❌ Lỗi: ${err.message}`;
  } finally {
    if (btnApprove) {
      btnApprove.disabled = false;
      btnApprove.textContent = '✅ 2. Duyệt Cấu Trúc & Bắt Đầu Tạo Khóa Học';
    }
  }
}

// ============================================================================
// TAB 3: TRÌNH BIÊN TẬP TRỰC QUAN 100% CHO GIÁO VIÊN (KHÔNG DÙNG CODE JSON)
// ============================================================================
function renderEditorSelector() {
  const editorSelect = document.getElementById('editor-lesson-select');
  if (!editorSelect) return;
  const currentVal = editorSelect.value;
  const options = [];
  for (const c of adminState.courses) {
    for (const l of (c.lessons || [])) {
      options.push(`<option value="${c.id}::${l.id}">[${c.level}] Bài ${l.lessonNumber}: ${l.title} (${l.vietnamese})</option>`);
    }
  }
  editorSelect.innerHTML = options.join('');
  if (currentVal && options.some(o => o.includes(`value="${currentVal}"`))) {
    editorSelect.value = currentVal;
  }
  loadLessonIntoEditor();
}

function loadLessonIntoEditor() {
  const sel = document.getElementById('editor-lesson-select');
  if (!sel || !sel.value) return;
  const [courseId, lessonId] = sel.value.split('::');
  const course = adminState.courses.find(c => c.id === courseId);
  const lesson = course?.lessons.find(l => l.id === lessonId);
  if (!lesson) return;

  // Tạo bản sao sâu để giáo viên thêm/xóa/sửa thoải mái trên giao diện trực quan
  adminState.editingLesson = JSON.parse(JSON.stringify(lesson));

  document.getElementById('edit-lesson-title').value = lesson.title || '';
  document.getElementById('edit-lesson-pinyin').value = lesson.pinyin || '';
  document.getElementById('edit-lesson-vn').value = lesson.vietnamese || '';
  document.getElementById('edit-lesson-xp').value = lesson.xpReward || 120;
  document.getElementById('edit-lesson-video').value = lesson.teacherVideoUrl || '';
  document.getElementById('edit-lesson-hook').value = lesson.funHook || '';
  document.getElementById('edit-lesson-notes').value = lesson.teacherNotes || '';

  renderAllVisualEditorSections();
}

function renderAllVisualEditorSections() {
  const L = adminState.editingLesson;
  if (!L) return;

  document.getElementById('ve-count-vocab').textContent = (L.vocab || []).length;
  document.getElementById('ve-count-dialogues').textContent = (L.dialogues || []).length;
  document.getElementById('ve-count-slides').textContent = (L.slides || []).length;
  document.getElementById('ve-count-writing').textContent = (L.writingChars || []).length;
  document.getElementById('ve-count-quizzes').textContent = (L.quizzes || []).length;

  renderVisualVocabEditor();
  renderVisualDialoguesEditor();
  renderVisualSlidesEditor();
  renderVisualReadingAndSentenceEditor();
  renderVisualWritingCharsEditor();
  renderVisualQuizzesEditor();
}

// 1. Biên tập Từ vựng & Mẹo nhớ
function renderVisualVocabEditor() {
  const L = adminState.editingLesson;
  const container = document.getElementById('ve-vocab-list');
  if (!container) return;

  container.innerHTML = (L.vocab || []).map((v, idx) => `
    <div class="ve-item-card">
      <div class="ve-item-header">
        <strong>Từ vựng #${idx + 1}: <span style="color:var(--cinnabar);font-size:18px;">${escAttr(v.hanzi)}</span> (${escAttr(v.pinyin)})</strong>
        <button type="button" class="btn btn-outline-ink btn-sm" style="color:var(--cinnabar);" onclick="removeVisualVocab(${idx})">
          🗑️ Xóa từ này
        </button>
      </div>

      <div class="ve-grid-4" style="margin-bottom:10px;">
        <div>
          <label style="font-size:12px;font-weight:700;">Chữ Hán:</label>
          <input type="text" class="form-control" value="${escAttr(v.hanzi)}" oninput="updateVocabField(${idx}, 'hanzi', this.value)" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">Phiên âm Pinyin:</label>
          <input type="text" class="form-control" value="${escAttr(v.pinyin)}" oninput="updateVocabField(${idx}, 'pinyin', this.value)" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">Nghĩa tiếng Việt:</label>
          <input type="text" class="form-control" value="${escAttr(v.meaning)}" oninput="updateVocabField(${idx}, 'meaning', this.value)" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">Từ loại & Bộ thủ:</label>
          <input type="text" class="form-control" value="${escAttr(v.partOfSpeech || '')} | ${escAttr(v.radical || '')}"
                 oninput="const parts=this.value.split('|');updateVocabField(${idx},'partOfSpeech',(parts[0]||'').trim());updateVocabField(${idx},'radical',(parts[1]||'').trim());" />
        </div>
      </div>

      <div style="margin-bottom:10px;">
        <label style="font-size:12px;font-weight:700;">💡 Mẹo nhớ chiết tự / Câu chuyện giải thích chữ:</label>
        <input type="text" class="form-control" value="${escAttr(v.mnemonic || '')}" oninput="updateVocabField(${idx}, 'mnemonic', this.value)" />
      </div>

      <div class="ve-grid-3">
        <div>
          <label style="font-size:12px;font-weight:700;">Câu ví dụ (Chữ Hán):</label>
          <input type="text" class="form-control" value="${escAttr(v.exampleHanzi || '')}" oninput="updateVocabField(${idx}, 'exampleHanzi', this.value)" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">Câu ví dụ (Pinyin):</label>
          <input type="text" class="form-control" value="${escAttr(v.examplePinyin || '')}" oninput="updateVocabField(${idx}, 'examplePinyin', this.value)" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">Dịch nghĩa câu ví dụ:</label>
          <input type="text" class="form-control" value="${escAttr(v.exampleMeaning || '')}" oninput="updateVocabField(${idx}, 'exampleMeaning', this.value)" />
        </div>
      </div>
    </div>
  `).join('');
}

function updateVocabField(idx, field, val) {
  if (!adminState.editingLesson?.vocab?.[idx]) return;
  adminState.editingLesson.vocab[idx][field] = val;
}

function addVisualVocabCard() {
  if (!adminState.editingLesson.vocab) adminState.editingLesson.vocab = [];
  adminState.editingLesson.vocab.push({
    hanzi: "新词",
    pinyin: "xīncí",
    meaning: "Từ mới",
    partOfSpeech: "Danh từ",
    radical: "斤",
    mnemonic: "💡 Mẹo nhớ: Nhập câu chuyện giúp học viên nhớ nhanh chữ này...",
    exampleHanzi: "这是一个新词。",
    examplePinyin: "Zhè shì yí ge xīncí.",
    exampleMeaning: "Đây là một từ mới.",
    audio: "/media/hsk1/textbook/01-1.mp3"
  });
  renderAllVisualEditorSections();
}

function removeVisualVocab(idx) {
  adminState.editingLesson.vocab.splice(idx, 1);
  renderAllVisualEditorSections();
}

// 2. Biên tập Hội thoại & File nghe
function renderVisualDialoguesEditor() {
  const L = adminState.editingLesson;
  const container = document.getElementById('ve-dialogues-list');
  if (!container) return;

  container.innerHTML = (L.dialogues || []).map((d, dIdx) => `
    <div class="ve-item-card">
      <div class="ve-item-header">
        <strong>Đoạn hội thoại #${dIdx + 1}: ${escAttr(d.title)}</strong>
        <button type="button" class="btn btn-outline-ink btn-sm" style="color:var(--cinnabar);" onclick="removeVisualDialogue(${dIdx})">
          🗑️ Xóa đoạn này
        </button>
      </div>

      <div class="ve-grid-3" style="margin-bottom:12px;">
        <div>
          <label style="font-size:12px;font-weight:700;">Tiêu đề đoạn hội thoại:</label>
          <input type="text" class="form-control" value="${escAttr(d.title)}" oninput="adminState.editingLesson.dialogues[${dIdx}].title = this.value" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">File MP3 Bài học:</label>
          <input type="text" class="form-control" value="${escAttr(d.audioUrl || '')}" oninput="adminState.editingLesson.dialogues[${dIdx}].audioUrl = this.value" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">File MP3 Bài tập:</label>
          <input type="text" class="form-control" value="${escAttr(d.workbookAudioUrl || '')}" oninput="adminState.editingLesson.dialogues[${dIdx}].workbookAudioUrl = this.value" />
        </div>
      </div>

      <div style="background:var(--paper-inner);padding:12px;border-radius:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:12.5px;font-weight:700;">Các câu thoại trong đoạn:</span>
          <button type="button" class="btn btn-outline-ink btn-sm" onclick="addDialogueLine(${dIdx})">➕ Thêm câu thoại</button>
        </div>
        ${(d.lines || []).map((line, lIdx) => `
          <div style="display:grid;grid-template-columns:60px 1fr 1fr 1fr 40px;gap:8px;margin-bottom:8px;align-items:center;">
            <input type="text" class="form-control" value="${escAttr(line.speaker)}" placeholder="A/B"
                   oninput="adminState.editingLesson.dialogues[${dIdx}].lines[${lIdx}].speaker = this.value" />
            <input type="text" class="form-control" value="${escAttr(line.hanzi)}" placeholder="Chữ Hán"
                   oninput="adminState.editingLesson.dialogues[${dIdx}].lines[${lIdx}].hanzi = this.value" />
            <input type="text" class="form-control" value="${escAttr(line.pinyin)}" placeholder="Pinyin"
                   oninput="adminState.editingLesson.dialogues[${dIdx}].lines[${lIdx}].pinyin = this.value" />
            <input type="text" class="form-control" value="${escAttr(line.meaning)}" placeholder="Nghĩa tiếng Việt"
                   oninput="adminState.editingLesson.dialogues[${dIdx}].lines[${lIdx}].meaning = this.value" />
            <button type="button" class="btn btn-outline-ink btn-sm" style="color:var(--cinnabar);" onclick="removeDialogueLine(${dIdx}, ${lIdx})">✕</button>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');
}

function addVisualDialogueCard() {
  if (!adminState.editingLesson.dialogues) adminState.editingLesson.dialogues = [];
  adminState.editingLesson.dialogues.push({
    id: `d-${Date.now()}`,
    title: "Bài khóa mới",
    audioUrl: "/media/hsk1/textbook/01-1.mp3",
    workbookAudioUrl: "",
    lines: [
      { speaker: "A", hanzi: "你好！", pinyin: "Nǐ hǎo!", meaning: "Xin chào!" }
    ]
  });
  renderAllVisualEditorSections();
}

function removeVisualDialogue(dIdx) {
  adminState.editingLesson.dialogues.splice(dIdx, 1);
  renderAllVisualEditorSections();
}

function addDialogueLine(dIdx) {
  adminState.editingLesson.dialogues[dIdx].lines.push({
    speaker: "B",
    hanzi: "",
    pinyin: "",
    meaning: ""
  });
  renderVisualDialoguesEditor();
}

function removeDialogueLine(dIdx, lIdx) {
  adminState.editingLesson.dialogues[dIdx].lines.splice(lIdx, 1);
  renderVisualDialoguesEditor();
}

// 3. Biên tập Ngữ pháp
function renderVisualSlidesEditor() {
  const L = adminState.editingLesson;
  const container = document.getElementById('ve-slides-list');
  if (!container) return;

  container.innerHTML = (L.slides || []).map((s, idx) => `
    <div class="ve-item-card">
      <div class="ve-item-header">
        <strong>Thẻ Ngữ Pháp #${idx + 1}: ${escAttr(s.title)}</strong>
        <button type="button" class="btn btn-outline-ink btn-sm" style="color:var(--cinnabar);" onclick="removeVisualSlide(${idx})">
          🗑️ Xóa thẻ này
        </button>
      </div>
      <div class="ve-grid-2" style="margin-bottom:10px;">
        <div>
          <label style="font-size:12px;font-weight:700;">Tiêu đề điểm ngữ pháp:</label>
          <input type="text" class="form-control" value="${escAttr(s.title)}" oninput="adminState.editingLesson.slides[${idx}].title = this.value" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">Nhãn phân loại (Tag):</label>
          <input type="text" class="form-control" value="${escAttr(s.tag || 'Ngữ pháp trọng tâm')}" oninput="adminState.editingLesson.slides[${idx}].tag = this.value" />
        </div>
      </div>
      <div style="margin-bottom:10px;">
        <label style="font-size:12px;font-weight:700;">Nội dung giải thích & Ví dụ:</label>
        <textarea class="form-control" rows="3" oninput="adminState.editingLesson.slides[${idx}].content = this.value">${escAttr(s.content || '')}</textarea>
      </div>
      <div>
        <label style="font-size:12px;font-weight:700;">💡 Mẹo ghi nhớ nhanh cho học viên:</label>
        <input type="text" class="form-control" value="${escAttr(s.tip || '')}" oninput="adminState.editingLesson.slides[${idx}].tip = this.value" />
      </div>
    </div>
  `).join('');
}

function addVisualSlideCard() {
  if (!adminState.editingLesson.slides) adminState.editingLesson.slides = [];
  adminState.editingLesson.slides.push({
    title: "Điểm ngữ pháp mới",
    tag: "Ngữ pháp HSK",
    content: "Nhập công thức và ví dụ minh họa tại đây...",
    tip: "Mẹo nhớ nhanh..."
  });
  renderAllVisualEditorSections();
}

function removeVisualSlide(idx) {
  adminState.editingLesson.slides.splice(idx, 1);
  renderAllVisualEditorSections();
}

// 4. Biên tập Truyện Đọc Hiểu & Bài Tập Viết Câu
function renderVisualReadingAndSentenceEditor() {
  const L = adminState.editingLesson;
  const container = document.getElementById('ve-reading-story-form');
  if (!container) return;

  if (!L.readingStory) {
    L.readingStory = {
      title: `Truyện Đọc Hiểu: ${L.title}`,
      context: "",
      fullTranslation: "",
      question: "",
      options: ["", "", ""],
      correctIndex: 0
    };
  }
  if (!L.sentenceWriting) {
    L.sentenceWriting = {
      prompt: "",
      expectedHanzi: "",
      expectedPinyin: "",
      hint: ""
    };
  }

  const rs = L.readingStory;
  const sw = L.sentenceWriting;

  container.innerHTML = `
    <div class="ve-item-card" style="margin-bottom:14px;">
      <h4 style="margin-bottom:10px;color:var(--cinnabar);">📖 Bài Truyện Ngắn Luyện Đọc Hiểu (Reading)</h4>
      <div class="ve-grid-2" style="margin-bottom:10px;">
        <div>
          <label style="font-size:12px;font-weight:700;">Tiêu đề truyện đọc:</label>
          <input type="text" class="form-control" value="${escAttr(rs.title)}" oninput="adminState.editingLesson.readingStory.title = this.value" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">Bối cảnh giới thiệu:</label>
          <input type="text" class="form-control" value="${escAttr(rs.context)}" oninput="adminState.editingLesson.readingStory.context = this.value" />
        </div>
      </div>
      <div style="margin-bottom:10px;">
        <label style="font-size:12px;font-weight:700;">Bản dịch tiếng Việt toàn đoạn:</label>
        <input type="text" class="form-control" value="${escAttr(rs.fullTranslation)}" oninput="adminState.editingLesson.readingStory.fullTranslation = this.value" />
      </div>
      <div style="margin-bottom:10px;">
        <label style="font-size:12px;font-weight:700;">Câu hỏi kiểm tra Đọc hiểu:</label>
        <input type="text" class="form-control" value="${escAttr(rs.question)}" oninput="adminState.editingLesson.readingStory.question = this.value" />
      </div>
    </div>

    <div class="ve-item-card">
      <h4 style="margin-bottom:10px;color:var(--jade);">✍️ Bài Tập Viết Cụm Từ & Đặt Câu (Level Writing)</h4>
      <div style="margin-bottom:10px;">
        <label style="font-size:12px;font-weight:700;">Đề bài tình huống giao tiếp yêu cầu học viên viết câu:</label>
        <input type="text" class="form-control" value="${escAttr(sw.prompt)}" oninput="adminState.editingLesson.sentenceWriting.prompt = this.value" />
      </div>
      <div class="ve-grid-3">
        <div>
          <label style="font-size:12px;font-weight:700;">Câu Chữ Hán đáp án chuẩn:</label>
          <input type="text" class="form-control" value="${escAttr(sw.expectedHanzi)}" oninput="adminState.editingLesson.sentenceWriting.expectedHanzi = this.value" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">Phiên âm Pinyin chuẩn:</label>
          <input type="text" class="form-control" value="${escAttr(sw.expectedPinyin)}" oninput="adminState.editingLesson.sentenceWriting.expectedPinyin = this.value" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">Gợi ý cho học viên:</label>
          <input type="text" class="form-control" value="${escAttr(sw.hint)}" oninput="adminState.editingLesson.sentenceWriting.hint = this.value" />
        </div>
      </div>
    </div>
  `;
}

// 5. Biên tập Chữ Hán Tập Viết
function renderVisualWritingCharsEditor() {
  const L = adminState.editingLesson;
  const container = document.getElementById('ve-writing-list');
  if (!container) return;

  container.innerHTML = (L.writingChars || []).map((c, idx) => `
    <div class="ve-item-card">
      <div class="ve-item-header">
        <strong style="font-size:22px;color:var(--cinnabar);">${escAttr(c.char)}</strong>
        <button type="button" class="btn btn-outline-ink btn-sm" style="color:var(--cinnabar);" onclick="removeVisualWritingChar(${idx})">
          🗑️ Xóa
        </button>
      </div>
      <div class="ve-grid-2" style="margin-bottom:8px;">
        <div>
          <label style="font-size:12px;font-weight:700;">Chữ Hán (1 chữ):</label>
          <input type="text" maxlength="1" class="form-control" value="${escAttr(c.char)}" oninput="adminState.editingLesson.writingChars[${idx}].char = this.value" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">Số nét:</label>
          <input type="number" class="form-control" value="${c.strokes || 6}" oninput="adminState.editingLesson.writingChars[${idx}].strokes = Number(this.value)" />
        </div>
      </div>
      <div style="margin-bottom:8px;">
        <label style="font-size:12px;font-weight:700;">Pinyin:</label>
        <input type="text" class="form-control" value="${escAttr(c.pinyin)}" oninput="adminState.editingLesson.writingChars[${idx}].pinyin = this.value" />
      </div>
      <div>
        <label style="font-size:12px;font-weight:700;">Nghĩa & Quy tắc nét:</label>
        <input type="text" class="form-control" value="${escAttr(c.meaning)}" oninput="adminState.editingLesson.writingChars[${idx}].meaning = this.value" />
      </div>
    </div>
  `).join('');
}

function addVisualWritingChar() {
  if (!adminState.editingLesson.writingChars) adminState.editingLesson.writingChars = [];
  adminState.editingLesson.writingChars.push({
    char: "好",
    pinyin: "hǎo",
    meaning: "Tốt, khỏe (6 nét)",
    strokes: 6
  });
  renderAllVisualEditorSections();
}

function removeVisualWritingChar(idx) {
  adminState.editingLesson.writingChars.splice(idx, 1);
  renderAllVisualEditorSections();
}

// 6. Biên tập Câu hỏi Kiểm tra (Quiz)
function renderVisualQuizzesEditor() {
  const L = adminState.editingLesson;
  const container = document.getElementById('ve-quizzes-list');
  if (!container) return;

  container.innerHTML = (L.quizzes || []).map((q, idx) => `
    <div class="ve-item-card">
      <div class="ve-item-header">
        <strong>Câu hỏi Kiểm tra #${idx + 1} (${q.type === 'sentence_order' ? 'Ghép câu' : 'Trắc nghiệm'})</strong>
        <button type="button" class="btn btn-outline-ink btn-sm" style="color:var(--cinnabar);" onclick="removeVisualQuiz(${idx})">
          🗑️ Xóa câu hỏi
        </button>
      </div>

      <div style="margin-bottom:10px;">
        <label style="font-size:12px;font-weight:700;">Nội dung câu hỏi (Đề bài):</label>
        <input type="text" class="form-control" value="${escAttr(q.prompt)}" oninput="adminState.editingLesson.quizzes[${idx}].prompt = this.value" />
      </div>

      ${q.type === 'sentence_order' ? `
        <div class="ve-grid-2" style="margin-bottom:10px;">
          <div>
            <label style="font-size:12px;font-weight:700;">Các từ xáo trộn (Cách nhau bằng dấu phẩy):</label>
            <input type="text" class="form-control" value="${escAttr((q.words || []).join(', '))}"
                   oninput="adminState.editingLesson.quizzes[${idx}].words = this.value.split(',').map(s=>s.trim()).filter(Boolean)" />
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;">Thứ tự đúng (Cách nhau bằng dấu phẩy):</label>
            <input type="text" class="form-control" value="${escAttr((q.correctOrder || []).join(', '))}"
                   oninput="adminState.editingLesson.quizzes[${idx}].correctOrder = this.value.split(',').map(s=>s.trim()).filter(Boolean)" />
          </div>
        </div>
      ` : `
        <div class="ve-grid-2" style="margin-bottom:10px;">
          ${(q.options || ['', '', '', '']).map((opt, oIdx) => `
            <div>
              <label style="font-size:12px;font-weight:700;">Đáp án ${oIdx + 1} ${q.correctIndex === oIdx ? '✅ (Đáp án đúng)' : ''}:</label>
              <input type="text" class="form-control" value="${escAttr(opt)}"
                     oninput="adminState.editingLesson.quizzes[${idx}].options[${oIdx}] = this.value" />
            </div>
          `).join('')}
        </div>
        <div class="ve-grid-2" style="margin-bottom:10px;">
          <div>
            <label style="font-size:12px;font-weight:700;">Chọn đáp án đúng:</label>
            <select class="form-control" onchange="adminState.editingLesson.quizzes[${idx}].correctIndex = Number(this.value); renderVisualQuizzesEditor();">
              <option value="0" ${q.correctIndex === 0 ? 'selected' : ''}>Đáp án 1</option>
              <option value="1" ${q.correctIndex === 1 ? 'selected' : ''}>Đáp án 2</option>
              <option value="2" ${q.correctIndex === 2 ? 'selected' : ''}>Đáp án 3</option>
              <option value="3" ${q.correctIndex === 3 ? 'selected' : ''}>Đáp án 4</option>
            </select>
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;">File MP3 đính kèm (nếu là câu hỏi nghe):</label>
            <input type="text" class="form-control" value="${escAttr(q.audioUrl || '')}"
                   oninput="adminState.editingLesson.quizzes[${idx}].audioUrl = this.value" />
          </div>
        </div>
      `}

      <div>
        <label style="font-size:12px;font-weight:700;">Lời giải thích hiển thị sau khi học viên chọn đáp án:</label>
        <input type="text" class="form-control" value="${escAttr(q.explanation || '')}"
               oninput="adminState.editingLesson.quizzes[${idx}].explanation = this.value" />
      </div>
    </div>
  `).join('');
}

function addVisualQuizCard() {
  if (!adminState.editingLesson.quizzes) adminState.editingLesson.quizzes = [];
  adminState.editingLesson.quizzes.push({
    id: `q-${Date.now()}`,
    type: "multiple_choice",
    prompt: "Nhập câu hỏi trắc nghiệm mới tại đây:",
    options: ["Lựa chọn 1", "Lựa chọn 2", "Lựa chọn 3", "Lựa chọn 4"],
    correctIndex: 0,
    explanation: "Giải thích đáp án đúng..."
  });
  renderAllVisualEditorSections();
}

function removeVisualQuiz(idx) {
  adminState.editingLesson.quizzes.splice(idx, 1);
  renderAllVisualEditorSections();
}

async function saveEditedLesson() {
  const sel = document.getElementById('editor-lesson-select');
  const logBox = document.getElementById('editor-save-log');
  if (!sel || !sel.value || !adminState.editingLesson) return;

  const [courseId, lessonId] = sel.value.split('::');
  logBox.classList.remove('hidden');

  const L = adminState.editingLesson;
  const updatedLesson = {
    ...L,
    title: document.getElementById('edit-lesson-title').value.trim(),
    pinyin: document.getElementById('edit-lesson-pinyin').value.trim(),
    vietnamese: document.getElementById('edit-lesson-vn').value.trim(),
    xpReward: Number(document.getElementById('edit-lesson-xp').value || 120),
    teacherVideoUrl: document.getElementById('edit-lesson-video').value.trim(),
    funHook: document.getElementById('edit-lesson-hook').value.trim(),
    teacherNotes: document.getElementById('edit-lesson-notes').value.trim()
  };

  const res = await fetch('/api/admin/update-lesson', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminState.adminToken
    },
    body: JSON.stringify({ courseId, lessonId, updatedLesson })
  });
  const data = await res.json();
  if (data.success) {
    logBox.innerHTML = `✅ <strong>Đã lưu toàn bộ chỉnh sửa và xuất bản bài "${escAttr(data.lesson.title)}" lên phòng học!</strong>`;
    await loadAdminOverview();
  } else {
    logBox.innerHTML = `❌ Lỗi: ${escAttr(data.error)}`;
  }
}

async function syncToWordPress() {
  const wpUrl = document.getElementById('admin-wp-url').value.trim();
  const r2BucketName = document.getElementById('r2-bucket-name').value.trim();
  const r2PublicCdnUrl = document.getElementById('r2-cdn-url').value.trim();
  const statusBox = document.getElementById('wp-sync-status');

  statusBox.classList.remove('hidden');
  statusBox.textContent = `Đang đồng bộ sang ${wpUrl}...`;

  const res = await fetch('/api/admin/sync-wordpress', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminState.adminToken
    },
    body: JSON.stringify({ wpUrl, r2BucketName, r2PublicCdnUrl })
  });
  const data = await res.json();
  if (data.success) {
    statusBox.textContent = `✅ Đã đồng bộ thành công với ${data.targetWordPress} (${data.syncedAt})`;
  }
}

async function testCloudflareR2LiveUpload() {
  const statusBox = document.getElementById('wp-sync-status');
  statusBox.classList.remove('hidden');
  statusBox.textContent = `🚀 Đang ký gói tin AWS Signature V4 và đẩy dữ liệu khóa học lên Cloudflare R2 Bucket (hsk-learning-storage)...`;

  try {
    const res = await fetch('/api/admin/r2/test-push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Token': adminState.adminToken
      }
    });
    const data = await res.json();
    if (data.success) {
      statusBox.textContent =
        `✅ ĐẨY DỮ LIỆU LÊN CLOUDFLARE R2 THÀNH CÔNG (HTTP ${data.r2Result.statusCode})!\n` +
        `• Object Key: ${data.r2Result.objectKey}\n` +
        `• Đường dẫn CDN: ${data.r2Result.publicUrl}\n` +
        `• Đường dẫn CDN dự phòng: ${data.r2Result.fallbackCdnUrl}`;
    } else {
      statusBox.textContent = `❌ Lỗi R2: ${data.error || JSON.stringify(data.r2Result)}`;
    }
  } catch (e) {
    statusBox.textContent = `❌ Lỗi kết nối R2: ${e.message}`;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  if (adminState.adminToken) {
    loadAdminOverview();
  }
});
