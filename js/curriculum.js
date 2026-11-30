/* curriculum: Master Curriculum — the complete TOEIC learning roadmap from zero to 900+.
   One tree of every topic, ordered by level (Absolute Beginner → Advanced) and split by skill
   (Fundamentals, Grammar, Vocabulary, Listening, Reading, Strategies, Professional English, Mastery).
   It is a map of WHAT to learn, not a schedule: the day-by-day plan stays on the Study Roadmap page.
   Ticks live in S.profile.cur { "<topic id>": "YYYY-MM-DD" }, so save, sync and Backup/Restore cover them. */
"use strict";

/* ---------- menu ---------- */
(() => {
  const at = MENU.findIndex(m => m[0] === "roadmap");
  MENU.splice(at, 0, ["curriculum", "Master Curriculum 0–900+", 0]);
  let n = 1; for (const m of MENU) if (m[0] !== "g") m[2] = n++;
  if (typeof SHEETS !== "undefined" && SHEETS["@more"]) { const l = SHEETS["@more"][1]; l.splice(Math.max(0, l.indexOf("roadmap")), 0, "curriculum"); }
})();

/* ---------- levels ---------- */
const CUR_LV = {
  AB: ["Absolute Beginner", "เริ่มจากศูนย์", "Pre-A1", "ต่ำกว่า ~120"],
  B: ["Beginner", "เริ่มต้น", "A1", "~120–225"],
  E: ["Elementary", "พื้นฐาน", "A2", "~225–550"],
  I: ["Intermediate", "กลาง", "B1", "~550–785"],
  UI: ["Upper Intermediate", "กลางค่อนสูง", "B2", "~785–945"],
  A: ["Advanced", "สูง", "C1", "945+"],
};
const CUR_LV_ORDER = ["AB", "B", "E", "I", "UI", "A"];

/* ---------- the tree ----------
   module: [code, English name, Thai name, level range, what it is for, groups]
   group:  [level, English name, Thai name, app link, items]
   item:   "English|ไทย" · leading "+" = topic added to the original list · third part = link to another branch */
const CUR = [
  ["00", "English Fundamentals", "พื้นฐานภาษาอังกฤษ", "AB–B", "เสียง ตัวเลข และประโยคแรก ทุกอย่างที่ต้องมีก่อนเรียน Grammar และก่อนฟัง TOEIC", [
    ["AB", "Alphabet & Sounds", "ตัวอักษรและเสียง", "#ipa-1", [
      "English Alphabet|ตัวอักษร 26 ตัว ชื่อตัวอักษร และการสะกดชื่อ",
      "Phonics|ความสัมพันธ์ระหว่างตัวสะกดกับเสียง",
      "+Spelling Patterns|รูปแบบการสะกดที่พบบ่อย (ea, ee, tion, ough)",
      "International Phonetic Alphabet (IPA)|การอ่านสัญลักษณ์เสียง",
      "Vowels|สระ: สั้น ยาว สระประสม และเสียง schwa /ə/",
      "Consonants|พยัญชนะ: ก้อง vs ไม่ก้อง, th, sh, ch, j, v, z",
      "+Thai-Specific Sound Problems|เสียงที่คนไทยมักพลาด: r/l, v/w, th, z, เสียงควบกล้ำ",
      "+Silent Letters|ตัวอักษรที่ไม่ออกเสียง",
    ]],
    ["AB", "Numbers & Everyday Data", "ตัวเลขและข้อมูลในชีวิตประจำวัน", "#listening", [
      "+Cardinal & Ordinal Numbers|ตัวเลขนับ และลำดับที่ (first, twenty-third)",
      "+-teen vs -ty|แยก fifteen กับ fifty ทั้งพูดและฟัง",
      "+Days, Months & Dates|วัน เดือน การพูดวันที่แบบ US/UK",
      "+Telling the Time|การบอกเวลา (quarter past, half past)",
      "+Prices, Currency & Percentages|ราคา สกุลเงิน เปอร์เซ็นต์ ทศนิยม",
      "+Phone Numbers, Emails & Addresses|เบอร์โทร อีเมล ที่อยู่ การสะกดชื่อ",
    ]],
    ["B", "Pronunciation in Words & Sentences", "การออกเสียงในคำและประโยค", "#ipa-11", [
      "Syllables|พยางค์และการนับพยางค์",
      "+Final Sounds & -s / -ed Endings|เสียงท้ายคำ และการออกเสียง -s, -es, -ed",
      "+Consonant Clusters|พยัญชนะควบ (str-, -sts, -nks)",
      "Word Stress|การเน้นเสียงในคำ (PREsent vs preSENT)",
      "Sentence Stress|การเน้นคำสำคัญในประโยค",
      "Intonation|ทำนองเสียงขึ้นลงในคำถามและประโยคบอกเล่า",
      "+Minimal Pairs (Speaking)|ออกเสียงคู่คำที่ต่างกันแค่เสียงเดียว (ship/sheep)",
    ]],
    ["B", "First Sentences", "สร้างประโยคแรก", "#grammar-3", [
      "Basic Expressions|สำนวนพื้นฐาน: ทักทาย ขอบคุณ ขอโทษ ขอความช่วยเหลือ",
      "Subject and Predicate|ภาคประธานและภาคแสดง",
      "+Verb to be|am / is / are / was / were",
      "+There is / There are|มี... (บอกการมีอยู่)",
      "Basic Sentence Formation|สร้างประโยค S+V, S+V+O, S+V+C",
      "Sentence Types|ชนิดประโยค: บอกเล่า คำถาม คำสั่ง อุทาน",
      "Negative Sentences|ประโยคปฏิเสธ (not, don't, doesn't, didn't)",
      "Question Formation|การสร้างคำถาม Yes/No และ WH-",
      "+Imperatives|ประโยคคำสั่งและขอร้อง (Please check…, Don't…)",
      "+Capitalization & Punctuation|ตัวพิมพ์ใหญ่และเครื่องหมายวรรคตอน",
      "Basic Conversation|บทสนทนาพื้นฐาน: แนะนำตัว ถามทาง สั่งอาหาร",
    ]],
  ]],
  ["01", "English Grammar Foundations", "ไวยากรณ์พื้นฐาน", "B–E", "ชนิดคำ กริยา โครงสร้างประโยค และ Tense หลัก ซึ่งเป็นแกนของ Part 5–6", [
    ["B", "Parts of Speech", "ชนิดของคำ 8 ชนิด", "#grammar-1", [
      "Parts of Speech Overview|ภาพรวมชนิดคำ และหน้าที่ในประโยค",
      "Nouns|คำนาม",
      "Singular and Plural Nouns|นามเอกพจน์ พหูพจน์ และพหูพจน์ไม่ปกติ",
      "Countable and Uncountable Nouns|นามนับได้ นับไม่ได้ (information, equipment)",
      "+Possessive Nouns & Compound Nouns|'s และนามผสม (sales report, safety manager)",
      "Pronouns|สรรพนาม: ประธาน กรรม เจ้าของ (my/mine) และ -self",
      "Articles (A, An, The)|คำนำหน้านาม",
      "Determiners|ตัวกำหนดนาม: this/that, my/your, each/every",
      "Quantifiers|คำบอกปริมาณ: some/any, much/many, a few/a little, both/either/neither",
      "Adjectives|คุณศัพท์: ตำแหน่ง ลำดับคำ, -ed vs -ing (interested/interesting)",
      "Adverbs|กริยาวิเศษณ์: ท่าทาง ความถี่ ระดับ และตำแหน่งในประโยค",
      "Prepositions|บุพบท: เวลา (in/on/at) สถานที่ ทิศทาง",
      "Conjunctions|คำเชื่อมพื้นฐาน: and, but, or, so, because",
    ]],
    ["B", "Verbs", "กริยา", "#grammar-4", [
      "Main Verbs|กริยาแท้",
      "Auxiliary Verbs|กริยาช่วย be / do / have",
      "+Linking Verbs|กริยาเชื่อม (become, seem, remain + adjective)",
      "+Transitive & Intransitive Verbs|กริยาที่ต้องมีกรรม และไม่ต้องมีกรรม (raise vs rise)",
      "+Regular & Irregular Verbs|กริยา 3 ช่องปกติและไม่ปกติ",
      "Modal Verbs|กริยาช่วยแสดงความหมาย: can, could, must, should, will, would, may, might",
    ]],
    ["E", "Sentence Structure", "โครงสร้างประโยค", "#grammar-3", [
      "Sentence Structure|5 โครงสร้างประโยคพื้นฐาน และลำดับคำ",
      "Subject-Verb Agreement|ประธานกับกริยาต้องสอดคล้องกัน (รวมเรื่องนี้จาก 2 หมวดไว้ที่นี่ที่เดียว)",
      "+Simple, Compound & Complex Sentences|ประโยคความเดียว ความรวม ความซ้อน",
    ]],
    ["E", "Tenses", "กาล (Tense) ทั้ง 12 แบบ", "#grammar-8", [
      "Basic Tenses Overview|ภาพรวม Tense: เวลา + ลักษณะการกระทำ",
      "Present Simple|ปัจจุบันกาลธรรมดา",
      "Present Continuous|ปัจจุบันกาลกำลังกระทำ",
      "Past Simple|อดีตกาลธรรมดา",
      "Past Continuous|อดีตกาลกำลังกระทำ",
      "Future Forms|อนาคต: will, be going to, present continuous, present simple (ตารางเวลา)",
      "Present Perfect|ปัจจุบันกาลสมบูรณ์",
      "+Present Perfect Continuous|ปัจจุบันกาลสมบูรณ์กำลังกระทำ",
      "Past Perfect|อดีตกาลสมบูรณ์",
      "+Future Continuous & Future Perfect|อนาคตกำลังกระทำ และอนาคตสมบูรณ์ (by next Monday)",
      "+Time Expressions & Tense Signals|คำบอกเวลาที่ชี้ Tense (since, already, by the time, next quarter)",
    ]],
    ["E", "Voice & Comparison", "ประโยค Active/Passive และการเปรียบเทียบ", "#grammar-17", [
      "Active Voice|ประโยคประธานเป็นผู้กระทำ",
      "Passive Voice|ประโยคถูกกระทำ (be + V3) ใน Tense หลัก",
      "Comparisons|เปรียบเทียบขั้นกว่า ขั้นสุด และ as…as",
    ]],
  ]],
  ["02", "Grammar for TOEIC", "ไวยากรณ์ระดับกลางที่ออกสอบ", "I–UI", "โครงสร้างประโยคซ้อนที่ Part 5–6 ใช้แยกคนได้ 600 กับ 850+", [
    ["I", "Verb Patterns", "รูปแบบกริยา", "#grammar-18", [
      "Gerunds|V-ing ทำหน้าที่เป็นนาม",
      "Infinitives|to + V1",
      "+Verb + Gerund / Infinitive Patterns|กริยาที่ตามด้วย V-ing หรือ to V (avoid doing, plan to do)",
      "+Used to / Be used to / Get used to|เคย… / เคยชินกับ…",
      "+Causatives|have / get / make / let something done",
      "Participles|V-ing และ V3 ขยายนาม (the attached file, a growing company)",
    ]],
    ["I", "Clauses", "อนุประโยค", "#grammar-20", [
      "Relative Clauses / Adjective Clauses|อนุประโยคขยายนาม: who, which, that, whose, where (รวม 2 ชื่อที่ซ้ำกันเป็นหัวข้อเดียว)",
      "Adverb Clauses|อนุประโยคบอกเวลา เหตุผล เงื่อนไข ข้อขัดแย้ง (although, once, as soon as)",
      "Noun Clauses|อนุประโยคทำหน้าที่นาม (what, whether, that)",
      "+Reported Speech|การเล่าคำพูด",
      "+Indirect Questions|คำถามซ้อน (Do you know where…?) ออกบ่อยใน Part 2",
      "Conditional Sentences|ประโยคเงื่อนไข แบบ 0, 1, 2, 3",
    ]],
    ["UI", "Sentence Control", "การคุมโครงสร้างประโยค", "#grammar-24", [
      "Reduced Clauses|การลดรูปอนุประโยค (Once approved, … / Items left …)",
      "Parallel Structure|โครงสร้างคู่ขนาน (both A and B, not only… but also)",
      "+Too / Enough / So / Such|โครงสร้าง too…to, enough to, so…that, such…that",
      "+Pronoun & Reflexive Traps|กับดักสรรพนาม (himself, by oneself, each other)",
      "+Commonly Confused Grammar Words|คำที่สับสนบ่อย (despite / although, during / while, because of / because)",
    ]],
  ]],
  ["03", "Vocabulary Development", "คำศัพท์", "AB–UI", "ใช้กับทุก Part: ฟังออกและอ่านเร็วขึ้นเมื่อรู้คำ เรียงจากคำในชีวิตประจำวันไปถึงคำธุรกิจระดับสูง", [
    ["AB", "Everyday Vocabulary", "คำศัพท์ชีวิตประจำวัน", "#oxford", [
      "+Core High-Frequency Words (Oxford 3000 A1–A2)|คำที่ใช้บ่อยที่สุด",
      "Basic Vocabulary|ของรอบตัว สี ตัวเลข เวลา ร่างกาย",
      "Everyday Vocabulary|กิจวัตรประจำวัน",
      "Family and Relationships|ครอบครัวและความสัมพันธ์",
      "Food and Beverage|อาหารและเครื่องดื่ม",
      "Shopping|การซื้อของ",
      "Health|สุขภาพ การนัดแพทย์ ร้านยา",
      "Education|การศึกษา การอบรม",
      "+Housing & Facilities|ที่อยู่อาศัย อาคาร การซ่อมบำรุงอาคาร",
      "+Weather & Leisure|อากาศ งานอดิเรก",
    ]],
    ["E", "TOEIC Topic Vocabulary", "คำศัพท์ตามสถานการณ์ใน TOEIC", "#vocab", [
      "Transportation|การเดินทาง ขนส่งสาธารณะ ตารางเที่ยวบิน",
      "Travel|การท่องเที่ยว การจองตั๋ว",
      "Hotel and Restaurant|โรงแรมและร้านอาหาร",
      "Workplace|ที่ทำงาน",
      "Office Administration|งานธุรการ อุปกรณ์สำนักงาน",
      "Employment and Recruitment|การจ้างงานและสรรหา",
      "Human Resources|ทรัพยากรบุคคล สวัสดิการ การประเมินผล",
      "Meetings and Conferences|การประชุมและงานสัมมนา",
      "Customer Service|บริการลูกค้า การร้องเรียน การคืนสินค้า",
      "+Retail & Purchasing|ร้านค้าปลีก การสั่งซื้อ จัดซื้อ (รวม Shopping ระดับธุรกิจ)",
      "+Events & Entertainment|งานอีเวนต์ คอนเสิร์ต พิพิธภัณฑ์",
    ]],
    ["E", "Word Knowledge", "ความรู้เรื่องคำ", "#grammar-2", [
      "Word Families|ตระกูลคำ (produce / product / productive / productivity)",
      "Prefixes and Suffixes|คำนำหน้าและหางคำ ใช้เดาชนิดคำใน Part 5",
      "Synonyms and Antonyms|คำเหมือนและคำตรงข้าม",
      "Collocations|คำที่มักใช้คู่กัน (meet a deadline, place an order)",
      "Phrasal Verbs|กริยาวลี (fill out, carry out, set up)",
      "+Commonly Confused Words|คำที่หน้าตา/ความหมายคล้ายกัน (affect / effect, lend / borrow)",
      "Idioms|สำนวน",
    ]],
    ["I", "Business Vocabulary", "คำศัพท์ธุรกิจ", "#oxford", [
      "Business|ธุรกิจทั่วไป",
      "Management|การบริหาร",
      "Finance and Accounting|การเงินและบัญชี",
      "Banking|ธนาคาร",
      "Marketing and Sales|การตลาดและการขาย",
      "Logistics and Supply Chain|โลจิสติกส์และห่วงโซ่อุปทาน",
      "Manufacturing|การผลิต (คำระดับ TOEIC: plant, assembly line, shipment)",
      "Technology and IT|เทคโนโลยีและไอที",
      "Contracts and Agreements|สัญญาและข้อตกลง",
      "Business Correspondence|ภาษาในเอกสารและจดหมายธุรกิจ",
      "+Real Estate & Construction|อสังหาริมทรัพย์ การก่อสร้าง ปรับปรุงอาคาร",
    ]],
    ["UI", "Advanced Vocabulary", "คำศัพท์ระดับสูง", "#oxford", [
      "Academic and Advanced Vocabulary|คำระดับ B2–C1 (Oxford 5000)",
      "+Formal vs Informal Word Choice|เลือกระดับภาษาให้เหมาะกับบริบท",
      "+Business Abbreviations|อักษรย่อธุรกิจ (ASAP, ETA, FYI, Q3, HR)",
    ]],
  ]],
  ["04", "Listening Foundations", "ทักษะการฟังพื้นฐาน", "AB–I", "จากแยกเสียงเดี่ยว → ฟังคำในเสียงพูดจริง → จับใจความ เป็นฐานของ Part 1–4", [
    ["AB", "Sound Level", "ระดับเสียง", "#ipa-18", [
      "Sound Recognition|แยกเสียงที่ได้ยิน",
      "Phoneme Recognition|แยกหน่วยเสียงในภาษาอังกฤษ",
      "Minimal Pairs|ฟังแยกคู่คำที่ต่างกันเสียงเดียว",
      "Word Recognition|จำคำได้เมื่อได้ยิน",
      "+Homophones|คำเสียงเหมือนแต่คนละคำ (right / write, fare / fair)",
      "+Hearing -s / -ed Endings|ฟังเสียงท้ายคำที่บอก Tense และพหูพจน์",
    ]],
    ["B", "Natural Speech", "เสียงพูดตามธรรมชาติ", "#ipa-12", [
      "Stress & Intonation in Listening|ใช้เสียงเน้นและทำนองจับคำสำคัญ (ต่อยอดจาก 00 ไม่สอนซ้ำ)",
      "Connected Speech|เสียงพูดต่อเนื่อง",
      "Linking Sounds|การเชื่อมเสียงระหว่างคำ (pick it up)",
      "Reduced Sounds|เสียงลดรูป (gonna, wanna, kinda)",
      "Weak Forms|รูปเสียงอ่อนของคำเล็ก (to, for, can, of)",
      "+Contractions|คำย่อ (I'd, we've, won't, there'll)",
      "+Elision & Assimilation|เสียงหายและเสียงกลืน (next day, did you)",
    ]],
    ["E", "Accents", "สำเนียง", "#ipa-13", [
      "American English|สำเนียงอเมริกัน",
      "British English|สำเนียงอังกฤษ",
      "+Canadian English|สำเนียงแคนาดา (TOEIC ใช้ 4 สำเนียง)",
      "Australian English|สำเนียงออสเตรเลีย",
    ]],
    ["E", "Listening for Information", "ฟังเพื่อเก็บข้อมูล", "#listening", [
      "Listening for Keywords|ฟังคำสำคัญ",
      "Listening for Main Ideas|ฟังใจความหลัก",
      "Listening for Details|ฟังรายละเอียด",
      "Listening for Numbers and Dates|ฟังตัวเลข วันที่ ราคา เวลา",
      "Listening for Locations|ฟังสถานที่",
      "Listening for Names|ฟังชื่อคน ชื่อบริษัท ตำแหน่งงาน",
      "Listening for Instructions|ฟังคำสั่งและขั้นตอน",
      "+Listening for Sequence & Changes|ฟังลำดับเหตุการณ์และการเปลี่ยนแผน (actually, instead)",
    ]],
    ["I", "Listening for Meaning", "ฟังความหมายที่ลึกขึ้น", "#listening", [
      "Listening for Intentions|ฟังเจตนาผู้พูด (เสนอ ขอ ปฏิเสธ)",
      "Listening for Implied Meaning|ฟังความหมายแฝง",
      "+Speaker Attitude & Tone|ท่าทีและอารมณ์ของผู้พูด",
      "Paraphrase Recognition|จับคำที่ถูกพูดใหม่ด้วยคำอื่น",
      "Distractor Recognition|จับกับดัก: เสียงคล้าย คำซ้ำ ข้อมูลที่ถูกเปลี่ยน",
      "+Short-Term Memory & Note-Free Listening|จำข้อมูลระหว่างฟัง (TOEIC ห้ามจด)",
    ]],
  ]],
  ["05", "TOEIC Listening", "TOEIC Listening Part 1–4", "E–UI", "100 ข้อ ประมาณ 45 นาที ใช้ทุกอย่างจาก 00, 01 และ 04", [
    ["E", "Part 1: Photographs", "Part 1 ภาพถ่าย (6 ข้อ)", "#guide", [
      "People and Actions|คนกำลังทำอะไร",
      "Objects and Locations|สิ่งของและตำแหน่ง",
      "+People vs No-People Photos|ภาพมีคน vs ภาพไม่มีคน",
      "Workplace Activities|กิจกรรมในที่ทำงาน โรงงาน คลังสินค้า",
      "Preposition Recognition|ฟังบุพบทบอกตำแหน่ง|← 01 Prepositions",
      "Present Continuous|ประโยค is/are + V-ing|← 01 Tenses",
      "Passive Voice|is being + V3 / has been + V3|← 01 Voice",
      "Similar-Sounding Words|คำเสียงคล้าย|← 04 Sound Level",
      "Common Distractors|กับดักที่พบบ่อยของ Part 1",
    ]],
    ["E", "Part 2: Question-Response", "Part 2 ถาม–ตอบ (25 ข้อ)", "#guide", [
      "WH-Questions|คำถาม Who / What / When / Where / Why / How",
      "Yes/No Questions|คำถาม Yes/No",
      "+Negative Questions|คำถามปฏิเสธ (Didn't you…? Isn't it…?)",
      "Choice Questions|คำถามให้เลือก A or B",
      "Tag Questions|คำถามท้ายประโยค (…, isn't it?)",
      "+Indirect / Embedded Questions|คำถามซ้อน|← 02 Clauses",
      "Statements|ประโยคบอกเล่าที่ต้องตอบโต้",
      "Requests|การขอร้อง",
      "Suggestions|การเสนอแนะ",
      "+Offers & Invitations|การเสนอความช่วยเหลือและการเชิญ",
      "Indirect Responses|คำตอบอ้อม (I'll check. / Ask Mr. Lee.)",
      "Question-Response Patterns|รูปแบบคู่ถาม–ตอบที่พบบ่อย",
      "Distractor Analysis|วิเคราะห์กับดัก: คำซ้ำ เสียงคล้าย ตอบผิด WH|← 04 Listening for Meaning",
    ]],
    ["I", "Part 3: Conversations", "Part 3 บทสนทนา (39 ข้อ)", "#guide", [
      "Two-Person Conversations|บทสนทนา 2 คน",
      "Three-Person Conversations|บทสนทนา 3 คน",
      "Workplace Conversations|บทสนทนาในที่ทำงาน",
      "Meetings|การประชุม",
      "Travel Arrangements|การจัดการเดินทาง",
      "Customer Service|บริการลูกค้า",
      "Problems and Solutions|ปัญหาและทางแก้",
      "Main Idea Questions|คำถามใจความหลัก (topic, purpose)",
      "+Speaker & Location Questions|ใครพูด พูดที่ไหน ทำงานอะไร",
      "Detail Questions|คำถามรายละเอียด",
      "+Next-Action Questions|คำถาม What will the man do next?",
      "Inference Questions|คำถามอนุมาน",
      "Speaker Intention|เจตนาของประโยคที่ยกมา (What does the woman mean when she says…)",
      "Graphic-Based Questions|คำถามประกอบตาราง แผนผัง กราฟ",
    ]],
    ["UI", "Part 4: Talks", "Part 4 พูดคนเดียว (30 ข้อ)", "#guide", [
      "Announcements|ประกาศ",
      "Public Announcements|ประกาศในที่สาธารณะ (สนามบิน สถานี ห้าง)",
      "Advertisements|โฆษณา",
      "News Reports|ข่าว",
      "+Weather & Traffic Reports|พยากรณ์อากาศและรายงานจราจร",
      "Recorded Messages|ข้อความเสียงอัตโนมัติและฝากข้อความ",
      "Instructions|คำแนะนำขั้นตอน",
      "Presentations|การนำเสนอ",
      "+Meeting Excerpts & Tours|ช่วงหนึ่งของการประชุม การนำชม",
      "Main Idea|ใจความหลัก",
      "Supporting Details|รายละเอียดสนับสนุน",
      "Speaker Purpose|จุดประสงค์ของผู้พูด",
      "Inference|การอนุมาน",
      "Graphic-Based Questions|คำถามประกอบภาพ ตาราง",
    ]],
  ]],
  ["06", "Reading Foundations", "ทักษะการอ่านพื้นฐาน", "B–UI", "อ่านประโยค → อ่านย่อหน้า → อ่านเร็วและแม่น เป็นฐานของ Part 6–7", [
    ["B", "Sentence Reading", "อ่านระดับประโยค", "#reading-1", [
      "Sentence Analysis|หาประธาน กริยาแท้ และส่วนขยาย",
      "Vocabulary in Context|เดาความหมายคำจากบริบท",
      "Context Clues|เบาะแสในบริบท (คำอธิบาย ตัวอย่าง คำตรงข้าม)",
      "Reference Words / Pronoun References|คำอ้างอิง it, they, this, which ชี้กลับไปที่อะไร (รวม 2 หัวข้อที่ซ้ำกัน)",
      "Complex Sentence Analysis|แตกประโยคยาวที่มีหลายอนุประโยค|← 02 Clauses",
    ]],
    ["E", "Paragraph Reading", "อ่านระดับย่อหน้า", "#reading", [
      "Reading Comprehension|ความเข้าใจในการอ่าน",
      "Paragraph Structure|โครงสร้างย่อหน้า: ประโยคใจความ ประโยคสนับสนุน",
      "Identifying Main Ideas|หาใจความหลัก",
      "Identifying Supporting Details|หารายละเอียดสนับสนุน",
      "Identifying Specific Information|หาข้อมูลเฉพาะ (ชื่อ วันที่ ตัวเลข)",
      "Logical Relationships|ความสัมพันธ์เชิงเหตุผล: เหตุ–ผล เปรียบเทียบ ขัดแย้ง ลำดับ",
      "Paraphrasing|จับใจความที่ถูกเขียนใหม่ด้วยคำอื่น",
      "Inference|การอนุมานจากสิ่งที่ไม่ได้เขียนตรง ๆ",
      "+Author's Purpose & Tone|จุดประสงค์และน้ำเสียงของผู้เขียน",
    ]],
    ["I", "Reading Skills for Tests", "ทักษะอ่านสำหรับข้อสอบ", "#reading", [
      "Skimming|อ่านกวาดหาใจความ",
      "Scanning|อ่านหาข้อมูลเฉพาะจุด",
      "+Reading Tables, Forms & Charts|อ่านตาราง แบบฟอร์ม กราฟ",
      "+Business Document Formats|รูปแบบอีเมล memo ใบแจ้งหนี้ ตารางเวลา",
      "Reading Speed|ความเร็วในการอ่าน",
      "Reading Accuracy|ความแม่นยำในการอ่าน",
    ]],
  ]],
  ["07", "TOEIC Reading", "TOEIC Reading Part 5–7", "E–UI", "100 ข้อ 75 นาที ใช้ทุกอย่างจาก 01, 02, 03 และ 06", [
    ["E", "Part 5: Incomplete Sentences", "Part 5 เติมประโยค (30 ข้อ)", "#reading-2", [
      "Word Forms / Parts of Speech Questions|ข้อสอบชนิดคำและรูปคำ (รวม 2 หัวข้อที่ซ้ำกัน)|← 01 Parts of Speech, 03 Word Knowledge",
      "Adjectives and Adverbs|เลือกคุณศัพท์หรือกริยาวิเศษณ์",
      "Verb Forms|รูปกริยา (V1, V-ing, V3, to V)|← 02 Verb Patterns",
      "Tenses|เลือก Tense จากคำบอกเวลา|← 01 Tenses",
      "+Active vs Passive|เลือก Active หรือ Passive|← 01 Voice",
      "Subject-Verb Agreement|ประธานกับกริยา|← 01 Sentence Structure",
      "Pronouns|สรรพนาม|← 01 Parts of Speech",
      "Articles|คำนำหน้านาม",
      "Prepositions|บุพบท",
      "Conjunctions|คำเชื่อม vs บุพบท (although / despite)",
      "+Relative Pronouns|who / which / whose / that",
      "+Comparatives|ขั้นกว่า ขั้นสุด",
      "Vocabulary|ข้อศัพท์ล้วน",
      "Collocations|คำที่ใช้คู่กัน",
      "Sentence Structure|โครงสร้างประโยค",
      "Contextual Grammar|ไวยากรณ์ที่ต้องดูความหมายประกอบ",
    ]],
    ["I", "Part 6: Text Completion", "Part 6 เติมข้อความ (16 ข้อ)", "#reading-5", [
      "Sentence Completion (Grammar in Context)|เติมคำด้วยไวยากรณ์ที่ต้องดูทั้งย่อหน้า",
      "Vocabulary in Context|เติมคำศัพท์ตามบริบท",
      "+Tense Consistency Across Sentences|Tense ต้องสอดคล้องกับประโยครอบ ๆ",
      "Transitional Words|คำเชื่อมระหว่างประโยค (however, therefore, in addition)",
      "Sentence Insertion|เลือกประโยคที่เหมาะสมใส่ในช่อง",
      "Paragraph Coherence|ความต่อเนื่องของย่อหน้า",
      "Text Organization|การเรียงลำดับเนื้อหา",
      "Business Document Analysis|วิเคราะห์เอกสารธุรกิจ (อีเมล ประกาศ memo)",
    ]],
    ["I", "Part 7: Passage Formats", "Part 7 รูปแบบบทอ่าน (54 ข้อ)", "#reading-4", [
      "Single Passages|บทอ่านเดี่ยว",
      "Double Passages|บทอ่านคู่",
      "Triple Passages|บทอ่านสามชิ้น",
      "Multiple Sources & Cross-Text Connections|เชื่อมข้อมูลข้ามเอกสาร (รวม 2 หัวข้อที่ซ้ำกัน)",
    ]],
    ["I", "Part 7: Text Types", "Part 7 ประเภทเอกสาร", "#reading", [
      "Emails|อีเมล",
      "Letters|จดหมาย",
      "+Memos|บันทึกภายใน",
      "Notices|ประกาศ",
      "Advertisements|โฆษณา",
      "Articles|บทความ",
      "Reports|รายงาน",
      "Forms|แบบฟอร์ม",
      "Invoices|ใบแจ้งหนี้",
      "Schedules|ตารางเวลา",
      "+Web Pages & Reviews|หน้าเว็บ และรีวิวลูกค้า",
      "Text Messages|ข้อความ SMS",
      "Online Chats|แชตกลุ่ม",
      "Business Documents|เอกสารธุรกิจอื่น ๆ",
    ]],
    ["UI", "Part 7: Question Types", "Part 7 ประเภทคำถาม", "#reading-9", [
      "Main Idea Questions|คำถามใจความหลัก",
      "Purpose Questions|คำถามจุดประสงค์",
      "Detail Questions|คำถามรายละเอียด",
      "Inference Questions|คำถามอนุมาน",
      "Vocabulary Questions|คำถามความหมายคำ (closest in meaning)",
      "NOT / EXCEPT Questions|คำถาม NOT / EXCEPT",
      "Paraphrase Questions|คำถามที่ใช้คำต่างจากบทอ่าน",
      "Information Matching|จับคู่ข้อมูลข้ามเอกสาร",
      "+Sentence Position Questions|เลือกตำแหน่ง [1]–[4] ที่จะใส่ประโยค",
      "+Writer's Intention in Chats|เจตนาของข้อความในแชต (At 10:15, what does … mean)",
    ]],
  ]],
  ["08", "TOEIC Test-Taking Strategies", "กลยุทธ์ทำข้อสอบ TOEIC", "I–UI", "วิธีใช้ความรู้ที่มีให้ได้คะแนนสูงสุดภายในเวลา 2 ชั่วโมง", [
    ["I", "Know the Test", "รู้จักข้อสอบ", "#guide", [
      "Understanding the TOEIC Format|โครงสร้าง 7 Parts 200 ข้อ",
      "+Scoring & CEFR Levels|คะแนน 5–495 ต่อส่วน รวม 10–990 และเทียบระดับ CEFR",
      "+Test-Day Rules & Answer Sheet|กติกาวันสอบ การฝนกระดาษคำตอบ",
    ]],
    ["I", "Listening Strategies", "กลยุทธ์ Listening", "#listening", [
      "Question Prediction|อ่านคำถามล่วงหน้าแล้วเดาสิ่งที่จะได้ยิน",
      "Keyword Identification|ขีดคำสำคัญในคำถาม",
      "Listening Concentration|คุมสมาธิตลอด 45 นาที",
      "+Recovering After a Missed Question|พลาดแล้วปล่อย ไปข้อต่อไปทันที",
    ]],
    ["I", "Reading Strategies", "กลยุทธ์ Reading", "#reading", [
      "Time Management|แบ่งเวลา Part 5 / 6 / 7",
      "Question Prioritization|เลือกทำข้อที่ได้คะแนนเร็วก่อน",
      "Reading Speed|รักษาความเร็วให้ทำครบ 100 ข้อ|← 06 Reading Skills",
    ]],
    ["I", "Choosing Answers", "การเลือกคำตอบ", "#mistakes", [
      "Elimination Techniques|ตัดตัวเลือกที่ผิดแน่ ๆ",
      "Distractor Recognition|จำรูปแบบกับดักของแต่ละ Part|← 04, 05",
      "Paraphrase Recognition|ใช้การพูด/เขียนใหม่หาคำตอบ|← 04, 06",
      "Answer Selection|เลือกคำตอบจากหลักฐาน ไม่ใช่จากความรู้สึก",
      "Strategic Guessing|เดาอย่างมีหลัก และไม่เว้นว่าง",
    ]],
    ["UI", "Improvement Loop", "วงจรพัฒนาคะแนน", "#mistakes", [
      "Error Analysis|บันทึกและจัดประเภทข้อผิด",
      "Weakness Identification|หาจุดอ่อนจากสถิติ",
      "Accuracy Improvement|เพิ่มความแม่นยำในจุดอ่อน",
      "Full-Length Mock Tests|ทำและวิเคราะห์ข้อสอบเต็ม 200 ข้อ",
    ]],
  ]],
  ["09", "Advanced English Grammar & Vocabulary", "ไวยากรณ์และคำศัพท์ระดับสูง", "UI–A", "ส่วนที่แยกคนได้ 850 ออกจาก 900+: โครงสร้างหายาก คำทางการ และคำที่ความหมายใกล้กันมาก", [
    ["UI", "Advanced Grammar", "ไวยากรณ์ระดับสูง", "#grammar-24", [
      "Advanced Tenses|Tense สมบูรณ์กำลังกระทำ และ Tense ในอนุประโยคเวลา",
      "Advanced Modals|Modal + have + V3 (should have, must have, could have)",
      "Advanced Passive Voice|Passive กับ Modal / Perfect, It is said that…, get + V3",
      "Advanced Conditionals|Mixed conditionals, unless, provided that, otherwise",
      "Subjunctive|recommend / insist / require that + V1",
      "Inversion|การสลับประธานกับกริยา (Not only…, Should you…, Had we known…)",
      "+Cleft Sentences & Emphasis|It is … that…, What we need is…",
      "Advanced Clauses|Participle clauses, whereby, whichever, whoever",
      "Complex Sentence Structures|ประโยคซ้อนหลายชั้น",
      "Advanced Sentence Patterns|รูปประโยคทางการในเอกสารธุรกิจ",
    ]],
    ["UI", "Advanced Function Words", "คำเชื่อมและบุพบทระดับสูง", "#grammar-19", [
      "Advanced Prepositions|บุพบทวลี (in accordance with, on behalf of, prior to, regardless of)",
      "Advanced Conjunctions|คำเชื่อมขั้นสูง (whereas, provided that, now that, in case)",
    ]],
    ["A", "Advanced Vocabulary Use", "การใช้คำระดับสูง", "#oxford", [
      "Advanced Word Formation|สร้างคำขั้นสูง (-ize, -ity, -ment, under- / over-)",
      "Advanced Collocations|คำคู่ระดับธุรกิจ (exceed expectations, reach a consensus)",
      "Business Expressions|สำนวนธุรกิจ",
      "Formal English|ภาษาทางการ",
    ]],
  ]],
  ["10", "English for Professional Communication", "ภาษาอังกฤษเพื่อการทำงาน", "E–UI", "ใช้ภาษาอังกฤษในบริษัทต่างชาติและโรงงานอุตสาหกรรมได้จริง เรียนคู่ขนานกับ TOEIC", [
    ["E", "Workplace Speaking", "การพูดในที่ทำงาน", "#loop", [
      "+Small Talk|คุยเล่นกับเพื่อนร่วมงาน",
      "Asking Questions|การถามคำถามและขอข้อมูล",
      "+Asking for Clarification|ขอให้พูดซ้ำ ขอให้อธิบาย",
      "Giving Opinions|การแสดงความคิดเห็น",
      "+Agreeing & Disagreeing Politely|เห็นด้วยและแย้งอย่างสุภาพ",
      "Telephone Communication|การโทรศัพท์ และประชุมออนไลน์",
    ]],
    ["I", "Workplace Tasks", "งานสื่อสารในบริษัท", "#loop", [
      "Explaining Problems|อธิบายปัญหา",
      "Reporting Results|รายงานผลงาน",
      "Meeting Communication|ประชุม: เปิดประเด็น สรุป มอบหมายงาน",
      "Presentation Skills|การนำเสนอ",
      "Negotiation|การเจรจาต่อรอง",
      "Interview English|ภาษาอังกฤษสำหรับสัมภาษณ์งาน",
    ]],
    ["I", "Business Writing", "การเขียนในงาน", "#loop", [
      "Professional Email Writing|เขียนอีเมลอย่างมืออาชีพ",
      "+Chat & Instant Messaging|เขียนแชต Teams / Slack สั้นและสุภาพ",
      "+Meeting Minutes & Short Reports|บันทึกการประชุมและรายงานสั้น",
    ]],
    ["UI", "Technical & Factory English", "ภาษาอังกฤษสำหรับวิศวกรรมและโรงงาน", "#vocab", [
      "Technical English|ภาษาอังกฤษเชิงเทคนิค",
      "Engineering Vocabulary|คำศัพท์วิศวกรรม",
      "Industrial Engineering|วิศวกรรมอุตสาหการ (ย้ายมาจากหมวดคำศัพท์ เพราะเป็นคำเฉพาะทาง)",
      "Manufacturing Vocabulary|คำศัพท์การผลิตเชิงลึก|← 03 Business Vocabulary",
      "Production and Process Engineering Vocabulary|คำศัพท์การผลิตและวิศวกรรมกระบวนการ",
      "Quality Control Vocabulary|คำศัพท์ควบคุมคุณภาพ (QC/QA, defect, inspection, tolerance)",
      "+Lean, Kaizen & 5S|คำศัพท์การปรับปรุงงาน",
      "+Safety & EHS English|ความปลอดภัย อาชีวอนามัย สิ่งแวดล้อม",
      "+Maintenance & Equipment|การซ่อมบำรุงและเครื่องจักร",
      "+Units, Measurements & Specifications|หน่วยวัด ค่าความคลาดเคลื่อน สเปก",
      "+Reading SOPs, Work Instructions & Drawings|อ่านเอกสารขั้นตอนงานและแบบงาน",
      "+Root Cause & Problem-Solving Reports|รายงานหาสาเหตุ (5 Why, 8D, CAPA)",
      "+Shift Handover & Production Reports|ส่งต่องานระหว่างกะ รายงานยอดผลิต",
    ]],
  ]],
  ["11", "TOEIC 850–900+ Mastery", "พิชิต TOEIC 850–900+", "UI–A", "ช่วงสุดท้าย: ใช้ทุกหมวดพร้อมกันภายใต้เวลาจริง แล้วปิดจุดอ่อนที่เหลือ", [
    ["UI", "Part-by-Part Mastery", "ทำแต่ละ Part ให้ถึงระดับ 900", "#guide", [
      "Listening Part-by-Part Mastery|Part 1–4 ทีละ Part จนแทบไม่พลาด",
      "Reading Part-by-Part Mastery|Part 5–7 ทีละ Part จนแทบไม่พลาด",
      "Advanced Listening Practice|ฟังเร็ว หลายสำเนียง บทสนทนายาว",
      "Advanced Reading Practice / Complex Reading Analysis|อ่านบทยาว เอกสารหลายชิ้น (รวมหัวข้ออ่านขั้นสูงที่ซ้ำกันไว้ที่นี่)",
    ]],
    ["A", "Performance Under Pressure", "ทำข้อสอบภายใต้แรงกดดันเวลา", "#mock", [
      "Listening Under Time Pressure|ฟังต่อเนื่อง 45 นาทีโดยไม่หลุด",
      "Reading Under Time Pressure|ทำ Reading ครบ 100 ข้อใน 75 นาที",
      "+Speed & Accuracy Balance|ความเร็วกับความแม่นยำที่ระดับ 900",
      "Full-Length TOEIC Simulation|จำลองสอบเต็ม 200 ข้อ 2 ชั่วโมงเหมือนจริง",
    ]],
    ["A", "Final Polish", "เก็บรายละเอียดสุดท้าย", "#mistakes", [
      "Advanced Vocabulary Review|ทบทวนคำศัพท์ระดับสูง",
      "Grammar Error Elimination|กำจัดข้อผิด Grammar ที่ยังซ้ำ",
      "Weakness Elimination|ปิดจุดอ่อนที่เหลือทีละเรื่อง",
      "Score Analysis|วิเคราะห์คะแนนจำลองและช่องว่างถึงเป้า",
      "Final Examination Preparation|เตรียมตัวช่วงสุดท้ายและวันสอบ",
    ]],
  ]],
];

/* how the foundations feed each TOEIC part */
const CUR_BRIDGE = [
  ["Part 1 Photographs", "00 การออกเสียง · 01 Present Continuous, Passive, Prepositions · 03 คำศัพท์ที่ทำงาน · 04 ระดับเสียง"],
  ["Part 2 Question-Response", "00 คำถามและทำนองเสียง · 02 Indirect Questions · 04 เสียงพูดจริง และฟังเจตนา"],
  ["Part 3–4 Conversations & Talks", "03 คำศัพท์ตามสถานการณ์ · 04 ฟังเก็บข้อมูลและความหมาย · 06 อ่านตารางและกราฟ"],
  ["Part 5 Incomplete Sentences", "01 ชนิดคำ กริยา Tense · 02 รูปแบบกริยาและอนุประโยค · 03 ตระกูลคำ Collocations · 09 ไวยากรณ์ระดับสูง"],
  ["Part 6 Text Completion", "01–02 ไวยากรณ์ · 06 คำอ้างอิง ความสัมพันธ์เชิงเหตุผล โครงสร้างย่อหน้า"],
  ["Part 7 Reading Comprehension", "03 คำศัพท์ธุรกิจ · 06 ทักษะการอ่านทั้งหมด · 08 การบริหารเวลา"],
  ["งานจริงในบริษัทและโรงงาน", "00 การออกเสียง · 03 คำศัพท์ธุรกิจ · 10 ภาษาอังกฤษเพื่อการทำงาน"],
];

/* duplicates in the original list and where each one now lives */
const CUR_MERGED = [
  ["Subject-Verb Agreement", "มีทั้งในหมวด Fundamentals และ Grammar → อยู่ที่ 01 Sentence Structure ที่เดียว"],
  ["Word Stress · Sentence Stress · Intonation", "มีทั้งใน Fundamentals และ Listening → สอนการออกเสียงที่ 00 ส่วน 04 ใช้ฟังเท่านั้น"],
  ["Basic Tenses กับ Tense แต่ละตัว", "รวมเป็นกลุ่ม 01 Tenses ครบ 12 แบบ"],
  ["Relative Clauses · Adjective Clauses", "เป็นเรื่องเดียวกัน → รวมเป็นหัวข้อเดียวใน 02 Clauses"],
  ["Inversion", "มีทั้งใน Grammar และ Advanced → อยู่ที่ 09 ที่เดียว"],
  ["Reference Words · Pronoun References", "รวมเป็นหัวข้อเดียวใน 06"],
  ["Parts of Speech Questions · Word Forms (Part 5)", "รวมเป็นหัวข้อเดียว"],
  ["Multiple Sources · Cross-Text Connections (Part 7)", "รวมเป็นหัวข้อเดียว"],
  ["Distractor / Paraphrase Recognition", "เป็นทักษะฟังใน 04 ทักษะอ่านใน 06 และกลยุทธ์ใน 08 แต่ละที่บอกว่าต่อยอดจากที่ไหน"],
  ["Industrial Engineering", "ย้ายจากหมวดคำศัพท์ทั่วไปไป 10 Technical & Factory English"],
  ["Advanced Reading Comprehension · Complex Reading Analysis", "รวมไว้ที่ 11 Mastery"],
  ["Professional English · Workplace English · Business English", "เป็นชื่อหมวดกว้าง → ใช้เป็นหมวด 10 แทนที่จะเป็นหัวข้อย่อย"],
  ["Speaking Partner", "ฝึกพูดจริงในห้องเรียนที่ 4 กับ Claude ส่วนนี้เป็นรายการหัวข้อ"],
];

/* ---------- helpers ---------- */
function curItem(s) {
  const add = s[0] === "+"; const [en, th, ref] = (add ? s.slice(1) : s).split("|");
  return { en, th, ref: ref || "", add };
}
function curTopics() {
  const out = [];
  CUR.forEach(([code, , , , , groups]) => groups.forEach(([lv, gen, gth, link, items]) => items.forEach(s => { const it = curItem(s); out.push({ ...it, code, lv, group: gen, link, id: "c" + code + ":" + slug(gen) + ":" + slug(it.en) }); })));
  return out;
}
const curDone = () => S.profile.cur || {};

/* plain-text tree (the same format the learner asked for) */
function curTree(withTh = true) {
  const L = ["TOEIC LEARNING ROADMAP (0 → 900+)", "│"];
  CUR.forEach(([code, en, th, lv, , groups], mi) => {
    const lastM = mi === CUR.length - 1, mp = lastM ? "    " : "│   ";
    L.push(`${lastM ? "└──" : "├──"} ${code}. ${en}${withTh ? " · " + th : ""} [${lv}]`);
    groups.forEach(([glv, gen, gth, , items], gi) => {
      const lastG = gi === groups.length - 1, gp = mp + (lastG ? "    " : "│   ");
      L.push(`${mp}${lastG ? "└──" : "├──"} ${gen}${withTh ? " · " + gth : ""} [${glv}]`);
      items.forEach((s, ii) => { const it = curItem(s), last = ii === items.length - 1;
        L.push(`${gp}${last ? "└──" : "├──"} ${it.add ? "✚ " : ""}${it.en}${withTh ? " — " + it.th : ""}${it.ref ? "  (" + it.ref + ")" : ""}`); });
    });
    if (!lastM) L.push("│");
  });
  return L.join("\n");
}

/* ---------- page ---------- */
PAGES.curriculum = async main => {
  main.onclick = null;
  let lv = "all", q = "", view = "tree";
  const tops = curTopics();
  const draw = () => {
    const done = curDone(), dn = tops.filter(t => done[t.id]).length;
    const byLv = CUR_LV_ORDER.map(k => { const t = tops.filter(x => x.lv === k); return [k, t.length, t.filter(x => done[x.id]).length]; });
    const match = t => (lv === "all" || t.lv === lv) && (!q || (t.en + " " + t.th).toLowerCase().includes(q));
    const mods = CUR.map(([code, en, th, mlv, why, groups]) => {
      const gs = groups.map(([glv, gen, gth, link, items]) => {
        const its = items.map(curItem).map(it => ({ ...it, id: "c" + code + ":" + slug(gen) + ":" + slug(it.en), lv: glv })).filter(match);
        if (!its.length) return "";
        const gd = its.filter(x => done[x.id]).length;
        return `<div class="cu-g"><div class="cu-gh"><span class="cu-lv lv-${glv}" title="${CUR_LV[glv][0]}">${glv}</span><b>${esc(gen)}</b><span class="muted">· ${esc(gth)}</span><span class="small muted">${gd}/${its.length}</span>${link ? `<a class="small" href="${link}">ไปเรียน ›</a>` : ""}</div>
          <ul class="cu-items">${its.map(it => `<li><label><input type="checkbox" data-cu="${esc(it.id)}" ${done[it.id] ? "checked" : ""}><span><span lang="en" class="cu-en">${esc(it.en)}</span>${it.add ? ' <span class="cu-add" title="หัวข้อที่เพิ่มจากรายการเดิม">เพิ่ม</span>' : ""}<span class="cu-th"> — ${esc(it.th)}</span>${it.ref ? ` <span class="cu-ref">${esc(it.ref)}</span>` : ""}</span></label></li>`).join("")}</ul></div>`;
      }).join("");
      if (!gs) return "";
      const mt = tops.filter(t => t.code === code), md = mt.filter(t => done[t.id]).length;
      return `<details class="fold cu-m" ${lv !== "all" || q ? "open" : ""}><summary><span class="cu-code">${code}</span><span class="sumq"><b lang="en">${esc(en)}</b> · ${esc(th)} <span class="small muted">[${mlv}]</span></span><span class="pill ${md === mt.length ? "ok" : ""}">${md}/${mt.length}</span></summary><div class="in"><p class="small muted">${esc(why)}</p>${gs}</div></details>`;
    }).join("");
    main.innerHTML = `${head("Master Curriculum 0–900+", "แผนที่การเรียนรู้ทั้งหมด จากเริ่มจากศูนย์ถึง TOEIC 900+ · บอกว่าต้องเรียนอะไร ส่วนตารางรายวันอยู่ที่ Study Roadmap", `<a class="btn" href="#roadmap">Study Roadmap</a>`)}
    <section class="panel"><h2>ระดับการเรียน</h2>
      <div class="cu-ladder">${byLv.map(([k, n, d]) => `<div class="cu-rung"><span class="cu-lv lv-${k}">${k}</span><div><b lang="en">${CUR_LV[k][0]}</b> · ${CUR_LV[k][1]}<div class="small muted">CEFR ${CUR_LV[k][2]} · TOEIC ประมาณ ${CUR_LV[k][3]} · เรียนแล้ว ${d}/${n} หัวข้อ</div></div></div>`).join("")}</div>
      <p class="small muted">ช่วงคะแนนเป็นค่าประมาณจากตารางเทียบ CEFR ที่ ETS เผยแพร่ (รวม Listening + Reading) ใช้บอกทิศทาง ไม่ใช่เกณฑ์ตัดสิน เป้า 850–900+ อยู่ช่วงปลาย Upper Intermediate (B2)</p>
      <div class="stats">${statTile("หัวข้อทั้งหมด", tops.length, `${CUR.length} หมวด`)}${statTile("เรียนแล้ว", dn, pct(dn, tops.length) + "%")}${statTile("หัวข้อที่เพิ่ม", tops.filter(t => t.add).length, "จากหลักสูตรมาตรฐาน")}</div>
      <div class="bar"><i style="width:${pct(dn, tops.length)}%"></i></div></section>
    <section class="panel"><div class="row between"><h2>แผนผังหลักสูตร</h2><div class="chips">${[["tree", "แบบติ๊กได้"], ["text", "แบบ Tree ข้อความ"]].map(([k, l]) => `<button class="chip" data-view="${k}" aria-pressed="${view === k}">${l}</button>`).join("")}</div></div>
      ${view === "text" ? `<div class="row"><button class="btn sm" id="cuCopy">คัดลอก Tree</button><span class="small muted">✚ = หัวข้อที่เพิ่มจากรายการเดิม · (← …) = ต่อยอดจากหมวดนั้น</span></div><pre class="cu-pre" lang="en">${esc(curTree())}</pre>` : `
      <div class="chips" id="cuLv"><button class="chip" data-lv="all" aria-pressed="${lv === "all"}">ทุกระดับ</button>${CUR_LV_ORDER.map(k => `<button class="chip" data-lv="${k}" aria-pressed="${lv === k}">${k} · ${CUR_LV[k][1]}</button>`).join("")}</div>
      <div class="row"><input type="search" id="cuQ" placeholder="ค้นหัวข้อ เช่น passive, อีเมล" value="${esc(q)}" style="flex:1;min-width:0"></div>
      <p class="small muted">ติ๊กหัวข้อที่เรียนจนอธิบายได้แล้ว · ป้าย <span class="cu-add">เพิ่ม</span> = หัวข้อที่เพิ่มจากรายการเดิมตามหลักสูตรมาตรฐาน · ← = ต่อยอดจากหมวดนั้น</p>
      <div style="display:grid;gap:8px">${mods || '<p class="muted">ไม่พบหัวข้อที่ค้นหา</p>'}</div>`}</section>
    <section class="panel"><h2>พื้นฐานเชื่อมกับข้อสอบอย่างไร</h2><div class="tblwrap"><table class="t"><thead><tr><th>ส่วนของข้อสอบ / งาน</th><th>ต้องมีพื้นฐานจากหมวด</th></tr></thead><tbody>${CUR_BRIDGE.map(([a, b]) => `<tr><td>${esc(a)}</td><td class="small">${esc(b)}</td></tr>`).join("")}</tbody></table></div></section>
    <section class="panel"><details class="fold"><summary><span class="sumq"><b>หัวข้อที่ซ้ำกันในรายการเดิม และจัดไว้ที่ไหน</b></span></summary><div class="in"><ul class="small">${CUR_MERGED.map(([a, b]) => `<li><b lang="en">${esc(a)}</b>: ${esc(b)}</li>`).join("")}</ul></div></details></section>`;
    const qi = $("#cuQ"); if (qi) qi.oninput = () => { q = qi.value.trim().toLowerCase(); const pos = qi.selectionStart; draw(); const n = $("#cuQ"); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
  };
  main.onclick = async e => {
    const c = e.target.closest("[data-lv]"); if (c) { lv = c.dataset.lv; return draw(); }
    const v = e.target.closest("[data-view]"); if (v) { view = v.dataset.view; return draw(); }
    if (e.target.id === "cuCopy") { try { await navigator.clipboard.writeText(curTree()); toast("คัดลอกแล้ว"); } catch (er) { toast("คัดลอกไม่สำเร็จ ลองเลือกข้อความเอง"); } }
  };
  main.onchange = async e => {
    const b = e.target.closest("[data-cu]"); if (!b) return;
    const id = b.dataset.cu, val = b.checked ? today() : null;
    S.profile.cur = S.profile.cur || {}; if (val) S.profile.cur[id] = val; else delete S.profile.cur[id];
    await save.update("profile", { cur: { [id]: val } });
    const det = b.closest("details"); const open = det && det.open; draw();
    if (open) { const again = [...$$("details.cu-m")].find(d => d.querySelector(`[data-cu="${CSS.escape(id)}"]`)); if (again) again.open = true; }
  };
  draw();
};
