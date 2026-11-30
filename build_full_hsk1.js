const fs = require('fs');
const path = require('path');

const OUT_FILE = path.join(__dirname, 'data', 'courses', 'hsk1.json');

// Toàn bộ 15 Bài học chuẩn Giáo trình HSK 1 (HSK Standard Course 1) + Bài 16 Đề Thi Thử
// Mỗi bài (Lesson) được chia thành 3 Buổi học (Study Sessions):
//   - Buổi A (Khởi động & Ngữ âm - Từ vựng - Tập viết bút lông): 20 phút
//   - Buổi B (Đàm thoại SGK & Cẩm nang Ngữ pháp): 20 phút
//   - Buổi C (Luyện nghe Sách Bài Tập & Khoa trường Khảo thí): 20 phút
// -> Tổng cộng: 15 Bài Chính + 1 Đề Thi Tổng Kết = 16 Chương = 46 Buổi Học (Sessions)!

const HSK1_LESSONS = [
  {
    lessonNumber: 1,
    title: "你好",
    pinyin: "Nǐ hǎo",
    vietnamese: "Xin chào!",
    pdfPages: "SGK Tr.4-10 | SBT Tr.1-7",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 1 (20p): Thanh mẫu, Vận mẫu, 4 Thanh điệu & Từ vựng chào hỏi",
      "Buổi 2 (20p): 3 Bài khóa giao tiếp + Biến điệu hai Thanh 3 (你好 -> ní hǎo)",
      "Buổi 3 (20p): Bút nghiên tập viết (一, 二, 三, 你, 好) & Khảo thí Nghe SBT 01-1..01-5.mp3"
    ],
    xpReward: 120,
    vocab: [
      { hanzi: "你", pinyin: "nǐ", meaning: "Bạn, anh, chị (ngôi thứ 2 số ít)", partOfSpeech: "Đại từ", radical: "亻(Nhân đứng)", exampleHanzi: "你好！", examplePinyin: "Nǐ hǎo!", exampleMeaning: "Xin chào bạn!", audio: "/media/hsk1/textbook/01-1.mp3" },
      { hanzi: "好", pinyin: "hǎo", meaning: "Tốt, khỏe, hay", partOfSpeech: "Tính từ", radical: "女 (Nữ)", exampleHanzi: "你好吗？", examplePinyin: "Nǐ hǎo ma?", exampleMeaning: "Bạn có khỏe không?", audio: "/media/hsk1/textbook/01-1.mp3" },
      { hanzi: "您", pinyin: "nín", meaning: "Ngài, ông, bà, thầy cô (kính trọng)", partOfSpeech: "Đại từ", radical: "心 (Tâm)", exampleHanzi: "您好！", examplePinyin: "Nín hǎo!", exampleMeaning: "Chào thầy/cô ạ!", audio: "/media/hsk1/textbook/01-2.mp3" },
      { hanzi: "你们", pinyin: "nǐmen", meaning: "Các bạn, các anh chị (số nhiều)", partOfSpeech: "Đại từ", radical: "亻(Nhân đứng)", exampleHanzi: "你们好！", examplePinyin: "Nǐmen hǎo!", exampleMeaning: "Chào các bạn!", audio: "/media/hsk1/textbook/01-2.mp3" },
      { hanzi: "对不起", pinyin: "duìbuqǐ", meaning: "Xin lỗi", partOfSpeech: "Động từ", radical: "寸 (Thốn)", exampleHanzi: "对不起！", examplePinyin: "Duìbuqǐ!", exampleMeaning: "Xin lỗi!", audio: "/media/hsk1/textbook/01-3.mp3" },
      { hanzi: "没关系", pinyin: "méi guānxi", meaning: "Không sao đâu, không có gì", partOfSpeech: "Cụm từ", radical: "氵(Chấm thủy)", exampleHanzi: "没关系！", examplePinyin: "Méi guānxi!", exampleMeaning: "Không sao đâu!", audio: "/media/hsk1/textbook/01-3.mp3" }
    ],
    dialogues: [
      {
        id: "d1-1", title: "Bài khóa 1: Chào hỏi thông thường", audioUrl: "/media/hsk1/textbook/01-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/01-1.mp3",
        lines: [
          { speaker: "A", hanzi: "你好！", pinyin: "Nǐ hǎo!", meaning: "Xin chào!" },
          { speaker: "B", hanzi: "你好！", pinyin: "Nǐ hǎo!", meaning: "Xin chào!" }
        ]
      },
      {
        id: "d1-2", title: "Bài khóa 2: Chào kính trọng & số nhiều", audioUrl: "/media/hsk1/textbook/01-2.mp3", workbookAudioUrl: "/media/hsk1/workbook/01-2.mp3",
        lines: [
          { speaker: "A", hanzi: "您好！", pinyin: "Nín hǎo!", meaning: "Em chào thầy/cô ạ!" },
          { speaker: "B", hanzi: "你们好！", pinyin: "Nǐmen hǎo!", meaning: "Chào các em!" }
        ]
      },
      {
        id: "d1-3", title: "Bài khóa 3: Xin lỗi và đáp lễ", audioUrl: "/media/hsk1/textbook/01-3.mp3", workbookAudioUrl: "/media/hsk1/workbook/01-3.mp3",
        lines: [
          { speaker: "A", hanzi: "对不起！", pinyin: "Duìbuqǐ!", meaning: "Xin lỗi!" },
          { speaker: "B", hanzi: "没关系！", pinyin: "Méi guānxi!", meaning: "Không sao đâu!" }
        ]
      }
    ],
    slides: [
      {
        title: "1. Công thức chào hỏi cốt lõi trong Hán ngữ",
        tag: "Giao tiếp Nhập môn",
        content: "Ghép **Đại từ nhân xưng + 好 (hǎo - tốt/khỏe)**:\n• **你好 (Nǐ hǎo):** Chào bạn.\n• **您好 (Nín hǎo):** Chào ngài/thầy cô (có bộ Tâm 心 ở dưới).\n• **你们好 (Nǐmen hǎo):** Chào các bạn (thêm 们 chỉ số nhiều).",
        tip: "Khi hai âm tiết Thanh 3 đi liền nhau (你 nǐ + 好 hǎo), chữ đầu tiên đọc biến điệu thành Thanh 2: ní hǎo!"
      }
    ],
    writingChars: [
      { char: "你", pinyin: "nǐ", meaning: "Bạn (7 nét)", strokes: 7 },
      { char: "好", pinyin: "hǎo", meaning: "Tốt, khỏe (6 nét)", strokes: 6 },
      { char: "您", pinyin: "nín", meaning: "Ngài (11 nét)", strokes: 11 },
      { char: "们", pinyin: "men", meaning: "Các, chúng (5 nét)", strokes: 5 },
      { char: "一", pinyin: "yī", meaning: "Số một (1 nét ngang)", strokes: 1 },
      { char: "二", pinyin: "èr", meaning: "Số hai (2 nét ngang)", strokes: 2 },
      { char: "三", pinyin: "sān", meaning: "Số ba (3 nét ngang)", strokes: 3 }
    ],
    quizzes: [
      { id: "q1-1", type: "listening_choice", prompt: "Nghe băng ghi âm gốc 01-2.mp3 và chọn câu đúng:", audioUrl: "/media/hsk1/textbook/01-2.mp3", options: ["你好！", "您好！— 你们好！", "对不起！— 没关系！", "谢谢！"], correctIndex: 1, explanation: "Băng 01-2.mp3 đọc lời chào kính trọng 'Nín hǎo!' và đáp lại số nhiều 'Nǐmen hǎo!'." },
      { id: "q1-2", type: "sentence_order", prompt: "Sắp xếp các thẻ chữ Hán thành câu 'Chào các bạn!':", words: ["好", "你们", "！"], correctOrder: ["你们", "好", "！"], explanation: "Công thức: 你们 (Các bạn) + 好 (Tốt/Khỏe) = 你们好！" }
    ]
  },
  {
    lessonNumber: 2,
    title: "谢谢你",
    pinyin: "Xièxie nǐ",
    vietnamese: "Cảm ơn bạn!",
    pdfPages: "SGK Tr.11-17 | SBT Tr.8-14",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 4 (20p): Thanh nhẹ (Khinh thanh) & Từ vựng Cảm ơn - Tạm biệt",
      "Buổi 5 (20p): 3 Bài khóa + Quy tắc biến điệu của chữ 不 (bù -> bú)",
      "Buổi 6 (20p): Bút nghiên tập viết (谢, 不, 客, 气, 见) & Nghe SBT 02-1..02-5.mp3"
    ],
    xpReward: 120,
    vocab: [
      { hanzi: "谢谢", pinyin: "xièxie", meaning: "Cảm ơn", partOfSpeech: "Động từ", radical: "讠(Ngôn)", exampleHanzi: "谢谢你！", examplePinyin: "Xièxie nǐ!", exampleMeaning: "Cảm ơn bạn!", audio: "/media/hsk1/textbook/02-1.mp3" },
      { hanzi: "不", pinyin: "bù", meaning: "Không", partOfSpeech: "Phó từ", radical: "一 (Nhất)", exampleHanzi: "不谢！", examplePinyin: "Bú xiè!", exampleMeaning: "Không có gì!", audio: "/media/hsk1/textbook/02-1.mp3" },
      { hanzi: "不客气", pinyin: "bú kèqi", meaning: "Đừng khách sáo, không có chi", partOfSpeech: "Cụm từ", radical: "宀 (Miên)", exampleHanzi: "不客气！", examplePinyin: "Bú kèqi!", exampleMeaning: "Đừng khách sáo!", audio: "/media/hsk1/textbook/02-2.mp3" },
      { hanzi: "再见", pinyin: "zàijiàn", meaning: "Tạm biệt, hẹn gặp lại", partOfSpeech: "Động từ", radical: "见 (Kiến)", exampleHanzi: "再见！", examplePinyin: "Zàijiàn!", exampleMeaning: "Tạm biệt!", audio: "/media/hsk1/textbook/02-3.mp3" }
    ],
    dialogues: [
      {
        id: "d2-1", title: "Bài khóa 1: Cảm ơn ngắn gọn", audioUrl: "/media/hsk1/textbook/02-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/02-1.mp3",
        lines: [
          { speaker: "A", hanzi: "谢谢！", pinyin: "Xièxie!", meaning: "Cảm ơn!" },
          { speaker: "B", hanzi: "不谢！", pinyin: "Bú xiè!", meaning: "Không có chi!" }
        ]
      },
      {
        id: "d2-2", title: "Bài khóa 2: Đừng khách sáo", audioUrl: "/media/hsk1/textbook/02-2.mp3", workbookAudioUrl: "/media/hsk1/workbook/02-2.mp3",
        lines: [
          { speaker: "A", hanzi: "谢谢你！", pinyin: "Xièxie nǐ!", meaning: "Cảm ơn bạn!" },
          { speaker: "B", hanzi: "不客气！", pinyin: "Bú kèqi!", meaning: "Đừng khách sáo!" }
        ]
      },
      {
        id: "d2-3", title: "Bài khóa 3: Chào tạm biệt", audioUrl: "/media/hsk1/textbook/02-3.mp3", workbookAudioUrl: "/media/hsk1/workbook/02-3.mp3",
        lines: [
          { speaker: "A", hanzi: "再见！", pinyin: "Zàijiàn!", meaning: "Tạm biệt!" },
          { speaker: "B", hanzi: "再见！", pinyin: "Zàijiàn!", meaning: "Tạm biệt!" }
        ]
      }
    ],
    slides: [
      {
        title: "Biến điệu của chữ 不 (bù)",
        tag: "Ngữ âm HSK 1",
        content: "Chữ **不** gốc mang Thanh 4 (**bù**). Khi đứng trước một chữ Thanh 4 khác (như 谢 xiè, 客 kè, 是 shì), nó tự động đổi thành **Thanh 2 (bú)**:\n• **不谢** -> **bú xiè**\n• **不客气** -> **bú kèqi**",
        tip: "Gặp Thanh 4 đứng sau thì nâng 不 lên dấu sắc (bú) để câu nói mềm mại!"
      }
    ],
    writingChars: [
      { char: "谢", pinyin: "xiè", meaning: "Tạ, cảm ơn (12 nét)", strokes: 12 },
      { char: "不", pinyin: "bù", meaning: "Không (4 nét)", strokes: 4 },
      { char: "客", pinyin: "kè", meaning: "Khách (9 nét)", strokes: 9 },
      { char: "气", pinyin: "qì", meaning: "Khí (4 nét)", strokes: 4 },
      { char: "见", pinyin: "jiàn", meaning: "Kiến, gặp (4 nét)", strokes: 4 }
    ],
    quizzes: [
      { id: "q2-1", type: "listening_choice", prompt: "Nghe băng 02-2.mp3 và chọn cặp hội thoại đúng:", audioUrl: "/media/hsk1/textbook/02-2.mp3", options: ["谢谢！— 不谢！", "谢谢你！— 不客气！", "再见！— 再见！", "你好！— 你好！"], correctIndex: 1, explanation: "Băng 02-2.mp3 đọc: Xièxie nǐ! — Bú kèqi!" }
    ]
  },
  {
    lessonNumber: 3,
    title: "你叫什么名字",
    pinyin: "Nǐ jiào shénme míngzi?",
    vietnamese: "Bạn tên là gì?",
    pdfPages: "SGK Tr.18-25 | SBT Tr.15-22",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 7 (20p): Từ vựng Tên tuổi, Nghề nghiệp (Giáo viên/Học sinh) & Quốc tịch",
      "Buổi 8 (20p): Câu hỏi với 什么 (shénme), Câu chữ 是 (shì) và câu hỏi 吗 (ma)",
      "Buổi 9 (20p): Tập viết bút lông (叫, 什, 么, 我, 是, 人) & Khảo thí Bài 3"
    ],
    xpReward: 150,
    vocab: [
      { hanzi: "叫", pinyin: "jiào", meaning: "Gọi là, tên là", partOfSpeech: "Động từ", radical: "口 (Khẩu)", exampleHanzi: "你叫什么名字？", examplePinyin: "Nǐ jiào shénme míngzi?", exampleMeaning: "Bạn tên là gì?", audio: "/media/hsk1/textbook/03-1.mp3" },
      { hanzi: "什么", pinyin: "shénme", meaning: "Cái gì, gì", partOfSpeech: "Đại từ", radical: "亻(Nhân đứng)", exampleHanzi: "这是什么？", examplePinyin: "Zhè shì shénme?", exampleMeaning: "Đây là cái gì?", audio: "/media/hsk1/textbook/03-1.mp3" },
      { hanzi: "名字", pinyin: "míngzi", meaning: "Tên, họ tên", partOfSpeech: "Danh từ", radical: "口 / 子", exampleHanzi: "我叫李月。", examplePinyin: "Wǒ jiào Lǐ Yuè.", exampleMeaning: "Tôi tên là Lý Nguyệt.", audio: "/media/hsk1/textbook/03-1.mp3" },
      { hanzi: "我", pinyin: "wǒ", meaning: "Tôi, ta", partOfSpeech: "Đại từ", radical: "戈 (Qua)", exampleHanzi: "我是老师。", examplePinyin: "Wǒ shì lǎoshī.", exampleMeaning: "Tôi là giáo viên.", audio: "/media/hsk1/textbook/03-2.mp3" },
      { hanzi: "是", pinyin: "shì", meaning: "Là, đúng", partOfSpeech: "Động từ", radical: "日 (Nhật)", exampleHanzi: "我是中国人。", examplePinyin: "Wǒ shì Zhōngguórén.", exampleMeaning: "Tôi là người Trung Quốc.", audio: "/media/hsk1/textbook/03-3.mp3" },
      { hanzi: "老师", pinyin: "lǎoshī", meaning: "Giáo viên, thầy cô", partOfSpeech: "Danh từ", radical: "耂 (Lão)", exampleHanzi: "你是老师吗？", examplePinyin: "Nǐ shì lǎoshī ma?", exampleMeaning: "Bạn là giáo viên phải không?", audio: "/media/hsk1/textbook/03-2.mp3" },
      { hanzi: "学生", pinyin: "xuésheng", meaning: "Học sinh, sinh viên", partOfSpeech: "Danh từ", radical: "子 (Tử)", exampleHanzi: "我是学生。", examplePinyin: "Wǒ shì xuésheng.", exampleMeaning: "Tôi là học sinh.", audio: "/media/hsk1/textbook/03-2.mp3" },
      { hanzi: "人", pinyin: "rén", meaning: "Người", partOfSpeech: "Danh từ", radical: "人 (Nhân)", exampleHanzi: "中国人 / 美国人", examplePinyin: "Zhōngguórén / Měiguórén", exampleMeaning: "Người Trung Quốc / Người Mỹ", audio: "/media/hsk1/textbook/03-3.mp3" }
    ],
    dialogues: [
      {
        id: "d3-1", title: "Bài khóa 1: Hỏi tên", audioUrl: "/media/hsk1/textbook/03-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/03-1.mp3",
        lines: [
          { speaker: "A", hanzi: "你叫什么名字？", pinyin: "Nǐ jiào shénme míngzi?", meaning: "Bạn tên là gì?" },
          { speaker: "B", hanzi: "我叫李月。", pinyin: "Wǒ jiào Lǐ Yuè.", meaning: "Tôi tên là Lý Nguyệt." }
        ]
      },
      {
        id: "d3-2", title: "Bài khóa 2: Hỏi nghề nghiệp", audioUrl: "/media/hsk1/textbook/03-2.mp3", workbookAudioUrl: "/media/hsk1/workbook/03-2.mp3",
        lines: [
          { speaker: "A", hanzi: "你是老师吗？", pinyin: "Nǐ shì lǎoshī ma?", meaning: "Bạn là giáo viên phải không?" },
          { speaker: "B", hanzi: "我不是老师，我是学生。", pinyin: "Wǒ bú shì lǎoshī, wǒ shì xuésheng.", meaning: "Tôi không phải giáo viên, tôi là học sinh." }
        ]
      },
      {
        id: "d3-3", title: "Bài khóa 3: Hỏi quốc tịch", audioUrl: "/media/hsk1/textbook/03-3.mp3", workbookAudioUrl: "/media/hsk1/workbook/03-2.mp3",
        lines: [
          { speaker: "A", hanzi: "你是中国人吗？", pinyin: "Nǐ shì Zhōngguórén ma?", meaning: "Bạn là người Trung Quốc phải không?" },
          { speaker: "B", hanzi: "我不是中国人，我是美国人。", pinyin: "Wǒ bú shì Zhōngguórén, wǒ shì Měiguórén.", meaning: "Tôi không phải người Trung Quốc, tôi là người Mỹ." }
        ]
      }
    ],
    slides: [
      {
        title: "Câu hỏi với 什么 (shénme) & Câu chữ 是 (shì)",
        tag: "Ngữ pháp Bài 3",
        content: "• **Chủ ngữ + 叫 + 什么名字？** (Hỏi tên)\n• **A + 是 / 不是 + B** (A là / không phải là B)\n• **Câu trần thuật + 吗？** -> Biến thành câu hỏi Có/Không.",
        tip: "Đáp án chuẩn trong file HSK-1-BH.pdf của bạn: 他叫乔丹，他是美国人 (Anh ấy tên Jordan, là người Mỹ)."
      }
    ],
    writingChars: [
      { char: "叫", pinyin: "jiào", meaning: "Gọi là (5 nét)", strokes: 5 },
      { char: "什", pinyin: "shén", meaning: "Cái gì (4 nét)", strokes: 4 },
      { char: "么", pinyin: "me", meaning: "Hậu tố nghi vấn (3 nét)", strokes: 3 },
      { char: "我", pinyin: "wǒ", meaning: "Tôi (7 nét)", strokes: 7 },
      { char: "是", pinyin: "shì", meaning: "Là (9 nét)", strokes: 9 },
      { char: "人", pinyin: "rén", meaning: "Người (2 nét: Phẩy trước Mác sau)", strokes: 2 }
    ],
    quizzes: [
      { id: "q3-1", type: "listening_choice", prompt: "Nghe file 03-1.mp3 và chọn câu đúng:", audioUrl: "/media/hsk1/textbook/03-1.mp3", options: ["你叫什么名字？— 我叫李月。", "你是老师吗？", "你是中国人吗？", "谢谢你！"], correctIndex: 0, explanation: "File 03-1.mp3 là hội thoại hỏi tên Lý Nguyệt." },
      { id: "q3-2", type: "sentence_order", prompt: "Sắp xếp thẻ chữ thành câu 'Bạn tên là gì?':", words: ["名字", "你", "什么", "叫", "？"], correctOrder: ["你", "叫", "什么", "名字", "？"], explanation: "Trật tự chuẩn: 你叫什么名字？" }
    ]
  },
  {
    lessonNumber: 4,
    title: "她是我的汉语老师",
    pinyin: "Tā shì wǒ de Hànyǔ lǎoshī",
    vietnamese: "Cô ấy là giáo viên tiếng Hán của tôi",
    pdfPages: "SGK Tr.26-33 | SBT Tr.23-30",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 10 (20p): Đại từ 她/他, Bạn học (同学), Bạn bè (朋友) & Quốc gia",
      "Buổi 11 (20p): Đại từ nghi vấn 谁 (shéi - ai), 哪 (nǎ - nào) & Trợ từ sở hữu 的 (de)",
      "Buổi 12 (20p): Tập viết bút lông (她, 他, 的, 谁, 哪, 国) & Khảo thí Bài 4"
    ],
    xpReward: 150,
    vocab: [
      { hanzi: "她", pinyin: "tā", meaning: "Cô ấy, bà ấy (ngôi thứ 3 nữ)", partOfSpeech: "Đại từ", radical: "女 (Nữ)", exampleHanzi: "她是我的汉语老师。", examplePinyin: "Tā shì wǒ de Hànyǔ lǎoshī.", exampleMeaning: "Cô ấy là giáo viên tiếng Hán của tôi.", audio: "/media/hsk1/textbook/04-1.mp3" },
      { hanzi: "谁", pinyin: "shéi", meaning: "Ai", partOfSpeech: "Đại từ nghi vấn", radical: "讠(Ngôn)", exampleHanzi: "她是谁？", examplePinyin: "Tā shì shéi?", exampleMeaning: "Cô ấy là ai?", audio: "/media/hsk1/textbook/04-1.mp3" },
      { hanzi: "的", pinyin: "de", meaning: "Của (trợ từ biểu thị sở hữu)", partOfSpeech: "Trợ từ", radical: "白 (Bạch)", exampleHanzi: "我的书", examplePinyin: "wǒ de shū", exampleMeaning: "Sách của tôi", audio: "/media/hsk1/textbook/04-1.mp3" },
      { hanzi: "汉语", pinyin: "Hànyǔ", meaning: "Tiếng Hán, tiếng Trung", partOfSpeech: "Danh từ", radical: "氵/ 讠", exampleHanzi: "汉语老师", examplePinyin: "Hànyǔ lǎoshī", exampleMeaning: "Giáo viên tiếng Hán", audio: "/media/hsk1/textbook/04-1.mp3" },
      { hanzi: "哪", pinyin: "nǎ", meaning: "Nào (đâu)", partOfSpeech: "Đại từ nghi vấn", radical: "口 (Khẩu)", exampleHanzi: "你是哪国人？", examplePinyin: "Nǐ shì nǎ guó rén?", exampleMeaning: "Bạn là người nước nào?", audio: "/media/hsk1/textbook/04-2.mp3" },
      { hanzi: "他", pinyin: "tā", meaning: "Anh ấy, ông ấy (ngôi thứ 3 nam)", partOfSpeech: "Đại từ", radical: "亻(Nhân đứng)", exampleHanzi: "他是谁？", examplePinyin: "Tā shì shéi?", exampleMeaning: "Anh ấy là ai?", audio: "/media/hsk1/textbook/04-3.mp3" },
      { hanzi: "同学", pinyin: "tóngxué", meaning: "Bạn học", partOfSpeech: "Danh từ", radical: "口 / 子", exampleHanzi: "他是我同学。", examplePinyin: "Tā shì wǒ tóngxué.", exampleMeaning: "Anh ấy là bạn học của tôi.", audio: "/media/hsk1/textbook/04-3.mp3" },
      { hanzi: "朋友", pinyin: "péngyou", meaning: "Bạn bè", partOfSpeech: "Danh từ", radical: "月 (Nguyệt)", exampleHanzi: "她是我朋友。", examplePinyin: "Tā shì wǒ péngyou.", exampleMeaning: "Cô ấy là bạn của tôi.", audio: "/media/hsk1/textbook/04-3.mp3" }
    ],
    dialogues: [
      {
        id: "d4-1", title: "Bài khóa 1: Giới thiệu cô giáo tiếng Hán", audioUrl: "/media/hsk1/textbook/04-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/04-1.mp3",
        lines: [
          { speaker: "A", hanzi: "她是谁？", pinyin: "Tā shì shéi?", meaning: "Cô ấy là ai?" },
          { speaker: "B", hanzi: "她是我的汉语老师，她叫李月。", pinyin: "Tā shì wǒ de Hànyǔ lǎoshī, tā jiào Lǐ Yuè.", meaning: "Cô ấy là giáo viên tiếng Hán của tôi, cô ấy tên là Lý Nguyệt." }
        ]
      },
      {
        id: "d4-2", title: "Bài khóa 2: Hỏi người nước nào", audioUrl: "/media/hsk1/textbook/04-2.mp3", workbookAudioUrl: "/media/hsk1/workbook/04-2.mp3",
        lines: [
          { speaker: "A", hanzi: "你是哪国人？", pinyin: "Nǐ shì nǎ guó rén?", meaning: "Bạn là người nước nào?" },
          { speaker: "B", hanzi: "我是美国人。你呢？", pinyin: "Wǒ shì Měiguórén. Nǐ ne?", meaning: "Tôi là người Mỹ. Còn bạn thì sao?" },
          { speaker: "A", hanzi: "我是中国人。", pinyin: "Wǒ shì Zhōngguórén.", meaning: "Tôi là người Trung Quốc." }
        ]
      },
      {
        id: "d4-3", title: "Bài khóa 3: Giới thiệu bạn học & bạn bè", audioUrl: "/media/hsk1/textbook/04-3.mp3", workbookAudioUrl: "/media/hsk1/workbook/04-2.mp3",
        lines: [
          { speaker: "A", hanzi: "他是谁？", pinyin: "Tā shì shéi?", meaning: "Anh ấy là ai?" },
          { speaker: "B", hanzi: "他是我同学。", pinyin: "Tā shì wǒ tóngxué.", meaning: "Anh ấy là bạn học của tôi." },
          { speaker: "A", hanzi: "她呢？她是你同学吗？", pinyin: "Tā ne? Tā shì nǐ tóngxué ma?", meaning: "Còn cô ấy? Cô ấy là bạn học của bạn à?" },
          { speaker: "B", hanzi: "她不是我同学，她是我朋友。", pinyin: "Tā bú shì wǒ tóngxué, tā shì wǒ péngyou.", meaning: "Cô ấy không phải bạn học của tôi, cô ấy là bạn của tôi." }
        ]
      }
    ],
    slides: [
      {
        title: "Trợ từ kết cấu 的 (de) & Trợ từ nghi vấn 呢 (ne)",
        tag: "Ngữ pháp Bài 4",
        content: "• **Định ngữ + 的 + Trung tâm ngữ:** Biểu thị quan hệ sở hữu (我的老师 = Giáo viên của tôi). Khi danh từ sau là quan hệ thân thuộc (同学, 朋友, 妈妈), có thể lược bỏ 的 (我朋友).\n• **Danh từ + 呢？** Dùng để hỏi ngược lại 'Còn ... thì sao?' (你呢？ = Còn bạn thì sao?).",
        tip: "Đáp án chuẩn trong file HSK-1-BH.pdf của bạn: 她叫玛丽，她不是我老师，她是我朋友。"
      }
    ],
    writingChars: [
      { char: "她", pinyin: "tā", meaning: "Cô ấy (6 nét)", strokes: 6 },
      { char: "他", pinyin: "tā", meaning: "Anh ấy (5 nét)", strokes: 5 },
      { char: "的", pinyin: "de", meaning: "Của (8 nét)", strokes: 8 },
      { char: "谁", pinyin: "shéi", meaning: "Ai (10 nét)", strokes: 10 },
      { char: "哪", pinyin: "nǎ", meaning: "Nào (9 nét)", strokes: 9 }
    ],
    quizzes: [
      { id: "q4-1", type: "listening_choice", prompt: "Nghe file 04-1.mp3 và chọn câu trả lời đúng cho '她是谁？':", audioUrl: "/media/hsk1/textbook/04-1.mp3", options: ["她是我的汉语老师。", "他是我同学。", "我是美国人。", "我叫李月。"], correctIndex: 0, explanation: "Trong băng 04-1.mp3: Tā shì wǒ de Hànyǔ lǎoshī." },
      { id: "q4-2", type: "sentence_order", prompt: "Ghép thẻ chữ thành câu 'Bạn là người nước nào?':", words: ["人", "你", "哪", "是", "国", "？"], correctOrder: ["你", "是", "哪", "国", "人", "？"], explanation: "Cấu trúc chuẩn: 你是哪国人？" }
    ]
  },
  {
    lessonNumber: 5,
    title: "她女儿今年二十岁",
    pinyin: "Tā nǚ'ér jīnnián èrshí suì",
    vietnamese: "Con gái cô ấy năm nay 20 tuổi",
    pdfPages: "SGK Tr.34-41 | SBT Tr.31-38",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 13 (20p): Từ vựng Gia đình (家), Con gái (女儿), Tuổi tác (岁) & Đếm số 1-99",
      "Buổi 14 (20p): Hỏi số lượng với 几 (jǐ - mấy), Hỏi tuổi với 多大 (duō dà) & Trợ từ 了 (le)",
      "Buổi 15 (20p): Tập viết bút lông (家, 有, 口, 女, 儿, 岁) & Khảo thí Bài 5"
    ],
    xpReward: 150,
    vocab: [
      { hanzi: "家", pinyin: "jiā", meaning: "Nhà, gia đình", partOfSpeech: "Danh từ", radical: "宀 (Miên)", exampleHanzi: "你家有几口人？", examplePinyin: "Nǐ jiā yǒu jǐ kǒu rén?", exampleMeaning: "Nhà bạn có mấy người?", audio: "/media/hsk1/textbook/05-1.mp3" },
      { hanzi: "有", pinyin: "yǒu", meaning: "Có", partOfSpeech: "Động từ", radical: "月 (Nguyệt)", exampleHanzi: "我家有三口人。", examplePinyin: "Wǒ jiā yǒu sān kǒu rén.", exampleMeaning: "Nhà tôi có 3 người.", audio: "/media/hsk1/textbook/05-1.mp3" },
      { hanzi: "口", pinyin: "kǒu", meaning: "Lượng từ chỉ nhân khẩu trong gia đình", partOfSpeech: "Lượng từ", radical: "口 (Khẩu)", exampleHanzi: "三口人", examplePinyin: "sān kǒu rén", exampleMeaning: "Ba nhân khẩu (3 người)", audio: "/media/hsk1/textbook/05-1.mp3" },
      { hanzi: "女儿", pinyin: "nǚ'ér", meaning: "Con gái", partOfSpeech: "Danh từ", radical: "女 (Nữ)", exampleHanzi: "李老师的女儿", examplePinyin: "Lǐ lǎoshī de nǚ'ér", exampleMeaning: "Con gái của cô Lý", audio: "/media/hsk1/textbook/05-2.mp3" },
      { hanzi: "几", pinyin: "jǐ", meaning: "Mấy (hỏi số lượng dưới 10)", partOfSpeech: "Đại từ nghi vấn", radical: "几 (Kỷ)", exampleHanzi: "几岁了？", examplePinyin: "Jǐ suì le?", exampleMeaning: "Mấy tuổi rồi?", audio: "/media/hsk1/textbook/05-2.mp3" },
      { hanzi: "岁", pinyin: "suì", meaning: "Tuổi", partOfSpeech: "Lượng từ", radical: "山 (Sơn)", exampleHanzi: "二十岁", examplePinyin: "èrshí suì", exampleMeaning: "20 tuổi", audio: "/media/hsk1/textbook/05-2.mp3" },
      { hanzi: "今年", pinyin: "jīnnián", meaning: "Năm nay", partOfSpeech: "Danh từ", radical: "人 (Nhân)", exampleHanzi: "她今年二十岁。", examplePinyin: "Tā jīnnián èrshí suì.", exampleMeaning: "Cô ấy năm nay 20 tuổi.", audio: "/media/hsk1/textbook/05-2.mp3" },
      { hanzi: "多大", pinyin: "duō dà", meaning: "Bao nhiêu tuổi", partOfSpeech: "Cụm từ", radical: "夕 / 大", exampleHanzi: "你今年多大了？", examplePinyin: "Nǐ jīnnián duō dà le?", exampleMeaning: "Năm nay bạn bao nhiêu tuổi rồi?", audio: "/media/hsk1/textbook/05-3.mp3" }
    ],
    dialogues: [
      {
        id: "d5-1", title: "Bài khóa 1: Hỏi số người trong gia đình", audioUrl: "/media/hsk1/textbook/05-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/05-1.mp3",
        lines: [
          { speaker: "A", hanzi: "你家有几口人？", pinyin: "Nǐ jiā yǒu jǐ kǒu rén?", meaning: "Nhà bạn có mấy người?" },
          { speaker: "B", hanzi: "我家有三口人。", pinyin: "Wǒ jiā yǒu sān kǒu rén.", meaning: "Nhà tôi có 3 người." }
        ]
      },
      {
        id: "d5-2", title: "Bài khóa 2: Hỏi tuổi trẻ nhỏ", audioUrl: "/media/hsk1/textbook/05-2.mp3", workbookAudioUrl: "/media/hsk1/workbook/05-2.mp3",
        lines: [
          { speaker: "A", hanzi: "你女儿几岁了？", pinyin: "Nǐ nǚ'ér jǐ suì le?", meaning: "Con gái bạn mấy tuổi rồi?" },
          { speaker: "B", hanzi: "她今年四岁了。", pinyin: "Tā jīnnián sì suì le.", meaning: "Cháu năm nay 4 tuổi rồi." }
        ]
      },
      {
        id: "d5-3", title: "Bài khóa 3: Hỏi tuổi người lớn", audioUrl: "/media/hsk1/textbook/05-3.mp3", workbookAudioUrl: "/media/hsk1/workbook/05-2.mp3",
        lines: [
          { speaker: "A", hanzi: "李老师多大了？", pinyin: "Lǐ lǎoshī duō dà le?", meaning: "Cô Lý bao nhiêu tuổi rồi?" },
          { speaker: "B", hanzi: "她今年五十岁了。", pinyin: "Tā jīnnián wǔshí suì le.", meaning: "Cô ấy năm nay 50 tuổi rồi." },
          { speaker: "A", hanzi: "她女儿呢？", pinyin: "Tā nǚ'ér ne?", meaning: "Còn con gái cô ấy thì sao?" },
          { speaker: "B", hanzi: "她女儿今年二十岁。", pinyin: "Tā nǚ'ér jīnnián èrshí suì.", meaning: "Con gái cô ấy năm nay 20 tuổi." }
        ]
      }
    ],
    slides: [
      {
        title: "Phân biệt 几岁 (jǐ suì) và 多大 (duō dà)",
        tag: "Ngữ pháp Bài 5",
        content: "• **几岁了？** Dùng để hỏi tuổi các bé nhỏ (thường dưới 10 tuổi).\n• **多大了？** Dùng để hỏi tuổi người đồng trang lứa hoặc người lớn.\n• **Trợ từ 了 (le)** đặt cuối câu biểu thị có sự thay đổi (đã lên tuổi mới).",
        tip: "Ghép số đếm cực dễ: 二 (2) + 十 (10) = 二十 (20); 五 (5) + 十 (10) = 五十 (50)."
      }
    ],
    writingChars: [
      { char: "家", pinyin: "jiā", meaning: "Nhà (10 nét)", strokes: 10 },
      { char: "有", pinyin: "yǒu", meaning: "Có (6 nét)", strokes: 6 },
      { char: "口", pinyin: "kǒu", meaning: "Miệng, nhân khẩu (3 nét)", strokes: 3 },
      { char: "女", pinyin: "nǚ", meaning: "Nữ (3 nét)", strokes: 3 },
      { char: "岁", pinyin: "suì", meaning: "Tuổi (6 nét)", strokes: 6 }
    ],
    quizzes: [
      { id: "q5-1", type: "listening_choice", prompt: "Nghe băng 05-1.mp3 và chọn câu trả lời đúng:", audioUrl: "/media/hsk1/textbook/05-1.mp3", options: ["我家有三口人。", "她今年四岁了。", "她女儿今年二十岁。", "我是中国人。"], correctIndex: 0, explanation: "Băng 05-1.mp3: Nǐ jiā yǒu jǐ kǒu rén? — Wǒ jiā yǒu sān kǒu rén." }
    ]
  },
  {
    lessonNumber: 6,
    title: "我会说汉语",
    pinyin: "Wǒ huì shuō Hànyǔ",
    vietnamese: "Tôi biết nói tiếng Hán",
    pdfPages: "SGK Tr.42-49 | SBT Tr.39-46",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 16 (20p): Từ vựng Kỹ năng (说, 读, 写), Món ăn Trung Quốc (中国菜)",
      "Buổi 17 (20p): Động từ năng nguyện 会 (huì - biết làm), Câu vị ngữ tính từ với 很 (hěn) & Hỏi cách thức 怎么",
      "Buổi 18 (20p): Tập viết bút lông (会, 说, 菜, 写, 字, 读) & Khảo thí Bài 6"
    ],
    xpReward: 150,
    vocab: [
      { hanzi: "会", pinyin: "huì", meaning: "Biết (kỹ năng qua học tập mà có)", partOfSpeech: "Động từ năng nguyện", radical: "人 (Nhân)", exampleHanzi: "我会说汉语。", examplePinyin: "Wǒ huì shuō Hànyǔ.", exampleMeaning: "Tôi biết nói tiếng Hán.", audio: "/media/hsk1/textbook/06-1.mp3" },
      { hanzi: "说", pinyin: "shuō", meaning: "Nói", partOfSpeech: "Động từ", radical: "讠(Ngôn)", exampleHanzi: "说汉语", examplePinyin: "shuō Hànyǔ", exampleMeaning: "Nói tiếng Hán", audio: "/media/hsk1/textbook/06-1.mp3" },
      { hanzi: "妈妈", pinyin: "māma", meaning: "Mẹ", partOfSpeech: "Danh từ", radical: "女 (Nữ)", exampleHanzi: "我妈妈不会说汉语。", examplePinyin: "Wǒ māma bú huì shuō Hànyǔ.", exampleMeaning: "Mẹ tôi không biết nói tiếng Hán.", audio: "/media/hsk1/textbook/06-1.mp3" },
      { hanzi: "菜", pinyin: "cài", meaning: "Món ăn, rau", partOfSpeech: "Danh từ", radical: "艹 (Thảo đầu)", exampleHanzi: "中国菜", examplePinyin: "Zhōngguó cài", exampleMeaning: "Món ăn Trung Quốc", audio: "/media/hsk1/textbook/06-2.mp3" },
      { hanzi: "好吃", pinyin: "hǎochī", meaning: "Ngon", partOfSpeech: "Tính từ", radical: "女 / 口", exampleHanzi: "中国菜很好吃。", examplePinyin: "Zhōngguó cài hěn hǎochī.", exampleMeaning: "Món ăn Trung Quốc rất ngon.", audio: "/media/hsk1/textbook/06-2.mp3" },
      { hanzi: "做", pinyin: "zuò", meaning: "Làm, nấu", partOfSpeech: "Động từ", radical: "亻(Nhân đứng)", exampleHanzi: "做中国菜", examplePinyin: "zuò Zhōngguó cài", exampleMeaning: "Nấu món Trung Quốc", audio: "/media/hsk1/textbook/06-2.mp3" },
      { hanzi: "写", pinyin: "xiě", meaning: "Viết", partOfSpeech: "Động từ", radical: "冖 (Mịch)", exampleHanzi: "写汉字", examplePinyin: "xiě Hànzì", exampleMeaning: "Viết chữ Hán", audio: "/media/hsk1/textbook/06-3.mp3" },
      { hanzi: "怎么", pinyin: "zěnme", meaning: "Như thế nào, làm sao", partOfSpeech: "Đại từ nghi vấn", radical: "心 (Tâm)", exampleHanzi: "这个字怎么读？", examplePinyin: "Zhège zì zěnme dú?", exampleMeaning: "Chữ này đọc thế nào?", audio: "/media/hsk1/textbook/06-3.mp3" }
    ],
    dialogues: [
      {
        id: "d6-1", title: "Bài khóa 1: Hỏi khả năng nói tiếng Trung", audioUrl: "/media/hsk1/textbook/06-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/06-1.mp3",
        lines: [
          { speaker: "A", hanzi: "你会说汉语吗？", pinyin: "Nǐ huì shuō Hànyǔ ma?", meaning: "Bạn biết nói tiếng Hán không?" },
          { speaker: "B", hanzi: "我会说汉语。", pinyin: "Wǒ huì shuō Hànyǔ.", meaning: "Tôi biết nói tiếng Hán." },
          { speaker: "A", hanzi: "你妈妈会说汉语吗？", pinyin: "Nǐ māma huì shuō Hànyǔ ma?", meaning: "Mẹ bạn có biết nói tiếng Hán không?" },
          { speaker: "B", hanzi: "她不会说。", pinyin: "Tā bú huì shuō.", meaning: "Bà ấy không biết nói." }
        ]
      },
      {
        id: "d6-2", title: "Bài khóa 2: Món ăn Trung Quốc", audioUrl: "/media/hsk1/textbook/06-2.mp3", workbookAudioUrl: "/media/hsk1/workbook/06-2.mp3",
        lines: [
          { speaker: "A", hanzi: "中国菜好吃吗？", pinyin: "Zhōngguó cài hǎochī ma?", meaning: "Món ăn Trung Quốc có ngon không?" },
          { speaker: "B", hanzi: "中国菜很好吃。", pinyin: "Zhōngguó cài hěn hǎochī.", meaning: "Món ăn Trung Quốc rất ngon." },
          { speaker: "A", hanzi: "你会做中国菜吗？", pinyin: "Nǐ huì zuò Zhōngguó cài ma?", meaning: "Bạn có biết nấu món Trung Quốc không?" },
          { speaker: "B", hanzi: "我不会做。", pinyin: "Wǒ bú huì zuò.", meaning: "Tôi không biết nấu." }
        ]
      },
      {
        id: "d6-3", title: "Bài khóa 3: Viết và đọc chữ Hán", audioUrl: "/media/hsk1/textbook/06-3.mp3", workbookAudioUrl: "/media/hsk1/workbook/06-2.mp3",
        lines: [
          { speaker: "A", hanzi: "你会写汉字吗？", pinyin: "Nǐ huì xiě Hànzì ma?", meaning: "Bạn có biết viết chữ Hán không?" },
          { speaker: "B", hanzi: "我会写。", pinyin: "Wǒ huì xiě.", meaning: "Tôi biết viết." },
          { speaker: "A", hanzi: "这个字怎么写？", pinyin: "Zhège zì zěnme xiě?", meaning: "Chữ này viết như thế nào?" },
          { speaker: "B", hanzi: "对不起，这个字我会读，不会写。", pinyin: "Duìbuqǐ, zhège zì wǒ huì dú, bú huì xiě.", meaning: "Xin lỗi, chữ này tôi biết đọc nhưng không biết viết." }
        ]
      }
    ],
    slides: [
      {
        title: "Động từ năng nguyện 会 (huì) & Đại từ 怎么 (zěnme)",
        tag: "Ngữ pháp Bài 6",
        content: "• **Chủ ngữ + 会 / 不会 + Động từ:** Biết hoặc không biết làm việc gì thông qua học tập (会说汉语, 不会写汉字).\n• **怎么 + Động từ (怎么读 / 怎么写):** Hỏi cách thức thực hiện hành động (Đọc thế nào / Viết thế nào).",
        tip: "Câu vị ngữ tính từ trong tiếng Trung không dùng 是 mà dùng phó từ 很: 中国菜很好吃 (Không nói: 中国菜是好吃)."
      }
    ],
    writingChars: [
      { char: "会", pinyin: "huì", meaning: "Biết (6 nét)", strokes: 6 },
      { char: "说", pinyin: "shuō", meaning: "Nói (9 nét)", strokes: 9 },
      { char: "妈妈"[0], pinyin: "mā", meaning: "Mẹ (6 nét)", strokes: 6 },
      { char: "写", pinyin: "xiě", meaning: "Viết (5 nét)", strokes: 5 },
      { char: "读", pinyin: "dú", meaning: "Đọc (10 nét)", strokes: 10 }
    ],
    quizzes: [
      { id: "q6-1", type: "listening_choice", prompt: "Nghe băng 06-3.mp3 và chọn câu kết đúng:", audioUrl: "/media/hsk1/textbook/06-3.mp3", options: ["这个字我会读，不会写。", "中国菜很好吃。", "我妈妈不会说汉语。", "她今年二十岁。"], correctIndex: 0, explanation: "Băng 06-3.mp3 kết thúc bằng: Duìbuqǐ, zhège zì wǒ huì dú, bú huì xiě." }
    ]
  },
  {
    lessonNumber: 7,
    title: "今天几号",
    pinyin: "Jīntiān jǐ hào?",
    vietnamese: "Hôm nay ngày mấy?",
    pdfPages: "SGK Tr.50-57 | SBT Tr.47-54",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 19 (20p): Từ vựng Ngày tháng (月, 号), Thứ trong tuần (星期) & Hôm qua/Hôm nay/Ngày mai",
      "Buổi 20 (20p): Cách nói Ngày tháng & Câu liên động với 去 (qù + địa điểm + làm gì)",
      "Buổi 21 (20p): Tập viết bút lông (月, 号, 星, 期, 去, 书) & Khảo thí Bài 7"
    ],
    xpReward: 160,
    vocab: [
      { hanzi: "今天", pinyin: "jīntiān", meaning: "Hôm nay", partOfSpeech: "Danh từ", radical: "人 / 大", exampleHanzi: "今天几号？", examplePinyin: "Jīntiān jǐ hào?", exampleMeaning: "Hôm nay ngày mấy?", audio: "/media/hsk1/textbook/07-1.mp3" },
      { hanzi: "月", pinyin: "yuè", meaning: "Tháng, mặt trăng", partOfSpeech: "Danh từ", radical: "月 (Nguyệt)", exampleHanzi: "九月一日", examplePinyin: "jiǔ yuè yī rì", exampleMeaning: "Ngày 1 tháng 9", audio: "/media/hsk1/textbook/07-1.mp3" },
      { hanzi: "号", pinyin: "hào", meaning: "Ngày (dùng trong văn nói), số", partOfSpeech: "Danh từ", radical: "口 (Khẩu)", exampleHanzi: "今天九月一号。", examplePinyin: "Jīntiān jiǔ yuè yī hào.", exampleMeaning: "Hôm nay ngày 1 tháng 9.", audio: "/media/hsk1/textbook/07-1.mp3" },
      { hanzi: "星期", pinyin: "xīngqī", meaning: "Tuần, thứ", partOfSpeech: "Danh từ", radical: "日 / 月", exampleHanzi: "今天星期三。", examplePinyin: "Jīntiān xīngqīsān.", exampleMeaning: "Hôm nay thứ Tư.", audio: "/media/hsk1/textbook/07-1.mp3" },
      { hanzi: "昨天", pinyin: "zuótiān", meaning: "Hôm qua", partOfSpeech: "Danh từ", radical: "日 (Nhật)", exampleHanzi: "昨天是几月几号？", examplePinyin: "Zuótiān shì jǐ yuè jǐ hào?", exampleMeaning: "Hôm qua là ngày mấy tháng mấy?", audio: "/media/hsk1/textbook/07-2.mp3" },
      { hanzi: "明天", pinyin: "míngtiān", meaning: "Ngày mai", partOfSpeech: "Danh từ", radical: "日 (Nhật)", exampleHanzi: "明天我去学校看书。", examplePinyin: "Míngtiān wǒ qù xuéxiào kàn shū.", exampleMeaning: "Ngày mai tôi đi tới trường đọc sách.", audio: "/media/hsk1/textbook/07-3.mp3" },
      { hanzi: "去", pinyin: "qù", meaning: "Đi", partOfSpeech: "Động từ", radical: "厶 (Khư)", exampleHanzi: "去学校", examplePinyin: "qù xuéxiào", exampleMeaning: "Đi tới trường", audio: "/media/hsk1/textbook/07-3.mp3" },
      { hanzi: "看", pinyin: "kàn", meaning: "Xem, nhìn, đọc", partOfSpeech: "Động từ", radical: "目 (Mục)", exampleHanzi: "看书", examplePinyin: "kàn shū", exampleMeaning: "Đọc sách", audio: "/media/hsk1/textbook/07-3.mp3" }
    ],
    dialogues: [
      {
        id: "d7-1", title: "Bài khóa 1: Hỏi ngày và thứ hôm nay", audioUrl: "/media/hsk1/textbook/07-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/07-1.mp3",
        lines: [
          { speaker: "A", hanzi: "请问，今天几号？", pinyin: "Qǐngwèn, jīntiān jǐ hào?", meaning: "Xin hỏi, hôm nay ngày mấy?" },
          { speaker: "B", hanzi: "今天九月一号。", pinyin: "Jīntiān jiǔ yuè yī hào.", meaning: "Hôm nay mùng 1 tháng 9." },
          { speaker: "A", hanzi: "今天星期几？", pinyin: "Jīntiān xīngqī jǐ?", meaning: "Hôm nay thứ mấy?" },
          { speaker: "B", hanzi: "星期三。", pinyin: "Xīngqīsān.", meaning: "Thứ Tư." }
        ]
      },
      {
        id: "d7-3", title: "Bài khóa 3: Đi trường đọc sách ngày mai", audioUrl: "/media/hsk1/textbook/07-3.mp3", workbookAudioUrl: "/media/hsk1/workbook/07-2.mp3",
        lines: [
          { speaker: "A", hanzi: "明天星期六，你去学校吗？", pinyin: "Míngtiān xīngqīliù, nǐ qù xuéxiào ma?", meaning: "Ngày mai thứ Bảy, bạn có đi tới trường không?" },
          { speaker: "B", hanzi: "我去学校。", pinyin: "Wǒ qù xuéxiào.", meaning: "Tôi có đi tới trường." },
          { speaker: "A", hanzi: "你去学校做什么？", pinyin: "Nǐ qù xuéxiào zuò shénme?", meaning: "Bạn tới trường làm gì?" },
          { speaker: "B", hanzi: "我去学校看书。", pinyin: "Wǒ qù xuéxiào kàn shū.", meaning: "Tôi tới trường đọc sách." }
        ]
      }
    ],
    slides: [
      {
        title: "Trật tự thời gian trong tiếng Trung & Câu liên động",
        tag: "Ngữ pháp Bài 7",
        content: "• **Trật tự Thời gian từ Lớn đến Nhỏ:** Năm (年) -> Tháng (月) -> Ngày (号/日) -> Thứ (星期).\n• **Câu liên động:** Chủ ngữ + **去 (qù)** + Địa điểm + Động từ 2 (我去学校看书 = Tôi đi tới trường đọc sách).",
        tip: "Lưu ý: 星期一 là Thứ Hai, 星期六 là Thứ Bảy, Chủ nhật là 星期天 hoặc 星期日!"
      }
    ],
    writingChars: [
      { char: "月", pinyin: "yuè", meaning: "Tháng (4 nét)", strokes: 4 },
      { char: "号", pinyin: "hào", meaning: "Ngày, số (5 nét)", strokes: 5 },
      { char: "去", pinyin: "qù", meaning: "Đi (5 nét)", strokes: 5 },
      { char: "看", pinyin: "kàn", meaning: "Xem, đọc (9 nét)", strokes: 9 },
      { char: "书", pinyin: "shū", meaning: "Sách (4 nét)", strokes: 4 }
    ],
    quizzes: [
      { id: "q7-1", type: "listening_choice", prompt: "Nghe băng 07-3.mp3 và cho biết nhân vật B đi tới trường làm gì:", audioUrl: "/media/hsk1/textbook/07-3.mp3", options: ["看书 (Đọc sách)", "做中国菜 (Nấu món Trung)", "写汉字 (Viết chữ Hán)", "买东西 (Mua đồ)"], correctIndex: 0, explanation: "Trong băng 07-3.mp3: Wǒ qù xuéxiào kàn shū." }
    ]
  },
  {
    lessonNumber: 8,
    title: "我想喝茶",
    pinyin: "Wǒ xiǎng hē chá",
    vietnamese: "Tôi muốn uống trà",
    pdfPages: "SGK Tr.58-65 | SBT Tr.55-62",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 22 (20p): Từ vựng Ẩm thực (喝茶, 吃米饭, 杯子) & Tiền tệ (钱, 块)",
      "Buổi 23 (20p): Động từ năng nguyện 想 (xiǎng - muốn), Đại từ hỏi giá 多少 (duōshao) & Lượng từ 个/口/本",
      "Buổi 24 (20p): Tập viết bút lông (想, 喝, 茶, 吃, 米, 钱) & Khảo thí Bài 8"
    ],
    xpReward: 160,
    vocab: [
      { hanzi: "想", pinyin: "xiǎng", meaning: "Muốn, nhớ, nghĩ", partOfSpeech: "Động từ năng nguyện", radical: "心 (Tâm)", exampleHanzi: "我想喝茶。", examplePinyin: "Wǒ xiǎng hē chá.", exampleMeaning: "Tôi muốn uống trà.", audio: "/media/hsk1/textbook/08-1.mp3" },
      { hanzi: "喝", pinyin: "hē", meaning: "Uống", partOfSpeech: "Động từ", radical: "口 (Khẩu)", exampleHanzi: "喝水 / 喝茶", examplePinyin: "hē shuǐ / hē chá", exampleMeaning: "Uống nước / Uống trà", audio: "/media/hsk1/textbook/08-1.mp3" },
      { hanzi: "茶", pinyin: "chá", meaning: "Trà", partOfSpeech: "Danh từ", radical: "艹 (Thảo đầu)", exampleHanzi: "一杯茶", examplePinyin: "yì bēi chá", exampleMeaning: "Một tách trà", audio: "/media/hsk1/textbook/08-1.mp3" },
      { hanzi: "吃", pinyin: "chī", meaning: "Ăn", partOfSpeech: "Động từ", radical: "口 (Khẩu)", exampleHanzi: "吃米饭", examplePinyin: "chī mǐfàn", exampleMeaning: "Ăn cơm", audio: "/media/hsk1/textbook/08-1.mp3" },
      { hanzi: "米饭", pinyin: "mǐfàn", meaning: "Cơm", partOfSpeech: "Danh từ", radical: "米 / 饣", exampleHanzi: "我想吃米饭。", examplePinyin: "Wǒ xiǎng chī mǐfàn.", exampleMeaning: "Tôi muốn ăn cơm.", audio: "/media/hsk1/textbook/08-1.mp3" },
      { hanzi: "买", pinyin: "mǎi", meaning: "Mua", partOfSpeech: "Động từ", radical: "乛", exampleHanzi: "买一个杯子", examplePinyin: "mǎi yí ge bēizi", exampleMeaning: "Mua một cái cốc", audio: "/media/hsk1/textbook/08-2.mp3" },
      { hanzi: "多少", pinyin: "duōshao", meaning: "Bao nhiêu (hỏi số lượng > 10 hoặc giá tiền)", partOfSpeech: "Đại từ nghi vấn", radical: "夕 / 小", exampleHanzi: "多少钱？", examplePinyin: "Duōshao qián?", exampleMeaning: "Bao nhiêu tiền?", audio: "/media/hsk1/textbook/08-3.mp3" },
      { hanzi: "块", pinyin: "kuài", meaning: "Đồng, tệ (đơn vị tiền Nhân dân tệ)", partOfSpeech: "Lượng từ", radical: "土 (Thổ)", exampleHanzi: "二十八块", examplePinyin: "èrshíbā kuài", exampleMeaning: "28 tệ", audio: "/media/hsk1/textbook/08-3.mp3" }
    ],
    dialogues: [
      {
        id: "d8-1", title: "Bài khóa 1: Gọi đồ ăn và thức uống", audioUrl: "/media/hsk1/textbook/08-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/08-1.mp3",
        lines: [
          { speaker: "A", hanzi: "你想喝什么？", pinyin: "Nǐ xiǎng hē shénme?", meaning: "Bạn muốn uống gì?" },
          { speaker: "B", hanzi: "我想喝茶。", pinyin: "Wǒ xiǎng hē chá.", meaning: "Tôi muốn uống trà." },
          { speaker: "A", hanzi: "你想吃什么？", pinyin: "Nǐ xiǎng chī shénme?", meaning: "Bạn muốn ăn gì?" },
          { speaker: "B", hanzi: "我想吃米饭。", pinyin: "Wǒ xiǎng chī mǐfàn.", meaning: "Tôi muốn ăn cơm." }
        ]
      },
      {
        id: "d8-3", title: "Bài khóa 3: Hỏi giá chiếc cốc", audioUrl: "/media/hsk1/textbook/08-3.mp3", workbookAudioUrl: "/media/hsk1/workbook/08-2.mp3",
        lines: [
          { speaker: "A", hanzi: "你好！这个杯子多少钱？", pinyin: "Nǐ hǎo! Zhège bēizi duōshao qián?", meaning: "Xin chào! Chiếc cốc này bao nhiêu tiền?" },
          { speaker: "B", hanzi: "二十八块。", pinyin: "Èrshíbā kuài.", meaning: "28 đồng (tệ)." },
          { speaker: "A", hanzi: "那个杯子多少钱？", pinyin: "Nàge bēizi duōshao qián?", meaning: "Chiếc cốc kia bao nhiêu tiền?" },
          { speaker: "B", hanzi: "那个杯子十八块钱。", pinyin: "Nàge bēizi shíbā kuài qián.", meaning: "Chiếc cốc kia 18 đồng." }
        ]
      }
    ],
    slides: [
      {
        title: "Động từ năng nguyện 想 (xiǎng) & Hỏi giá 多少钱",
        tag: "Ngữ pháp Bài 8",
        content: "• **Chủ ngữ + 想 + Động từ:** Biểu thị mong muốn, dự định (我想喝茶, 我想买一个杯子).\n• **... 多少钱 (duōshao qián)？** Câu hỏi giá tiền kinh điển khi đi mua sắm.",
        tip: "Phân biệt 几 và 多少: 几 hỏi số nhỏ (<10) và bắt buộc có lượng từ đi sau; 多少 hỏi số lớn (>10) và có thể bỏ lượng từ."
      }
    ],
    writingChars: [
      { char: "想", pinyin: "xiǎng", meaning: "Muốn, nghĩ (13 nét)", strokes: 13 },
      { char: "喝", pinyin: "hē", meaning: "Uống (12 nét)", strokes: 12 },
      { char: "茶", pinyin: "chá", meaning: "Trà (9 nét)", strokes: 9 },
      { char: "吃", pinyin: "chī", meaning: "Ăn (6 nét)", strokes: 6 },
      { char: "买", pinyin: "mǎi", meaning: "Mua (6 nét)", strokes: 6 }
    ],
    quizzes: [
      { id: "q8-1", type: "listening_choice", prompt: "Nghe băng 08-3.mp3 và cho biết chiếc cốc đầu tiên (这个杯子) giá bao nhiêu:", audioUrl: "/media/hsk1/textbook/08-3.mp3", options: ["28 tệ (二十八块)", "18 tệ (十八块)", "38 tệ (三十八块)", "8 tệ (八块)"], correctIndex: 0, explanation: "Trong băng 08-3.mp3: Zhège bēizi duōshao qián? — Èrshíbā kuài." }
    ]
  },
  {
    lessonNumber: 9,
    title: "你儿子在哪儿工作",
    pinyin: "Nǐ érzi zài nǎr gōngzuò?",
    vietnamese: "Con trai bạn làm việc ở đâu?",
    pdfPages: "SGK Tr.66-73 | SBT Tr.63-70",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 25 (20p): Từ vựng Nơi chốn (医院, 学校, 商店), Nghề nghiệp (医生) & Gia đình (儿子, 爸爸)",
      "Buổi 26 (20p): Động từ / Giới từ 在 (zài - ở tại) & Đại từ nghi vấn 在哪儿 (ở đâu)",
      "Buổi 27 (20p): Tập viết bút lông (在, 哪, 儿, 工, 作, 医) & Khảo thí Bài 9"
    ],
    xpReward: 160,
    vocab: [
      { hanzi: "在", pinyin: "zài", meaning: "Ở, tại", partOfSpeech: "Động từ / Giới từ", radical: "土 (Thổ)", exampleHanzi: "小猫在哪儿？", examplePinyin: "Xiǎo māo zài nǎr?", exampleMeaning: "Chú mèo nhỏ ở đâu?", audio: "/media/hsk1/textbook/09-1.mp3" },
      { hanzi: "哪儿", pinyin: "nǎr", meaning: "Ở đâu, chỗ nào", partOfSpeech: "Đại từ nghi vấn", radical: "口 (Khẩu)", exampleHanzi: "你在哪儿工作？", examplePinyin: "Nǐ zài nǎr gōngzuò?", exampleMeaning: "Bạn làm việc ở đâu?", audio: "/media/hsk1/textbook/09-2.mp3" },
      { hanzi: "工作", pinyin: "gōngzuò", meaning: "Làm việc, công việc", partOfSpeech: "Động từ / Danh từ", radical: "工 / 亻", exampleHanzi: "我在学校工作。", examplePinyin: "Wǒ zài xuéxiào gōngzuò.", exampleMeaning: "Tôi làm việc ở trường học.", audio: "/media/hsk1/textbook/09-2.mp3" },
      { hanzi: "儿子", pinyin: "érzi", meaning: "Con trai", partOfSpeech: "Danh từ", radical: "儿 (Nhi)", exampleHanzi: "你儿子在哪儿工作？", examplePinyin: "Nǐ érzi zài nǎr gōngzuò?", exampleMeaning: "Con trai bạn làm việc ở đâu?", audio: "/media/hsk1/textbook/09-2.mp3" },
      { hanzi: "医院", pinyin: "yīyuàn", meaning: "Bệnh viện", partOfSpeech: "Danh từ", radical: "匚 / 阝", exampleHanzi: "我儿子在医院工作。", examplePinyin: "Wǒ érzi zài yīyuàn gōngzuò.", exampleMeaning: "Con trai tôi làm việc ở bệnh viện.", audio: "/media/hsk1/textbook/09-3.mp3" },
      { hanzi: "医生", pinyin: "yīshēng", meaning: "Bác sĩ", partOfSpeech: "Danh từ", radical: "匚 / 生", exampleHanzi: "他是医生。", examplePinyin: "Tā shì yīshēng.", exampleMeaning: "Anh ấy là bác sĩ.", audio: "/media/hsk1/textbook/09-3.mp3" }
    ],
    dialogues: [
      {
        id: "d9-3", title: "Bài khóa 3: Hỏi nơi làm việc của con trai", audioUrl: "/media/hsk1/textbook/09-3.mp3", workbookAudioUrl: "/media/hsk1/workbook/09-1.mp3",
        lines: [
          { speaker: "A", hanzi: "你儿子在哪儿工作？", pinyin: "Nǐ érzi zài nǎr gōngzuò?", meaning: "Con trai bạn làm việc ở đâu?" },
          { speaker: "B", hanzi: "我儿子在医院工作，他是医生。", pinyin: "Wǒ érzi zài yīyuàn gōngzuò, tā shì yīshēng.", meaning: "Con trai tôi làm việc ở bệnh viện, nó là bác sĩ." }
        ]
      }
    ],
    slides: [
      {
        title: "Giới từ chỉ nơi chốn 在 (zài) đứng TRƯỚC động từ",
        tag: "Ngữ pháp Bài 9",
        content: "Khác với tiếng Việt ('làm việc ở bệnh viện'), tiếng Trung luôn đặt **Nơi chốn trước Hành động**:\n• **Chủ ngữ + 在 + Địa điểm + Động từ:** 我儿子 **在医院** 工作 (Con trai tôi ở bệnh viện làm việc).",
        tip: "Nhớ khẩu quyết: 'Ở đâu trước - Làm gì sau'!"
      }
    ],
    writingChars: [
      { char: "在", pinyin: "zài", meaning: "Ở, tại (6 nét)", strokes: 6 },
      { char: "儿", pinyin: "ér", meaning: "Con (2 nét)", strokes: 2 },
      { char: "工", pinyin: "gōng", meaning: "Công việc (3 nét)", strokes: 3 },
      { char: "作", pinyin: "zuò", meaning: "Làm (7 nét)", strokes: 7 },
      { char: "医", pinyin: "yī", meaning: "Y, bác sĩ (7 nét)", strokes: 7 }
    ],
    quizzes: [
      { id: "q9-1", type: "sentence_order", prompt: "Sắp xếp thẻ chữ thành câu 'Con trai tôi làm việc ở bệnh viện':", words: ["工作", "我儿子", "在", "医院", "。"], correctOrder: ["我儿子", "在", "医院", "工作", "。"], explanation: "Trật tự chuẩn: Chủ ngữ (我儿子) + 在 + Địa điểm (医院) + Động từ (工作)." }
    ]
  },
  {
    lessonNumber: 10,
    title: "我能坐这儿吗",
    pinyin: "Wǒ néng zuò zhèr ma?",
    vietnamese: "Tôi có thể ngồi ở đây không?",
    pdfPages: "SGK Tr.74-81 | SBT Tr.71-78",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 28 (20p): Từ vựng Phương vị (上, 下, 前面, 后面, 这儿) & Đồ vật (桌子, 电脑)",
      "Buổi 29 (20p): Câu tồn hiện với 有 (yǒu), Liên từ 和 (hé) & Động từ xin phép 能 (néng)",
      "Buổi 30 (20p): Tập viết bút lông (桌, 上, 下, 能, 坐) & Khảo thí Bài 10"
    ],
    xpReward: 160,
    vocab: [
      { hanzi: "桌子", pinyin: "zhuōzi", meaning: "Cái bàn", partOfSpeech: "Danh từ", radical: "木 (Mộc)", exampleHanzi: "桌子上有什么？", examplePinyin: "Zhuōzi shàng yǒu shénme?", exampleMeaning: "Trên bàn có cái gì?", audio: "/media/hsk1/textbook/10-1.mp3" },
      { hanzi: "上", pinyin: "shàng", meaning: "Trên", partOfSpeech: "Phương vị từ", radical: "一 (Nhất)", exampleHanzi: "桌子上", examplePinyin: "zhuōzi shàng", exampleMeaning: "Trên bàn", audio: "/media/hsk1/textbook/10-1.mp3" },
      { hanzi: "电脑", pinyin: "diànnǎo", meaning: "Máy vi tính", partOfSpeech: "Danh từ", radical: "田 / 月", exampleHanzi: "一个电脑和一本书", examplePinyin: "yí ge diànnǎo hé yì běn shū", exampleMeaning: "Một chiếc máy tính và một quyển sách", audio: "/media/hsk1/textbook/10-1.mp3" },
      { hanzi: "和", pinyin: "hé", meaning: "Và", partOfSpeech: "Liên từ", radical: "口 (Khẩu)", exampleHanzi: "我和你", examplePinyin: "wǒ hé nǐ", exampleMeaning: "Tôi và bạn", audio: "/media/hsk1/textbook/10-1.mp3" },
      { hanzi: "能", pinyin: "néng", meaning: "Có thể (xin phép hoặc điều kiện cho phép)", partOfSpeech: "Động từ năng nguyện", radical: "月 (Nguyệt)", exampleHanzi: "我能坐这儿吗？", examplePinyin: "Wǒ néng zuò zhèr ma?", exampleMeaning: "Tôi có thể ngồi đây không?", audio: "/media/hsk1/textbook/10-4.mp3" },
      { hanzi: "坐", pinyin: "zuò", meaning: "Ngồi", partOfSpeech: "Động từ", radical: "土 (Thổ)", exampleHanzi: "请坐！", examplePinyin: "Qǐng zuò!", exampleMeaning: "Mời ngồi!", audio: "/media/hsk1/textbook/10-4.mp3" }
    ],
    dialogues: [
      {
        id: "d10-1", title: "Bài khóa 1: Đồ vật trên bàn", audioUrl: "/media/hsk1/textbook/10-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/10-1.mp3",
        lines: [
          { speaker: "A", hanzi: "桌子上有什么？", pinyin: "Zhuōzi shàng yǒu shénme?", meaning: "Trên bàn có cái gì?" },
          { speaker: "B", hanzi: "桌子上有一个电脑和一本书。", pinyin: "Zhuōzi shàng yǒu yí ge diànnǎo hé yì běn shū.", meaning: "Trên bàn có một chiếc máy tính và một quyển sách." }
        ]
      },
      {
        id: "d10-4", title: "Bài khóa 4: Xin phép ngồi", audioUrl: "/media/hsk1/textbook/10-4.mp3", workbookAudioUrl: "/media/hsk1/workbook/10-2.mp3",
        lines: [
          { speaker: "A", hanzi: "这儿有人吗？", pinyin: "Zhèr yǒu rén ma?", meaning: "Chỗ này có người không?" },
          { speaker: "B", hanzi: "没有。", pinyin: "Méiyǒu.", meaning: "Không có." },
          { speaker: "A", hanzi: "我能坐这儿吗？", pinyin: "Wǒ néng zuò zhèr ma?", meaning: "Tôi có thể ngồi ở đây được không?" },
          { speaker: "B", hanzi: "请坐！", pinyin: "Qǐng zuò!", meaning: "Mời ngồi!" }
        ]
      }
    ],
    slides: [
      {
        title: "Câu tồn hiện với 有 (yǒu) & Xin phép với 能...吗？",
        tag: "Ngữ pháp Bài 10",
        content: "• **Vị trí + 有 + Danh từ:** Biểu thị ở đâu có vật gì (桌子上有一个电脑).\n• **Phủ định của 有 là 没有** (không dùng 不有).\n• **我能 + Động từ + 吗？** Cấu trúc lịch sự để xin phép người khác.",
        tip: "Liên từ 和 (hé) chỉ dùng nối 2 danh từ/cụm danh từ, không dùng nối 2 câu!"
      }
    ],
    writingChars: [
      { char: "上", pinyin: "shàng", meaning: "Trên (3 nét)", strokes: 3 },
      { char: "下", pinyin: "xià", meaning: "Dưới (3 nét)", strokes: 3 },
      { char: "和", pinyin: "hé", meaning: "Và (8 nét)", strokes: 8 },
      { char: "能", pinyin: "néng", meaning: "Có thể (10 nét)", strokes: 10 },
      { char: "坐", pinyin: "zuò", meaning: "Ngồi (7 nét: Hai người ngồi trên đất 土)", strokes: 7 }
    ],
    quizzes: [
      { id: "q10-1", type: "listening_choice", prompt: "Nghe băng 10-4.mp3 và chọn câu xin phép của nhân vật A:", audioUrl: "/media/hsk1/textbook/10-4.mp3", options: ["我能坐这儿吗？", "桌子上有什么？", "前面那个人叫什么名字？", "王方在医院工作。"], correctIndex: 0, explanation: "Băng 10-4.mp3: Zhèr yǒu rén ma? — Méiyǒu. — Wǒ néng zuò zhèr ma? — Qǐng zuò!" }
    ]
  },
  {
    lessonNumber: 11,
    title: "现在几点",
    pinyin: "Xiànzài jǐ diǎn?",
    vietnamese: "Bây giờ là mấy giờ?",
    pdfPages: "SGK Tr.82-89 | SBT Tr.79-86",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 31 (20p): Từ vựng Thời gian trong ngày (现在, 点, 分, 中午, 时候) & Điện ảnh (电影)",
      "Buổi 32 (20p): Cách đọc Giờ - Phút, Trạng ngữ thời gian & Danh từ 前 (qián - trước)",
      "Buổi 33 (20p): Tập viết bút lông (现, 点, 分, 午, 回) & Khảo thí Bài 11"
    ],
    xpReward: 170,
    vocab: [
      { hanzi: "现在", pinyin: "xiànzài", meaning: "Bây giờ, hiện tại", partOfSpeech: "Danh từ", radical: "王 / 土", exampleHanzi: "现在几点？", examplePinyin: "Xiànzài jǐ diǎn?", exampleMeaning: "Bây giờ mấy giờ?", audio: "/media/hsk1/textbook/11-1.mp3" },
      { hanzi: "点", pinyin: "diǎn", meaning: "Giờ", partOfSpeech: "Lượng từ", radical: "灬 (Bốn chấm hỏa)", exampleHanzi: "现在十点十分。", examplePinyin: "Xiànzài shí diǎn shí fēn.", exampleMeaning: "Bây giờ là 10 giờ 10 phút.", audio: "/media/hsk1/textbook/11-1.mp3" },
      { hanzi: "分", pinyin: "fēn", meaning: "Phút", partOfSpeech: "Lượng từ", radical: "刀 (Đao)", exampleHanzi: "十点十分", examplePinyin: "shí diǎn shí fēn", exampleMeaning: "10 giờ 10 phút", audio: "/media/hsk1/textbook/11-1.mp3" },
      { hanzi: "中午", pinyin: "zhōngwǔ", meaning: "Buổi trưa", partOfSpeech: "Danh từ", radical: "丨", exampleHanzi: "中午十二点", examplePinyin: "zhōngwǔ shí'èr diǎn", exampleMeaning: "12 giờ trưa", audio: "/media/hsk1/textbook/11-1.mp3" },
      { hanzi: "时候", pinyin: "shíhou", meaning: "Lúc, khi", partOfSpeech: "Danh từ", radical: "日 / 亻", exampleHanzi: "什么时候？", examplePinyin: "Shénme shíhou?", exampleMeaning: "Khi nào / Lúc nào?", audio: "/media/hsk1/textbook/11-2.mp3" },
      { hanzi: "回", pinyin: "huí", meaning: "Về, quay về", partOfSpeech: "Động từ", radical: "囗 (Vi)", exampleHanzi: "爸爸什么时候回家？", examplePinyin: "Bàba shénme shíhou huí jiā?", exampleMeaning: "Khi nào bố về nhà?", audio: "/media/hsk1/textbook/11-2.mp3" },
      { hanzi: "电影", pinyin: "diànyǐng", meaning: "Phim, điện ảnh", partOfSpeech: "Danh từ", radical: "彡 (Sam)", exampleHanzi: "看电影", examplePinyin: "kàn diànyǐng", exampleMeaning: "Xem phim", audio: "/media/hsk1/textbook/11-2.mp3" },
      { hanzi: "住", pinyin: "zhù", meaning: "Ở, cư trú", partOfSpeech: "Động từ", radical: "亻(Nhân đứng)", exampleHanzi: "在北京住三天", examplePinyin: "zài Běijīng zhù sān tiān", exampleMeaning: "Ở Bắc Kinh 3 ngày", audio: "/media/hsk1/textbook/11-3.mp3" }
    ],
    dialogues: [
      {
        id: "d11-1", title: "Bài khóa 1: Hỏi giờ và giờ ăn cơm trưa", audioUrl: "/media/hsk1/textbook/11-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/11-1.mp3",
        lines: [
          { speaker: "A", hanzi: "现在几点？", pinyin: "Xiànzài jǐ diǎn?", meaning: "Bây giờ là mấy giờ?" },
          { speaker: "B", hanzi: "现在十点十分。", pinyin: "Xiànzài shí diǎn shí fēn.", meaning: "Bây giờ là 10 giờ 10 phút." },
          { speaker: "A", hanzi: "中午几点吃饭？", pinyin: "Zhōngwǔ jǐ diǎn chī fàn?", meaning: "Buổi trưa mấy giờ ăn cơm?" },
          { speaker: "B", hanzi: "十二点吃饭。", pinyin: "Shí'èr diǎn chī fàn.", meaning: "12 giờ ăn cơm." }
        ]
      },
      {
        id: "d11-2", title: "Bài khóa 2: Khi nào bố về nhà", audioUrl: "/media/hsk1/textbook/11-2.mp3", workbookAudioUrl: "/media/hsk1/workbook/11-2.mp3",
        lines: [
          { speaker: "A", hanzi: "爸爸什么时候回家？", pinyin: "Bàba shénme shíhou huí jiā?", meaning: "Khi nào bố về nhà?" },
          { speaker: "B", hanzi: "下午五点。", pinyin: "Xiàwǔ wǔ diǎn.", meaning: "5 giờ chiều." },
          { speaker: "A", hanzi: "我们什么时候去看电影？", pinyin: "Wǒmen shénme shíhou qù kàn diànyǐng?", meaning: "Khi nào chúng mình đi xem phim?" },
          { speaker: "B", hanzi: "六点三十分。", pinyin: "Liù diǎn sānshí fēn.", meaning: "6 giờ 30 phút." }
        ]
      }
    ],
    slides: [
      {
        title: "Cách nói Giờ - Phút & Vị trí Trạng ngữ Thời gian",
        tag: "Ngữ pháp Bài 11",
        content: "• **Số + 点 (diǎn - giờ) + Số + 分 (fēn - phút):** 10:10 -> 十点十分.\n• **Từ chỉ thời gian** có thể đứng ngay sau Chủ ngữ hoặc đầu câu (không bao giờ đứng cuối câu như tiếng Việt): 我 **星期一** 去北京.",
        tip: "Danh từ 前 (qián - trước): 三天前 (3 ngày trước), 星期五前 (trước thứ Sáu)."
      }
    ],
    writingChars: [
      { char: "点", pinyin: "diǎn", meaning: "Giờ (9 nét)", strokes: 9 },
      { char: "分", pinyin: "fēn", meaning: "Phút (4 nét)", strokes: 4 },
      { char: "午", pinyin: "wǔ", meaning: "Buổi trưa (4 nét)", strokes: 4 },
      { char: "回", pinyin: "huí", meaning: "Quay về (6 nét)", strokes: 6 },
      { char: "住", pinyin: "zhù", meaning: "Cư trú (7 nét)", strokes: 7 }
    ],
    quizzes: [
      { id: "q11-1", type: "listening_choice", prompt: "Nghe băng 11-1.mp3 và cho biết bây giờ là mấy giờ:", audioUrl: "/media/hsk1/textbook/11-1.mp3", options: ["10 giờ 10 phút (十点十分)", "12 giờ đúng (十二点)", "5 giờ chiều (下午五点)", "6 giờ 30 phút (六点三十分)"], correctIndex: 0, explanation: "Băng 11-1.mp3: Xiànzài jǐ diǎn? — Xiànzài shí diǎn shí fēn." }
    ]
  },
  {
    lessonNumber: 12,
    title: "明天的天气怎么样",
    pinyin: "Míngtiān de tiānqì zěnmeyàng?",
    vietnamese: "Thời tiết ngày mai thế nào?",
    pdfPages: "SGK Tr.90-97 | SBT Tr.87-94",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 34 (20p): Từ vựng Thời tiết (天气, 冷, 热, 下雨), Sức khỏe (身体) & Hoa quả (水果)",
      "Buổi 35 (20p): Đại từ nghi vấn 怎么样 (như thế nào), Phó từ 太...了 (quá...rồi) & Động từ 爱",
      "Buổi 36 (20p): Tập viết bút lông (天, 雨, 冷, 热, 水, 果) & Khảo thí Bài 12"
    ],
    xpReward: 170,
    vocab: [
      { hanzi: "天气", pinyin: "tiānqì", meaning: "Thời tiết", partOfSpeech: "Danh từ", radical: "大 / 气", exampleHanzi: "北京的天气怎么样？", examplePinyin: "Běijīng de tiānqì zěnmeyàng?", exampleMeaning: "Thời tiết Bắc Kinh thế nào?", audio: "/media/hsk1/textbook/12-1.mp3" },
      { hanzi: "怎么样", pinyin: "zěnmeyàng", meaning: "Như thế nào (hỏi tính chất, tình trạng)", partOfSpeech: "Đại từ nghi vấn", radical: "心 / 木", exampleHanzi: "你身体怎么样？", examplePinyin: "Nǐ shēntǐ zěnmeyàng?", exampleMeaning: "Sức khỏe của bạn thế nào?", audio: "/media/hsk1/textbook/12-3.mp3" },
      { hanzi: "太", pinyin: "tài", meaning: "Quá, lắm", partOfSpeech: "Phó từ", radical: "大 (Đại)", exampleHanzi: "太热了！", examplePinyin: "Tài rè le!", exampleMeaning: "Nóng quá rồi!", audio: "/media/hsk1/textbook/12-1.mp3" },
      { hanzi: "热", pinyin: "rè", meaning: "Nóng", partOfSpeech: "Tính từ", radical: "灬 (Bốn chấm hỏa)", exampleHanzi: "今天很热。", examplePinyin: "Jīntiān hěn rè.", exampleMeaning: "Hôm nay rất nóng.", audio: "/media/hsk1/textbook/12-1.mp3" },
      { hanzi: "冷", pinyin: "lěng", meaning: "Lạnh", partOfSpeech: "Tính từ", radical: "冫(Hai chấm băng)", exampleHanzi: "不冷不热", examplePinyin: "bù lěng bú rè", exampleMeaning: "Không lạnh không nóng", audio: "/media/hsk1/textbook/12-1.mp3" },
      { hanzi: "下雨", pinyin: "xià yǔ", meaning: "Đổ mưa, trời mưa", partOfSpeech: "Động từ ly hợp", radical: "雨 (Vũ)", exampleHanzi: "今天下雨吗？", examplePinyin: "Jīntiān xià yǔ ma?", exampleMeaning: "Hôm nay có mưa không?", audio: "/media/hsk1/textbook/12-2.mp3" },
      { hanzi: "身体", pinyin: "shēntǐ", meaning: "Cơ thể, sức khỏe", partOfSpeech: "Danh từ", radical: "身 (Thân)", exampleHanzi: "我身体不太好。", examplePinyin: "Wǒ shēntǐ bú tài hǎo.", exampleMeaning: "Sức khỏe tôi không tốt lắm.", audio: "/media/hsk1/textbook/12-3.mp3" },
      { hanzi: "水果", pinyin: "shuǐguǒ", meaning: "Hoa quả, trái cây", partOfSpeech: "Danh từ", radical: "水 / 木", exampleHanzi: "多吃些水果，多喝水。", examplePinyin: "Duō chī xiē shuǐguǒ, duō hē shuǐ.", exampleMeaning: "Ăn nhiều hoa quả, uống nhiều nước.", audio: "/media/hsk1/textbook/12-3.mp3" }
    ],
    dialogues: [
      {
        id: "d12-1", title: "Bài khóa 1: Hỏi thời tiết Bắc Kinh", audioUrl: "/media/hsk1/textbook/12-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/12-1.mp3",
        lines: [
          { speaker: "A", hanzi: "昨天北京的天气怎么样？", pinyin: "Zuótiān Běijīng de tiānqì zěnmeyàng?", meaning: "Hôm qua thời tiết Bắc Kinh thế nào?" },
          { speaker: "B", hanzi: "太热了。", pinyin: "Tài rè le.", meaning: "Nóng quá trời." },
          { speaker: "A", hanzi: "明天呢？明天的天气怎么样？", pinyin: "Míngtiān ne? Míngtiān de tiānqì zěnmeyàng?", meaning: "Còn ngày mai? Thời tiết ngày mai thế nào?" },
          { speaker: "B", hanzi: "明天的天气很好，不冷不热。", pinyin: "Míngtiān de tiānqì hěn hǎo, bù lěng bú rè.", meaning: "Thời tiết ngày mai rất đẹp, không lạnh không nóng." }
        ]
      }
    ],
    slides: [
      {
        title: "Cấu trúc cảm thán 太 + Tính từ + 了 & Phủ định 不太...",
        tag: "Ngữ pháp Bài 12",
        content: "• **太 + Tính từ + 了:** Quá ... rồi! (太热了 = Nóng quá rồi, 太好了 = Tốt quá rồi).\n• **不太 + Tính từ:** Không ... lắm (không đi với 了): 我身体不太好 (Sức khỏe tôi không tốt lắm).",
        tip: "Chữ 冷 (lěng - lạnh) có bộ Băng 冫, chữ 热 (rè - nóng) có 4 chấm Hỏa 灬 ở dưới!"
      }
    ],
    writingChars: [
      { char: "天", pinyin: "tiān", meaning: "Trời, ngày (4 nét)", strokes: 4 },
      { char: "雨", pinyin: "yǔ", meaning: "Mưa (8 nét)", strokes: 8 },
      { char: "冷", pinyin: "lěng", meaning: "Lạnh (7 nét)", strokes: 7 },
      { char: "水", pinyin: "shuǐ", meaning: "Nước (4 nét)", strokes: 4 },
      { char: "果", pinyin: "guǒ", meaning: "Quả (8 nét)", strokes: 8 }
    ],
    quizzes: [
      { id: "q12-1", type: "listening_choice", prompt: "Nghe băng 12-1.mp3 và cho biết thời tiết ngày mai như thế nào:", audioUrl: "/media/hsk1/textbook/12-1.mp3", options: ["很好，不冷不热 (Rất đẹp, không lạnh không nóng)", "太热了 (Quá nóng)", "太冷了 (Quá lạnh)", "下大雨 (Mưa to)"], correctIndex: 0, explanation: "Băng 12-1.mp3: Míngtiān de tiānqì hěn hǎo, bù lěng bú rè." }
    ]
  },
  {
    lessonNumber: 13,
    title: "他在学做中国菜呢",
    pinyin: "Tā zài xué zuò Zhōngguó cài ne",
    vietnamese: "Anh ấy đang học nấu món Trung Quốc đấy",
    pdfPages: "SGK Tr.98-105 | SBT Tr.95-102",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 37 (20p): Từ vựng Sinh hoạt (打电话, 睡觉, 电视, 喜欢) & Thán từ 喂 (wèi)",
      "Buổi 38 (20p): Thì tiếp diễn 在...呢 (đang làm gì) & Cách đọc Số điện thoại (số 1 đọc là yāo)",
      "Buổi 39 (20p): Tập viết bút lông (学, 睡, 觉, 电, 视) & Khảo thí Bài 13"
    ],
    xpReward: 180,
    vocab: [
      { hanzi: "喂", pinyin: "wèi", meaning: "Alô (khi nghe điện thoại)", partOfSpeech: "Thán từ", radical: "口 (Khẩu)", exampleHanzi: "喂，你在做什么呢？", examplePinyin: "Wèi, nǐ zài zuò shénme ne?", exampleMeaning: "Alô, bạn đang làm gì thế?", audio: "/media/hsk1/textbook/13-1.mp3" },
      { hanzi: "也", pinyin: "yě", meaning: "Cũng", partOfSpeech: "Phó từ", radical: "乛", exampleHanzi: "我也喜欢看书。", examplePinyin: "Wǒ yě xǐhuan kàn shū.", exampleMeaning: "Tôi cũng thích đọc sách.", audio: "/media/hsk1/textbook/13-1.mp3" },
      { hanzi: "学习", pinyin: "xuéxí", meaning: "Học tập", partOfSpeech: "Động từ", radical: "子 / 习", exampleHanzi: "他在学习汉语呢。", examplePinyin: "Tā zài xuéxí Hànyǔ ne.", exampleMeaning: "Anh ấy đang học tiếng Hán đấy.", audio: "/media/hsk1/textbook/13-2.mp3" },
      { hanzi: "睡觉", pinyin: "shuìjiào", meaning: "Ngủ", partOfSpeech: "Động từ", radical: "目 (Mục)", exampleHanzi: "我在睡觉呢。", examplePinyin: "Wǒ zài shuìjiào ne.", exampleMeaning: "Tôi đang ngủ mà.", audio: "/media/hsk1/textbook/13-3.mp3" },
      { hanzi: "电视", pinyin: "diànshì", meaning: "TiVi, truyền hình", partOfSpeech: "Danh từ", radical: "田 / 礻", exampleHanzi: "我不喜欢看电视。", examplePinyin: "Wǒ bù xǐhuan kàn diànshì.", exampleMeaning: "Tôi không thích xem tivi.", audio: "/media/hsk1/textbook/13-3.mp3" },
      { hanzi: "喜欢", pinyin: "xǐhuan", meaning: "Thích", partOfSpeech: "Động từ", radical: "口 / 欠", exampleHanzi: "我喜欢看电影。", examplePinyin: "Wǒ xǐhuan kàn diànyǐng.", exampleMeaning: "Tôi thích xem phim.", audio: "/media/hsk1/textbook/13-3.mp3" }
    ],
    dialogues: [
      {
        id: "d13-1", title: "Bài khóa 1: Gọi điện hỏi bạn đang làm gì", audioUrl: "/media/hsk1/textbook/13-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/13-1.mp3",
        lines: [
          { speaker: "A", hanzi: "喂，你在做什么呢？", pinyin: "Wèi, nǐ zài zuò shénme ne?", meaning: "Alô, bạn đang làm gì thế?" },
          { speaker: "B", hanzi: "我在看书呢。", pinyin: "Wǒ zài kàn shū ne.", meaning: "Tôi đang đọc sách." },
          { speaker: "A", hanzi: "大卫也在看书吗？", pinyin: "Dàwèi yě zài kàn shū ma?", meaning: "David cũng đang đọc sách à?" },
          { speaker: "B", hanzi: "他没看书，他在学做中国菜呢。", pinyin: "Tā méi kàn shū, tā zài xué zuò Zhōngguó cài ne.", meaning: "Cậu ấy không đọc sách, cậu ấy đang học nấu món Trung Quốc đấy." }
        ]
      }
    ],
    slides: [
      {
        title: "Cấu trúc đang diễn ra: 在 + Động từ + 呢 & Phủ định 没 (méi)",
        tag: "Ngữ pháp Bài 13",
        content: "• **Chủ ngữ + 在 (zài) + Động từ + Tân ngữ + 呢 (ne):** Biểu thị hành động đang diễn ra (他在学做中国菜呢).\n• **Phủ định:** Dùng **没 (méi) + Động từ** (không có 呢 ở cuối): 他没看书 (Cậu ấy không đang đọc sách).",
        tip: "Khi đọc số điện thoại hoặc số phòng, chữ số 1 (一 yī) thường đọc thành 'yāo' (ví dụ: 82304155)."
      }
    ],
    writingChars: [
      { char: "学", pinyin: "xué", meaning: "Học (8 nét)", strokes: 8 },
      { char: "习", pinyin: "xí", meaning: "Tập (3 nét)", strokes: 3 },
      { char: "也", pinyin: "yě", meaning: "Cũng (3 nét)", strokes: 3 },
      { char: "电", pinyin: "diàn", meaning: "Điện (5 nét)", strokes: 5 },
      { char: "视", pinyin: "shì", meaning: "Nhìn, tivi (8 nét)", strokes: 8 }
    ],
    quizzes: [
      { id: "q13-1", type: "listening_choice", prompt: "Nghe băng 13-1.mp3 và cho biết David (大卫) đang làm gì:", audioUrl: "/media/hsk1/textbook/13-1.mp3", options: ["在学做中国菜呢 (Đang học nấu món Trung)", "在看书呢 (Đang đọc sách)", "在睡觉呢 (Đang ngủ)", "在看电视呢 (Đang xem TV)"], correctIndex: 0, explanation: "Băng 13-1.mp3: Tā méi kàn shū, tā zài xué zuò Zhōngguó cài ne." }
    ]
  },
  {
    lessonNumber: 14,
    title: "她买了不少衣服",
    pinyin: "Tā mǎile bù shǎo yīfu",
    vietnamese: "Cô ấy đã mua không ít quần áo",
    pdfPages: "SGK Tr.106-113 | SBT Tr.103-110",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 40 (20p): Từ vựng Mua sắm (东西, 衣服, 苹果, 不少) & Lái xe (开车)",
      "Buổi 41 (20p): Trợ từ hoàn thành 了 (le), Danh từ 后 (hòu - sau khi) & Phó từ 都 (dōu - đều)",
      "Buổi 42 (20p): Tập viết bút lông (东, 西, 衣, 服, 少, 车) & Khảo thí Bài 14"
    ],
    xpReward: 180,
    vocab: [
      { hanzi: "东西", pinyin: "dōngxi", meaning: "Đồ đạc, thứ, đồ vật", partOfSpeech: "Danh từ", radical: "一 / 西", exampleHanzi: "买一点儿东西", examplePinyin: "mǎi yìdiǎnr dōngxi", exampleMeaning: "Mua một chút đồ", audio: "/media/hsk1/textbook/14-1.mp3" },
      { hanzi: "一点儿", pinyin: "yìdiǎnr", meaning: "Một chút, một ít", partOfSpeech: "Số lượng từ", radical: "一 / 灬", exampleHanzi: "一个苹果和一点儿水", examplePinyin: "yí ge píngguǒ hé yìdiǎnr shuǐ", exampleMeaning: "Một quả táo và một chút nước", audio: "/media/hsk1/textbook/14-1.mp3" },
      { hanzi: "苹果", pinyin: "píngguǒ", meaning: "Quả táo", partOfSpeech: "Danh từ", radical: "艹 (Thảo đầu)", exampleHanzi: "我买了一个苹果。", examplePinyin: "Wǒ mǎile yí ge píngguǒ.", exampleMeaning: "Tôi đã mua một quả táo.", audio: "/media/hsk1/textbook/14-1.mp3" },
      { hanzi: "看见", pinyin: "kànjiàn", meaning: "Nhìn thấy", partOfSpeech: "Động từ", radical: "目 / 见", exampleHanzi: "你看见张先生了吗？", examplePinyin: "Nǐ kànjiàn Zhāng xiānsheng le ma?", exampleMeaning: "Bạn có nhìn thấy ông Trương không?", audio: "/media/hsk1/textbook/14-2.mp3" },
      { hanzi: "开车", pinyin: "kāi chē", meaning: "Lái xe", partOfSpeech: "Động từ ly hợp", radical: "车 (Xa)", exampleHanzi: "他去学开车了。", examplePinyin: "Tā qù xué kāi chē le.", exampleMeaning: "Ông ấy đi học lái xe rồi.", audio: "/media/hsk1/textbook/14-2.mp3" },
      { hanzi: "衣服", pinyin: "yīfu", meaning: "Quần áo", partOfSpeech: "Danh từ", radical: "衣 (Y)", exampleHanzi: "她买了不少衣服。", examplePinyin: "Tā mǎile bù shǎo yīfu.", exampleMeaning: "Cô ấy đã mua không ít quần áo.", audio: "/media/hsk1/textbook/14-4.mp3" },
      { hanzi: "不少", pinyin: "bù shǎo", meaning: "Không ít, khá nhiều", partOfSpeech: "Hình dung từ", radical: "小 (Tiểu)", exampleHanzi: "不少衣服", examplePinyin: "bù shǎo yīfu", exampleMeaning: "Khá nhiều quần áo", audio: "/media/hsk1/textbook/14-4.mp3" },
      { hanzi: "都", pinyin: "dōu", meaning: "Đều, tất cả", partOfSpeech: "Phó từ", radical: "阝(Ấp)", exampleHanzi: "我们都是中国人。", examplePinyin: "Wǒmen dōu shì Zhōngguórén.", exampleMeaning: "Chúng tôi đều là người Trung Quốc.", audio: "/media/hsk1/textbook/14-4.mp3" }
    ],
    dialogues: [
      {
        id: "d14-1", title: "Bài khóa 1: Hỏi bạn vừa đi mua gì", audioUrl: "/media/hsk1/textbook/14-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/14-1.mp3",
        lines: [
          { speaker: "A", hanzi: "昨天上午你去哪儿了？", pinyin: "Zuótiān shàngwǔ nǐ qù nǎr le?", meaning: "Sáng hôm qua bạn đã đi đâu thế?" },
          { speaker: "B", hanzi: "我去商店买东西了。", pinyin: "Wǒ qù shāngdiàn mǎi dōngxi le.", meaning: "Tôi đã đi cửa hàng mua đồ." },
          { speaker: "A", hanzi: "你买什么了？", pinyin: "Nǐ mǎi shénme le?", meaning: "Bạn đã mua gì vậy?" },
          { speaker: "B", hanzi: "我买了一点儿苹果。", pinyin: "Wǒ mǎile yìdiǎnr píngguǒ.", meaning: "Tôi đã mua một ít táo." }
        ]
      }
    ],
    slides: [
      {
        title: "Trợ từ biểu thị sự hoàn thành 了 (le) & Phó từ 都 (dōu)",
        tag: "Ngữ pháp Bài 14",
        content: "• **Động từ + 了 + Số lượng + Tân ngữ:** Hành động đã hoàn thành (她买了不少衣服).\n• **Phủ định quá khứ:** Dùng **没 (méi) + Động từ** và **bỏ 了** (她没买衣服).\n• **Chủ ngữ số nhiều + 都 + Động từ:** Đứng sau chủ ngữ, trước động từ.",
        tip: "Cụm từ 不少 (bù shǎo - không ít) chính là cách người Trung Quốc nói 'rất nhiều' (很 多)!"
      }
    ],
    writingChars: [
      { char: "东", pinyin: "dōng", meaning: "Phía đông (5 nét)", strokes: 5 },
      { char: "西", pinyin: "xī", meaning: "Phía tây (6 nét)", strokes: 6 },
      { char: "衣", pinyin: "yī", meaning: "Áo (6 nét)", strokes: 6 },
      { char: "少", pinyin: "shǎo", meaning: "Ít (4 nét)", strokes: 4 },
      { char: "车", pinyin: "chē", meaning: "Xe (4 nét)", strokes: 4 }
    ],
    quizzes: [
      { id: "q14-1", type: "listening_choice", prompt: "Nghe băng 14-1.mp3 và cho biết sáng hôm qua nhân vật B đã mua gì:", audioUrl: "/media/hsk1/textbook/14-1.mp3", options: ["一点儿苹果 (Một ít táo)", "不少衣服 (Khá nhiều quần áo)", "一个杯子 (Một cái cốc)", "一本书 (Một quyển sách)"], correctIndex: 0, explanation: "Băng 14-1.mp3: Wǒ mǎile yìdiǎnr píngguǒ." }
    ]
  },
  {
    lessonNumber: 15,
    title: "我是坐飞机来的",
    pinyin: "Wǒ shì zuò fēijī lái de",
    vietnamese: "Tôi đi máy bay đến đây",
    pdfPages: "SGK Tr.114-125 | SBT Tr.111-118",
    sessionsCount: 3,
    sessionsPlan: [
      "Buổi 43 (20p): Từ vựng Giao thông (飞机, 出租车), Quen biết (认识), Khách sạn (饭店)",
      "Buổi 44 (20p): Cấu trúc nhấn mạnh 是...的 (shì...de) cho Thời gian, Địa điểm, Phương tiện trong quá khứ",
      "Buổi 45 (20p): Tập viết bút lông (飞, 机, 来, 欢, 迎) & Hoàn tất 150 Ấn chương HSK 1"
    ],
    xpReward: 200,
    vocab: [
      { hanzi: "认识", pinyin: "rènshi", meaning: "Quen biết", partOfSpeech: "Động từ", radical: "讠(Ngôn)", exampleHanzi: "很高兴认识你！", examplePinyin: "Hěn gāoxìng rènshi nǐ!", exampleMeaning: "Rất vui được làm quen với bạn!", audio: "/media/hsk1/textbook/15-1.mp3" },
      { hanzi: "年", pinyin: "nián", meaning: "Năm", partOfSpeech: "Danh từ", radical: "干 (Can)", exampleHanzi: "2011年9月", examplePinyin: "èr líng yī yī nián jiǔ yuè", exampleMeaning: "Tháng 9 năm 2011", audio: "/media/hsk1/textbook/15-1.mp3" },
      { hanzi: "大学", pinyin: "dàxué", meaning: "Đại học", partOfSpeech: "Danh từ", radical: "大 / 子", exampleHanzi: "我们在大学认识的。", examplePinyin: "Wǒmen zài dàxué rènshi de.", exampleMeaning: "Chúng tôi quen nhau ở trường đại học.", audio: "/media/hsk1/textbook/15-1.mp3" },
      { hanzi: "饭店", pinyin: "fàndiàn", meaning: "Khách sạn, nhà hàng lớn", partOfSpeech: "Danh từ", radical: "饣/ 广", exampleHanzi: "去饭店", examplePinyin: "qù fàndiàn", exampleMeaning: "Đi tới khách sạn", audio: "/media/hsk1/textbook/15-2.mp3" },
      { hanzi: "出租车", pinyin: "chūzūchē", meaning: "Xe taxi", partOfSpeech: "Danh từ", radical: "车 (Xa)", exampleHanzi: "坐出租车", examplePinyin: "zuò chūzūchē", exampleMeaning: "Đi bằng xe taxi", audio: "/media/hsk1/textbook/15-2.mp3" },
      { hanzi: "一起", pinyin: "yìqǐ", meaning: "Cùng nhau", partOfSpeech: "Phó từ", radical: "走 (Tẩu)", exampleHanzi: "我和他一起来的。", examplePinyin: "Wǒ hé tā yìqǐ lái de.", exampleMeaning: "Tôi và anh ấy cùng nhau đến.", audio: "/media/hsk1/textbook/15-2.mp3" },
      { hanzi: "高兴", pinyin: "gāoxìng", meaning: "Vui vẻ, phấn khởi", partOfSpeech: "Tính từ", radical: "高 (Cao)", exampleHanzi: "很高兴认识你！", examplePinyin: "Hěn gāoxìng rènshi nǐ!", exampleMeaning: "Rất vui được quen biết bạn!", audio: "/media/hsk1/textbook/15-3.mp3" },
      { hanzi: "飞机", pinyin: "fēijī", meaning: "Máy bay", partOfSpeech: "Danh từ", radical: "飞 / 木", exampleHanzi: "我是坐飞机来的。", examplePinyin: "Wǒ shì zuò fēijī lái de.", exampleMeaning: "Tôi đi máy bay đến đây.", audio: "/media/hsk1/textbook/15-4.mp3" }
    ],
    dialogues: [
      {
        id: "d15-1", title: "Bài khóa 1: Hỏi quen nhau từ khi nào", audioUrl: "/media/hsk1/textbook/15-1.mp3", workbookAudioUrl: "/media/hsk1/workbook/15-1.mp3",
        lines: [
          { speaker: "A", hanzi: "你和李小姐是什么时候认识的？", pinyin: "Nǐ hé Lǐ xiǎojiě shì shénme shíhou rènshi de?", meaning: "Bạn và cô Lý quen nhau từ khi nào vậy?" },
          { speaker: "B", hanzi: "我们是2011年9月认识的。", pinyin: "Wǒmen shì èr líng yī yī nián jiǔ yuè rènshi de.", meaning: "Chúng tôi quen nhau vào tháng 9 năm 2011." },
          { speaker: "A", hanzi: "你们在哪儿认识的？", pinyin: "Nǐmen zài nǎr rènshi de?", meaning: "Hai người quen nhau ở đâu?" },
          { speaker: "B", hanzi: "我们在大学认识的。", pinyin: "Wǒmen zài dàxué rènshi de.", meaning: "Chúng tôi quen nhau ở trường đại học." }
        ]
      },
      {
        id: "d15-4", title: "Bài khóa 4: Đi máy bay đến Bắc Kinh", audioUrl: "/media/hsk1/textbook/15-4.mp3", workbookAudioUrl: "/media/hsk1/workbook/15-2.mp3",
        lines: [
          { speaker: "A", hanzi: "你是怎么来北京的？", pinyin: "Nǐ shì zěnme lái Běijīng de?", meaning: "Bạn đến Bắc Kinh bằng phương tiện gì vậy?" },
          { speaker: "B", hanzi: "我是坐飞机来的。", pinyin: "Wǒ shì zuò fēijī lái de.", meaning: "Tôi đi máy bay đến đây." }
        ]
      }
    ],
    slides: [
      {
        title: "Cấu trúc nhấn mạnh 是...的 (shì...de) cực kỳ quan trọng",
        tag: "Ngữ pháp Đỉnh cao HSK 1",
        content: "Khi một sự việc **đã xảy ra rồi**, và người nói muốn hỏi hoặc nhấn mạnh **Thời gian, Địa điểm, Phương thức/Phương tiện** của sự việc đó, ta bọc **是 ... 的** quanh thành phần cần nhấn mạnh:\n• Nhấn mạnh thời gian: 我们 **是** 2011年9月认识 **的**。\n• Nhấn mạnh phương tiện: 我 **是** 坐飞机来 **的**。",
        tip: "Trong câu khẳng định có thể lược bỏ chữ 是, nhưng chữ 的 ở cuối câu bắt buộc phải giữ nguyên!"
      }
    ],
    writingChars: [
      { char: "年", pinyin: "nián", meaning: "Năm (6 nét)", strokes: 6 },
      { char: "大", pinyin: "dà", meaning: "Đại, to lớn (3 nét)", strokes: 3 },
      { char: "飞", pinyin: "fēi", meaning: "Bay (3 nét)", strokes: 3 },
      { char: "机", pinyin: "jī", meaning: "Máy (6 nét)", strokes: 6 },
      { char: "来", pinyin: "lái", meaning: "Đến (7 nét)", strokes: 7 }
    ],
    quizzes: [
      { id: "q15-1", type: "listening_choice", prompt: "Nghe băng 15-4.mp3 và cho biết nhân vật B đến Bắc Kinh bằng gì:", audioUrl: "/media/hsk1/textbook/15-4.mp3", options: ["坐飞机来的 (Đi máy bay đến)", "坐出租车来的 (Đi taxi đến)", "开车来的 (Tự lái xe đến)", "走路来的 (Đi bộ đến)"], correctIndex: 0, explanation: "Băng 15-4.mp3: Nǐ shì zěnme lái Běijīng de? — Wǒ shì zuò fēijī lái de." },
      { id: "q15-2", type: "sentence_order", prompt: "Ghép thẻ chữ thành câu 'Tôi đi máy bay đến đây':", words: ["来的", "我是", "飞机", "坐", "。"], correctOrder: ["我是", "坐", "飞机", "来的", "。"], explanation: "Cấu trúc nhấn mạnh phương tiện: 我是坐飞机来的。" }
    ]
  },
  {
    lessonNumber: 16,
    title: "HSK（一级）模拟试卷",
    pinyin: "HSK (Yī jí) Mólnǐ Shìjuàn",
    vietnamese: "Đề Thi Thử Tổng Kết HSK 1 Chuẩn Quốc Tế",
    pdfPages: "SBT Tr.119-137 (Đề thi mẫu)",
    sessionsCount: 1,
    sessionsPlan: [
      "Buổi 46 (40p): Thi thử HSK 1 toàn diện (20 câu Nghe với file 16 HSK模拟试卷.mp3 + 20 câu Đọc hiểu)"
    ],
    xpReward: 500,
    vocab: [
      { hanzi: "汉语", pinyin: "Hànyǔ", meaning: "Tiếng Hán (Tổng ôn 150 từ HSK 1)", partOfSpeech: "Tổng ôn", radical: "氵/ 讠", exampleHanzi: "祝贺你通过HSK一级！", examplePinyin: "Zhùhè nǐ tōngguò HSK yī jí!", exampleMeaning: "Chúc mừng bạn vượt qua kỳ thi HSK 1!", audio: "/media/hsk1/workbook/16 HSK（一级）模拟试卷.mp3" }
    ],
    dialogues: [
      {
        id: "d16-1",
        title: "Băng Ghi Âm Đề Thi Thử HSK 1 Chuẩn Hanban (16 HSK（一级）模拟试卷.mp3)",
        audioUrl: "/media/hsk1/workbook/16 HSK（一级）模拟试卷.mp3",
        workbookAudioUrl: "/media/hsk1/workbook/16 HSK（一级）模拟试卷.mp3",
        lines: [
          { speaker: "A", hanzi: "大家好！欢迎参加HSK（一级）考试。", pinyin: "Dàjiā hǎo! Huānyíng cānjiā HSK (yī jí) kǎoshì.", meaning: "Chào mọi người! Chào mừng tham gia kỳ thi HSK Cấp 1." },
          { speaker: "B", hanzi: "听力考试现在开始（共20题，约15分钟）。", pinyin: "Tīnglì kǎoshì xiànzài kāishǐ.", meaning: "Phần thi Nghe hiểu bắt đầu ngay bây giờ (Gồm 20 câu, khoảng 15 phút)." }
        ]
      }
    ],
    slides: [
      {
        title: "Cấu trúc Đề thi HSK 1 Quốc tế (Trang 119-137 Sách Bài Tập)",
        tag: "Khoa Trường Tổng Kết",
        content: "• **Phần 1 – Nghe hiểu (听力 - 20 câu, ~15 phút):** Gồm 4 phần nhỏ (Nghe câu chọn Đúng/Sai với hình, Nghe chọn tranh A/B/C, Nghe hội thoại chọn tranh, Nghe đoạn văn trả lời câu hỏi).\n• **Phần 2 – Đọc hiểu (阅读 - 20 câu, ~15 phút):** Nhìn chữ Hán kèm Pinyin ghép tranh, ghép câu hỏi - trả lời, điền từ vào chỗ trống.\n• **Điểm đậu:** 120 / 200 điểm.",
        tip: "Bấm sang tab 'Hội thoại & Băng gốc' để bật trực tiếp file 16 HSK（一级）模拟试卷.mp3 trong thư mục của bạn và làm bài thi thử!"
      }
    ],
    writingChars: [
      { char: "汉", pinyin: "Hàn", meaning: "Hán (5 nét)", strokes: 5 },
      { char: "语", pinyin: "yǔ", meaning: "Ngữ, ngôn ngữ (9 nét)", strokes: 9 },
      { char: "中", pinyin: "Zhōng", meaning: "Trung (4 nét)", strokes: 4 },
      { char: "国", pinyin: "guó", meaning: "Quốc, đất nước (8 nét)", strokes: 8 }
    ],
    quizzes: [
      {
        id: "q16-1",
        type: "listening_choice",
        prompt: "Bấm phát băng Đề Thi Thử HSK 1 (16 HSK（一级）模拟试卷.mp3) để kiểm tra âm thanh phòng thi và chọn khẩu hiệu mở đầu của giám khảo:",
        audioUrl: "/media/hsk1/workbook/16 HSK（一级）模拟试卷.mp3",
        options: [
          "大家好！欢迎参加HSK（一级）考试。",
          "今天天气很好，不冷不热。",
          "我是坐飞机来北京的。",
          "她买了不少衣服。"
        ],
        correctIndex: 0,
        explanation: "Lời mở đầu chuẩn của mọi kỳ thi HSK 1 Quốc tế: Dàjiā hǎo! Huānyíng cānjiā HSK (yī jí) kǎoshì!"
      }
    ]
  }
];

const fullCoursePayload = {
  courses: [
    {
      id: "hsk1",
      level: "HSK 1",
      title: "HSK 1 — Giáo Trình Chuẩn Quốc Tế (Trọn Bộ 15 Bài + 1 Đề Thi Tổng Kết)",
      badge: "Thư Sinh Nhập Môn",
      totalVocab: 150,
      totalLessons: 16,
      totalSessions: 46,
      estimatedHours: 16,
      sourceFolder: "HSK1",
      curriculumBreakdown: {
        textbookPages: 143,
        workbookPages: 137,
        characterBookPages: 34,
        answerKeyPages: 40,
        totalMp3Files: 123,
        lessonsCount: 15,
        mockExamCount: 1,
        sessionsPerLesson: 3,
        totalStudySessions: 46,
        minutesPerSession: "20 - 25 phút"
      },
      lessons: HSK1_LESSONS.map(l => ({
        id: `hsk1-lesson-${l.lessonNumber}`,
        status: "published",
        ...l
      }))
    }
  ]
};

fs.writeFileSync(OUT_FILE, JSON.stringify(fullCoursePayload, null, 2), 'utf8');
console.log(`✅ Đã chế bản hoàn chỉnh trọn bộ ${HSK1_LESSONS.length} Chương (${fullCoursePayload.courses[0].totalSessions} Buổi học) vào ${OUT_FILE}`);
