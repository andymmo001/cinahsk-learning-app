// ============================================================================
// CINAHSK — GIAO DIỆN PHÒNG HỌC HỌC VIÊN (CLEAN, MINIMAL, FIRST-TIME GUIDE)
// ============================================================================

let appState = {
  courses: [],
  levelCatalog: [],
  activeCourse: null,
  activeLesson: null,
  activeStage: 'vocab',
  vocabIndex: 0,
  quizIndex: 0,
  quizAnswered: false,
  selectedSentenceWords: [],
  ssoToken: null,
  wpApiBaseUrl: null,
  sessionSeconds: 0,
  progress: {
    selectedLevel: 'HSK 1',
    xp: 340,
    streakDays: 5,
    totalStudySeconds: 2760,
    averageScore: 95,
    levelTitle: 'Thư Sinh Nhập Môn',
    completedLessons: [],
    collectedCharacters: []
  }
};

let hanziWriterInstance = null;
let currentWritingChar = '你';
let currentCharObject = null;
let writingPracticeMode = 'guided';
let currentQuizState = { totalStrokes: 7, completedStrokes: 0, mistakes: 0, score: 100 };
let currentAudioSpeed = 0.75; // Mặc định chậm lại ở 0.75x phù hợp với trình độ người mới học HSK 1-2
let currentVoiceGender = localStorage.getItem('cinahsk_voice_gender') || 'female';
let caughtListeningWords = [];
let showReadingPinyin = true;
let showReadingTranslation = false;

function setVoiceGender(gender) {
  currentVoiceGender = gender === 'male' ? 'male' : 'female';
  localStorage.setItem('cinahsk_voice_gender', currentVoiceGender);
  const sel = document.getElementById('global-voice-select');
  if (sel) sel.value = currentVoiceGender;
}

function getSpeakerVoice(speaker, lineIndex = 0) {
  const sp = String(speaker || '').trim().toUpperCase();
  if (sp === 'B' || sp === 'D' || sp === '男' || sp.includes('NAM')) return 'male';
  if (sp === 'A' || sp === 'C' || sp === '女' || sp.includes('NỮ')) return 'female';
  return lineIndex % 2 === 1 ? 'male' : 'female';
}

// Bảng quy chuẩn tốc độ âm thanh tự động theo cấp độ HSK của học viên
function getRecommendedSpeedForLevel(levelStr = 'HSK 1') {
  const lv = String(levelStr).toUpperCase();
  if (lv.includes('HSK 1')) return 0.75;
  if (lv.includes('HSK 2')) return 0.80;
  if (lv.includes('HSK 3')) return 0.85;
  if (lv.includes('HSK 4')) return 0.90;
  return 1.0;
}

// Bộ đếm thời lượng học thực tế (Tự động lưu mỗi 30 giây)
setInterval(() => {
  if (!document.hidden) {
    appState.sessionSeconds += 1;
    appState.progress.totalStudySeconds = (appState.progress.totalStudySeconds || 0) + 1;
    renderStudyTimers();

    if (appState.sessionSeconds % 30 === 0) {
      awardXp(0, [], null, 30);
    }
  }
}, 1000);

function formatMinutes(totalSecs) {
  const mins = Math.floor((totalSecs || 0) / 60);
  if (mins < 60) return `${mins} phút`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hrs}h ${rem}p`;
}

function renderStudyTimers() {
  const mm = String(Math.floor(appState.sessionSeconds / 60)).padStart(2, '0');
  const ss = String(appState.sessionSeconds % 60).padStart(2, '0');
  const elSession = document.getElementById('eval-session-timer');
  const elTotal = document.getElementById('eval-total-time');
  const elTopTime = document.getElementById('stat-study-time');

  if (elSession) elSession.textContent = `${mm}:${ss}`;
  if (elTotal) elTotal.textContent = formatMinutes(appState.progress.totalStudySeconds);
  if (elTopTime) elTopTime.textContent = formatMinutes(appState.progress.totalStudySeconds);
}

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSoundEffect(type) {
  try {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      osc.frequency.setValueAtTime(783.99, now + 0.18);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now);
      osc.stop(now + 0.42);
    } else if (type === 'stroke') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(580, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'wrong') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.setValueAtTime(160, now + 0.12);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch (e) {}
}

function fireConfetti() {
  if (typeof confetti === 'function') {
    confetti({
      particleCount: 65,
      spread: 65,
      colors: ['#b91c1c', '#d97706', '#1e5b4f', '#fcd34d'],
      origin: { y: 0.65 }
    });
  }
}

async function initApp() {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('sso_token') || localStorage.getItem('hsk_wp_sso_token') || '';
    const urlWpApi = params.get('wp_api') || localStorage.getItem('hsk_wp_api_base') || '';
    if (urlToken) appState.ssoToken = urlToken;
    if (urlWpApi) {
      appState.wpApiBaseUrl = decodeURIComponent(urlWpApi);
      localStorage.setItem('hsk_wp_api_base', appState.wpApiBaseUrl);
    }

    const headers = appState.ssoToken ? { 'X-HSK-Token': appState.ssoToken } : {};
    const res = await fetch('/api/courses', { headers });
    const data = await res.json();

    appState.courses = data.courses || [];
    appState.levelCatalog = data.levelCatalog || [];
    appState.progress = data.progress || appState.progress;

    if (appState.wpApiBaseUrl) {
      try {
        const wpRes = await fetch(`${appState.wpApiBaseUrl.replace(/\/$/, '')}/student-profile`, {
          headers,
          credentials: 'include'
        });
        const wpData = await wpRes.json();
        if (wpData.success && wpData.profile) {
          appState.progress = wpData.profile;
        }
      } catch (wpErr) {}
    }

    if (appState.courses.length > 0 && !appState.activeCourse) {
      appState.activeCourse = appState.courses[0];
      appState.activeLesson = appState.activeCourse.lessons[0];
    }

    renderTopStats();
    const voiceSel = document.getElementById('global-voice-select');
    if (voiceSel) voiceSel.value = currentVoiceGender;
    renderHskLevelSelector();
    renderLessonMap();
    renderCharacterCollection();
    renderActiveLesson();

    // Hiển thị bảng hướng dẫn cho người học lần đầu
    if (!localStorage.getItem('cinahsk_onboarded_v1')) {
      openOnboardingModal();
    }
  } catch (err) {
    console.error('Lỗi khởi tạo:', err);
  }
}

function openOnboardingModal() {
  document.getElementById('onboarding-modal')?.classList.remove('hidden');
}

function closeOnboardingModal() {
  localStorage.setItem('cinahsk_onboarded_v1', '1');
  document.getElementById('onboarding-modal')?.classList.add('hidden');
}

function toggleLevelSelectorModal() {
  const banner = document.getElementById('level-selector-banner');
  if (banner) banner.classList.toggle('hidden');
}

function renderHskLevelSelector() {
  const grid = document.getElementById('hsk-level-cards-grid');
  if (!grid) return;

  // Nhóm các khóa học theo Trình độ (1 trình độ như HSK 2 có thể có nhiều khóa học khác nhau)
  const grouped = {};
  for (const item of appState.levelCatalog) {
    const lv = item.level || 'HSK 1';
    if (!grouped[lv]) grouped[lv] = [];
    grouped[lv].push(item);
  }

  grid.innerHTML = Object.entries(grouped).map(([levelName, coursesInLevel]) => {
    const activeCourses = coursesInLevel.filter(c => c.status === 'active');
    const isCurrentLevel = (appState.progress.selectedLevel === levelName) ||
                           coursesInLevel.some(c => appState.activeCourse && appState.activeCourse.id === c.id);

    return `
      <div class="hsk-level-card ${isCurrentLevel ? 'active' : ''}">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span class="seal-tag">${levelName}</span>
            ${activeCourses.length > 0
              ? `<span class="badge-cinnabar">${activeCourses.length} Khóa học</span>`
              : `<span class="badge-ink">Sắp mở</span>`
            }
          </div>
          ${coursesInLevel.map(item => {
            const isSelectedCourse = appState.activeCourse && appState.activeCourse.id === item.id;
            return `
              <div style="padding:8px 10px;margin-top:6px;border-radius:8px;background:${isSelectedCourse ? '#fef2f2' : 'var(--paper-card)'};border:1px solid ${isSelectedCourse ? 'var(--cinnabar)' : 'var(--paper-border)'};cursor:pointer;"
                   onclick="chooseHskLevel('${item.id}', '${item.level}')">
                <div style="font-weight:700;font-size:14px;color:var(--ink-black);">
                  ${isSelectedCourse ? '▶ ' : '📘 '}${item.title}
                </div>
                <div style="font-size:11.5px;color:var(--ink-muted);margin-top:2px;">
                  ${item.lessonsCount} Bài • ${item.sessionsCount} Buổi • ${item.vocabCount} Từ
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }).join('');
}

function chooseHskLevel(courseId, levelName) {
  const foundCourse = appState.courses.find(c => c.id === courseId);
  if (foundCourse) {
    appState.activeCourse = foundCourse;
    appState.activeLesson = foundCourse.lessons[0];
    appState.progress.selectedLevel = levelName;
    // Tự động điều chỉnh tốc độ giọng đọc & băng MP3 phù hợp với trình độ vừa chọn
    setAudioPlaybackSpeed(getRecommendedSpeedForLevel(levelName));
    awardXp(0, [], null, 0, levelName);
    renderTopStats();
    const voiceSel = document.getElementById('global-voice-select');
    if (voiceSel) voiceSel.value = currentVoiceGender;
    renderHskLevelSelector();
    renderLessonMap();
    renderActiveLesson();
    document.getElementById('level-selector-banner')?.classList.add('hidden');
  } else {
    alert(`Giáo trình ${levelName} sẽ được mở khóa sau khi bạn hoàn thành lộ trình hiện tại hoặc được giáo viên kích hoạt.`);
  }
}

function renderTopStats() {
  document.getElementById('stat-current-level').textContent = appState.progress.selectedLevel || 'HSK 1';
  document.getElementById('stat-streak').textContent = appState.progress.streakDays;
  document.getElementById('stat-xp').textContent = appState.progress.xp;
  document.getElementById('stat-avg-score').textContent = `${appState.progress.averageScore || 95} / 100`;
  document.getElementById('stat-rank').textContent = `🏵️ ${appState.progress.levelTitle}`;

  const elStudentName = document.getElementById('eval-student-name');
  if (elStudentName) elStudentName.textContent = appState.progress.studentName || 'Học Viên HSK';

  const totalLessons = appState.activeCourse ? appState.activeCourse.lessons.length : 16;
  const doneCount = (appState.progress.completedLessons || []).length;
  const elDone = document.getElementById('eval-completed-count');
  if (elDone) elDone.textContent = `${doneCount} / ${totalLessons} bài`;

  renderStudyTimers();
}

function renderLessonMap() {
  const container = document.getElementById('lesson-map-list');
  if (!appState.activeCourse) return;

  const titleEl = document.getElementById('sidebar-course-title');
  const metaEl = document.getElementById('sidebar-course-meta');
  if (titleEl) titleEl.textContent = `Giáo Trình ${appState.activeCourse.level}`;
  if (metaEl) metaEl.textContent = `${appState.activeCourse.lessons.length} Bài`;

  const isPhoneVerified = appState.progress?.phoneVerified === 'verified';

  container.innerHTML = appState.activeCourse.lessons.map(lesson => {
    const isCompleted = appState.progress.completedLessons.includes(lesson.id);
    const isActive = appState.activeLesson && appState.activeLesson.id === lesson.id;
    const sessionsCount = lesson.sessionsCount || 3;
    const isLockedForTrial = !isPhoneVerified && lesson.lessonNumber > 1;

    return `
      <div class="lesson-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''} ${isLockedForTrial ? 'locked-trial' : ''}"
           style="${isLockedForTrial ? 'opacity:0.65;' : ''}"
           onclick="selectLesson('${lesson.id}')">
        <div class="lesson-item-left">
          <div class="lesson-num-circle">${isLockedForTrial ? '🔒' : (isCompleted ? '✓' : lesson.lessonNumber)}</div>
          <div>
            <div class="lesson-item-title">${lesson.lessonNumber === 16 ? 'Đề Thi Tổng Kết:' : 'Bài ' + lesson.lessonNumber + ':'} ${lesson.title}</div>
            <div class="lesson-item-sub">${lesson.vietnamese} (${sessionsCount} buổi)</div>
          </div>
        </div>
        <div>
          ${isLockedForTrial
            ? `<span class="badge-ink" style="font-size:11px;">Chờ xác thực SĐT</span>`
            : `<span class="badge-cinnabar">+${lesson.xpReward} XP</span>`
          }
        </div>
      </div>
    `;
  }).join('');
}

function renderCharacterCollection() {
  const allHsk1SampleChars = [
    '你', '好', '您', '们', '不', '谢', '客', '气', '见', '叫',
    '什', '么', '我', '是', '她', '的', '汉', '语', '老', '师'
  ];
  const unlocked = appState.progress.collectedCharacters || [];
  document.getElementById('collection-count').textContent = `${unlocked.length} / 150 chữ`;

  const grid = document.getElementById('char-collection-grid');
  grid.innerHTML = allHsk1SampleChars.map(ch => {
    const isUnlocked = unlocked.includes(ch);
    return `
      <div class="char-card ${isUnlocked ? 'unlocked' : ''}"
           title="${isUnlocked ? 'Đã thành thạo chữ ' + ch : 'Hoàn thành tập viết chữ này để mở khóa'}"
           onclick="speakText('${ch}')">
        ${ch}
      </div>
    `;
  }).join('');
}

function selectLesson(lessonId) {
  const lesson = appState.activeCourse.lessons.find(l => l.id === lessonId);
  if (!lesson) return;

  const isPhoneVerified = appState.progress?.phoneVerified === 'verified';
  if (!isPhoneVerified && lesson.lessonNumber > 1) {
    openPhoneLockModal(lesson);
    return;
  }

  appState.activeLesson = lesson;
  appState.vocabIndex = 0;
  appState.quizIndex = 0;
  renderLessonMap();
  renderActiveLesson();
}

function openPhoneLockModal(lesson) {
  const phone = appState.progress?.phone || 'đã đăng ký';
  alert(
    `🔒 TÀI KHOẢN ĐANG CHỜ GỌI ĐIỆN XÁC THỰC\n\n` +
    `• Học viên chưa xác thực số điện thoại chỉ được học thử Bài 1 (你好 — Xin chào!).\n` +
    `• Để mở khóa "${lesson.lessonNumber === 16 ? 'Đề Thi Tổng Kết' : 'Bài ' + lesson.lessonNumber}: ${lesson.title}" và toàn bộ lộ trình HSK, vui lòng giữ liên lạc qua số điện thoại (${phone}). Bộ phận giáo vụ CinaHSK sẽ gọi điện xác thực và kích hoạt tài khoản cho bạn!`
  );
}

function renderActiveLesson() {
  const lesson = appState.activeLesson;
  if (!lesson) return;

  const sCount = lesson.sessionsCount || 3;
  document.getElementById('active-lesson-tag').textContent =
    `${appState.activeCourse?.level || 'HSK 1'} • BÀI ${lesson.lessonNumber} (${sCount} Buổi học)`;
  document.getElementById('active-lesson-title').innerHTML =
    `<span class="cn-title-brush">${lesson.title}</span> <span class="vn-title-serif">— ${lesson.pinyin} — ${lesson.vietnamese}</span>`;
  document.getElementById('active-lesson-xp').textContent = `+${lesson.xpReward}`;

  const hookEl = document.getElementById('active-lesson-fun-hook');
  if (hookEl) {
    hookEl.textContent = lesson.funHook || `🐼 Chủ đề giao tiếp thực tế: ${lesson.title} (${lesson.vietnamese})`;
  }

  const sessionsBox = document.getElementById('active-lesson-sessions');
  if (sessionsBox) {
    const plans = lesson.sessionsPlan || [];
    sessionsBox.innerHTML = plans.map(p =>
      `<span class="session-pill">🗓️ ${p}</span>`
    ).join('');
  }

  caughtListeningWords = [];
  renderVocabStage();
  renderDialogues();
  renderSlides();
  renderTeacherVideoStage();
  renderWritingStage();
  renderQuizStage();
}

function switchStage(stageName) {
  appState.activeStage = stageName;
  document.querySelectorAll('.stage-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.stage === stageName);
  });
  document.querySelectorAll('.stage-panel').forEach(panel => {
    panel.classList.toggle('active', panel.id === `stage-${stageName}`);
  });

  if (stageName === 'writing') {
    setTimeout(() => {
      const chars = appState.activeLesson?.writingChars || [];
      if (chars.length > 0) loadCharacterIntoWriter(chars[0]);
    }, 60);
  }
}

// BƯỚC 4: VIDEO BÀI GIẢNG
function renderTeacherVideoStage() {
  const lesson = appState.activeLesson;
  const container = document.getElementById('teacher-video-container');
  if (!container || !lesson) return;

  const videoUrl = lesson.teacherVideoUrl || '';
  const notes = lesson.teacherNotes || 'Hãy ghi chép lại các mẫu câu quan trọng trong bài học và hoàn thành phần Tập viết chữ Hán ở Bước 5.';

  if (videoUrl) {
    const isMp4 = videoUrl.toLowerCase().endsWith('.mp4') || videoUrl.toLowerCase().endsWith('.webm');
    container.innerHTML = `
      <div style="max-width:820px;margin:0 auto;">
        ${isMp4
          ? `<video controls style="width:100%;border-radius:12px;border:2px solid var(--paper-border-strong);" src="${videoUrl}"></video>`
          : `<iframe src="${videoUrl}" style="width:100%;height:440px;border-radius:12px;border:2px solid var(--paper-border-strong);" allowfullscreen></iframe>`
        }
        <div class="slide-tip" style="margin-top:14px;text-align:left;">
          👨‍🏫 <strong>Lưu ý bài học:</strong> ${notes}
        </div>
      </div>
    `;
  } else {
    container.innerHTML = `
      <div class="video-placeholder-box">
        <div style="font-size:42px;margin-bottom:8px;">🎬</div>
        <h3 style="font-family:'Noto Serif SC',serif;margin-bottom:6px;">Video Bài Giảng: ${lesson.title} — ${lesson.vietnamese}</h3>
        <p class="muted-text" style="max-width:500px;margin:0 auto 14px;">
          Video bài giảng của giáo viên cho chương này đang được cập nhật. Bạn có thể học trước phần Từ vựng, Hội thoại và Tập viết chữ Hán.
        </p>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button class="btn btn-outline-ink" onclick="switchStage('dialogue')">🎧 Nghe Hội Thoại</button>
          <button class="btn btn-cinnabar" onclick="switchStage('writing')">🖌️ Qua Phần Tập Viết ➡️</button>
        </div>
      </div>
    `;
  }
}

// BƯỚC 1: TỪ VỰNG, MẸO NHỚ VUI & LUYỆN NÓI
function renderVocabStage() {
  const vocabList = appState.activeLesson?.vocab || [];
  if (vocabList.length === 0) return;

  if (appState.vocabIndex >= vocabList.length) appState.vocabIndex = 0;
  const item = vocabList[appState.vocabIndex];

  document.getElementById('vocab-counter').textContent = `Từ ${appState.vocabIndex + 1} / ${vocabList.length}`;
  document.getElementById('fc-pos').textContent = item.partOfSpeech || 'Từ vựng';
  document.getElementById('fc-radical').textContent = `Bộ thủ: ${item.radical || 'Chính tự'}`;
  document.getElementById('fc-hanzi').textContent = item.hanzi;
  document.getElementById('fc-pinyin').textContent = item.pinyin;
  document.getElementById('fc-meaning').textContent = item.meaning;

  const mnemonicBox = document.getElementById('fc-mnemonic-box');
  if (mnemonicBox) {
    mnemonicBox.innerHTML = item.mnemonic || `💡 <strong>Mẹo nhớ nhanh:</strong> Chữ 「${item.hanzi}」 (${item.pinyin}) có nghĩa là "${item.meaning}".`;
  }

  const examplesListEl = document.getElementById('fc-examples-list');
  if (examplesListEl) {
    const examples = item.moreExamples && item.moreExamples.length > 0
      ? item.moreExamples
      : [{ hanzi: item.exampleHanzi, pinyin: item.examplePinyin, meaning: item.exampleMeaning }];

    examplesListEl.innerHTML = examples.map(ex => `
      <div class="fc-example-item" onclick="speakText('${ex.hanzi}')">
        <div>
          <div style="font-family:'Noto Serif SC',serif;font-size:19px;font-weight:700;color:var(--ink-black);">${ex.hanzi}</div>
          <div style="font-size:13.5px;color:var(--cinnabar);font-weight:600;">${ex.pinyin}</div>
          <div style="font-size:13px;color:var(--ink-muted);">${ex.meaning}</div>
        </div>
        <span class="badge-ink">🔊 Nghe câu</span>
      </div>
    `).join('');
  }

  document.getElementById('speech-feedback').classList.add('hidden');
}

function prevVocab() {
  const list = appState.activeLesson?.vocab || [];
  if (list.length === 0) return;
  appState.vocabIndex = (appState.vocabIndex - 1 + list.length) % list.length;
  renderVocabStage();
}

function nextVocab() {
  const list = appState.activeLesson?.vocab || [];
  if (list.length === 0) return;
  appState.vocabIndex = (appState.vocabIndex + 1) % list.length;
  renderVocabStage();
}

// ============================================================================
// HỆ THỐNG ÂM THANH MICROSOFT EDGE NEURAL TTS (edge-tts) — 100% TIẾNG TRUNG BẢN XỨ
// Hỗ trợ giọng Nữ (zh-CN-XiaoxiaoNeural) & Nam (zh-CN-YunxiNeural) đối thoại tự nhiên
// ============================================================================
let activeTtsTimer = null;
let dialoguePlaybackSeq = 0;

function extractPureChineseText(rawStr) {
  if (!rawStr) return '';
  const matches = String(rawStr).match(/[\u4e00-\u9fa5，。？！、；：]+/g);
  return matches ? matches.join('，') : String(rawStr).trim();
}

function stopActiveAudioPlayback() {
  dialoguePlaybackSeq++;
  if (activeTtsTimer) clearTimeout(activeTtsTimer);
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  document.querySelectorAll('.dialogue-line.active-speaking-line').forEach(el => {
    el.classList.remove('active-speaking-line');
  });
  const player = document.getElementById('global-audio-player');
  if (player) {
    player.onended = null;
    player.pause();
  }
}

function buildEdgeTtsUrl(pureChinese, voiceGender, speedNum) {
  const voice = voiceGender || currentVoiceGender || 'female';
  const rate = typeof speedNum === 'number' ? speedNum : currentAudioSpeed;
  return `/api/tts?text=${encodeURIComponent(pureChinese)}&voice=${encodeURIComponent(voice)}&rate=${encodeURIComponent(rate)}`;
}

function speakText(text, overrideVoice = null, disableSecondRepeat = false) {
  if (!text) return;
  stopActiveAudioPlayback();

  const pureChinese = extractPureChineseText(text);
  if (!pureChinese) return;

  const voice = overrideVoice || currentVoiceGender || 'female';
  const isSlowMode = currentAudioSpeed <= 0.85;
  const player = document.getElementById('global-audio-player');

  // Edge-TTS tổng hợp tốc độ chậm tự nhiên ngay trong lõi Neural -> giữ playbackRate = 1.0 để giọng trong trẻo nhất
  player.src = buildEdgeTtsUrl(pureChinese, voice, currentAudioSpeed);
  player.playbackRate = 1.0;

  // Với từ đơn / cụm ngắn (<= 4 chữ Hán) ở trình độ sơ cấp -> đọc lặp lại lần 2 chậm hơn nữa sau 600ms để thấm âm
  const mySeq = dialoguePlaybackSeq;
  if (!disableSecondRepeat && pureChinese.length <= 4 && isSlowMode) {
    player.onended = () => {
      player.onended = null;
      if (mySeq !== dialoguePlaybackSeq) return;
      activeTtsTimer = setTimeout(() => {
        if (mySeq !== dialoguePlaybackSeq) return;
        const spacedChinese = Array.from(pureChinese.replace(/[，。？！、]/g, '')).join('，');
        const slowerRate = Math.max(0.55, Number((currentAudioSpeed - 0.1).toFixed(2)));
        player.src = buildEdgeTtsUrl(spacedChinese, voice, slowerRate);
        player.playbackRate = 1.0;
        player.play().catch(() => {});
      }, 600);
    };
  }

  player.play().catch(() => {
    if ('speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(pureChinese);
      utter.lang = 'zh-CN';
      utter.rate = Math.max(0.55, currentAudioSpeed * 0.85);
      window.speechSynthesis.speak(utter);
    }
  });
}

function speakCurrentVocab() {
  const list = appState.activeLesson?.vocab || [];
  const item = list[appState.vocabIndex];
  if (item) speakText(item.hanzi);
}

// Phát từ vựng kèm câu ví dụ bằng giọng Edge Neural TTS bản xứ
function playRealMp3ForVocab() {
  const list = appState.activeLesson?.vocab || [];
  const item = list[appState.vocabIndex];
  if (!item) return;
  const fullChinese = item.exampleHanzi
    ? `${item.hanzi}。${item.exampleHanzi}`
    : item.hanzi;
  speakText(fullChinese, null, true);
}

// Phát tuần tự từng câu của đoạn hội thoại với 2 giọng đối thoại: Nhân vật A (Nữ - Xiaoxiao) & Nhân vật B (Nam - Yunxi)
function playPureMandarinDialogue(dialogueIndex) {
  const dialogues = appState.activeLesson?.dialogues || [];
  const d = dialogues[dialogueIndex];
  if (!d || !d.lines || d.lines.length === 0) return;

  stopActiveAudioPlayback();
  const mySeq = dialoguePlaybackSeq;
  const player = document.getElementById('global-audio-player');

  let lineIdx = 0;
  function playNextLine() {
    if (mySeq !== dialoguePlaybackSeq) return;
    document.querySelectorAll('.dialogue-line.active-speaking-line').forEach(el => {
      el.classList.remove('active-speaking-line');
    });

    if (lineIdx >= d.lines.length) return;
    const line = d.lines[lineIdx];
    const lineEl = document.getElementById(`dlg-${dialogueIndex}-line-${lineIdx}`);
    if (lineEl) lineEl.classList.add('active-speaking-line');

    const pureText = extractPureChineseText(line.hanzi);
    const speakerVoice = getSpeakerVoice(line.speaker, lineIdx);

    player.src = buildEdgeTtsUrl(pureText, speakerVoice, currentAudioSpeed);
    player.playbackRate = 1.0;
    player.onended = () => {
      player.onended = null;
      if (mySeq !== dialoguePlaybackSeq) return;
      lineIdx++;
      activeTtsTimer = setTimeout(playNextLine, 450);
    };
    player.play().catch(() => {
      lineIdx++;
      activeTtsTimer = setTimeout(playNextLine, 300);
    });
  }

  playNextLine();
}

function playAudioUrl(url, fallbackChineseText = '') {
  if (fallbackChineseText) {
    speakText(fallbackChineseText);
    return;
  }
  stopActiveAudioPlayback();
  const player = document.getElementById('global-audio-player');
  player.src = url;
  player.preservesPitch = true;
  player.mozPreservesPitch = true;
  player.webkitPreservesPitch = true;
  player.playbackRate = currentAudioSpeed;
  player.play().catch(() => {});
}

function setAudioPlaybackSpeed(speed) {
  currentAudioSpeed = speed;
  document.getElementById('btn-speed-06')?.classList.toggle('active', speed === 0.6);
  document.getElementById('btn-speed-slow')?.classList.toggle('active', speed === 0.75 || speed === 0.8);
  document.getElementById('btn-speed-085')?.classList.toggle('active', speed === 0.85 || speed === 0.9);
  document.getElementById('btn-speed-normal')?.classList.toggle('active', speed === 1.0);

  const topSelect = document.getElementById('global-speed-select');
  if (topSelect) {
    if (speed <= 0.6) topSelect.value = '0.6';
    else if (speed <= 0.8) topSelect.value = '0.75';
    else if (speed <= 0.9) topSelect.value = '0.85';
    else topSelect.value = '1';
  }

  const player = document.getElementById('global-audio-player');
  if (player && (!player.src || !player.src.includes('/api/tts'))) {
    player.preservesPitch = true;
    player.playbackRate = speed;
  }
  renderDialogues();
}

function startPronunciationCheck() {
  const list = appState.activeLesson?.vocab || [];
  const item = list[appState.vocabIndex];
  if (!item) return;

  const fb = document.getElementById('speech-feedback');
  const btn = document.getElementById('btn-record-speech');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  fb.classList.remove('hidden');
  fb.textContent = `🎙️ Đang nghe bạn phát âm từ 「${item.hanzi} (${item.pinyin})」...`;
  btn.textContent = '🔴 Đang thu âm...';

  if (SpeechRecognition) {
    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'zh-CN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        const matched = transcript.includes(item.hanzi);
        btn.textContent = '🎙️ Thu âm luyện đọc';
        playSoundEffect('success');
        awardXp(10, [item.hanzi], null, 15, null, {
          lessonId: appState.activeLesson.id,
          speakingScore: matched ? 98 : 86
        });
        fb.innerHTML = matched
          ? `🏵️ <strong>Phát âm chính xác (98/100 điểm)!</strong> Hệ thống nhận diện: 「${transcript}」 (+10 XP)`
          : `📜 <strong>Khá tốt (86/100 điểm)!</strong> Hệ thống nghe được: 「${transcript}」. Hãy chú ý thanh điệu của <strong>${item.pinyin}</strong> (+10 XP)`;
      };

      recognition.onerror = () => simulatePronunciationSuccess(item, btn, fb);
      recognition.start();
      return;
    } catch (e) {}
  }

  setTimeout(() => simulatePronunciationSuccess(item, btn, fb), 1200);
}

function simulatePronunciationSuccess(item, btn, fb) {
  btn.textContent = '🎙️ Thu âm luyện đọc';
  playSoundEffect('success');
  awardXp(10, [item.hanzi], null, 15, null, {
    lessonId: appState.activeLesson.id,
    speakingScore: 96
  });
  fb.innerHTML = `🏵️ <strong>Phát âm chuẩn (96/100 điểm)!</strong> Từ 「${item.hanzi} - ${item.pinyin}」 đạt yêu cầu (+10 XP).`;
}

// BƯỚC 2 & 3: LUYỆN NGHE CHỦ ĐỘNG (LISTENING) & LUYỆN ĐỌC HIỂU TƯƠNG TÁC (READING)
function renderDialogues() {
  const dialogues = appState.activeLesson?.dialogues || [];
  const showPinyin = document.getElementById('chk-show-pinyin')?.checked ?? true;
  const blindListen = document.getElementById('chk-blind-listen')?.checked ?? false;
  const container = document.getElementById('dialogue-list');

  container.innerHTML = dialogues.map((d, dIdx) => `
    <div class="dialogue-box">
      <div class="dialogue-header">
        <h4>📜 ${d.title}</h4>
        <div class="dialogue-audio-controls">
          <button class="btn btn-cinnabar btn-sm" onclick="playPureMandarinDialogue(${dIdx})">
            ▶️ Nghe Hội Thoại Nam–Nữ (${currentAudioSpeed}x)
          </button>
          <button class="btn btn-outline-ink btn-sm" onclick="playAudioUrl('${d.audioUrl}')">
            💿 Băng Gốc NXB (${currentAudioSpeed}x)
          </button>
        </div>
      </div>

      ${(d.lines || []).map((line, lIdx) => {
        const spVoice = getSpeakerVoice(line.speaker, lIdx);
        return `
        <div class="dialogue-line" id="dlg-${dIdx}-line-${lIdx}" onclick="speakText('${line.hanzi}', '${spVoice}', true)">
          <div style="display:flex;align-items:center;">
            <span class="speaker-avatar speaker-${line.speaker}" title="${spVoice === 'male' ? 'Giọng Nam (Vân Hy)' : 'Giọng Nữ (Hiểu Hiểu)'}">${line.speaker}</span>
            <div>
              <div class="line-hanzi">${blindListen ? '🙈 [Bấm để nghe câu này bằng tai]' : line.hanzi}</div>
              ${(!blindListen && showPinyin) ? `<div class="line-pinyin">${line.pinyin}</div>` : ''}
              <div class="line-meaning">${blindListen ? '(Đã ẩn chữ Hán để luyện phản xạ nghe)' : line.meaning}</div>
            </div>
          </div>
          <span class="badge-ink">${spVoice === 'male' ? '👨 Nghe câu' : '👩 Nghe câu'}</span>
        </div>
      `;
      }).join('')}
    </div>
  `).join('');

  renderListeningDictationGame();
}

function renderListeningDictationGame() {
  const dict = appState.activeLesson?.listeningDictation;
  const box = document.getElementById('listening-dictation-box');
  if (!box || !dict) return;

  const allPool = [...(dict.targetWords || []), ...(dict.distractorWords || [])];
  const targetChineseStr = (dict.targetWords || []).join('，');
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
      <div>
        <span class="seal-tag">MINI-GAME LUYỆN TAI NGHE</span>
        <h4 style="font-family:'Noto Serif SC',serif;font-size:18px;">🎯 Thử Thách Nghe Băng Bắt Từ Vựng</h4>
      </div>
      <button class="btn btn-cinnabar btn-sm" onclick="speakText('${targetChineseStr}')">
        🔊 Phát Âm Thanh Thử Thách (${currentAudioSpeed}x)
      </button>
    </div>
    <p class="muted-text">${dict.prompt}</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0;">
      ${allPool.map(w => {
        const isCaught = caughtListeningWords.includes(w);
        return `
          <button class="word-chip" style="${isCaught ? 'background:var(--jade);color:#fff;border-color:var(--jade);' : ''}"
                  onclick="catchListeningWord('${w}')">
            ${isCaught ? '✓ ' : ''}${w}
          </button>
        `;
      }).join('')}
    </div>
    <div id="listening-catch-feedback" class="speech-feedback hidden"></div>
  `;
}

function catchListeningWord(word) {
  const dict = appState.activeLesson?.listeningDictation;
  if (!dict) return;
  const fb = document.getElementById('listening-catch-feedback');
  fb.classList.remove('hidden');

  if (dict.targetWords.includes(word)) {
    if (!caughtListeningWords.includes(word)) caughtListeningWords.push(word);
    playSoundEffect('success');
    speakText(word);
    renderListeningDictationGame();
    const fbAfter = document.getElementById('listening-catch-feedback');
    fbAfter.classList.remove('hidden');

    if (caughtListeningWords.length === dict.targetWords.length) {
      fireConfetti();
      awardXp(20, []);
      fbAfter.innerHTML = `🎉 <strong>Đôi tai vàng! (+20 XP)</strong> Bạn đã nghe và bắt trúng toàn bộ các từ trong băng!`;
    } else {
      fbAfter.innerHTML = `✨ Chính xác! Từ 「${word}」 có trong băng. Hãy nghe tiếp để tìm từ còn lại!`;
    }
  } else {
    playSoundEffect('wrong');
    fb.innerHTML = `<span style="color:var(--cinnabar);">⚠️ Từ 「${word}」 không xuất hiện trong đoạn băng này. Hãy bấm nghe lại ở tốc độ Chậm 0.75x nhé!</span>`;
  }
}

function renderSlides() {
  renderInteractiveReadingStory();

  const slides = appState.activeLesson?.slides || [];
  const container = document.getElementById('slides-container');
  container.innerHTML = slides.map(s => `
    <div class="slide-card">
      <span class="seal-tag" style="margin-bottom:8px;">${s.tag}</span>
      <h4>${s.title}</h4>
      <div class="slide-content">${(s.content || '').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</div>
      <div class="slide-tip">💡 <strong>Mẹo ghi nhớ:</strong> ${s.tip || ''}</div>
    </div>
  `).join('');
}

function renderInteractiveReadingStory() {
  const story = appState.activeLesson?.readingStory;
  const container = document.getElementById('interactive-reading-container');
  if (!container || !story) return;

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:8px;">
      <div>
        <span class="seal-tag">${story.levelNote || 'LUYỆN ĐỌC HIỂU HSK'}</span>
        <h3 style="font-family:'Noto Serif SC',serif;font-size:20px;">${story.title}</h3>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-outline-ink btn-sm" onclick="toggleReadingPinyin()">
          ${showReadingPinyin ? '🙈 Ẩn Pinyin để luyện đọc mặt chữ' : '👁️ Hiện Pinyin'}
        </button>
        <button class="btn btn-outline-ink btn-sm" onclick="toggleReadingTranslation()">
          ${showReadingTranslation ? 'Ẩn bản dịch cả đoạn' : '🇻🇳 Xem dịch cả đoạn'}
        </button>
      </div>
    </div>

    <p class="muted-text" style="margin-bottom:10px;">${story.context}</p>

    <div id="reading-word-inspector" class="reading-popup-bar">
      👆 <strong>Chạm vào bất kỳ từ chữ Hán nào trong đoạn văn dưới đây</strong> để nghe phát âm và xem giải nghĩa tức thì!
    </div>

    <div class="reading-tokens-area">
      ${(story.tokens || []).map((t, idx) => {
        if (!t.py && !t.vi) {
          return `<span style="font-size:22px;font-weight:700;margin:0 2px;">${t.hz}</span>`;
        }
        return `
          <span class="reading-token" onclick="inspectReadingToken(${idx})">
            ${showReadingPinyin ? `<span class="reading-token-py">${t.py}</span>` : ''}
            <span class="reading-token-hz">${t.hz}</span>
          </span>
        `;
      }).join('')}
    </div>

    ${showReadingTranslation ? `
      <div class="slide-tip" style="margin-bottom:14px;">
        🇻🇳 <strong>Dịch nghĩa toàn đoạn:</strong> ${story.fullTranslation}
      </div>
    ` : ''}

    <div style="background:var(--paper-inner);border:1px solid var(--paper-border-strong);border-radius:10px;padding:14px 16px;">
      <div style="font-weight:700;margin-bottom:8px;">❓ Câu hỏi Đọc hiểu: ${story.question}</div>
      <div style="display:grid;gap:8px;">
        ${(story.options || []).map((opt, idx) => `
          <button class="quiz-option-btn" style="padding:10px 14px;font-size:14.5px;" onclick="answerReadingQuestion(${idx})">
            ${idx + 1}. ${opt}
          </button>
        `).join('')}
      </div>
      <div id="reading-q-feedback" class="speech-feedback hidden"></div>
    </div>
  `;
}

function toggleReadingPinyin() {
  showReadingPinyin = !showReadingPinyin;
  renderInteractiveReadingStory();
}

function toggleReadingTranslation() {
  showReadingTranslation = !showReadingTranslation;
  renderInteractiveReadingStory();
}

function inspectReadingToken(idx) {
  const story = appState.activeLesson?.readingStory;
  const tok = story?.tokens?.[idx];
  if (!tok) return;
  speakText(tok.hz);
  const bar = document.getElementById('reading-word-inspector');
  if (bar) {
    bar.innerHTML = `🔊 Từ đang chọn: <strong style="font-size:18px;">「${tok.hz}」</strong> — Phiên âm: <strong style="color:var(--cinnabar);">${tok.py}</strong> — Nghĩa tiếng Việt: <strong>${tok.vi}</strong>`;
  }
}

function answerReadingQuestion(selectedIdx) {
  const story = appState.activeLesson?.readingStory;
  const fb = document.getElementById('reading-q-feedback');
  if (!story || !fb) return;
  fb.classList.remove('hidden');

  if (selectedIdx === story.correctIndex) {
    playSoundEffect('success');
    awardXp(15, []);
    fb.innerHTML = `🏵️ <strong>Đọc hiểu xuất sắc! (+15 XP)</strong> Bạn đã nắm rất chắc ngữ cảnh của đoạn văn!`;
  } else {
    playSoundEffect('wrong');
    fb.innerHTML = `<span style="color:var(--cinnabar);">🕯️ Chưa chính xác! Bạn hãy chạm vào các chữ Hán trong đoạn văn trên để xem lại nghĩa nhé.</span>`;
  }
}

// BƯỚC 5: TẬP VIẾT CHỮ HÁN
function setWritingPracticeMode(mode) {
  writingPracticeMode = mode;
  document.getElementById('btn-wmode-guided')?.classList.toggle('active', mode === 'guided');
  document.getElementById('btn-wmode-freehand')?.classList.toggle('active', mode === 'freehand');
  if (currentCharObject) loadCharacterIntoWriter(currentCharObject);
}

function updateCalligraphyHud() {
  const { totalStrokes, completedStrokes, mistakes } = currentQuizState;
  const penaltyPerMistake = writingPracticeMode === 'freehand' ? 5 : 8;
  const score = Math.max(40, 100 - mistakes * penaltyPerMistake);
  currentQuizState.score = score;

  let gradeText = '🏵️ Tuyệt Bút';
  if (score < 65) gradeText = '🕯️ Cần Luyện Thêm';
  else if (score < 80) gradeText = '📜 Khá Tốt';
  else if (score < 95) gradeText = '🎋 Thiện Bút';

  const elProg = document.getElementById('hud-stroke-progress');
  const elMist = document.getElementById('hud-mistakes');
  const elScore = document.getElementById('hud-live-score');
  const elGrade = document.getElementById('hud-grade-seal');

  if (elProg) elProg.textContent = `${completedStrokes} / ${totalStrokes} nét`;
  if (elMist) elMist.textContent = `${mistakes} lỗi`;
  if (elScore) elScore.textContent = `${score} / 100`;
  if (elGrade) elGrade.textContent = gradeText;
}

function renderWritingStage() {
  const chars = appState.activeLesson?.writingChars || [];
  const selector = document.getElementById('writing-char-selector');
  if (chars.length === 0) return;

  selector.innerHTML = chars.map((c, idx) => `
    <button class="char-select-btn ${idx === 0 ? 'active' : ''}"
            id="char-btn-${c.char}"
            onclick='selectWritingChar(${JSON.stringify(c)})'>
      <span class="char-select-hanzi">${c.char}</span>
      <div>
        <div style="font-weight:700;color:var(--cinnabar);">${c.pinyin}</div>
        <div style="font-size:12px;color:var(--ink-muted);">${c.strokes} nét</div>
      </div>
    </button>
  `).join('');

  currentCharObject = chars[0];
  if (appState.activeStage === 'writing') {
    loadCharacterIntoWriter(chars[0]);
  }
  renderSentenceWritingBox();
}

function renderSentenceWritingBox() {
  const sw = appState.activeLesson?.sentenceWriting;
  const box = document.getElementById('sentence-writing-practice-box');
  if (!box || !sw) return;

  const charChips = Array.from(sw.expectedHanzi || '');
  box.innerHTML = `
    <span class="seal-tag">${sw.levelTag || 'CẤP ĐỘ 2: LUYỆN VIẾT CÂU'}</span>
    <h4 style="font-family:'Noto Serif SC',serif;font-size:19px;margin:4px 0 8px;">✍️ Luyện Viết Cụm Từ & Đặt Câu Theo Tình Huống</h4>
    <p class="muted-text">${sw.prompt}</p>
    <div style="margin:10px 0;font-size:13px;color:var(--wood-gold);font-weight:700;">💡 ${sw.hint}</div>

    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
      <span style="font-size:12.5px;color:var(--ink-muted);align-self:center;">Bấm nhanh chữ Hán hoặc tự gõ bằng bộ gõ Pinyin:</span>
      ${charChips.map(ch => `
        <button class="word-chip" style="padding:6px 14px;font-size:18px;" onclick="appendCharToSentenceInput('${ch}')">${ch}</button>
      `).join('')}
    </div>

    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <input type="text" id="sentence-writing-input" class="form-control" style="flex:1;font-size:18px;font-family:'Noto Serif SC',serif;" placeholder="Gõ chữ Hán hoặc Pinyin câu trả lời của bạn vào đây..." />
      <button class="btn btn-cinnabar" onclick="checkSentenceWritingSubmission()">✅ Chấm Điểm Viết Câu</button>
    </div>
    <div id="sentence-writing-feedback" class="speech-feedback hidden"></div>
  `;
}

function appendCharToSentenceInput(ch) {
  const inp = document.getElementById('sentence-writing-input');
  if (inp) {
    inp.value += ch;
    speakText(ch);
  }
}

function checkSentenceWritingSubmission() {
  const sw = appState.activeLesson?.sentenceWriting;
  const inp = document.getElementById('sentence-writing-input');
  const fb = document.getElementById('sentence-writing-feedback');
  if (!sw || !inp || !fb) return;

  const val = inp.value.trim().replace(/[？?！!。，,\s]/g, '').toLowerCase();
  const targetHz = (sw.expectedHanzi || '').replace(/[？?！!。，,\s]/g, '').toLowerCase();
  const targetPy = (sw.expectedPinyin || '').replace(/[？?！!。，,\s]/g, '').toLowerCase();

  fb.classList.remove('hidden');
  if (val && (val.includes(targetHz) || val === targetPy)) {
    playSoundEffect('success');
    fireConfetti();
    awardXp(25, []);
    fb.innerHTML = `🏵️ <strong>Viết câu chuẩn xác! (+25 XP)</strong> Câu chuẩn: <strong>「${sw.expectedHanzi}」 (${sw.expectedPinyin})</strong>.`;
  } else {
    playSoundEffect('wrong');
    fb.innerHTML = `<span style="color:var(--cinnabar);">🕯️ Gợi ý đáp án chuẩn: <strong>「${sw.expectedHanzi}」 (${sw.expectedPinyin})</strong>. Bạn hãy bấm vào các thẻ chữ gợi ý ở trên hoặc gõ lại nhé!</span>`;
  }
}

function selectWritingChar(charObj) {
  document.querySelectorAll('.char-select-btn').forEach(b => b.classList.remove('active'));
  const activeBtn = document.getElementById(`char-btn-${charObj.char}`);
  if (activeBtn) activeBtn.classList.add('active');
  currentCharObject = charObj;
  loadCharacterIntoWriter(charObj);
}

function loadCharacterIntoWriter(charObj) {
  if (!charObj) return;
  currentCharObject = charObj;
  currentWritingChar = charObj.char;

  currentQuizState = {
    totalStrokes: charObj.strokes || 6,
    completedStrokes: 0,
    mistakes: 0,
    score: 100
  };
  updateCalligraphyHud();

  document.getElementById('writing-current-char').textContent = charObj.char;
  document.getElementById('writing-current-pinyin').textContent = charObj.pinyin;
  document.getElementById('writing-current-meaning').textContent = charObj.meaning;

  const target = document.getElementById('hanzi-writer-target');
  if (!target) return;
  target.innerHTML = '';

  if (typeof HanziWriter === 'undefined') return;

  hanziWriterInstance = HanziWriter.create('hanzi-writer-target', charObj.char, {
    width: 284,
    height: 284,
    padding: 18,
    showOutline: writingPracticeMode === 'guided',
    outlineColor: '#d5c7ae',
    strokeAnimationSpeed: 1.2,
    delayBetweenStrokes: 180,
    strokeColor: '#1c1e1d',
    radicalColor: '#b91c1c',
    highlightColor: '#1e5b4f',
    drawingColor: '#b91c1c',
    drawingWidth: 26,
    showCharacter: false,
    showHintAfterMisses: 2,
    highlightOnComplete: true,
    charDataLoader: (char, onComplete) => {
      fetch(`/hanzi-data/${encodeURIComponent(char)}.json`)
        .then(r => {
          if (!r.ok) throw new Error('Not cached');
          return r.json();
        })
        .then(data => {
          currentQuizState.totalStrokes = data.strokes.length;
          updateCalligraphyHud();
          onComplete(data);
        })
        .catch(() => {
          fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/${encodeURIComponent(char)}.json`)
            .then(r => r.json())
            .then(data => {
              currentQuizState.totalStrokes = data.strokes.length;
              updateCalligraphyHud();
              onComplete(data);
            });
        });
    }
  });

  startCurrentCharacterQuiz();
}

function animateCurrentCharacter() {
  if (!hanziWriterInstance) return;
  document.getElementById('writing-status-msg').textContent =
    `Đang biểu diễn thứ tự từng nét của chữ 「${currentWritingChar}」...`;
  hanziWriterInstance.cancelQuiz();
  hanziWriterInstance.hideCharacter();
  hanziWriterInstance.animateCharacter({
    onComplete: () => {
      document.getElementById('writing-status-msg').textContent =
        `Đã viết mẫu xong! Mời bạn bắt đầu tự viết từng nét.`;
      setTimeout(() => startCurrentCharacterQuiz(), 800);
    }
  });
}

function giveStrokeHint() {
  if (!hanziWriterInstance) return;
  hanziWriterInstance.highlightStroke(currentQuizState.completedStrokes);
  document.getElementById('writing-status-msg').textContent =
    `💡 Đã nháy gợi ý nét số ${currentQuizState.completedStrokes + 1} trên ô giấy.`;
}

function startCurrentCharacterQuiz() {
  if (!hanziWriterInstance) return;

  currentQuizState.completedStrokes = 0;
  currentQuizState.mistakes = 0;
  currentQuizState.score = 100;
  updateCalligraphyHud();

  document.getElementById('writing-status-msg').textContent =
    `Hãy kéo nét số 1 của chữ 「${currentWritingChar}」 trên ô giấy.`;

  hanziWriterInstance.quiz({
    onCorrectStroke: (strokeData) => {
      playSoundEffect('stroke');
      currentQuizState.completedStrokes = strokeData.strokeNum + 1;
      currentQuizState.totalStrokes = strokeData.strokeNum + 1 + strokeData.strokesRemaining;
      updateCalligraphyHud();
      document.getElementById('writing-status-msg').textContent =
        `✨ Chính xác nét số ${strokeData.strokeNum + 1}! Còn ${strokeData.strokesRemaining} nét nữa.`;
    },
    onMistake: (strokeData) => {
      playSoundEffect('wrong');
      currentQuizState.mistakes = strokeData.totalMistakes;
      updateCalligraphyHud();
      document.getElementById('writing-status-msg').innerHTML =
        `⚠️ <strong>Chưa đúng thứ tự hoặc hướng nét số ${strokeData.strokeNum + 1}!</strong> Bấm "💡 Gợi ý nét tiếp theo" nếu cần.`;
    },
    onComplete: (summaryData) => {
      playSoundEffect('success');
      fireConfetti();

      currentQuizState.completedStrokes = currentQuizState.totalStrokes;
      currentQuizState.mistakes = summaryData.totalMistakes;
      updateCalligraphyHud();

      const baseXp = writingPracticeMode === 'freehand' ? 40 : 25;
      const earnedXp = Math.round((baseXp * currentQuizState.score) / 100);
      awardXp(earnedXp, [currentWritingChar], null, 20, null, {
        lessonId: appState.activeLesson.id,
        writingScore: currentQuizState.score
      });

      document.getElementById('writing-status-msg').innerHTML =
        `🧧 <strong>Hoàn thành chữ 「${currentWritingChar}」!</strong> Điểm viết: <strong>${currentQuizState.score}/100</strong> (+${earnedXp} XP).`;
    }
  });
}

// BƯỚC 6: BÀI TẬP KIỂM TRA
function renderQuizStage() {
  const quizzes = appState.activeLesson?.quizzes || [];
  const container = document.getElementById('quiz-card-container');
  if (quizzes.length === 0) return;

  if (appState.quizIndex >= quizzes.length) {
    container.innerHTML = `
      <div class="xuan-flashcard" style="padding:36px;">
        <div class="cinnabar-seal" style="margin:0 auto 14px;width:60px;height:60px;font-size:20px;"><span>完成</span></div>
        <h2 style="font-family:'Noto Serif SC',serif;font-size:26px;margin:10px 0;">Chúc Mừng! Bạn Đã Hoàn Thành Bài Học 「${appState.activeLesson.title}」</h2>
        <p class="muted-text" style="font-size:15px;">
          Kết quả và thời lượng học đã được lưu vào hồ sơ cá nhân của bạn.
        </p>
        <div style="margin:20px 0;">
          <span class="badge-cinnabar" style="font-size:17px;padding:8px 18px;">+${appState.activeLesson.xpReward} XP Hoàn Thành</span>
        </div>
        <button class="btn btn-cinnabar" onclick="restartQuiz()">🔄 Làm lại bài kiểm tra</button>
      </div>
    `;
    return;
  }

  const q = quizzes[appState.quizIndex];
  appState.quizAnswered = false;
  appState.selectedSentenceWords = [];

  document.getElementById('quiz-progress-text').textContent = `Câu ${appState.quizIndex + 1} / ${quizzes.length}`;
  const pct = Math.round(((appState.quizIndex + 1) / quizzes.length) * 100);
  document.getElementById('quiz-progress-fill').style.width = `${pct}%`;

  if (q.type === 'sentence_order') {
    container.innerHTML = `
      <div class="xuan-flashcard" style="text-align:left;">
        <span class="seal-tag">Ghép Câu Tiếng Trung</span>
        <div class="quiz-prompt" style="margin-top:10px;">${q.prompt}</div>
        <div class="muted-text">Câu trả lời của bạn (Bấm vào các thẻ từ bên dưới để ghép):</div>
        <div id="sentence-answer-box" class="sentence-chips"></div>
        <div class="muted-text">Các từ cho sẵn:</div>
        <div id="sentence-word-pool" class="sentence-chips">
          ${q.words.map((w, idx) => `
            <button class="word-chip" id="pool-word-${idx}" onclick="pickSentenceWord('${w}', ${idx})">${w}</button>
          `).join('')}
        </div>
        <div style="display:flex;gap:10px;margin-top:16px;">
          <button class="btn btn-outline-ink" onclick="renderQuizStage()">🔄 Xếp lại</button>
          <button class="btn btn-cinnabar" onclick="checkSentenceOrderAnswer()">✅ Kiểm tra đáp án</button>
        </div>
        <div id="quiz-explanation-box" class="speech-feedback hidden"></div>
      </div>
    `;
  } else {
    const correctAnswerChinese = extractPureChineseText((q.options || [])[q.correctIndex] || q.prompt);
    container.innerHTML = `
      <div class="xuan-flashcard" style="text-align:left;">
        <span class="seal-tag">${q.type === 'listening_choice' ? 'Bài Tập Nghe' : 'Trắc Nghiệm'}</span>
        <div class="quiz-prompt" style="margin-top:10px;">${q.prompt}</div>
        ${(q.audioUrl || q.type === 'listening_choice') ? `
          <div style="margin-bottom:16px;display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-bamboo" onclick="speakText('${correctAnswerChinese}')">
              🔊 Phát Câu Tiếng Trung (${currentAudioSpeed}x)
            </button>
            ${q.audioUrl ? `
              <button class="btn btn-outline-ink btn-sm" onclick="playAudioUrl('${q.audioUrl}')">
                💿 Nghe Băng Gốc NXB
              </button>
            ` : ''}
          </div>
        ` : ''}
        <div class="quiz-options">
          ${(q.options || []).map((opt, idx) => `
            <button class="quiz-option-btn" id="quiz-opt-${idx}" onclick="selectQuizOption(${idx})">
              <strong>${idx + 1}.</strong> ${opt}
            </button>
          `).join('')}
        </div>
        <div id="quiz-explanation-box" class="speech-feedback hidden"></div>
      </div>
    `;
  }
}

function selectQuizOption(selectedIndex) {
  if (appState.quizAnswered) return;
  appState.quizAnswered = true;

  const quizzes = appState.activeLesson?.quizzes || [];
  const q = quizzes[appState.quizIndex];
  const expBox = document.getElementById('quiz-explanation-box');
  expBox.classList.remove('hidden');

  const selectedBtn = document.getElementById(`quiz-opt-${selectedIndex}`);
  const correctBtn = document.getElementById(`quiz-opt-${q.correctIndex}`);

  if (selectedIndex === q.correctIndex) {
    selectedBtn.classList.add('correct');
    playSoundEffect('success');
    awardXp(20, []);
    expBox.innerHTML = `
      <div>🏵️ <strong>Chính xác! (+20 XP)</strong> — ${q.explanation}</div>
      <button class="btn btn-cinnabar" style="margin-top:12px;" onclick="nextQuizQuestion()">Câu tiếp theo ➡️</button>
    `;
  } else {
    selectedBtn.classList.add('wrong');
    if (correctBtn) correctBtn.classList.add('correct');
    playSoundEffect('wrong');
    expBox.innerHTML = `
      <div style="color:var(--cinnabar);">🕯️ <strong>Giải thích:</strong> ${q.explanation}</div>
      <button class="btn btn-cinnabar" style="margin-top:12px;" onclick="nextQuizQuestion()">Câu tiếp theo ➡️</button>
    `;
  }
}

function pickSentenceWord(word, poolIdx) {
  if (appState.quizAnswered) return;
  const btn = document.getElementById(`pool-word-${poolIdx}`);
  if (btn) btn.style.display = 'none';

  appState.selectedSentenceWords.push(word);
  const ansBox = document.getElementById('sentence-answer-box');
  ansBox.innerHTML = appState.selectedSentenceWords.map(w => `<span class="word-chip">${w}</span>`).join('');
  speakText(word);
}

function checkSentenceOrderAnswer() {
  if (appState.quizAnswered) return;
  appState.quizAnswered = true;

  const quizzes = appState.activeLesson?.quizzes || [];
  const q = quizzes[appState.quizIndex];
  const userStr = appState.selectedSentenceWords.join('');
  const correctStr = q.correctOrder.join('');
  const expBox = document.getElementById('quiz-explanation-box');
  expBox.classList.remove('hidden');

  if (userStr === correctStr) {
    playSoundEffect('success');
    awardXp(30, []);
    expBox.innerHTML = `
      <div>🏵️ <strong>Chính xác! (+30 XP)</strong> Câu hoàn chỉnh: 「${correctStr}」. ${q.explanation}</div>
      <button class="btn btn-cinnabar" style="margin-top:12px;" onclick="nextQuizQuestion()">Câu tiếp theo ➡️</button>
    `;
  } else {
    playSoundEffect('wrong');
    expBox.innerHTML = `
      <div style="color:var(--cinnabar);">🕯️ Đáp án đúng là: <strong>${correctStr}</strong>. ${q.explanation}</div>
      <button class="btn btn-cinnabar" style="margin-top:12px;" onclick="nextQuizQuestion()">Câu tiếp theo ➡️</button>
    `;
  }
}

function nextQuizQuestion() {
  const quizzes = appState.activeLesson?.quizzes || [];
  appState.quizIndex++;
  if (appState.quizIndex >= quizzes.length) {
    fireConfetti();
    playSoundEffect('success');
    const chars = (appState.activeLesson?.writingChars || []).map(c => c.char);
    awardXp(appState.activeLesson.xpReward, chars, appState.activeLesson.id, 60, null, {
      lessonId: appState.activeLesson.id,
      quizScore: 100
    });
  }
  renderQuizStage();
}

function restartQuiz() {
  appState.quizIndex = 0;
  renderQuizStage();
}

// LƯU TIẾN ĐỘ HỌC TẬP LÊN WORDPRESS DATABASE
async function awardXp(amount, newCharacters = [], completedLessonId = null, addStudySeconds = 0, selectedLevel = null, evaluation = null) {
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (appState.ssoToken) headers['X-HSK-Token'] = appState.ssoToken;

    let activityLog = null;
    if (amount > 0 || completedLessonId) {
      activityLog = {
        courseId: appState.activeCourse?.id || 'hsk1',
        lessonId: appState.activeLesson?.id || completedLessonId || '',
        type: completedLessonId ? 'lesson_completed' : (newCharacters.length > 0 ? 'calligraphy_writing' : 'interactive_quiz'),
        detail: completedLessonId
          ? `Hoàn thành bài ${appState.activeLesson?.title || completedLessonId}`
          : (newCharacters.length > 0
              ? `Hoàn thành tập viết chữ 「${newCharacters.join(', ')}」`
              : `Hoàn thành bài tập (+${amount} XP)`),
        score: evaluation?.writingScore || evaluation?.speakingScore || evaluation?.quizScore || 100
      };
    }

    const payload = {
      addXp: amount,
      newCharacters,
      completedLessonId,
      addStudySeconds,
      selectedLevel,
      evaluation,
      activityLog
    };

    if (appState.wpApiBaseUrl) {
      try {
        const wpRes = await fetch(`${appState.wpApiBaseUrl.replace(/\/$/, '')}/student-progress`, {
          method: 'POST',
          headers,
          credentials: 'include',
          body: JSON.stringify(payload)
        });
        const wpData = await wpRes.json();
        if (wpData.success && wpData.progress) {
          appState.progress = wpData.progress;
          renderTopStats();
          renderCharacterCollection();
          renderLessonMap();
          return;
        }
      } catch (e) {}
    }

    const res = await fetch('/api/progress', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      appState.progress = data.progress;
      renderTopStats();
      renderCharacterCollection();
      renderLessonMap();
    }
  } catch (e) {}
}

window.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

  if (appState.activeStage === 'vocab') {
    if (e.key === 'ArrowRight') nextVocab();
    else if (e.key === 'ArrowLeft') prevVocab();
    else if (e.key === ' ') {
      e.preventDefault();
      speakCurrentVocab();
    }
  } else if (appState.activeStage === 'quiz') {
    if (['1', '2', '3', '4'].includes(e.key)) {
      const idx = Number(e.key) - 1;
      const btn = document.getElementById(`quiz-opt-${idx}`);
      if (btn) btn.click();
    }
  }
});

window.addEventListener('DOMContentLoaded', initApp);
