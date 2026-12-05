const http = require('http');
const https = require('https');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const url = require('url');
const { execFileSync, execFile } = require('child_process');

const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT_DIR, 'data');
const BOOKS_DIR = process.env.BOOKS_DIR ? path.resolve(process.env.BOOKS_DIR) : path.join(ROOT_DIR, 'books');
const HSK1_RAW_DIR = path.join(ROOT_DIR, 'HSK1');

// Bảo mật Super Admin (1 User Toàn Quyền duy nhất tại /quantrivien)
const SUPER_ADMIN_USER = process.env.ADMIN_USERNAME || 'cinahsk_master';
const SUPER_ADMIN_PASS = process.env.ADMIN_PASSWORD_HASH || 'CinaHSK@2026#Secure';
const ADMIN_SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || 'hsk_super_admin_jwt_secret_2026';
const WP_SHARED_SECRET = process.env.WP_WEBHOOK_SECRET || 'hsk_super_secret_bridge_key_2026';

const loginAttempts = new Map();
const edgeTtsPending = new Map();

// Chuyển đổi thông số giọng & tốc độ sang cấu hình Microsoft Edge Neural TTS (edge-tts)
const EDGE_VOICE_MAP = {
  female: 'zh-CN-XiaoxiaoNeural',
  xiaoxiao: 'zh-CN-XiaoxiaoNeural',
  male: 'zh-CN-YunxiNeural',
  yunxi: 'zh-CN-YunxiNeural',
  xiaoyi: 'zh-CN-XiaoyiNeural',
  yunjian: 'zh-CN-YunjianNeural'
};

function resolveEdgeVoice(voiceParam) {
  const key = String(voiceParam || 'female').toLowerCase().trim();
  if (EDGE_VOICE_MAP[key]) return EDGE_VOICE_MAP[key];
  if (/^zh-(CN|TW|HK)-[A-Za-z]+Neural$/.test(String(voiceParam || ''))) return String(voiceParam);
  return 'zh-CN-XiaoxiaoNeural';
}

function resolveEdgeRate(rateParam, slowFlag) {
  let num = parseFloat(rateParam);
  if (isNaN(num)) {
    num = slowFlag ? 0.75 : 0.9;
  }
  // Quy đổi sang phần trăm tốc độ gốc của Edge-TTS (-45% đến +20%)
  const pct = Math.max(-45, Math.min(20, Math.round((num - 1) * 100)));
  return pct >= 0 ? `+${pct}%` : `${pct}%`;
}

function generateEdgeTtsFile(text, voiceName, rateStr, outputPath) {
  if (edgeTtsPending.has(outputPath)) {
    return edgeTtsPending.get(outputPath);
  }
  const tmpPath = `${outputPath}.${process.pid}.${Date.now()}.tmp.mp3`;
  const promise = new Promise((resolve, reject) => {
    execFile(
      'python3',
      [
        '-m', 'edge_tts',
        '--voice', voiceName,
        `--rate=${rateStr}`,
        '--text', text,
        '--write-media', tmpPath
      ],
      { timeout: 20000 },
      (err) => {
        if (err) {
          try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch (e) {}
          return reject(err);
        }
        try {
          if (fs.existsSync(tmpPath) && fs.statSync(tmpPath).size > 200) {
            fs.renameSync(tmpPath, outputPath);
            return resolve(outputPath);
          }
          try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch (e) {}
          return reject(new Error('Edge-TTS returned empty audio'));
        } catch (fsErr) {
          return reject(fsErr);
        }
      }
    );
  }).finally(() => {
    edgeTtsPending.delete(outputPath);
  });

  edgeTtsPending.set(outputPath, promise);
  return promise;
}

fs.mkdirSync(path.join(DATA_DIR, 'courses'), { recursive: true });
fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });
fs.mkdirSync(path.join(DATA_DIR, 'users'), { recursive: true });
fs.mkdirSync(BOOKS_DIR, { recursive: true });

const COURSES_FILE = path.join(DATA_DIR, 'courses', 'hsk1.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'sync_settings.json');
const LEVELS_FILE = path.join(DATA_DIR, 'level_groups.json');

// Khởi tạo Danh mục Nhóm Trình Độ (Level Groups) mặc định nếu chưa có
if (!fs.existsSync(LEVELS_FILE)) {
  const defaultLevels = [
    { id: 'hsk1', name: 'HSK 1', badge: 'Thư Sinh Nhập Môn', recommendedSpeed: 0.75, description: 'Sơ cấp 1 — 150 từ vựng giao tiếp nền tảng & luyện phát âm.' },
    { id: 'hsk2', name: 'HSK 2', badge: 'Cống Sinh Khoa Bảng', recommendedSpeed: 0.80, description: 'Sơ cấp 2 — 300 từ vựng sinh hoạt hàng ngày & bộ đề luyện thi.' },
    { id: 'hsk3', name: 'HSK 3', badge: 'Hàn Lâm Học Sĩ', recommendedSpeed: 0.85, description: 'Trung cấp 1 — 600 từ vựng đàm thoại & đọc hiểu đoạn văn.' },
    { id: 'hsk4', name: 'HSK 4', badge: 'Tiến Sĩ Khoa Bảng', recommendedSpeed: 0.90, description: 'Trung cấp 2 — 1,200 từ vựng thảo luận chuyên đề & viết đoạn.' },
    { id: 'hsk5', name: 'HSK 5', badge: 'Trạng Nguyên Hán Ngữ', recommendedSpeed: 1.00, description: 'Cao cấp 1 — 2,500 từ vựng đọc báo chí & văn chương.' },
    { id: 'hsk6', name: 'HSK 6', badge: 'Đại Sư Hán Ngữ', recommendedSpeed: 1.00, description: 'Cao cấp 2 — 5,000+ từ vựng & thành ngữ điển tích.' },
    { id: 'de-thi', name: 'Bộ Đề Thi HSK', badge: 'Khoa Trường Khảo Thí', recommendedSpeed: 1.00, description: 'Tổng hợp các bộ đề thi kiểm tra trình độ chuẩn quốc tế.' },
    { id: 'tu-soan', name: 'Giáo Trình Tự Biên Soạn', badge: 'Giáo Trình Độc Quyền', recommendedSpeed: 0.85, description: 'Các khóa học giao tiếp, thương mại & chuyên ngành do CinaHSK biên soạn.' }
  ];
  fs.writeFileSync(LEVELS_FILE, JSON.stringify(defaultLevels, null, 2), 'utf8');
}

if (!fs.existsSync(SETTINGS_FILE)) {
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify({
    wpSiteUrl: process.env.WP_SITE_URL || 'https://cinahsk.edu.vn',
    autoSyncEnabled: true,
    requireAuthInProduction: false,
    r2Config: {
      accountId: process.env.R2_ACCOUNT_ID || 'e475ff3ed6736c2f4f14b297d657bcb0',
      accessKeyId: process.env.R2_ACCESS_KEY_ID || '96dc79fadafeb02d22007abb745a589f',
      bucketName: process.env.R2_BUCKET_NAME || 'hsk-learning-storage',
      publicCdnUrl: process.env.R2_PUBLIC_CDN_URL || 'https://cdn.cinahsk.edu.vn',
      enabled: true
    },
    lastSyncAt: null,
    lastSyncStatus: 'Đã kết nối https://cinahsk.edu.vn & https://cdn.cinahsk.edu.vn'
  }, null, 2), 'utf8');
}

// ============================================================================
// CLOUDFLARE R2 S3-COMPATIBLE UPLOADER (AWS SIGNATURE V4)
// ============================================================================
function hmacSha256(key, str, encoding) {
  return crypto.createHmac('sha256', key).update(str, 'utf8').digest(encoding);
}

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function encodeR2UriPath(cleanKey) {
  return cleanKey.split('/').map(seg => encodeURIComponent(seg)).join('/');
}

function uploadBufferToCloudflareR2(objectKey, bodyBuf, contentType = 'application/json') {
  const settings = fs.existsSync(SETTINGS_FILE) ? JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) : {};
  const r2 = settings.r2Config || {};
  const accountId = process.env.R2_ACCOUNT_ID || r2.accountId || 'e475ff3ed6736c2f4f14b297d657bcb0';
  const accessKey = process.env.R2_ACCESS_KEY_ID || r2.accessKeyId || '96dc79fadafeb02d22007abb745a589f';
  const secretKey = process.env.R2_SECRET_ACCESS_KEY || 'b1af0dbc64a939a46c20b4ca52770e2edeb5c9dfde919e2a9392a5c1fa61242e';
  const bucket = process.env.R2_BUCKET_NAME || r2.bucketName || 'hsk-learning-storage';
  const publicCdn = (process.env.R2_PUBLIC_CDN_URL || r2.publicCdnUrl || 'https://cdn.cinahsk.edu.vn').replace(/\/$/, '');
  const host = `${accountId}.r2.cloudflarestorage.com`;

  return new Promise((resolve, reject) => {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const region = 'auto';
    const service = 's3';
    const payloadHash = sha256Hex(bodyBuf);
    const cleanKey = objectKey.replace(/^\/+/, '');
    const encodedKey = encodeR2UriPath(cleanKey);
    const canonicalUri = `/${bucket}/${encodedKey}`;
    const canonicalHeaders = `content-type:${contentType}\nhost:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
    const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';
    const canonicalRequest = `PUT\n${canonicalUri}\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${credentialScope}\n${sha256Hex(Buffer.from(canonicalRequest))}`;

    const kDate = hmacSha256('AWS4' + secretKey, dateStamp);
    const kRegion = hmacSha256(kDate, region);
    const kService = hmacSha256(kRegion, service);
    const kSigning = hmacSha256(kService, 'aws4_request');
    const signature = hmacSha256(kSigning, stringToSign, 'hex');
    const authHeader = `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    const req = https.request({
      hostname: host,
      path: canonicalUri,
      method: 'PUT',
      timeout: 25000,
      headers: {
        'Content-Type': contentType,
        'Content-Length': bodyBuf.length,
        'x-amz-content-sha256': payloadHash,
        'x-amz-date': amzDate,
        'Authorization': authHeader
      }
    }, (res) => {
      let out = '';
      res.on('data', c => out += c);
      res.on('end', () => {
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 300,
          statusCode: res.statusCode,
          objectKey: cleanKey,
          publicUrl: `${publicCdn}/${encodedKey}`,
          fallbackCdnUrl: `https://cdn.cinahsk.edu.vn/${encodedKey}`
        });
      });
    });
    req.on('error', reject);
    req.write(bodyBuf);
    req.end();
  });
}

// Trích xuất văn bản từ các file PDF trong thư mục /books/<sourceBookFolder> bằng pdftotext (Poppler) và gọi Gemini AI sinh bài học 100% Giải nghĩa Tiếng Việt
function extractTextFromBookPdfForLesson(sourceBookFolder, lessonNumber) {
  let folderPath = path.join(BOOKS_DIR, sourceBookFolder || 'HSK1');
  if (!fs.existsSync(folderPath) && fs.existsSync(HSK1_RAW_DIR)) {
    folderPath = HSK1_RAW_DIR;
  }
  if (!fs.existsSync(folderPath)) return '';

  const pdfFiles = [];
  function findPdfs(dir) {
    let items = [];
    try { items = fs.readdirSync(dir); } catch (e) { return; }
    for (const it of items) {
      if (it.startsWith('.') || it === '__MACOSX') continue;
      const fp = path.join(dir, it);
      let st;
      try { st = fs.statSync(fp); } catch (e) { continue; }
      if (st.isDirectory()) findPdfs(fp);
      else if (it.toLowerCase().endsWith('.pdf')) pdfFiles.push(fp);
    }
  }
  findPdfs(folderPath);
  if (pdfFiles.length === 0) return '';

  // Ưu tiên file sách giáo khoa / textbook
  const mainPdf = pdfFiles.find(p => {
    const n = path.basename(p).normalize('NFC').toLowerCase();
    return n.includes('giáo khoa') || n.includes('textbook') || n.includes('bh');
  }) || pdfFiles[0];

  const startPage = Math.max(1, (lessonNumber - 1) * 8 + 4);
  const endPage = startPage + 9;
  try {
    const out = execFileSync('pdftotext', ['-f', String(startPage), '-l', String(endPage), mainPdf, '-'], {
      encoding: 'utf8',
      timeout: 8000
    });
    return (out || '').slice(0, 6000);
  } catch (e) {
    return '';
  }
}

async function generateVietnameseLessonWithGemini({
  hskLevel,
  courseTitle,
  sourceBookFolder,
  lessonNumber,
  pdfTextSnippet,
  tbUrl1,
  wbUrl1
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here' || apiKey.includes('DIEN_KEY')) {
    return null;
  }

  const pad = String(lessonNumber).padStart(2, '0');
  const prompt = `Bạn là Chuyên gia Biên soạn Giáo trình Tiếng Trung HSK cho HỌC VIÊN NGƯỜI VIỆT NAM tại trung tâm CinaHSK.
Bối cảnh: Chúng ta đang tạo Bài ${lessonNumber} cho khóa học "${courseTitle}" (Trình độ: ${hskLevel}, Nguồn sách: ${sourceBookFolder}).
${pdfTextSnippet ? `Dưới đây là nội dung trích xuất từ sách PDF của bài học (lưu ý: nếu sách gốc có tiếng Anh thì BẮT BUỘC DỊCH 100% SANG TIẾNG VIỆT, TUYỆT ĐỐI KHÔNG ĐỂ TIẾNG ANH):\n"""\n${pdfTextSnippet}\n"""` : ''}

YÊU CẦU QUAN TRỌNG NHẤT:
1. TOÀN BỘ phần giải nghĩa từ vựng (meaning), từ loại (partOfSpeech), mẹo nhớ (mnemonic), dịch câu ví dụ (exampleMeaning), dịch hội thoại, giải thích ngữ pháp (slides), truyện đọc hiểu (readingStory) và câu hỏi kiểm tra (quizzes) BẮT BUỘC PHẢI VIẾT BẰNG TIẾNG VIỆT 100% tự nhiên, thân thiện, vui vẻ, dễ hiểu. TUYỆT ĐỐI KHÔNG DÙNG TIẾNG ANH.
2. Trả về đúng định dạng JSON theo schema sau:
{
  "title": "Tiêu đề chữ Hán của Bài ${lessonNumber} (chuẩn ${hskLevel})",
  "pinyin": "Phiên âm Pinyin của tiêu đề",
  "vietnamese": "Nghĩa tiếng Việt của tiêu đề bài học",
  "funHook": "🐼 Một câu dẫn nhập tiếng Việt thật thú vị, gần gũi tạo hứng thú cho học viên",
  "vocab": [
    {
      "hanzi": "Chữ Hán",
      "pinyin": "Pinyin",
      "meaning": "Nghĩa tiếng Việt chuẩn xác",
      "partOfSpeech": "Danh từ / Động từ / Tính từ / Đại từ...",
      "radical": "Tên bộ thủ bằng tiếng Việt",
      "mnemonic": "💡 Mẹo nhớ chiết tự thú vị bằng tiếng Việt giúp nhớ chữ Hán này ngay lập tức",
      "exampleHanzi": "Câu ví dụ chữ Hán thực tế",
      "examplePinyin": "Pinyin câu ví dụ",
      "exampleMeaning": "Nghĩa tiếng Việt của câu ví dụ",
      "moreExamples": [
        {"hanzi": "Câu giao tiếp 1", "pinyin": "Pinyin 1", "meaning": "Nghĩa tiếng Việt 1"},
        {"hanzi": "Câu giao tiếp 2", "pinyin": "Pinyin 2", "meaning": "Nghĩa tiếng Việt 2"}
      ]
    }
  ],
  "dialogues": [
    {
      "id": "d${lessonNumber}-1",
      "title": "Bài khóa 1: Tình huống giao tiếp tiếng Việt",
      "lines": [
        {"speaker": "A", "hanzi": "Câu thoại chữ Hán A", "pinyin": "Pinyin A", "meaning": "Dịch nghĩa tiếng Việt A"},
        {"speaker": "B", "hanzi": "Câu thoại chữ Hán B", "pinyin": "Pinyin B", "meaning": "Dịch nghĩa tiếng Việt B"}
      ]
    }
  ],
  "readingStory": {
    "title": "📖 Truyện Ngắn Tương Tác: (Tên truyện bằng tiếng Việt)",
    "levelNote": "${hskLevel} — Chạm vào từng từ chữ Hán để xem nghĩa tiếng Việt & nghe phát âm",
    "context": "Mô tả bối cảnh câu chuyện bằng tiếng Việt...",
    "tokens": [
      {"hz": "Từ chữ Hán 1", "py": "Pinyin 1", "vi": "Nghĩa tiếng Việt 1"},
      {"hz": "，", "py": "", "vi": ""},
      {"hz": "Từ chữ Hán 2", "py": "Pinyin 2", "vi": "Nghĩa tiếng Việt 2"}
    ],
    "fullTranslation": "Bản dịch tiếng Việt mượt mà của cả đoạn truyện",
    "question": "Câu hỏi kiểm tra đọc hiểu bằng tiếng Việt?",
    "options": ["Đáp án tiếng Việt 1 (Đúng)", "Đáp án tiếng Việt 2", "Đáp án tiếng Việt 3"],
    "correctIndex": 0
  },
  "slides": [
    {
      "title": "Tiêu đề điểm ngữ pháp bằng tiếng Việt",
      "tag": "Ngữ pháp ${hskLevel}",
      "content": "Giải thích công thức ngữ pháp và ví dụ minh họa bằng tiếng Việt rõ ràng",
      "tip": "Mẹo ghi nhớ nhanh bằng tiếng Việt"
    }
  ],
  "writingChars": [
    {"char": "1 chữ Hán", "pinyin": "Pinyin", "meaning": "Nghĩa tiếng Việt & số nét", "strokes": 6}
  ],
  "sentenceWriting": {
    "levelTag": "Luyện Viết Câu ${hskLevel}",
    "prompt": "✍️ Tình huống tiếng Việt yêu cầu học viên viết câu chữ Hán:",
    "expectedHanzi": "Câu chữ Hán đáp án",
    "expectedPinyin": "Pinyin đáp án",
    "hint": "Gợi ý các chữ Hán bằng tiếng Việt"
  },
  "quizzes": [
    {
      "id": "q${lessonNumber}-1",
      "type": "listening_choice",
      "prompt": "Nghe băng ghi âm gốc ${pad}-1.mp3 và chọn câu trả lời đúng:",
      "options": ["Lựa chọn 1 (Kèm nghĩa tiếng Việt)", "Lựa chọn 2", "Lựa chọn 3", "Lựa chọn 4"],
      "correctIndex": 0,
      "explanation": "Giải thích chi tiết bằng tiếng Việt tại sao đáp án này đúng."
    },
    {
      "id": "q${lessonNumber}-2",
      "type": "sentence_order",
      "prompt": "Sắp xếp các từ sau thành câu tiếng Trung hoàn chỉnh:",
      "words": ["Từ 2", "Từ 1", "Từ 3"],
      "correctOrder": ["Từ 1", "Từ 2", "Từ 3"],
      "explanation": "Giải thích trật tự ngữ pháp bằng tiếng Việt."
    }
  ]
}`;

  return new Promise((resolve) => {
    try {
      const reqData = JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      });
      const req = https.request({
        hostname: 'generativelanguage.googleapis.com',
        path: `/v1beta/models/${encodeURIComponent(process.env.GEMINI_MODEL || 'gemini-2.5-flash')}:generateContent?key=${encodeURIComponent(apiKey)}`,
        method: 'POST',
        timeout: 25000,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(reqData)
        }
      }, (res) => {
        let raw = '';
        res.on('data', chunk => raw += chunk);
        res.on('end', () => {
          try {
            const parsed = JSON.parse(raw);
            const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!text) return resolve(null);
            const aiLesson = JSON.parse(text);
            // Gắn URL CDN vào Từ vựng, Hội thoại, Luyện nghe & Quiz
            aiLesson.vocab = (aiLesson.vocab || []).map(v => ({ ...v, audio: tbUrl1 }));
            aiLesson.dialogues = (aiLesson.dialogues || []).map(d => ({
              ...d,
              audioUrl: tbUrl1,
              workbookAudioUrl: wbUrl1
            }));
            aiLesson.listeningDictation = {
              prompt: `🎧 Nghe băng ghi âm Bài ${lessonNumber} và bắt đúng các từ vựng xuất hiện:`,
              audioUrl: tbUrl1,
              targetWords: (aiLesson.vocab || []).slice(0, 2).map(v => v.hanzi),
              distractorWords: ['飞机', '苹果']
            };
            aiLesson.quizzes = (aiLesson.quizzes || []).map((q, idx) => ({
              ...q,
              audioUrl: idx === 0 ? tbUrl1 : q.audioUrl
            }));
            resolve(aiLesson);
          } catch (e) {
            resolve(null);
          }
        });
      });
      req.on('error', () => resolve(null));
      req.write(reqData);
      req.end();
    } catch (e) {
      resolve(null);
    }
  });
}

// Kho bài giảng chuẩn HSK 2 hoàn toàn bằng Tiếng Việt (Dùng khi tạo khóa HSK 2 mà chưa điền Gemini Key hoặc PDF là bản scan)
const HSK2_VIETNAMESE_CURRICULUM = {
  1: { title: "九月去北京旅游最好", pinyin: "Jiǔyuè qù Běijīng lǚyóu zuì hǎo", vietnamese: "Tháng 9 đi Bắc Kinh du lịch là tuyệt nhất", vocab: [{ hanzi: "旅游", pinyin: "lǚyóu", meaning: "Du lịch", partOfSpeech: "Động từ", radical: "方 (Phương)", mnemonic: "💡 Mẹo nhớ: Đi nhiều phương hướng (方) cùng bạn bè để khám phá chính là DU LỊCH (旅游)!", exampleHanzi: "九月去北京旅游最好。", examplePinyin: "Jiǔyuè qù Běijīng lǚyóu zuì hǎo.", exampleMeaning: "Tháng 9 đi Bắc Kinh du lịch là tốt nhất." }, { hanzi: "觉得", pinyin: "juéde", meaning: "Cảm thấy, cho rằng", partOfSpeech: "Động từ", radical: "见 (Kiến)", mnemonic: "💡 Mẹo nhớ: Nhìn thấy (见) và thu nhận được (得) trong lòng -> CẢM THẤY (觉得)!", exampleHanzi: "你觉得在哪儿踢足球最好？", examplePinyin: "Nǐ juéde zài nǎr tī zúqiú zuì hǎo?", exampleMeaning: "Bạn cảm thấy đá bóng ở đâu là tốt nhất?" }, { hanzi: "最", pinyin: "zuì", meaning: "Nhất (so sánh bậc nhất)", partOfSpeech: "Phó từ", radical: "日 (Nhật)", mnemonic: "💡 Mẹo nhớ: Đặt trước tính từ để chỉ mức độ cao NHẤT (最好 = tốt nhất, 最喜欢 = thích nhất)!", exampleHanzi: "我最喜欢吃中国菜。", examplePinyin: "Wǒ zuì xǐhuan chī Zhōngguó cài.", exampleMeaning: "Tôi thích ăn món Trung Quốc nhất." }] },
  2: { title: "我每天六点起床", pinyin: "Wǒ měitiān liù diǎn qǐchuáng", vietnamese: "Tôi mỗi ngày đều thức dậy lúc 6 giờ", vocab: [{ hanzi: "起床", pinyin: "qǐchuáng", meaning: "Thức dậy, rời giường", partOfSpeech: "Động từ ly hợp", radical: "走 / 广", mnemonic: "💡 Mẹo nhớ: 起 (dậy) + 床 (cái giường) = Rời khỏi giường (THỨC DẬY)!", exampleHanzi: "我每天早上六点起床。", examplePinyin: "Wǒ měitiān zǎoshang liù diǎn qǐchuáng.", exampleMeaning: "Mỗi sáng tôi đều thức dậy lúc 6 giờ." }, { hanzi: "跑步", pinyin: "pǎobù", meaning: "Chạy bộ", partOfSpeech: "Động từ", radical: "足 (Túc - bàn chân)", mnemonic: "💡 Mẹo nhớ: Có bộ Túc (足 - bàn chân) bước nhanh từng bước (步) -> CHẠY BỘ (跑步)!", exampleHanzi: "爸爸喜欢早上跑步。", examplePinyin: "Bàba xǐhuan zǎoshang pǎobù.", exampleMeaning: "Bố thích chạy bộ vào buổi sáng." }] },
  3: { title: "左边那个红色的是我的", pinyin: "Zuǒbian nàge hóngsè de shì wǒ de", vietnamese: "Cái màu đỏ ở bên trái kia là của tôi", vocab: [{ hanzi: "左边", pinyin: "zuǒbian", meaning: "Bên trái", partOfSpeech: "Phương vị từ", radical: "工 (Công)", mnemonic: "💡 Mẹo nhớ: Chữ 左 (Trái) có chữ Công 工 ở dưới, chữ 右 (Phải) có chữ Khẩu 口 ở dưới!", exampleHanzi: "左边那个杯子是我的。", examplePinyin: "Zuǒbian nàge bēizi shì wǒ de.", exampleMeaning: "Chiếc cốc ở bên trái kia là của tôi." }, { hanzi: "红色", pinyin: "hóngsè", meaning: "Màu đỏ", partOfSpeech: "Danh từ", radical: "纟(Mịch)", mnemonic: "💡 Mẹo nhớ: Màu sắc may mắn truyền thống của Á Đông — MÀU ĐỎ (红色)!", exampleHanzi: "她最喜欢红色的衣服。", examplePinyin: "Tā zuì xǐhuan hóngsè de yīfu.", exampleMeaning: "Cô ấy thích nhất là quần áo màu đỏ." }] },
  4: { title: "这个工作是他帮我介绍的", pinyin: "Zhège gōngzuò shì tā bāng wǒ jièshào de", vietnamese: "Công việc này là do anh ấy giúp tôi giới thiệu", vocab: [{ hanzi: "介绍", pinyin: "jièshào", meaning: "Giới thiệu", partOfSpeech: "Động từ", radical: "人 / 纟", mnemonic: "💡 Mẹo nhớ: Người đứng giữa (介) nối sợi tơ (绍) kết nối 2 người với nhau -> GIỚI THIỆU (介绍)!", exampleHanzi: "我来介绍一下儿我的朋友。", examplePinyin: "Wǒ lái jièshào yíxiàr wǒ de péngyou.", exampleMeaning: "Để tôi giới thiệu một chút về người bạn của tôi." }, { hanzi: "帮", pinyin: "bāng", meaning: "Giúp, giúp đỡ", partOfSpeech: "Động từ", radical: "巾 (Cân)", mnemonic: "💡 Mẹo nhớ: Đưa tay hỗ trợ bạn bè lúc khó khăn -> GIÚP ĐỠ (帮)!", exampleHanzi: "谢谢你帮我！", examplePinyin: "Xièxie nǐ bāng wǒ!", exampleMeaning: "Cảm ơn bạn đã giúp tôi!" }] },
  5: { title: "就买这件吧", pinyin: "Jiù mǎi zhè jiàn ba", vietnamese: "Cứ mua bộ quần áo này đi nhé", vocab: [{ hanzi: "件", pinyin: "jiàn", meaning: "Chiếc, bộ (lượng từ cho quần áo, sự việc)", partOfSpeech: "Lượng từ", radical: "亻(Nhân đứng)", mnemonic: "💡 Mẹo nhớ: Người 亻dắt trâu 牛 -> Mỗi bộ quần áo mặc trên người dùng lượng từ 件!", exampleHanzi: "这件衣服真好看。", examplePinyin: "Zhè jiàn yīfu zhēn hǎokàn.", exampleMeaning: "Bộ quần áo này đẹp thật đấy." }, { hanzi: "便宜", pinyin: "piányi", meaning: "Rẻ (giá cả)", partOfSpeech: "Tính từ", radical: "亻/ 宀", mnemonic: "💡 Mẹo nhớ: Mua được món đồ vừa tiện lợi (便) vừa thích hợp (宜) với túi tiền -> RẺ (便宜)!", exampleHanzi: "这件衣服很便宜。", examplePinyin: "Zhè jiàn yīfu hěn piányi.", exampleMeaning: "Bộ quần áo này rất rẻ." }] }
};
// Tự động quét, đẩy file MP3 (Giáo trình + Bài tập) & Ảnh trong thư mục /books/<sourceBookFolder> của từng Bài học (hoặc toàn bộ khóa) lên Cloudflare R2 CDN và trả về Map URL CDN
async function uploadLessonMediaFromBookToR2(sourceBookFolder, lessonNumber = null) {
  const settings = fs.existsSync(SETTINGS_FILE) ? JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) : {};
  const publicCdn = (process.env.R2_PUBLIC_CDN_URL || settings.r2Config?.publicCdnUrl || 'https://cdn.cinahsk.edu.vn').replace(/\/$/, '');
  const cleanFolderSlug = String(sourceBookFolder || 'hsk1').toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'hsk1';

  // Tìm thư mục nguồn trong /books hoặc thư mục HSK1 gốc
  let folderPath = path.join(BOOKS_DIR, sourceBookFolder || 'HSK1');
  if (!fs.existsSync(folderPath) && fs.existsSync(HSK1_RAW_DIR)) {
    folderPath = HSK1_RAW_DIR;
  }

  const pad = lessonNumber ? String(lessonNumber).padStart(2, '0') : null;
  const mediaJobs = [];
  const uploadedUrls = {
    textbookAudios: [],
    workbookAudios: [],
    images: []
  };

  function scanDirForLessonMedia(currDir, relPrefix = '') {
    if (!fs.existsSync(currDir)) return;
    let items = [];
    try { items = fs.readdirSync(currDir); } catch (e) { return; }

    for (const it of items) {
      if (it.startsWith('.') || it === '__MACOSX') continue;
      const fullP = path.join(currDir, it);
      const relP = relPrefix ? `${relPrefix}/${it}` : it;
      let st;
      try { st = fs.statSync(fullP); } catch (e) { continue; }

      if (st.isDirectory()) {
        scanDirForLessonMedia(fullP, relP);
      } else if (st.isFile()) {
        const ext = path.extname(it).toLowerCase();
        if (!['.mp3', '.wav', '.m4a', '.png', '.jpg', '.jpeg', '.webp'].includes(ext)) continue;

        // Nếu đang tạo cụ thể Bài N (ví dụ Bài 1 -> 01-x.mp3, Bài 16 -> 16...) thì chỉ lọc đúng các file của Bài N đó để đẩy lên R2 cực nhanh
        if (pad && ['.mp3', '.wav', '.m4a'].includes(ext)) {
          if (!it.startsWith(pad)) continue;
        }

        const normDir = relPrefix.normalize('NFC').toLowerCase();
        let subCategory = 'textbook';
        if (normDir.includes('bài tập') || normDir.includes('workbook') || normDir.includes('bt')) {
          subCategory = 'workbook';
        } else if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
          subCategory = 'images';
        }

        const r2Key = `media/${cleanFolderSlug}/${subCategory}/${it}`;
        const cdnUrl = `${publicCdn}/${encodeR2UriPath(r2Key)}`;

        mediaJobs.push({
          r2Key,
          cdnUrl,
          subCategory,
          fileName: it,
          filePath: fullP,
          contentType: MIME_TYPES[ext] || 'application/octet-stream'
        });
      }
    }
  }

  scanDirForLessonMedia(folderPath, '');

  let uploadedCount = 0;
  const batchSize = 6;
  for (let i = 0; i < mediaJobs.length; i += batchSize) {
    const batch = mediaJobs.slice(i, i + batchSize);
    await Promise.all(batch.map(async (job) => {
      try {
        const buf = fs.readFileSync(job.filePath);
        const r = await uploadBufferToCloudflareR2(job.r2Key, buf, job.contentType);
        if (r.ok) {
          uploadedCount++;
          if (job.subCategory === 'textbook') uploadedUrls.textbookAudios.push(job.cdnUrl);
          else if (job.subCategory === 'workbook') uploadedUrls.workbookAudios.push(job.cdnUrl);
          else uploadedUrls.images.push(job.cdnUrl);
        }
      } catch (e) {}
    }));
  }

  uploadedUrls.textbookAudios.sort();
  uploadedUrls.workbookAudios.sort();

  // Nếu thư mục trên Coolify chưa có file vật lý mà đã có sẵn trên CDN hsk1 thì trả về link CDN chuẩn
  if (pad && uploadedUrls.textbookAudios.length === 0) {
    uploadedUrls.textbookAudios = [
      `${publicCdn}/media/hsk1/textbook/${pad}-1.mp3`,
      `${publicCdn}/media/hsk1/textbook/${pad}-2.mp3`,
      `${publicCdn}/media/hsk1/textbook/${pad}-3.mp3`
    ];
  }
  if (pad && uploadedUrls.workbookAudios.length === 0) {
    uploadedUrls.workbookAudios = [
      `${publicCdn}/media/hsk1/workbook/${pad}-1.mp3`,
      `${publicCdn}/media/hsk1/workbook/${pad}-2.mp3`
    ];
  }

  return {
    totalFound: mediaJobs.length,
    uploadedCount,
    publicCdn,
    uploadedUrls
  };
}

function getUserProfile(userId = 'demo_student', userName = 'Học Viên HSK', userEmail = 'hocvien@cinahsk.local', userPhone = '0912345678') {
  const safeId = String(userId).replace(/[^a-zA-Z0-9_-]/g, '') || 'demo_student';
  const file = path.join(DATA_DIR, 'users', `${safeId}.json`);
  if (!fs.existsSync(file)) {
    const initial = {
      userId: safeId,
      wpUserId: 1,
      studentName: userName || 'Học Viên HSK',
      email: userEmail,
      phone: userPhone || '0912345678',
      phoneVerified: 'pending_call',
      accountStatus: 'active',
      selectedLevel: 'HSK 1',
      xp: 340,
      streakDays: 5,
      levelTitle: 'Thư Sinh Nhập Môn',
      totalStudySeconds: 2760,
      averageScore: 95,
      completedLessons: ['hsk1-lesson-1'],
      collectedCharacters: ['你', '好', '您', '们', '不'],
      lessonEvaluations: {
        'hsk1-lesson-1': {
          quizScore: 95,
          writingScore: 96,
          speakingScore: 94,
          timeSpentSeconds: 1200,
          completedAt: new Date().toISOString()
        }
      },
      historyLogs: [
        {
          activity_type: 'writing_mastery',
          lesson_id: 'hsk1-lesson-1',
          activity_detail: 'Hoàn thành tập viết chữ 你 (7 nét) — 100/100 điểm',
          score: 100,
          xp_earned: 25,
          duration_seconds: 45,
          created_at: new Date().toISOString().slice(0, 19).replace('T', ' ')
        },
        {
          activity_type: 'lesson_completed',
          lesson_id: 'hsk1-lesson-1',
          activity_detail: 'Hoàn thành Bài 1: 你好 (Xin chào!)',
          score: 95,
          xp_earned: 120,
          duration_seconds: 1200,
          created_at: new Date().toISOString().slice(0, 19).replace('T', ' ')
        }
      ],
      lastStudyDate: new Date().toISOString().slice(0, 10)
    };
    fs.writeFileSync(file, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const prof = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (userName && userName !== 'Khách Học Thử') prof.studentName = userName;
  if (userEmail && userEmail !== 'hocvien@cinahsk.local') prof.email = userEmail;
  if (userPhone && userPhone !== '0912345678') prof.phone = userPhone;
  if (!prof.phone) prof.phone = '0912345678';
  if (!prof.phoneVerified) prof.phoneVerified = 'pending_call';
  if (typeof prof.totalStudySeconds !== 'number') prof.totalStudySeconds = 2760;
  if (typeof prof.averageScore !== 'number') prof.averageScore = 95;
  if (!prof.selectedLevel) prof.selectedLevel = 'HSK 1';
  if (!prof.accountStatus) prof.accountStatus = 'active';
  if (!prof.lessonEvaluations) prof.lessonEvaluations = {};
  if (!Array.isArray(prof.historyLogs)) prof.historyLogs = [];
  return prof;
}

function saveUserProfile(profile) {
  const safeId = String(profile.userId || 'demo_student').replace(/[^a-zA-Z0-9_-]/g, '');
  const file = path.join(DATA_DIR, 'users', `${safeId}.json`);
  fs.writeFileSync(file, JSON.stringify(profile, null, 2), 'utf8');
}

function getAllStudentProfiles() {
  const usersDir = path.join(DATA_DIR, 'users');
  if (!fs.existsSync(usersDir)) return [];
  const files = fs.readdirSync(usersDir).filter(f => f.endsWith('.json'));
  const list = [];
  for (const f of files) {
    try {
      const p = JSON.parse(fs.readFileSync(path.join(usersDir, f), 'utf8'));
      list.push(p);
    } catch (e) {}
  }
  return list.sort((a, b) => (b.xp || 0) - (a.xp || 0));
}

function createSignedToken(payloadObj, secret = WP_SHARED_SECRET) {
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifySignedToken(tokenStr, secret = WP_SHARED_SECRET) {
  if (!tokenStr || !tokenStr.includes('.')) return null;
  const [payloadB64, sig] = tokenStr.split('.');
  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  if (sig !== expectedSig) return null;
  try {
    const data = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (data.exp && Date.now() > data.exp) return null;
    return data;
  } catch (e) {
    return null;
  }
}

function verifySuperAdminRequest(req) {
  const authHeader = req.headers['x-admin-token'] || '';
  return verifySignedToken(authHeader, ADMIN_SESSION_SECRET);
}

function scanMasterBooksDirectory(autoRestoreSymlink = false) {
  const hsk1InBooks = path.join(BOOKS_DIR, 'HSK1');
  if (autoRestoreSymlink && fs.existsSync(HSK1_RAW_DIR) && !fs.existsSync(hsk1InBooks)) {
    try { fs.symlinkSync(HSK1_RAW_DIR, hsk1InBooks); } catch (e) {}
  }

  const entries = fs.existsSync(BOOKS_DIR) ? fs.readdirSync(BOOKS_DIR) : [];
  const bookPackages = [];

  // Hàm đệ quy quét toàn bộ cây thư mục con không giới hạn độ sâu
  function walkBookTree(currentDir, relativePrefix = '') {
    let pdfs = [];
    let subFolders = [];
    let rootMp3Count = 0;

    let items = [];
    try { items = fs.readdirSync(currentDir); } catch (e) { return { pdfs, subFolders, totalMp3: 0 }; }

    for (const item of items) {
      if (item.startsWith('.') || item === '__MACOSX') continue;
      const fullPath = path.join(currentDir, item);
      const relPath = relativePrefix ? `${relativePrefix}/${item}` : item;
      let s;
      try { s = fs.statSync(fullPath); } catch (e) { continue; }

      if (s.isFile()) {
        const lower = item.toLowerCase();
        if (lower.endsWith('.pdf')) {
          pdfs.push({
            name: relPath,
            sizeMB: (s.size / (1024 * 1024)).toFixed(1) + ' MB'
          });
        } else if (lower.endsWith('.mp3') || lower.endsWith('.wav') || lower.endsWith('.m4a')) {
          rootMp3Count += 1;
        }
      } else if (s.isDirectory()) {
        // Đếm số file audio trực tiếp trong thư mục con này
        let directMp3s = 0;
        let subItems = [];
        try { subItems = fs.readdirSync(fullPath); } catch (e) {}
        for (const sf of subItems) {
          if (sf.startsWith('.')) continue;
          const sl = sf.toLowerCase();
          if (sl.endsWith('.mp3') || sl.endsWith('.wav') || sl.endsWith('.m4a')) {
            directMp3s += 1;
          }
        }
        if (directMp3s > 0) {
          subFolders.push({
            name: relPath,
            mp3Count: directMp3s
          });
        }
        // Tiếp tục quét sâu hơn nếu trong thư mục con còn thư mục cháu
        const deeper = walkBookTree(fullPath, relPath);
        pdfs = pdfs.concat(deeper.pdfs);
        subFolders = subFolders.concat(deeper.subFolders);
        rootMp3Count += deeper.rootMp3Only;
      }
    }

    const subMp3Sum = subFolders.reduce((acc, f) => acc + (f.mp3Count || 0), 0);
    return {
      pdfs,
      subFolders,
      rootMp3Only: rootMp3Count,
      totalMp3: rootMp3Count + subMp3Sum
    };
  }

  for (const folderName of entries) {
    if (folderName.startsWith('.') || folderName === '__MACOSX') continue;
    const folderPath = path.join(BOOKS_DIR, folderName);
    let stat;
    try { stat = fs.statSync(folderPath); } catch (e) { continue; }
    if (!stat.isDirectory()) continue;

    const tree = walkBookTree(folderPath, '');

    bookPackages.push({
      folderName,
      pdfCount: tree.pdfs.length,
      pdfs: tree.pdfs,
      subFolders: tree.subFolders,
      mp3Count: tree.totalMp3,
      detectedType: folderName.toUpperCase().includes('HSK') ? 'Giáo trình Chuẩn HSK' : 'Giáo trình Tự biên soạn'
    });
  }

  return bookPackages;
}

function getLevelGroups() {
  if (!fs.existsSync(LEVELS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LEVELS_FILE, 'utf8'));
  } catch (e) {
    return [];
  }
}

function saveLevelGroups(groups) {
  fs.writeFileSync(LEVELS_FILE, JSON.stringify(groups, null, 2), 'utf8');
}

function getMultiLevelCatalog(coursesData) {
  const levelGroups = getLevelGroups();
  const allCourses = coursesData.courses || [];

  // Mỗi khóa học hiển thị kèm nhóm trình độ của nó; các nhóm trình độ chưa có khóa học vẫn hiện thẻ chờ
  const catalog = [];

  for (const grp of levelGroups) {
    const matchedCourses = allCourses.filter(c => (c.level || '').toUpperCase() === grp.name.toUpperCase());
    if (matchedCourses.length > 0) {
      for (const c of matchedCourses) {
        const lessonsCount = (c.lessons || []).length;
        const sessionsCount = (c.lessons || []).reduce((acc, l) => acc + (l.sessionsCount || 3), 0);
        catalog.push({
          id: c.id,
          levelGroupId: grp.id,
          level: grp.name,
          title: c.title,
          badge: grp.badge || c.badge || grp.name,
          recommendedSpeed: grp.recommendedSpeed || 0.85,
          vocabCount: c.totalVocab || lessonsCount * 10,
          lessonsCount,
          sessionsCount,
          status: 'active',
          description: c.description || grp.description
        });
      }
    } else {
      catalog.push({
        id: `placeholder-${grp.id}`,
        levelGroupId: grp.id,
        level: grp.name,
        title: `${grp.name} — ${grp.badge}`,
        badge: grp.badge,
        recommendedSpeed: grp.recommendedSpeed || 0.85,
        vocabCount: 300,
        lessonsCount: 15,
        sessionsCount: 45,
        status: 'coming_soon',
        description: grp.description
      });
    }
  }

  // Bổ sung các khóa học có level tự đặt không nằm trong danh sách nhóm mặc định
  for (const c of allCourses) {
    if (!catalog.some(item => item.id === c.id)) {
      const lessonsCount = (c.lessons || []).length;
      catalog.push({
        id: c.id,
        levelGroupId: 'custom',
        level: c.level || 'Tự biên soạn',
        title: c.title,
        badge: c.badge || 'Giáo Trình Riêng',
        recommendedSpeed: 0.85,
        vocabCount: c.totalVocab || lessonsCount * 10,
        lessonsCount,
        sessionsCount: lessonsCount * 3,
        status: 'active',
        description: c.description || 'Khóa học chuyên biệt.'
      });
    }
  }

  return catalog;
}

async function pushSyncToWordPress(eventType, payloadData) {
  const settings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
  const wpUrl = settings.wpSiteUrl || process.env.WP_SITE_URL || 'http://cinahsk.local';
  if (!wpUrl || wpUrl === 'https://your-wordpress-site.com') {
    return { synced: false, mode: 'local_buffer' };
  }

  const endpoint = `${wpUrl.replace(/\/$/, '')}/wp-json/hsk-academy/v1/webhook-sync`;
  const bodyStr = JSON.stringify({ event: eventType, timestamp: Date.now(), data: payloadData });
  const signature = crypto.createHmac('sha256', WP_SHARED_SECRET).update(bodyStr).digest('hex');

  return new Promise((resolve) => {
    try {
      const parsed = new URL(endpoint);
      const client = parsed.protocol === 'https:' ? https : http;
      const req = client.request({
        hostname: parsed.hostname,
        port: parsed.port,
        path: parsed.pathname + parsed.search,
        method: 'POST',
        timeout: 4500,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(bodyStr),
          'X-HSK-Signature': signature
        }
      }, (res) => {
        let raw = '';
        res.on('data', c => raw += c);
        res.on('end', () => {
          settings.lastSyncAt = new Date().toISOString();
          settings.lastSyncStatus = `Đồng bộ thành công (${res.statusCode})`;
          fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8');
          resolve({ synced: true, statusCode: res.statusCode, response: raw });
        });
      });
      req.on('error', (err) => resolve({ synced: false, error: err.message }));
      req.write(bodyStr);
      req.end();
    } catch (e) {
      resolve({ synced: false, error: e.message });
    }
  });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-HSK-Signature, X-HSK-Token, X-Admin-Token'
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 80 * 1024 * 1024) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function serveMediaFile(req, res, filePath) {
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    return res.end('Media file not found');
  }
  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
    const chunkSize = (end - start) + 1;
    const stream = fs.createReadStream(filePath, { start, end });
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*'
    });
    stream.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': stat.size,
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Access-Control-Allow-Origin': '*'
    });
    fs.createReadStream(filePath).pipe(res);
  }
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = decodeURIComponent(parsedUrl.pathname);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-HSK-Signature, X-HSK-Token, X-Admin-Token'
    });
    return res.end();
  }

  const queryToken = parsedUrl.query.sso_token || req.headers['x-hsk-token'];
  const verifiedWpUser = queryToken ? verifySignedToken(queryToken, WP_SHARED_SECRET) : null;

  // 1. API Frontend Học Viên (Chỉ trả dữ liệu học tập sạch sẽ, không trả cấu hình bảo mật/admin)
  if (pathname === '/api/courses' && req.method === 'GET') {
    const coursesData = JSON.parse(fs.readFileSync(COURSES_FILE, 'utf8'));
    const userId = verifiedWpUser ? verifiedWpUser.uid : (parsedUrl.query.uid || 'demo_student');
    const userName = verifiedWpUser ? verifiedWpUser.name : (parsedUrl.query.uname || 'Học Viên HSK');
    const userEmail = verifiedWpUser ? verifiedWpUser.email : 'hocvien@cinahsk.local';
    const progressData = getUserProfile(userId, userName, userEmail);
    if (verifiedWpUser && verifiedWpUser.phoneVerified) {
      progressData.phoneVerified = verifiedWpUser.phoneVerified;
      if (verifiedWpUser.phone) progressData.phone = verifiedWpUser.phone;
      saveUserProfile(progressData);
    }
    const levelCatalog = getMultiLevelCatalog(coursesData);

    const isPhoneVerified = progressData.phoneVerified === 'verified';
    const filteredCourses = coursesData.courses.map(course => ({
      ...course,
      lessons: course.lessons.map(lesson => {
        if (!isPhoneVerified && lesson.lessonNumber > 1) {
          return {
            id: lesson.id,
            lessonNumber: lesson.lessonNumber,
            title: lesson.title,
            pinyin: lesson.pinyin,
            vietnamese: lesson.vietnamese,
            sessionsCount: lesson.sessionsCount,
            xpReward: lesson.xpReward,
            lockedForUnverified: true
          };
        }
        return lesson;
      })
    }));

    return sendJson(res, 200, {
      courses: filteredCourses,
      levelCatalog,
      progress: progressData
    });
  }

  // 2. API Ghi nhận tiến độ học tập, thời lượng (giây) & đánh giá của học viên
  if (pathname === '/api/progress' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const userId = verifiedWpUser ? verifiedWpUser.uid : (body.userId || 'demo_student');
      const userName = verifiedWpUser ? verifiedWpUser.name : body.studentName;
      const userEmail = verifiedWpUser ? verifiedWpUser.email : body.email;
      const progress = getUserProfile(userId, userName, userEmail);

      if (typeof body.addXp === 'number') progress.xp += body.addXp;
      if (typeof body.addStudySeconds === 'number') {
        progress.totalStudySeconds = (progress.totalStudySeconds || 0) + body.addStudySeconds;
      }
      if (body.phone) progress.phone = body.phone;
      if (body.phoneVerified) progress.phoneVerified = body.phoneVerified;
      if (body.selectedLevel) progress.selectedLevel = body.selectedLevel;
      if (body.completedLessonId && !progress.completedLessons.includes(body.completedLessonId)) {
        progress.completedLessons.push(body.completedLessonId);
      }
      if (Array.isArray(body.newCharacters)) {
        for (const ch of body.newCharacters) {
          if (!progress.collectedCharacters.includes(ch)) {
            progress.collectedCharacters.push(ch);
          }
        }
      }
      if (body.evaluation && body.evaluation.lessonId) {
        progress.lessonEvaluations[body.evaluation.lessonId] = {
          ...(progress.lessonEvaluations[body.evaluation.lessonId] || {}),
          ...body.evaluation,
          updatedAt: new Date().toISOString()
        };
      }
      if (body.activityLog) {
        progress.historyLogs = [
          {
            activity_type: body.activityLog.type || 'interactive_study',
            lesson_id: body.activityLog.lessonId || body.completedLessonId || '',
            activity_detail: body.activityLog.detail || `Hoàn thành bài tập (+${body.addXp || 0} XP)`,
            score: body.activityLog.score || 100,
            xp_earned: body.addXp || 0,
            duration_seconds: body.addStudySeconds || 0,
            created_at: new Date().toISOString().slice(0, 19).replace('T', ' ')
          },
          ...(progress.historyLogs || [])
        ].slice(0, 25);
      }

      progress.lastStudyDate = new Date().toISOString().slice(0, 10);

      if (progress.xp >= 1500) progress.levelTitle = "Đại Sư Hán Ngữ";
      else if (progress.xp >= 900) progress.levelTitle = "Trạng Nguyên Khoa Bảng";
      else if (progress.xp >= 600) progress.levelTitle = "Hàn Lâm Học Sĩ";
      else if (progress.xp >= 400) progress.levelTitle = "Cống Sinh Khoa Bảng";
      else progress.levelTitle = "Thư Sinh Nhập Môn";

      saveUserProfile(progress);

      const wpSyncResult = await pushSyncToWordPress('student_progress_updated', {
        userId: progress.userId,
        studentName: progress.studentName,
        email: progress.email,
        selectedLevel: progress.selectedLevel,
        xp: progress.xp,
        totalStudySeconds: progress.totalStudySeconds,
        averageScore: progress.averageScore,
        streakDays: progress.streakDays,
        levelTitle: progress.levelTitle,
        completedLessons: progress.completedLessons,
        collectedCharacters: progress.collectedCharacters
      });

      return sendJson(res, 200, { success: true, progress, wpSyncResult });
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  // ==========================================================================
  // 3. SUPER ADMIN APIS (CHỈ TRUY CẬP QUA ROUTE RIÊNG /admin)
  // ==========================================================================
  if (pathname === '/api/admin/login' && req.method === 'POST') {
    const ip = req.socket.remoteAddress || 'local';
    const attempt = loginAttempts.get(ip) || { count: 0, lockUntil: 0 };

    if (Date.now() < attempt.lockUntil) {
      return sendJson(res, 429, { error: 'Tạm khóa 5 phút do đăng nhập sai quá 5 lần.' });
    }

    const body = await readJsonBody(req);
    if (body.username === SUPER_ADMIN_USER && body.password === SUPER_ADMIN_PASS) {
      loginAttempts.delete(ip);
      const adminToken = createSignedToken({
        role: 'SUPER_ADMIN',
        username: SUPER_ADMIN_USER,
        exp: Date.now() + 12 * 3600 * 1000
      }, ADMIN_SESSION_SECRET);
      return sendJson(res, 200, { success: true, adminToken, username: SUPER_ADMIN_USER });
    } else {
      attempt.count += 1;
      if (attempt.count >= 5) attempt.lockUntil = Date.now() + 5 * 60 * 1000;
      loginAttempts.set(ip, attempt);
      return sendJson(res, 401, { error: `Sai thông tin đăng nhập (Còn ${Math.max(0, 5 - attempt.count)} lần thử)` });
    }
  }

  // API Lấy toàn bộ dữ liệu quản trị (Học viên, Thời lượng học, Kho /books, Khóa học, Cấu hình R2/WP)
  if (pathname === '/api/admin/overview' && req.method === 'GET') {
    if (!verifySuperAdminRequest(req)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    const coursesData = JSON.parse(fs.readFileSync(COURSES_FILE, 'utf8'));
    const syncSettings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    const booksPackages = scanMasterBooksDirectory();
    const students = getAllStudentProfiles();

    const totalStudySecondsAll = students.reduce((acc, s) => acc + (s.totalStudySeconds || 0), 0);

    return sendJson(res, 200, {
      success: true,
      stats: {
        totalStudents: students.length,
        totalStudyMinutes: Math.round(totalStudySecondsAll / 60),
        totalCourses: coursesData.courses.length,
        totalBooksFolders: booksPackages.length
      },
      students,
      levelGroups: getLevelGroups(),
      courses: coursesData.courses,
      booksPackages,
      syncSettings
    });
  }

  // API Super Admin: Kiểm soát & Điều chỉnh thông tin Học viên / Thời lượng học / Cấp độ
  if (pathname === '/api/admin/students/update' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    try {
      const body = await readJsonBody(req);
      const { userId, selectedLevel, xp, totalStudyMinutes, accountStatus, levelTitle, phone, phoneVerified } = body;
      const profile = getUserProfile(userId);

      if (selectedLevel) profile.selectedLevel = selectedLevel;
      if (typeof xp === 'number') profile.xp = xp;
      if (typeof totalStudyMinutes === 'number') profile.totalStudySeconds = totalStudyMinutes * 60;
      if (accountStatus) profile.accountStatus = accountStatus;
      if (levelTitle) profile.levelTitle = levelTitle;
      if (phone !== undefined) profile.phone = phone;
      if (phoneVerified) profile.phoneVerified = phoneVerified;

      saveUserProfile(profile);
      await pushSyncToWordPress('student_progress_updated', profile);

      return sendJson(res, 200, {
        success: true,
        student: profile,
        students: getAllStudentProfiles()
      });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Upload file .zip theo từng mảnh nhỏ (Chunked Upload 2MB/chunk) để vượt giới hạn 100MB của Cloudflare & Coolify Proxy
  if (pathname === '/api/admin/upload-book-chunk' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const folderName = String(body.folderName || 'Giao_Trinh_Moi').replace(/[^a-zA-Z0-9_-]/g, '_');
      const uploadId = String(body.uploadId || 'default').replace(/[^a-zA-Z0-9_-]/g, '');
      const chunkIndex = Number(body.chunkIndex || 0);
      const totalChunks = Number(body.totalChunks || 1);
      const chunkBase64 = body.chunkBase64 || '';

      const targetDir = path.join(BOOKS_DIR, folderName);
      fs.mkdirSync(targetDir, { recursive: true });
      const tempZip = path.join(DATA_DIR, 'uploads', `${folderName}_${uploadId}.zip`);

      if (chunkIndex === 0 && fs.existsSync(tempZip)) {
        try { fs.unlinkSync(tempZip); } catch (e) {}
      }

      if (chunkBase64) {
        const buf = Buffer.from(chunkBase64, 'base64');
        fs.appendFileSync(tempZip, buf);
      }

      // Khi đã nhận đủ mảnh cuối cùng -> Giải nén tự động bằng Python UTF-8 / CP437 Decoder (Giữ nguyên 100% tên thư mục con Tiếng Việt & Chữ Hán)
      if (chunkIndex + 1 >= totalChunks) {
        let extractNotice = 'Đã giải nén đầy đủ thư mục con & file MP3!';
        if (fs.existsSync(tempZip)) {
          try {
            execFileSync('python3', [
              '-c',
              `
import zipfile, sys, os, shutil

zip_path, target_dir = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(zip_path, 'r') as zf:
    for info in zf.infolist():
        fname = info.filename
        if not (info.flag_bits & 0x800):
            try:
                fname = fname.encode('cp437').decode('utf-8')
            except Exception:
                pass
        if fname.startswith('__MACOSX') or '/.DS_Store' in fname or fname.endswith('.DS_Store'):
            continue
        dest = os.path.normpath(os.path.join(target_dir, fname))
        if not dest.startswith(os.path.normpath(target_dir)):
            continue
        if info.is_dir() or info.filename.endswith('/'):
            os.makedirs(dest, exist_ok=True)
        else:
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with zf.open(info) as src, open(dest, 'wb') as dst:
                shutil.copyfileobj(src, dst)
`,
              tempZip,
              targetDir
            ]);
          } catch (pyErr) {
            try {
              execFileSync('unzip', ['-o', tempZip, '-d', targetDir]);
            } catch (uzErr) {
              extractNotice = 'Đã lưu file gốc vào thư mục.';
            }
          }
          try { fs.unlinkSync(tempZip); } catch (e) {}
        }

        // Xóa thư mục rác __MACOSX nếu có
        const macosxDir = path.join(targetDir, '__MACOSX');
        if (fs.existsSync(macosxDir)) {
          try { fs.rmSync(macosxDir, { recursive: true, force: true }); } catch (e) {}
        }

        // Nếu giải nén ra có 1 thư mục gốc bọc ngoài (ví dụ HSK1.zip giải nén ra HSK1/MP3...) thì dời toàn bộ file & thư mục con lên 1 cấp
        const items = fs.readdirSync(targetDir).filter(x => !x.startsWith('.') && x !== '__MACOSX');
        if (items.length === 1) {
          const singleSub = path.join(targetDir, items[0]);
          if (fs.statSync(singleSub).isDirectory()) {
            for (const subItem of fs.readdirSync(singleSub)) {
              if (subItem === '.DS_Store') continue;
              const oldP = path.join(singleSub, subItem);
              const newP = path.join(targetDir, subItem);
              if (!fs.existsSync(newP)) {
                try { fs.renameSync(oldP, newP); } catch (e) {}
              }
            }
            try { fs.rmSync(singleSub, { recursive: true, force: true }); } catch (e) {}
          }
        }

        const r2SyncInfo = await uploadLessonMediaFromBookToR2(folderName, null);
        return sendJson(res, 200, {
          success: true,
          completed: true,
          r2MediaSync: r2SyncInfo,
          message: `Hoàn tất tải lên, giải nén vào /books/${folderName} & tự động đẩy ${r2SyncInfo.uploadedCount} file MP3/Ảnh lên CDN (${r2SyncInfo.publicCdn})!`,
          booksPackages: scanMasterBooksDirectory()
        });
      }

      return sendJson(res, 200, {
        success: true,
        completed: false,
        chunkIndex,
        totalChunks
      });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Upload file .zip vào /books (Giữ tương thích ngược cho file nhỏ)
  if (pathname === '/api/admin/upload-book-zip' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const folderName = String(body.folderName || 'Giao_Trinh_Moi').replace(/[^a-zA-Z0-9_-]/g, '_');
      const targetDir = path.join(BOOKS_DIR, folderName);
      fs.mkdirSync(targetDir, { recursive: true });

      if (body.zipBase64) {
        const zipBuffer = Buffer.from(body.zipBase64, 'base64');
        const tempZip = path.join(DATA_DIR, 'uploads', `${folderName}_${Date.now()}.zip`);
        fs.writeFileSync(tempZip, zipBuffer);
        try { execFileSync('unzip', ['-o', tempZip, '-d', targetDir]); } catch (e) {}
        try { fs.unlinkSync(tempZip); } catch (e) {}
      } else {
        fs.writeFileSync(path.join(targetDir, `${folderName}.pdf`), 'PDF Content');
      }

      return sendJson(res, 200, {
        success: true,
        booksPackages: scanMasterBooksDirectory()
      });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Đổi tên (Sửa) thư mục trong /books
  if (pathname === '/api/admin/books/rename' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const oldName = path.basename(String(body.oldName || ''));
      const newName = String(body.newName || '').replace(/[^a-zA-Z0-9_-]/g, '_');
      if (!oldName || !newName) {
        return sendJson(res, 400, { error: 'Tên thư mục không hợp lệ.' });
      }
      const oldPath = path.join(BOOKS_DIR, oldName);
      const newPath = path.join(BOOKS_DIR, newName);
      if (!fs.existsSync(oldPath)) {
        return sendJson(res, 404, { error: 'Không tìm thấy thư mục cần đổi tên.' });
      }
      if (fs.existsSync(newPath)) {
        return sendJson(res, 400, { error: 'Tên thư mục mới đã tồn tại.' });
      }
      fs.renameSync(oldPath, newPath);
      return sendJson(res, 200, {
        success: true,
        booksPackages: scanMasterBooksDirectory()
      });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Xóa thư mục hoặc file lẻ trong /books để dọn dẹp dung lượng
  if (pathname === '/api/admin/books/delete' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const folderName = path.basename(String(body.folderName || ''));
      const fileName = body.fileName
        ? path.normalize(String(body.fileName)).replace(/^(\.\.(\/|\\|$))+/, '')
        : null;
      if (!folderName) {
        return sendJson(res, 400, { error: 'Thiếu tên thư mục cần xóa.' });
      }
      const targetFolder = path.join(BOOKS_DIR, folderName);
      if (!fs.existsSync(targetFolder)) {
        return sendJson(res, 404, { error: 'Thư mục không tồn tại.' });
      }

      if (fileName) {
        // Xóa 1 file cụ thể trong thư mục
        const targetFile = path.join(targetFolder, fileName);
        if (fs.existsSync(targetFile)) {
          fs.rmSync(targetFile, { recursive: true, force: true });
        }
      } else {
        // Nếu là symlink (như HSK1 gốc) thì chỉ gỡ symlink, nếu là thư mục thật trong /books thì xóa hẳn
        const lstat = fs.lstatSync(targetFolder);
        if (lstat.isSymbolicLink()) {
          fs.unlinkSync(targetFolder);
        } else {
          fs.rmSync(targetFolder, { recursive: true, force: true });
        }
      }

      return sendJson(res, 200, {
        success: true,
        booksPackages: scanMasterBooksDirectory()
      });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Phân tích & Xem trước Cấu trúc Khóa học (Course Blueprint Preview) từ thư mục /books trước khi bấm Tạo khóa học
  if (pathname === '/api/admin/preview-course-structure' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const { courseTitle, hskLevel, sourceBookFolder } = body;
      const packages = scanMasterBooksDirectory();
      const pkg = packages.find(p => p.folderName === sourceBookFolder) || packages[0] || {
        folderName: sourceBookFolder || 'HSK1',
        pdfCount: 5,
        pdfs: [],
        subFolders: [],
        mp3Count: 123
      };

      // Quét các tiền tố file MP3 (01-x, 02-x... 15-x, 16...) trong thư mục sách để chia chính xác số lượng bài học
      const folderPath = path.join(BOOKS_DIR, pkg.folderName);
      const lessonPrefixes = new Set();
      function collectMp3Prefixes(dir) {
        if (!fs.existsSync(dir)) return;
        let items = [];
        try { items = fs.readdirSync(dir); } catch (e) { return; }
        for (const it of items) {
          if (it.startsWith('.') || it === '__MACOSX') continue;
          const fp = path.join(dir, it);
          let st;
          try { st = fs.statSync(fp); } catch (e) { continue; }
          if (st.isDirectory()) collectMp3Prefixes(fp);
          else if (it.toLowerCase().endsWith('.mp3')) {
            const m = it.match(/^(\d{2})/);
            if (m && Number(m[1]) >= 1 && Number(m[1]) <= 40) {
              lessonPrefixes.add(Number(m[1]));
            }
          }
        }
      }
      collectMp3Prefixes(folderPath);

      const detectedLessonNumbers = lessonPrefixes.size > 0
        ? Array.from(lessonPrefixes).sort((a, b) => a - b)
        : Array.from({ length: 15 }, (_, i) => i + 1);

      const hsk1Template = JSON.parse(fs.readFileSync(COURSES_FILE, 'utf8')).courses[0];
      const isHsk2Preview = String(hskLevel || '').toUpperCase().includes('HSK 2');
      const proposedLessons = detectedLessonNumbers.map((num) => {
        const refH2 = isHsk2Preview ? HSK2_VIETNAMESE_CURRICULUM[num] : null;
        const ref = refH2 || hsk1Template.lessons.find(l => l.lessonNumber === num);
        const pad = String(num).padStart(2, '0');
        return {
          lessonNumber: num,
          title: ref ? ref.title : `第${num}课`,
          pinyin: ref ? ref.pinyin : `Dì ${num} kè`,
          vietnamese: ref ? ref.vietnamese : `Bài học số ${num} (${courseTitle || hskLevel})`,
          pdfPages: ref && ref.pdfPages ? ref.pdfPages : `SGK Tr.${num * 8 - 4}-${num * 8 + 3}`,
          audioFiles: `${pad}-1.mp3 .. ${pad}-4.mp3 (Tự động đẩy lên CDN)`,
          sessionsCount: num === 16 ? 1 : 3,
          skillsIncluded: num === 16
            ? 'Đề thi tổng kết (100% Giải thích Tiếng Việt: Nghe 20 câu + Đọc hiểu 20 câu)'
            : '6 Bước (100% Tiếng Việt): Từ vựng & Mẹo nhớ • Luyện nghe 0.75x • Truyện đọc hiểu • Video • Tập viết • Quiz'
        };
      });

      const totalSessions = proposedLessons.reduce((acc, l) => acc + l.sessionsCount, 0);

      return sendJson(res, 200, {
        success: true,
        blueprint: {
          courseTitle: courseTitle || `Khóa học ${hskLevel} (${pkg.folderName})`,
          hskLevel: hskLevel || 'HSK 1',
          sourceBookFolder: pkg.folderName,
          pdfCount: pkg.pdfCount,
          pdfs: pkg.pdfs,
          subFolders: pkg.subFolders,
          mp3Count: pkg.mp3Count,
          totalLessons: proposedLessons.length,
          totalSessions,
          estimatedVocab: proposedLessons.length * 10,
          recommendedAudioSpeed: hskLevel && hskLevel.includes('1') ? '0.75x (Kéo dài & đọc lặp 2 lần)' : '0.85x',
          proposedLessons
        }
      });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Tạo từng bài học theo tiến trình (Step-by-step Lesson Generator) để hiển thị Thanh tiến trình số bài đã tạo (1/N -> N/N)
  if (pathname === '/api/admin/generate-course-lesson-step' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const {
        courseId,
        courseTitle,
        hskLevel,
        sourceBookFolder,
        teacherVideoUrl,
        lessonNumber,
        totalLessons
      } = body;

      const coursesData = JSON.parse(fs.readFileSync(COURSES_FILE, 'utf8'));
      const hsk1Template = coursesData.courses[0];

      let targetCourse = coursesData.courses.find(c => c.id === courseId);
      if (!targetCourse) {
        targetCourse = {
          id: courseId || `course-${Date.now()}`,
          level: hskLevel || 'HSK 1',
          title: courseTitle || `Khóa học ${hskLevel}`,
          badge: hskLevel || 'HSK 1',
          totalVocab: (totalLessons || 15) * 10,
          totalLessons: totalLessons || 15,
          sourceFolder: sourceBookFolder || 'HSK1',
          lessons: []
        };
        coursesData.courses.push(targetCourse);
      }

      const num = Number(lessonNumber || 1);
      const refLesson = hsk1Template.lessons.find(l => l.lessonNumber === num);
      const pad = String(num).padStart(2, '0');

      // TỰ ĐỘNG ĐẨY CÁC FILE AUDIO (BÀI GIẢNG + BÀI TẬP) & ẢNH CỦA BÀI HỌC NÀY LÊN CLOUDFLARE R2 CDN
      const r2Media = await uploadLessonMediaFromBookToR2(sourceBookFolder || 'HSK1', num);
      const tbUrl1 = r2Media.uploadedUrls.textbookAudios[0] || `https://cdn.cinahsk.edu.vn/media/hsk1/textbook/${pad}-1.mp3`;
      const wbUrl1 = r2Media.uploadedUrls.workbookAudios[0] || `https://cdn.cinahsk.edu.vn/media/hsk1/workbook/${pad}-1.mp3`;

      // 1. Thử trích xuất PDF và gọi Gemini AI với lệnh ép buộc 100% Giải nghĩa Tiếng Việt
      const pdfSnippet = extractTextFromBookPdfForLesson(sourceBookFolder, num);
      const geminiViLesson = await generateVietnameseLessonWithGemini({
        hskLevel,
        courseTitle,
        sourceBookFolder,
        lessonNumber: num,
        pdfTextSnippet: pdfSnippet,
        tbUrl1,
        wbUrl1
      });

      let generatedLesson;
      if (geminiViLesson && geminiViLesson.title && Array.isArray(geminiViLesson.vocab) && geminiViLesson.vocab.length > 0) {
        generatedLesson = {
          id: `${targetCourse.id}-lesson-${num}`,
          lessonNumber: num,
          pdfPages: `SGK Tr.${num * 8 - 4}-${num * 8 + 3}`,
          sessionsCount: num === 16 ? 1 : 3,
          teacherVideoUrl: teacherVideoUrl || '',
          teacherNotes: '',
          xpReward: 150,
          status: 'published',
          ...geminiViLesson
        };
      } else if (String(hskLevel).toUpperCase().includes('HSK 2') && HSK2_VIETNAMESE_CURRICULUM[num]) {
        const h2 = HSK2_VIETNAMESE_CURRICULUM[num];
        const v0 = h2.vocab[0];
        generatedLesson = {
          id: `${targetCourse.id}-lesson-${num}`,
          lessonNumber: num,
          title: h2.title,
          pinyin: h2.pinyin,
          vietnamese: h2.vietnamese,
          funHook: `🐼 Giao tiếp thực tế HSK 2 — Bài ${num}: ${h2.vietnamese}!`,
          pdfPages: `SGK HSK 2 Tr.${num * 8 - 4}-${num * 8 + 3}`,
          sessionsCount: 3,
          teacherVideoUrl: teacherVideoUrl || '',
          xpReward: 160,
          status: 'published',
          vocab: h2.vocab.map(v => ({
            ...v,
            moreExamples: [
              { hanzi: v.exampleHanzi, pinyin: v.examplePinyin, meaning: v.exampleMeaning }
            ],
            audio: tbUrl1
          })),
          dialogues: [
            {
              id: `d-${targetCourse.id}-${num}`,
              title: `Bài khóa 1: ${h2.vietnamese}`,
              audioUrl: tbUrl1,
              workbookAudioUrl: wbUrl1,
              lines: h2.vocab.map((v, idx) => ({
                speaker: idx % 2 === 0 ? 'A' : 'B',
                hanzi: v.exampleHanzi,
                pinyin: v.examplePinyin,
                meaning: v.exampleMeaning
              }))
            }
          ],
          readingStory: {
            title: `📖 Truyện Ngắn Tương Tác HSK 2: ${h2.vietnamese}`,
            levelNote: `HSK 2 — Chạm vào từng từ chữ Hán để xem nghĩa tiếng Việt & nghe phát âm`,
            context: `Đọc đoạn hội thoại xoay quanh chủ đề "${h2.vietnamese}" và trả lời câu hỏi đọc hiểu:`,
            tokens: h2.vocab.map(v => ({ hz: v.hanzi, py: v.pinyin, vi: v.meaning })),
            fullTranslation: h2.vocab.map(v => v.exampleMeaning).join(' — '),
            question: `Trong bài học trên, từ 「${v0.hanzi}」 (${v0.pinyin}) có nghĩa tiếng Việt là gì?`,
            options: [v0.meaning, 'Đi máy bay', 'Bệnh viện'],
            correctIndex: 0
          },
          listeningDictation: {
            prompt: `🎧 Nghe băng ghi âm Bài ${num} và bắt đúng các từ vựng xuất hiện:`,
            audioUrl: tbUrl1,
            targetWords: h2.vocab.map(v => v.hanzi),
            distractorWords: ['飞机', '苹果']
          },
          slides: [
            {
              title: `Ngữ pháp trọng tâm Bài ${num}: ${h2.title}`,
              tag: 'Ngữ pháp HSK 2',
              content: `Mẫu câu giao tiếp cốt lõi: **${h2.title}** (${h2.pinyin}) — Nghĩa là: *${h2.vietnamese}*.`,
              tip: v0.mnemonic
            }
          ],
          writingChars: Array.from(v0.hanzi).map(ch => ({
            char: ch,
            pinyin: v0.pinyin,
            meaning: `${v0.meaning} (Chữ Hán trọng tâm)`,
            strokes: 7
          })),
          sentenceWriting: {
            levelTag: 'Luyện Viết Câu HSK 2',
            prompt: `✍️ Hãy viết từ/cụm từ chữ Hán mang nghĩa "${v0.meaning}":`,
            expectedHanzi: v0.hanzi,
            expectedPinyin: v0.pinyin,
            hint: `Gợi ý Pinyin: ${v0.pinyin}`
          },
          quizzes: [
            {
              id: `q-${targetCourse.id}-${num}`,
              type: 'listening_choice',
              prompt: `Nghe băng ghi âm gốc ${pad}-1.mp3 và chọn câu đúng với chủ đề "${h2.vietnamese}":`,
              audioUrl: tbUrl1,
              options: [
                `${h2.title} (${h2.vietnamese})`,
                '你好！(Xin chào!)',
                '谢谢你！(Cảm ơn bạn!)',
                '对不起！(Xin lỗi!)'
              ],
              correctIndex: 0,
              explanation: `Câu chủ đề của Bài ${num} là: ${h2.title} (${h2.vietnamese}).`
            }
          ]
        };
      } else if (refLesson) {
        // Chuyển đổi mọi đường dẫn /media/... còn sót trong bài mẫu sang URL tuyệt đối trên Cloudflare R2 CDN
        const clonedStr = JSON.stringify(refLesson).replace(/"\/media\/hsk1\//g, `"${r2Media.publicCdn}/media/hsk1/`);
        generatedLesson = {
          ...JSON.parse(clonedStr),
          id: `${targetCourse.id}-lesson-${num}`,
          teacherVideoUrl: teacherVideoUrl || refLesson.teacherVideoUrl || ''
        };
      } else {
        generatedLesson = {
          id: `${targetCourse.id}-lesson-${num}`,
          lessonNumber: num,
          title: `第${num}课：课程内容`,
          pinyin: `Dì ${num} kè`,
          vietnamese: `Bài ${num}: ${courseTitle}`,
          funHook: `🐼 Tình huống giao tiếp Bài ${num} trong bộ ${sourceBookFolder}!`,
          pdfPages: `Tr.${num * 8 - 4}-${num * 8 + 3}`,
          sessionsCount: 3,
          teacherVideoUrl: teacherVideoUrl || '',
          xpReward: 150,
          status: 'published',
          vocab: [
            {
              hanzi: "学习",
              pinyin: "xuéxí",
              meaning: "Học tập",
              partOfSpeech: "Động từ",
              radical: "子 (Tử)",
              mnemonic: "💡 Mẹo nhớ: Học (学) đi đôi với hành (习)!",
              exampleHanzi: "我们一起学习汉语。",
              examplePinyin: "Wǒmen yìqǐ xuéxí Hànyǔ.",
              exampleMeaning: "Chúng ta cùng nhau học tiếng Hán.",
              audio: tbUrl1
            }
          ],
          dialogues: [
            {
              id: `d-${targetCourse.id}-${num}`,
              title: `Bài khóa 1 (Băng ${pad}-1.mp3)`,
              audioUrl: tbUrl1,
              workbookAudioUrl: wbUrl1,
              lines: [
                { speaker: "A", hanzi: "你好！", pinyin: "Nǐ hǎo!", meaning: "Xin chào!" }
              ]
            }
          ],
          listeningDictation: {
            prompt: `🎧 Nghe băng ghi âm Bài ${num} (trên CDN) và bắt đúng từ vựng xuất hiện:`,
            audioUrl: tbUrl1,
            targetWords: ["学习"],
            distractorWords: ["再见", "飞机"]
          },
          slides: [
            {
              title: `Ngữ pháp trọng tâm Bài ${num}`,
              tag: hskLevel || 'HSK',
              content: `Trích xuất từ thư mục /books/${sourceBookFolder}.`,
              tip: "Luyện nghe ở tốc độ chậm 0.75x để nắm chắc phát âm."
            }
          ],
          writingChars: [
            { char: "学", pinyin: "xué", meaning: "Học (8 nét)", strokes: 8 }
          ],
          quizzes: [
            {
              id: `q-${targetCourse.id}-${num}`,
              type: "listening_choice",
              prompt: `Nghe băng ghi âm gốc ${pad}-1.mp3 (tải trực tiếp từ Cloudflare R2 CDN) và chọn đáp án đúng:`,
              audioUrl: tbUrl1,
              options: ["Học tập (学习)", "Cảm ơn (谢谢)", "Tạm biệt (再见)", "Xin lỗi (对不起)"],
              correctIndex: 0,
              explanation: "Đáp án đúng là 学习 (Học tập)."
            }
          ]
        };
      }

      const existingIdx = targetCourse.lessons.findIndex(l => l.lessonNumber === num);
      if (existingIdx >= 0) targetCourse.lessons[existingIdx] = generatedLesson;
      else targetCourse.lessons.push(generatedLesson);

      targetCourse.lessons.sort((a, b) => a.lessonNumber - b.lessonNumber);
      targetCourse.totalLessons = targetCourse.lessons.length;
      fs.writeFileSync(COURSES_FILE, JSON.stringify(coursesData, null, 2), 'utf8');

      return sendJson(res, 200, {
        success: true,
        courseId: targetCourse.id,
        lessonNumber: num,
        lessonTitle: `${generatedLesson.title} (${generatedLesson.vietnamese})`,
        createdCount: targetCourse.lessons.length,
        r2UploadedFilesCount: r2Media.uploadedCount,
        cdnBaseUrl: r2Media.publicCdn
      });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Tạo mới / Sửa / Xóa Nhóm Trình Độ (Level Groups: HSK 1, HSK 2, HSK 2 Giao Tiếp...)
  if (pathname === '/api/admin/level-groups/save' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const { id, name, badge, recommendedSpeed, description } = body;
      if (!name || !name.trim()) {
        return sendJson(res, 400, { error: 'Vui lòng nhập tên Nhóm trình độ!' });
      }
      const groups = getLevelGroups();
      const cleanId = id || name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const idx = groups.findIndex(g => g.id === cleanId);
      const item = {
        id: cleanId,
        name: name.trim(),
        badge: (badge || name).trim(),
        recommendedSpeed: Number(recommendedSpeed || 0.85),
        description: (description || '').trim()
      };
      if (idx >= 0) groups[idx] = item;
      else groups.push(item);

      saveLevelGroups(groups);
      return sendJson(res, 200, { success: true, levelGroups: groups });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  if (pathname === '/api/admin/level-groups/delete' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const groups = getLevelGroups().filter(g => g.id !== body.id);
      saveLevelGroups(groups);
      return sendJson(res, 200, { success: true, levelGroups: groups });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Sửa thông tin Khóa học (Đổi tên khóa học, Chuyển nhóm trình độ HSK 1-6, Sửa mô tả)
  if (pathname === '/api/admin/courses/update' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const { courseId, title, level, badge, description, sourceFolder } = body;
      const coursesData = JSON.parse(fs.readFileSync(COURSES_FILE, 'utf8'));
      const course = coursesData.courses.find(c => c.id === courseId);
      if (!course) return sendJson(res, 404, { error: 'Không tìm thấy khóa học!' });

      if (title) course.title = title.trim();
      if (level) course.level = level.trim();
      if (badge !== undefined) course.badge = badge.trim();
      if (description !== undefined) course.description = description.trim();
      if (sourceFolder) course.sourceFolder = sourceFolder;

      fs.writeFileSync(COURSES_FILE, JSON.stringify(coursesData, null, 2), 'utf8');
      return sendJson(res, 200, { success: true, courses: coursesData.courses });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Xóa một Khóa học hoặc Xóa một Bài học trong Khóa học
  if (pathname === '/api/admin/courses/delete' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const { courseId, lessonId } = body;
      const coursesData = JSON.parse(fs.readFileSync(COURSES_FILE, 'utf8'));

      if (lessonId) {
        // Xóa 1 bài học cụ thể trong khóa học
        const course = coursesData.courses.find(c => c.id === courseId);
        if (!course) return sendJson(res, 404, { error: 'Không tìm thấy khóa học!' });
        course.lessons = (course.lessons || []).filter(l => l.id !== lessonId);
        course.totalLessons = course.lessons.length;
      } else {
        // Xóa cả khóa học
        if (coursesData.courses.length <= 1 && coursesData.courses[0].id === courseId) {
          return sendJson(res, 400, { error: 'Hệ thống cần giữ lại ít nhất 1 khóa học gốc. Bạn có thể tạo khóa học mới trước khi xóa khóa này!' });
        }
        coursesData.courses = coursesData.courses.filter(c => c.id !== courseId);
      }

      fs.writeFileSync(COURSES_FILE, JSON.stringify(coursesData, null, 2), 'utf8');
      return sendJson(res, 200, { success: true, courses: coursesData.courses });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Kiểm tra & Đẩy trực tiếp dữ liệu khóa học lên Cloudflare R2 Storage
  if (pathname === '/api/admin/r2/test-push' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const coursesData = JSON.parse(fs.readFileSync(COURSES_FILE, 'utf8'));
      const payloadBuf = Buffer.from(JSON.stringify({
        syncedAt: new Date().toISOString(),
        website: 'https://cinahsk.edu.vn',
        levelGroups: getLevelGroups(),
        coursesCount: coursesData.courses.length,
        courses: coursesData.courses
      }, null, 2));

      const r2Result = await uploadBufferToCloudflareR2('courses/cinahsk-catalog.json', payloadBuf, 'application/json');
      return sendJson(res, 200, {
        success: r2Result.ok,
        r2Result
      });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Tạo khóa học mới từ /books
  if (pathname === '/api/admin/create-course' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const { courseTitle, hskLevel, sourceBookFolder, teacherVideoUrl } = body;
      const coursesData = JSON.parse(fs.readFileSync(COURSES_FILE, 'utf8'));

      const newCourseId = `course-${Date.now()}`;
      const newCourse = {
        id: newCourseId,
        level: hskLevel || 'HSK 1',
        title: courseTitle || `Khóa học ${hskLevel}`,
        badge: hskLevel,
        totalVocab: 150,
        totalLessons: 1,
        sourceFolder: sourceBookFolder || 'HSK1',
        lessons: [
          {
            id: `${newCourseId}-lesson-1`,
            lessonNumber: 1,
            title: "第一课：课程导入",
            pinyin: "Dì yī kè: Kèchéng dǎorù",
            vietnamese: `Bài 1: ${courseTitle}`,
            funHook: `🐼 Tình huống thực tế: Làm quen và phản xạ giao tiếp tự nhiên trong chủ đề "${courseTitle}"!`,
            pdfPages: "Tr.1-8",
            sessionsCount: 3,
            teacherVideoUrl: teacherVideoUrl || "",
            teacherNotes: "",
            xpReward: 150,
            status: "published",
            vocab: [
              {
                hanzi: "学习",
                pinyin: "xuéxí",
                meaning: "Học tập",
                partOfSpeech: "Động từ",
                radical: "子 (Tử)",
                mnemonic: "💡 Mẹo nhớ: Chữ 学 (Học - đứa trẻ 子 dưới mái nhà) ghép với 习 (Tập - đôi cánh chim non tập bay) -> Học phải đi đôi với hành chính là HỌC TẬP (学习)!",
                exampleHanzi: "我们一起学习汉语。",
                examplePinyin: "Wǒmen yìqǐ xuéxí Hànyǔ.",
                exampleMeaning: "Chúng ta cùng nhau học tiếng Hán.",
                moreExamples: [
                  { hanzi: "我们一起学习汉语。", pinyin: "Wǒmen yìqǐ xuéxí Hànyǔ.", meaning: "Chúng ta cùng nhau học tiếng Hán." },
                  { hanzi: "你喜欢学习什么？", pinyin: "Nǐ xǐhuan xuéxí shénme?", meaning: "Bạn thích học cái gì?" },
                  { hanzi: "我在学习写汉字呢。", pinyin: "Wǒ zài xuéxí xiě Hànzì ne.", meaning: "Mình đang học viết chữ Hán đấy." }
                ],
                audio: "/media/hsk1/textbook/01-1.mp3"
              }
            ],
            readingStory: {
              title: `📖 Truyện Ngắn Tương Tác: ${courseTitle}`,
              levelNote: `${hskLevel} — Chạm vào từng từ chữ Hán để xem nghĩa & phát âm`,
              context: "Đọc đoạn hội thoại thực tế dưới đây và trả lời câu hỏi đọc hiểu:",
              tokens: [
                { hz: "你好", py: "nǐ hǎo", vi: "Xin chào" },
                { hz: "！", py: "", vi: "" },
                { hz: "我们", py: "wǒmen", vi: "Chúng ta" },
                { hz: "一起", py: "yìqǐ", vi: "cùng nhau" },
                { hz: "学习", py: "xuéxí", vi: "học tập" },
                { hz: "汉语", py: "Hànyǔ", vi: "tiếng Hán" },
                { hz: "！", py: "", vi: "" }
              ],
              fullTranslation: "Xin chào! Chúng ta cùng nhau học tiếng Hán nhé!",
              question: "Trong câu chuyện trên, mọi người đang rủ nhau cùng làm gì?",
              options: ["Cùng nhau học tiếng Hán (一起学习汉语)", "Đi uống trà", "Đi mua quần áo"],
              correctIndex: 0
            },
            listeningDictation: {
              prompt: "🎧 Nghe băng ghi âm (có thể chọn tốc độ Chậm 0.75x) và bắt đúng từ vựng xuất hiện:",
              audioUrl: "/media/hsk1/textbook/01-1.mp3",
              targetWords: ["你好"],
              distractorWords: ["再见", "飞机"]
            },
            sentenceWriting: {
              levelTag: `Luyện Viết Câu ${hskLevel}`,
              prompt: "✍️ Hãy viết cụm từ chữ Hán mang nghĩa 'Học tập':",
              expectedHanzi: "学习",
              expectedPinyin: "xuéxí",
              hint: "Gồm 2 chữ: 学 + 习 (xuéxí)"
            },
            dialogues: [
              {
                id: `d-${Date.now()}`,
                title: "Bài khóa 1",
                audioUrl: "/media/hsk1/textbook/01-1.mp3",
                lines: [
                  { speaker: "A", hanzi: "你好！欢迎学习汉语！", pinyin: "Nǐ hǎo! Huānyíng xuéxí Hànyǔ!", meaning: "Xin chào! Chào mừng học tiếng Hán!" }
                ]
              }
            ],
            slides: [
              {
                title: "Ngữ pháp trọng tâm",
                tag: hskLevel,
                content: `Nội dung bài giảng trích xuất từ /books/${sourceBookFolder}.`,
                tip: "Luyện tập đầy đủ các phần Từ vựng, Hội thoại, Tập viết và Bài tập."
              }
            ],
            writingChars: [
              { char: "学", pinyin: "xué", meaning: "Học (8 nét)", strokes: 8 },
              { char: "习", pinyin: "xí", meaning: "Tập (3 nét)", strokes: 3 }
            ],
            quizzes: [
              {
                id: `q-${Date.now()}`,
                type: "multiple_choice",
                prompt: "Từ 「学习」(xuéxí) có nghĩa là gì?",
                options: ["Học tập", "Cảm ơn", "Tạm biệt", "Xin lỗi"],
                correctIndex: 0,
                explanation: "学习 (xuéxí) nghĩa là học tập."
              }
            ]
          }
        ]
      };

      coursesData.courses.push(newCourse);
      fs.writeFileSync(COURSES_FILE, JSON.stringify(coursesData, null, 2), 'utf8');

      return sendJson(res, 200, { success: true, course: newCourse });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Cập nhật chỉnh sửa bài học
  if (pathname === '/api/admin/update-lesson' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const { courseId, lessonId, updatedLesson } = body;
      const coursesData = JSON.parse(fs.readFileSync(COURSES_FILE, 'utf8'));

      const course = coursesData.courses.find(c => c.id === (courseId || 'hsk1')) || coursesData.courses[0];
      const lessonIdx = course.lessons.findIndex(l => l.id === lessonId);
      if (lessonIdx === -1) return sendJson(res, 404, { error: 'Lesson not found' });

      course.lessons[lessonIdx] = {
        ...course.lessons[lessonIdx],
        ...updatedLesson,
        status: 'published',
        lastReviewedAt: new Date().toISOString()
      };

      fs.writeFileSync(COURSES_FILE, JSON.stringify(coursesData, null, 2), 'utf8');
      await pushSyncToWordPress('lesson_reviewed_and_published', {
        courseId: course.id,
        lessonId,
        title: course.lessons[lessonIdx].title
      });

      return sendJson(res, 200, { success: true, lesson: course.lessons[lessonIdx] });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Super Admin: Đồng bộ Cloudflare R2 & WordPress
  if (pathname === '/api/admin/sync-wordpress' && req.method === 'POST') {
    if (!verifySuperAdminRequest(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await readJsonBody(req);
      const settings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
      if (body.wpUrl !== undefined) settings.wpSiteUrl = body.wpUrl.trim();
      if (body.r2BucketName !== undefined) {
        settings.r2Config = {
          bucketName: body.r2BucketName,
          publicCdnUrl: body.r2PublicCdnUrl || 'https://cdn.cinahsk.com',
          enabled: true
        };
      }
      fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8');

      const coursesData = JSON.parse(fs.readFileSync(COURSES_FILE, 'utf8'));
      const wpSyncResult = await pushSyncToWordPress('full_course_sync', {
        courseId: 'hsk1',
        lessonsCount: coursesData.courses[0].lessons.length
      });

      return sendJson(res, 200, {
        success: true,
        syncedAt: new Date().toISOString(),
        targetWordPress: settings.wpSiteUrl,
        r2Bucket: settings.r2Config?.bucketName,
        wpSyncResult
      });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  // API Phát âm thanh Tiếng Trung Neural Chuẩn Bản Xứ (Microsoft Edge-TTS: Xiaoxiao Nữ / Yunxi Nam + Cache ổ đĩa)
  if (pathname === '/api/tts' && req.method === 'GET') {
    const text = String(parsedUrl.query.text || '').trim().slice(0, 600);
    const slow = parsedUrl.query.slow === '1' || parsedUrl.query.slow === 'true';
    const voiceName = resolveEdgeVoice(parsedUrl.query.voice);
    const rateStr = resolveEdgeRate(parsedUrl.query.rate, slow);

    if (!text) {
      res.writeHead(400);
      return res.end('Missing text');
    }

    const cacheDir = path.join(DATA_DIR, 'audio');
    fs.mkdirSync(cacheDir, { recursive: true });
    const hashKey = crypto.createHash('md5').update(`edge|${voiceName}|${rateStr}|${text}`).digest('hex');
    const cachedMp3Path = path.join(cacheDir, `edge_${hashKey}.mp3`);

    if (fs.existsSync(cachedMp3Path) && fs.statSync(cachedMp3Path).size > 200) {
      return serveMediaFile(req, res, cachedMp3Path);
    }

    try {
      await generateEdgeTtsFile(text, voiceName, rateStr, cachedMp3Path);
      return serveMediaFile(req, res, cachedMp3Path);
    } catch (edgeErr) {
      console.warn('Edge-TTS fallback to Google TTS:', edgeErr.message);
      const ttsSpeed = slow ? '0.24' : '0.8';
      const googleTtsUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=zh-CN&ttsspeed=${ttsSpeed}&q=${encodeURIComponent(text)}`;

      https.get(googleTtsUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
        }
      }, (ttsRes) => {
        if (ttsRes.statusCode !== 200) {
          res.writeHead(502);
          return res.end('TTS upstream error');
        }
        const chunks = [];
        ttsRes.on('data', c => chunks.push(c));
        ttsRes.on('end', () => {
          const buf = Buffer.concat(chunks);
          res.writeHead(200, {
            'Content-Type': 'audio/mpeg',
            'Content-Length': buf.length,
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=86400'
          });
          res.end(buf);
        });
      }).on('error', (err) => {
        res.writeHead(500);
        res.end(err.message);
      });
      return;
    }
  }

  // Phục vụ file MP3 từ thư mục HSK1 / books hoặc tự động Redirect 302 sang Cloudflare R2 CDN nếu chạy trên Coolify
  if (pathname.startsWith('/media/hsk1/')) {
    const cdnRedirectUrl = `https://cdn.cinahsk.edu.vn${req.url}`;
    if (!fs.existsSync(HSK1_RAW_DIR)) {
      res.writeHead(302, {
        'Location': cdnRedirectUrl,
        'Access-Control-Allow-Origin': '*'
      });
      return res.end();
    }
    const dirs = fs.readdirSync(HSK1_RAW_DIR).filter(d => {
      const p = path.join(HSK1_RAW_DIR, d);
      return fs.existsSync(p) && fs.statSync(p).isDirectory();
    });
    if (pathname.startsWith('/media/hsk1/textbook/')) {
      const fileName = path.basename(pathname);
      const tbDir = dirs.find(d => d.normalize('NFC').toLowerCase().includes('giáo trình'));
      if (tbDir && fs.existsSync(path.join(HSK1_RAW_DIR, tbDir, fileName))) {
        return serveMediaFile(req, res, path.join(HSK1_RAW_DIR, tbDir, fileName));
      }
    } else if (pathname.startsWith('/media/hsk1/workbook/')) {
      const fileName = path.basename(pathname);
      const wbDir = dirs.find(d => d.normalize('NFC').toLowerCase().includes('bài tập'));
      if (wbDir && fs.existsSync(path.join(HSK1_RAW_DIR, wbDir, fileName))) {
        return serveMediaFile(req, res, path.join(HSK1_RAW_DIR, wbDir, fileName));
      }
    }
    res.writeHead(302, {
      'Location': cdnRedirectUrl,
      'Access-Control-Allow-Origin': '*'
    });
    return res.end();
  }

  // Chặn hoàn toàn đường dẫn /admin cũ và /admin.html trực tiếp (Trả về 404 để bảo mật)
  if (pathname === '/admin' || pathname === '/admin/' || pathname === '/admin.html') {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('404 Not Found');
  }

  // Route bảo mật riêng cho trang Quản trị Super Admin (/quantrivien)
  if (pathname === '/quantrivien' || pathname === '/quantrivien/') {
    const adminHtml = path.join(ROOT_DIR, 'public', 'admin.html');
    if (fs.existsSync(adminHtml)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return fs.createReadStream(adminHtml).pipe(res);
    }
  }

  // Phục vụ file tĩnh
  let staticFile = pathname === '/' ? '/index.html' : pathname;
  const fullStaticPath = path.join(ROOT_DIR, 'public', staticFile);

  if (fs.existsSync(fullStaticPath) && fs.statSync(fullStaticPath).isFile()) {
    const ext = path.extname(fullStaticPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'text/plain; charset=utf-8' });
    return fs.createReadStream(fullStaticPath).pipe(res);
  }

  const indexHtml = path.join(ROOT_DIR, 'public', 'index.html');
  if (fs.existsSync(indexHtml)) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return fs.createReadStream(indexHtml).pipe(res);
  }

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(`📜 CinaHSK Learning Platform & Super Admin Backend đang chạy:`);
  console.log(`👉 Giao diện Học Viên:   http://localhost:${PORT}`);
  console.log(`👉 Super Admin Backend: http://localhost:${PORT}/quantrivien`);
  console.log(`================================================================`);
});
