const fs = require('fs');
const path = require('path');

const COURSES_FILE = path.join(__dirname, 'data', 'courses', 'hsk1.json');
const rawData = JSON.parse(fs.readFileSync(COURSES_FILE, 'utf8'));
const course = rawData.courses[0];

// Kho Mẹo Nhớ Vui (Fun Mnemonics), Truyện Đọc Tương Tác (Interactive Reading Stories),
// Thử Thách Nghe Bắt Từ (Listening Catch) & Viết Câu Theo Cấp Độ (Level Writing) cho toàn bộ 16 Chương HSK 1
const FUN_ENRICHMENTS = {
  1: {
    funHook: "🐼 Chào hỏi kiểu người bản xứ: Đừng chỉ nói 'Nỉ hảo' cứng nhắc, hãy xem cách người Trung Quốc biến âm cực mượt!",
    vocabMnemonics: {
      "你": "💡 Mẹo nhớ: Bên trái là bộ Nhân đứng 亻(một người đang đứng), bên phải là chữ 尔 (nhỏ bé) -> Người đứng đối diện với mình chính là BẠN (你)!",
      "好": "💡 Mẹo nhớ kinh điển: Chữ Nữ 女 (con gái) đứng cạnh chữ Tử 子 (con trai). Thời xưa một gia đình có đủ cả nếp lẫn tẻ (1 gái + 1 trai) chính là điều TỐT ĐẸP (好) nhất!",
      "您": "💡 Mẹo nhớ: Đặt chữ Bạn (你) lên trên trái tim (bộ Tâm 心 ở dưới) -> Tôn trọng người đối diện từ tận đáy lòng chính là NGÀI / THẦY CÔ (您)!",
      "你们": "💡 Mẹo nhớ: Thêm cánh cửa 门 và người 亻(们) vào sau chữ 你 -> Cả một nhóm người bước qua cửa: CÁC BẠN (你们)!",
      "对不起": "💡 Tình huống thực tế: Khi vô tình giẫm vào chân ai đó trên tàu điện ngầm Bắc Kinh, câu đầu tiên bật ra luôn là 'Tuây pu chỉ!' (对不起!).",
      "没关系": "💡 Tình huống thực tế: Câu thần chú lịch sự đáp lại mọi lời xin lỗi kèm một nụ cười nhẹ: 'Mấy quan xi!' (没关系!)."
    },
    extraExamples: {
      "你": [
        { hanzi: "你好，我是安迪！", pinyin: "Nǐ hǎo, wǒ shì Āndí!", meaning: "Xin chào, mình là Andy!" },
        { hanzi: "你身体好吗？", pinyin: "Nǐ shēntǐ hǎo ma?", meaning: "Sức khỏe của bạn có tốt không?" }
      ],
      "好": [
        { hanzi: "太好了！", pinyin: "Tài hǎo le!", meaning: "Tốt quá rồi! / Tuyệt vời quá!" },
        { hanzi: "晚上好！", pinyin: "Wǎnshang hǎo!", meaning: "Chào buổi tối!" }
      ]
    },
    readingStory: {
      title: "📖 Truyện Ngắn Tương Tác: Buổi Đầu Đến Lớp Hán Ngữ",
      levelNote: "HSK 1 (Chạm vào từng từ chữ Hán để xem nghĩa & phát âm ngay!)",
      context: "Sáng thứ Hai tại trường Đại học Bắc Kinh, Minh An lần đầu gặp thầy giáo Vương và các bạn cùng lớp...",
      tokens: [
        { hz: "老师", py: "lǎoshī", vi: "Thầy giáo" },
        { hz: "，", py: "", vi: "" },
        { hz: "您好", py: "nín hǎo", vi: "Em chào thầy ạ (kính trọng)" },
        { hz: "！", py: "", vi: "" },
        { hz: "你们好", py: "nǐmen hǎo", vi: "Chào các bạn" },
        { hz: "！", py: "", vi: "" },
        { hz: "对不起", py: "duìbuqǐ", vi: "Xin lỗi (vì vào muộn)" },
        { hz: "！", py: "", vi: "" },
        { hz: "老师", py: "lǎoshī", vi: "Thầy giáo" },
        { hz: "说", py: "shuō", vi: "nói" },
        { hz: "：", py: "", vi: "" },
        { hz: "没关系", py: "méi guānxi", vi: "Không sao đâu" },
        { hz: "，", py: "", vi: "" },
        { hz: "请坐", py: "qǐng zuò", vi: "Mời ngồi" },
        { hz: "！", py: "", vi: "" }
      ],
      fullTranslation: "Em chào thầy ạ! Chào các bạn! Xin lỗi (em tới trễ)! Thầy giáo mỉm cười nói: Không sao đâu, mời em ngồi!",
      question: "Trong câu chuyện trên, tại sao Minh An lại dùng 「您好」 khi chào thầy giáo?",
      options: [
        "Vì thầy giáo là người lớn tuổi / cấp trên nên dùng 您 (nín) để kính trọng",
        "Vì có nhiều thầy giáo trong lớp",
        "Vì Minh An muốn nói lời xin lỗi"
      ],
      correctIndex: 0
    },
    listeningDictation: {
      prompt: "🎧 Nghe băng gốc 01-3.mp3 (có thể bật chế độ Chậm 0.75x) và bấm chọn đúng các chữ Hán bạn nghe được theo thứ tự:",
      audioUrl: "/media/hsk1/textbook/01-3.mp3",
      targetWords: ["对不起", "没关系"],
      distractorWords: ["你好", "谢谢", "再见"]
    },
    sentenceWriting: {
      levelTag: "Luyện Viết Câu HSK 1",
      prompt: "✍️ Thử thách Viết Câu Thực Tế: Một người bạn vô tình làm rơi bút của bạn và nói 「对不起！」. Bạn hãy gõ (hoặc chọn thẻ chữ) để viết câu đáp lại lịch sự:",
      expectedHanzi: "没关系",
      expectedPinyin: "méi guānxi",
      hint: "Gồm 3 chữ Hán: 没 + 关 + 系 (Không sao đâu)"
    }
  },
  2: {
    funHook: "🍵 Văn hóa cảm ơn ở Trung Quốc: Khi ai đó khen bạn hoặc giúp bạn, nói 'Bú kèqi' (Đừng khách sáo) như thế nào cho tự nhiên?",
    vocabMnemonics: {
      "谢谢": "💡 Mẹo nhớ: Có bộ Ngôn 讠(lời nói) + chữ Thân 身 (cơ thể cúi xuống) + chữ Thốn 寸 (chừng mực) -> Dùng lời nói và cúi mình lễ phép để CẢM ƠN (谢谢)!",
      "不": "💡 Mẹo nhớ: Giống hình một chú chim bay thẳng lên trời chạm trần không bay tiếp được nữa -> KHÔNG (不)!",
      "不客气": "💡 Mẹo nhớ: 客 là Khách, 气 là Khí chất/Khách sáo. 不客气 = Đừng giữ vẻ khách sáo như người lạ nữa!",
      "再见": "💡 Mẹo nhớ: 再 (Tái - một lần nữa) + 见 (Kiến - nhìn thấy/gặp gỡ) = Hẹn gặp lại lần nữa (TẠM BIỆT)!"
    },
    readingStory: {
      title: "📖 Truyện Ngắn Tương Tác: Quán Trà Phố Cổ",
      levelNote: "HSK 1 (Chạm vào từng cụm chữ Hán để giải nghĩa tức thì)",
      context: "Tại một quán trà ở Hàng Châu, cô chủ quán rót mời khách một chén trà Long Tỉnh thơm ngát...",
      tokens: [
        { hz: "您好", py: "nín hǎo", vi: "Chào quý khách" },
        { hz: "，", py: "", vi: "" },
        { hz: "请喝茶", py: "qǐng hē chá", vi: "Mời uống trà" },
        { hz: "！", py: "", vi: "" },
        { hz: "谢谢你", py: "xièxie nǐ", vi: "Cảm ơn bạn" },
        { hz: "！", py: "", vi: "" },
        { hz: "不客气", py: "bú kèqi", vi: "Đừng khách sáo" },
        { hz: "！", py: "", vi: "" },
        { hz: "再见", py: "zàijiàn", vi: "Tạm biệt / Hẹn gặp lại" },
        { hz: "！", py: "", vi: "" }
      ],
      fullTranslation: "Chào quý khách, mời thưởng trà! Cảm ơn bạn nhé! Đừng khách sáo ạ! Tạm biệt!",
      question: "Khi khách nói 「谢谢你！」, cô chủ quán đã đáp lại bằng câu nào?",
      options: ["不客气！(Đừng khách sáo!)", "对不起！(Xin lỗi!)", "你好！(Xin chào!)"],
      correctIndex: 0
    },
    listeningDictation: {
      prompt: "🎧 Nghe băng gốc 02-2.mp3 và bắt đúng 2 câu hội thoại xuất hiện trong băng:",
      audioUrl: "/media/hsk1/textbook/02-2.mp3",
      targetWords: ["谢谢你", "不客气"],
      distractorWords: ["对不起", "没关系", "你们好"]
    },
    sentenceWriting: {
      levelTag: "Luyện Viết Câu HSK 1",
      prompt: "✍️ Khi ra về và muốn chào tạm biệt thầy cô/bạn bè, bạn viết 2 chữ Hán nào?",
      expectedHanzi: "再见",
      expectedPinyin: "zàijiàn",
      hint: "Gồm 2 chữ: 再 (tái) + 见 (kiến)"
    }
  }
};

// Tự động làm giàu toàn bộ 16 Chương với Mẹo nhớ, Truyện đọc tương tác, Luyện nghe bắt từ & Viết câu
course.lessons = course.lessons.map((lesson) => {
  const num = lesson.lessonNumber;
  const custom = FUN_ENRICHMENTS[num];

  // 1. Bổ sung Mẹo nhớ (Mnemonic) & thêm câu ví dụ sinh động cho từng từ vựng
  const enrichedVocab = (lesson.vocab || []).map((v) => {
    const mnemonic = custom?.vocabMnemonics?.[v.hanzi] ||
      `💡 Mẹo nhớ nhanh: Chữ 「${v.hanzi}」 (${v.pinyin}) có ${v.radical || 'cấu trúc cân đối'}, gắn liền với nghĩa "${v.meaning}". Hãy đọc to câu ví dụ 「${v.exampleHanzi}」 3 lần để nhớ phản xạ!`;
    const extraEx = custom?.extraExamples?.[v.hanzi] || [
      {
        hanzi: v.exampleHanzi,
        pinyin: v.examplePinyin,
        meaning: v.exampleMeaning
      },
      {
        hanzi: `我学「${v.hanzi}」这个词。`,
        pinyin: `Wǒ xué "${v.pinyin}" zhège cí.`,
        meaning: `Tôi học từ "${v.meaning}" (${v.hanzi}) này.`
      }
    ];
    return {
      ...v,
      mnemonic,
      moreExamples: extraEx
    };
  });

  // 2. Tạo Truyện Ngắn Tương Tác (Interactive Reading Comprehension) cho từng bài
  const firstDialogue = (lesson.dialogues && lesson.dialogues[0]) || { lines: [] };
  const autoTokens = [];
  for (const v of enrichedVocab) {
    autoTokens.push({ hz: v.hanzi, py: v.pinyin, vi: v.meaning });
    autoTokens.push({ hz: " • ", py: "", vi: "" });
  }

  const readingStory = custom?.readingStory || {
    title: `📖 Truyện Đọc Tương Tác Bài ${num}: ${lesson.title} (${lesson.vietnamese})`,
    levelNote: "HSK 1 — Chạm vào bất kỳ từ chữ Hán nào bên dưới để bật Pinyin, Nghĩa & Giọng đọc!",
    context: `Tình huống thực tế tại Bắc Kinh xoay quanh chủ đề "${lesson.vietnamese}":`,
    tokens: enrichedVocab.flatMap((v, idx) => [
      { hz: v.exampleHanzi, py: v.examplePinyin, vi: v.exampleMeaning },
      idx < enrichedVocab.length - 1 ? { hz: "  ", py: "", vi: "" } : null
    ]).filter(Boolean),
    fullTranslation: enrichedVocab.map(v => v.exampleMeaning).join(" — "),
    question: `Trong đoạn văn bài "${lesson.title}" trên, câu 「${enrichedVocab[0]?.exampleHanzi || lesson.title}」 mang ý nghĩa gì?`,
    options: [
      enrichedVocab[0]?.exampleMeaning || lesson.vietnamese,
      "Chúc bạn thượng lộ bình an!",
      "Hôm nay trời mưa rất to."
    ],
    correctIndex: 0
  };

  // 3. Tạo Thử thách Luyện Nghe Bắt Từ (Active Listening Dictation + Slow Speed 0.75x)
  const listeningDictation = custom?.listeningDictation || {
    prompt: `🎧 Nghe băng ghi âm gốc của Bài ${num} (có nút nghe chậm 0.75x cho người mới) và bấm chọn các từ xuất hiện trong bài:`,
    audioUrl: firstDialogue.audioUrl || `/media/hsk1/textbook/${String(num).padStart(2, '0')}-1.mp3`,
    targetWords: enrichedVocab.slice(0, 3).map(v => v.hanzi),
    distractorWords: ["飞机", "出租车", "苹果"].filter(w => !enrichedVocab.some(v => v.hanzi === w))
  };

  // 4. Tạo Thử thách Luyện Viết Câu Theo Cấp Độ (Level-Appropriate Sentence Writing)
  const sentenceWriting = custom?.sentenceWriting || {
    levelTag: "Luyện Viết Cụm Từ & Câu HSK 1",
    prompt: `✍️ Từ nghĩa tiếng Việt: "${lesson.vietnamese}", bạn hãy gõ chữ Hán (hoặc bấm ghép các chữ gợi ý) để viết thành câu "${lesson.title}":`,
    expectedHanzi: lesson.title.replace(/[？?！!。]/g, ''),
    expectedPinyin: lesson.pinyin,
    hint: `Gợi ý Pinyin: ${lesson.pinyin}`
  };

  return {
    ...lesson,
    funHook: custom?.funHook || `🐼 Tình huống thực tế Bài ${num}: Học xong bài "${lesson.title}", bạn có thể tự tin nói "${lesson.vietnamese}" tự nhiên như người bản xứ!`,
    vocab: enrichedVocab,
    readingStory,
    listeningDictation,
    sentenceWriting
  };
});

fs.writeFileSync(COURSES_FILE, JSON.stringify(rawData, null, 2), 'utf8');
console.log('✅ Đã nâng cấp toàn bộ 16 Chương HSK 1 với Mẹo nhớ vui, Truyện Đọc Tương Tác, Luyện Nghe Bắt Từ (0.75x) & Luyện Viết Câu!');
