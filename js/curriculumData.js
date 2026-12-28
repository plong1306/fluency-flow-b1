export const STAGES = [
  {
    id: 1,
    badge: 'GIAI ĐOẠN 1 • TUẦN 1–3',
    title: 'Giải Mã Tai & Sửa Lỗi Gốc Người Việt',
    goal: 'Hết sốc tốc độ nối âm (Connected Speech), làm chủ 5 thì thực chiến và cụm giữ nhịp hội thoại.'
  },
  {
    id: 2,
    badge: 'GIAI ĐOẠN 2 • TUẦN 4–6',
    title: 'Xây "Khối Lego" Giao Tiếp (Chunks & Spoken Grammar)',
    goal: 'Ngừng dịch từng từ. Ghép nhanh Collocations NGSL, Phrasal Verbs và ngữ pháp văn nói tự nhiên.'
  },
  {
    id: 3,
    badge: 'GIAI ĐOẠN 3 • TUẦN 7–9',
    title: 'Phá Băng Phản Xạ & Mở Rộng Ý (4/3/2 Fluency)',
    goal: 'Thoát bẫy trả lời 1 câu cụt lủn của B1 → Nói liền mạch 1–2 phút và bứt tốc độ WPM.'
  },
  {
    id: 4,
    badge: 'GIAI ĐOẠN 4 • TUẦN 10–12',
    title: 'Giao Tiếp Thực Chiến Đa Giọng (Chuẩn Tương Tác B2)',
    goal: 'Cướp/nhường lời lịch sự, Paraphrase không khựng khi bí từ và hội thoại đa giọng Mỹ/Anh/Úc.'
  }
];

export const LESSONS = [
  // ================= STAGE 1 =================
  {
    id: 'w1-connected-speech',
    stageId: 1,
    week: 'Tuần 1 • Bài 1',
    title: 'Nối âm & Nuốt âm: "Whaddya wanna grab?"',
    desc: 'Giải mã lý do bạn nghe không kịp dù biết hết từ, luyện Linking + Weak Forms trong tình huống rủ đi ăn uống.',
    tags: ['Connected Speech', 'Linking', '5 Thì cốt lõi'],
    accent: 'en-US',
    dictation: [
      {
        audio: 'What do you want to grab for lunch today?',
        before: '',
        blank: 'What do you want to',
        after: 'grab for lunch today?',
        accept: ['what do you want to', 'what do you wanna', 'whaddya wanna'],
        visualHtml: '<span class="cs-link">What do you</span> → <em>Whaddya</em> · <span class="cs-link">want to</span> → <em>wanna</em> grab for lunch today?',
        tip: 'Người bản xứ hiếm khi đọc rời "What / do / you / want / to". Họ gộp thành 2 nhịp lướt cực nhanh: Whaddya wanna.'
      },
      {
        audio: 'Could you pick it up on your way home?',
        before: 'Could you',
        blank: 'pick it up',
        after: 'on your way home?',
        accept: ['pick it up'],
        visualHtml: 'Could‿you <span class="cs-link">pi-ki-tup</span> on your way home?',
        tip: 'Phụ âm cuối /k/ nối sang /ɪ/, phụ âm /t/ nối sang /ʌ/ tạo thành 1 chuỗi liền mạch "pi-ki-tup".'
      },
      {
        audio: 'I am going to check out that new coffee shop next door.',
        before: "I'm",
        blank: 'going to check out',
        after: 'that new coffee shop next door.',
        accept: ['going to check out', 'gonna check out'],
        visualHtml: "I'm <span class='cs-link'>gonna</span> check‿out that new coffee shop nex<span class='cs-drop'>t</span> door.",
        tip: 'Nuốt âm (Elision): chữ /t/ cuối "next" đứng trước /d/ của "door" bị lược bỏ để nói nhanh hơn.'
      }
    ],
    lego: {
      promptVi: 'Nói tự nhiên: "Mình định ghé qua tiệm cà phê mới gần đây, bạn có muốn đi cùng không?"',
      blocks: ['I’m gonna check out', 'that new cafe nearby,', 'wanna tag along?', 'I will visit', 'do you want come?'],
      solution: ['I’m gonna check out', 'that new cafe nearby,', 'wanna tag along?'],
      grammarNote: 'Văn nói chuộng "gonna + V" cho kế hoạch sẵn và "wanna tag along?" (đi ké/đi cùng) thay vì dịch từng từ "go with me".',
      upgrade: {
        textbook: 'Do you want to eat something with me right now?',
        options: [
          { text: 'Wanna grab a quick bite?', natural: true, why: 'Chuẩn tự nhiên 100%! "Grab a quick bite" (ăn nhẹ nhanh) là cụm cực phổ biến ở Mỹ & Anh.' },
          { text: 'Are you wanting to have food together?', natural: false, why: 'Sai ngữ pháp văn nói ("want" không dùng tiếp diễn) và nghe rất dịch từ tiếng Việt.' }
        ]
      }
    },
    shadowing: [
      {
        text: 'Hey, what do you want to grab for lunch?',
        guide: 'Hey, whaddya wanna <span class="cs-stress">GRAB</span> for <span class="cs-stress">LUNCH</span>?',
        vi: 'Này, trưa nay cậu muốn ăn gì?'
      },
      {
        text: 'I am going to pick it up on my way back.',
        guide: 'I’m gonna <span class="cs-stress">PI-KI-TUP</span> on my way <span class="cs-stress">BACK</span>.',
        vi: 'Mình sẽ ghé lấy nó trên đường về.'
      },
      {
        text: 'There is a great spot right next door.',
        guide: 'There’s a <span class="cs-stress">GREAT</span> spot right <span class="cs-stress">NEX</span> door.',
        vi: 'Có một quán cực ổn ngay sát bên.'
      }
    ],
    fluency432: {
      topic: 'Kể về 1 quán ăn hoặc quán cà phê bạn thích nhất gần nhà/chỗ làm',
      outline: [
        { tag: 'Claim', text: 'Quán đó tên gì, ở đâu? (There’s a great spot right next to...)' },
        { tag: 'Detail', text: 'Bạn hay gọi món gì, không gian ra sao? (I usually grab...)' },
        { tag: 'Invite', text: 'Rủ người bạn nước ngoài cuối tuần đi thử (We’re gonna check it out...)' }
      ],
      targetChunks: ['grab a bite', 'check out', 'next door', 'going to']
    },
    roleplay: {
      partnerName: 'Alex',
      partnerRole: 'Đồng nghiệp người Mỹ 🇺🇸',
      accent: 'en-US',
      context: '12 giờ trưa tại văn phòng. Alex rủ bạn đi ăn trưa và hỏi gợi ý quán ngon.',
      missions: [
        { label: 'Dùng "grab" hoặc "check out"', keywords: ['grab', 'check out'] },
        { label: 'Dùng "going to" / "gonna"', keywords: ['going to', 'gonna'] },
        { label: 'Đưa 1 câu hỏi ngược lại cho Alex', keywords: ['?', 'what about', 'how about', 'do you', 'wanna'] }
      ],
      turns: [
        {
          partner: "Hey! I'm starving. What do you want to grab for lunch today?",
          hints: [
            "I'm gonna check out a great banh mi spot next door. Wanna tag along?",
            "How about we grab some pho nearby? Have you tried it yet?"
          ],
          nativeUpgrade: "I'm gonna check out that new spot next door — wanna tag along?"
        },
        {
          partner: "Oh, that sounds awesome! Is it super crowded around this time, or can we just pick it up and bring it back?",
          hints: [
            "It gets a bit busy, so we can just pick it up on our way back.",
            "Usually it's pretty chill, let's head over now before the rush."
          ],
          nativeUpgrade: "It gets a bit packed around noon, so we can just pick it up and eat here."
        },
        {
          partner: "Smart call! Let me grab my wallet and meet you by the elevator in two minutes.",
          hints: [
            "Sounds good! Take your time, I'll see you there.",
            "No rush at all, I'll wait for you right by the elevator."
          ],
          nativeUpgrade: "Sounds like a plan! No rush, I'll catch you by the elevator."
        }
      ]
    }
  },

  {
    id: 'w2-survival-repair',
    stageId: 1,
    week: 'Tuần 2–3 • Bài 2',
    title: 'Cụm Cứu Nguy & Small Talk Quán Cà Phê',
    desc: 'Không bao giờ "đứng hình" khi nghe không kịp. Dùng cụm hỏi lại lịch sự, câu giờ thông minh và kết thúc âm cuối rõ nét.',
    tags: ['Repair Strategies', 'Smart Fillers', 'Small Talk'],
    accent: 'en-GB',
    dictation: [
      {
        audio: 'Sorry, I did not quite catch that. Could you say it again?',
        before: 'Sorry,',
        blank: "I didn't quite catch that",
        after: '. Could you say it again?',
        accept: ["i didn't quite catch that", 'i did not quite catch that'],
        visualHtml: "Sorry, I <span class='cs-link'>didn't quite catch</span> that. Could‿you say‿it‿again?",
        tip: 'Thay vì nói "What?" (nghe cộc lốc), dùng "I didn’t quite catch that" vừa lịch sự vừa chuẩn bản xứ.'
      },
      {
        audio: 'Let me think for a second. What I mean is it depends on the weather.',
        before: 'Let me think for a second.',
        blank: 'What I mean is',
        after: 'it depends on the weather.',
        accept: ['what i mean is'],
        visualHtml: "Let me think for‿a second. <span class='cs-link'>What‿I mean‿is</span> it depends‿on the weather.",
        tip: '"Let me think for a second" giúp bạn mua 2–3 giây suy nghĩ tự nhiên thay vì im lặng hoặc "ờ... à...".'
      }
    ],
    lego: {
      promptVi: 'Nói tự nhiên khi nghe sót: "Xin lỗi chỗ này hơi ồn, mình chưa nghe rõ lắm. Bạn nói chậm lại chút được không?"',
      blocks: ["Sorry, it's a bit noisy here,", "I didn't quite catch that.", "Could you slow down a bit?", "Speak slowly please.", "I don't hear."],
      solution: ["Sorry, it's a bit noisy here,", "I didn't quite catch that.", "Could you slow down a bit?"],
      grammarNote: 'Thêm "a bit" (một chút) là bí quyết vàng của văn nói Anh–Mỹ giúp mọi lời đề nghị trở nên cực kỳ dễ chịu.',
      upgrade: {
        textbook: 'Repeat please, you speak too fast.',
        options: [
          { text: "Sorry, I didn't quite catch that — could you say it one more time?", natural: true, why: 'Cực kỳ lịch sự và giữ thiện cảm với người đối diện.' },
          { text: 'Say again please, very fast.', natural: false, why: 'Quá cộc lốc, dễ khiến người nước ngoài hiểu lầm bạn đang khó chịu.' }
        ]
      }
    },
    shadowing: [
      {
        text: "Sorry, I didn't quite catch your name.",
        guide: 'Sorry, I didn’t <span class="cs-stress">QUITE CATCH</span> your <span class="cs-stress">NAME</span>.',
        vi: 'Xin lỗi, mình chưa nghe rõ tên bạn.'
      },
      {
        text: 'Let me think for a second about how to explain it.',
        guide: 'Let me <span class="cs-stress">THINK</span> for‿a second about how to ex<span class="cs-stress">PLAIN</span> it.',
        vi: 'Để mình nghĩ một giây xem giải thích thế nào.'
      },
      {
        text: 'What I mean is, it takes a bit of practice.',
        guide: 'What‿I <span class="cs-stress">MEAN</span> is, it takes a <span class="cs-stress">BIT</span> of practice.',
        vi: 'Ý mình là, việc đó cần luyện tập một chút.'
      }
    ],
    fluency432: {
      topic: 'Giới thiệu bản thân tự nhiên với 1 người bạn nước ngoài mới quen (công việc, sở thích, lý do học tiếng Anh)',
      outline: [
        { tag: 'Intro', text: 'Tên, công việc/chuyên ngành hiện tại (Currently I work as...)' },
        { tag: 'Hobby', text: 'Việc bạn hay làm lúc rảnh (In my free time, I’m really into...)' },
        { tag: 'Goal', text: 'Mục tiêu giao tiếp tiếng Anh (What I mean is, I want to feel confident...)' }
      ],
      targetChunks: ['what I mean is', 'let me think', 'a bit', 'really into']
    },
    roleplay: {
      partnerName: 'Emma',
      partnerRole: 'Du khách người Anh 🇬🇧',
      accent: 'en-GB',
      context: 'Bạn đang ngồi ở quán cà phê và tình cờ bắt chuyện với Emma – một nhà thiết kế đến từ London.',
      missions: [
        { label: 'Dùng cụm hỏi lại "catch that" hoặc "say again"', keywords: ['catch', 'again', 'repeat', 'slow'] },
        { label: 'Dùng cụm câu giờ "let me think" / "what I mean is"', keywords: ['let me think', 'what i mean', 'actually'] },
        { label: 'Hỏi Emma 1 câu về chuyến đi Việt Nam', keywords: ['vietnam', 'trip', 'visit', 'stay', 'like', '?'] }
      ],
      turns: [
        {
          partner: "Hi there! Mind if I sit here? By the way, I just landed in Vietnam yesterday — the coffee here is unbelievable!",
          hints: [
            "Not at all, go ahead! Sorry, I didn't quite catch where you're from?",
            "Please go ahead! Welcome to Vietnam — how's your trip going so far?"
          ],
          nativeUpgrade: "Not at all, go right ahead! Welcome to Vietnam — where are you visiting from?"
        },
        {
          partner: "I'm from London! I'm trying to figure out what to do this weekend. Any local spots you'd recommend?",
          hints: [
            "Let me think for a second. You should definitely check out the night market and try some street food.",
            "What I mean is, if you like quiet vibes, there's a cool area by the lake."
          ],
          nativeUpgrade: "Let me think for a second — if you're into street food, you definitely have to check out the local night market."
        },
        {
          partner: "Ooh, that sounds brilliant! Thanks so much for the tip. What do you do around here?",
          hints: [
            "I work in tech, and I'm trying to practice speaking English more with international friends.",
            "I'm a student right now, and in my free time I love exploring local cafes."
          ],
          nativeUpgrade: "I work in tech, and honestly I love meeting travelers here to practice my English too!"
        }
      ]
    }
  },

  // ================= STAGE 2 =================
  {
    id: 'w4-power-collocations',
    stageId: 2,
    week: 'Tuần 4 • Bài 3',
    title: 'Động Từ Quyền Năng: Make / Take / Get + Ellipsis',
    desc: 'Chỉ cần làm chủ các cụm ghép của Make, Take, Get (NGSL-Spoken) để nói tự nhiên hơn 90% người học B1 thông thường.',
    tags: ['NGSL Chunks', 'Collocations', 'Ellipsis'],
    accent: 'en-US',
    dictation: [
      {
        audio: 'That makes total sense. Take your time with the report.',
        before: 'That',
        blank: 'makes total sense',
        after: '. Take your time with the report.',
        accept: ['makes total sense', 'make total sense'],
        visualHtml: 'That <span class="cs-link">makes total sense</span>. <span class="cs-link">Take‿your time</span> with the report.',
        tip: 'Không dịch "có lý" là "have reason"! Cụm chuẩn 100% là "make sense" / "make total sense".'
      },
      {
        audio: 'It took me a couple of weeks to get used to waking up early.',
        before: 'It took me a couple of weeks to',
        blank: 'get used to',
        after: 'waking up early.',
        accept: ['get used to'],
        visualHtml: 'It took me a couple‿of weeks to <span class="cs-link">get‿used‿to</span> waking‿up early.',
        tip: '"Get used to + V-ing" (dần quen với việc gì) là cụm B1→B2 dùng cực nhiều khi kể về công việc/cuộc sống mới.'
      }
    ],
    lego: {
      promptVi: 'Nói tự nhiên: "Lúc đầu hơi khó, nhưng mất vài tuần là mình quen ngay với việc làm từ xa."',
      blocks: ['At first it was tough,', 'but I quickly got used to', 'working remotely.', 'I was familiar with', 'work at home.'],
      solution: ['At first it was tough,', 'but I quickly got used to', 'working remotely.'],
      grammarNote: 'Sau "get used to" luôn là V-ing hoặc Danh từ (working remotely). Dùng "tough" nghe tự nhiên hơn "difficult".',
      upgrade: {
        textbook: 'Do you want to try this new software? You do not need to hurry.',
        options: [
          { text: 'Want to give it a try? No rush, take your time.', natural: true, why: 'Dùng Ellipsis lược "Do you" + 2 collocation đắt giá: "give it a try" & "take your time".' },
          { text: 'You can do a try with this software slowly.', natural: false, why: '"Do a try" sai collocation — người bản xứ luôn dùng "give it a try".' }
        ]
      }
    },
    shadowing: [
      {
        text: 'That makes total sense, thanks for explaining.',
        guide: 'That makes <span class="cs-stress">TOTAL SENSE</span>, thanks for ex<span class="cs-stress">PLAINING</span>.',
        vi: 'Nghe hoàn toàn hợp lý đấy, cảm ơn bạn đã giải thích.'
      },
      {
        text: 'There is no rush at all, just take your time.',
        guide: 'There’s <span class="cs-stress">NO RUSH</span> at‿all, just <span class="cs-stress">TAKE</span> your time.',
        vi: 'Không vội chút nào đâu, cứ từ từ nhé.'
      },
      {
        text: 'I have never tried it, but I will give it a try.',
        guide: 'I’ve <span class="cs-stress">NEVER</span> tried‿it, but I’ll <span class="cs-stress">GIVE‿IT‿A TRY</span>.',
        vi: 'Mình chưa từng thử, nhưng mình sẽ thử xem sao.'
      }
    ],
    fluency432: {
      topic: 'Kể về 1 thói quen hoặc kỹ năng mới mà bạn từng thấy khó nhưng sau đó đã dần quen được',
      outline: [
        { tag: 'Start', text: 'Bạn bắt đầu thử việc đó khi nào? (I decided to give it a try...)' },
        { tag: 'Process', text: 'Mất bao lâu để quen? (It took me a few weeks to get used to...)' },
        { tag: 'Result', text: 'Bây giờ bạn thấy kết quả ra sao? (Now it makes total sense why...)' }
      ],
      targetChunks: ['give it a try', 'get used to', 'make sense', 'take your time']
    },
    roleplay: {
      partnerName: 'David',
      partnerRole: 'Quản lý dự án quốc tế 🇺🇸',
      accent: 'en-US',
      context: 'Buổi họp 1-1 online. David hỏi bạn tiến độ làm quen với quy trình làm việc mới của team.',
      missions: [
        { label: 'Dùng "get used to"', keywords: ['get used to', 'got used to', 'getting used to'] },
        { label: 'Dùng "make sense" hoặc "give it a try"', keywords: ['make sense', 'makes sense', 'give it a try'] },
        { label: 'Dùng "take your time" hoặc "no rush"', keywords: ['take my time', 'take your time', 'no rush', 'make a decision'] }
      ],
      turns: [
        {
          partner: "Hey! Thanks for jumping on the call. How's the new workflow treating you so far?",
          hints: [
            "At first it was a bit confusing, but I'm getting used to it now.",
            "It took me a few days to get used to the tools, and now it makes total sense."
          ],
          nativeUpgrade: "It was a bit overwhelming on day one, but I'm getting used to it and it makes total sense now."
        },
        {
          partner: "Glad to hear that! We're also thinking of testing a new AI tool next week. Would you be open to testing it?",
          hints: [
            "Sure, I've never used it before, but I'll definitely give it a try!",
            "That makes sense! I'd love to give it a try and share feedback."
          ],
          nativeUpgrade: "I've never used it before, but I'm definitely happy to give it a try!"
        },
        {
          partner: "Awesome, no rush on sending the feedback — Friday afternoon works great.",
          hints: [
            "Got it, thanks! I'll take my time to test it properly and update you by Friday.",
            "Sounds good! Thanks for letting me take my time on this."
          ],
          nativeUpgrade: "Appreciate that! I'll take my time to test it properly and send you notes by Friday."
        }
      ]
    }
  },

  {
    id: 'w5-phrasal-polite',
    stageId: 2,
    week: 'Tuần 5–6 • Bài 4',
    title: 'Phrasal Verbs Đời Thực & Lịch Sự Mềm Hóa (Modals)',
    desc: 'Làm chủ 6 cụm động từ vàng (figure out, end up, turn out, deal with) + cách nhờ vả & từ chối cực khéo với người nước ngoài.',
    tags: ['Phrasal Verbs', 'Polite Modals', 'Vague Language'],
    accent: 'en-AU',
    dictation: [
      {
        audio: 'We ended up staying there for three hours because the food turned out amazing.',
        before: 'We',
        blank: 'ended up staying',
        after: 'there for three hours because the food turned out amazing.',
        accept: ['ended up staying'],
        visualHtml: 'We <span class="cs-link">ended‿up</span> staying there for three hours because the food <span class="cs-link">turned‿out</span> amazing.',
        tip: '"End up + V-ing" (rốt cuộc lại...) và "turn out" (hóa ra lại...) là cặp đôi kể chuyện số 1 của người bản xứ.'
      },
      {
        audio: 'Would you mind giving me a hand with this? I cannot figure it out.',
        before: '',
        blank: 'Would you mind giving me a hand',
        after: "with this? I can't figure it out.",
        accept: ['would you mind giving me a hand'],
        visualHtml: '<span class="cs-link">Would‿you mind</span> giving me‿a hand with this? I can’t <span class="cs-link">figure‿it‿out</span>.',
        tip: '"Would you mind + V-ing" + "give me a hand" là cách nhờ vả lịch sự nhất mà không bị cứng.'
      }
    ],
    lego: {
      promptVi: 'Nói tự nhiên: "Nếu mình là bạn, mình sẽ tìm cách xử lý vấn đề đó trước khi nó trở nên rắc rối hơn."',
      blocks: ['If I were you,', 'I’d figure out', 'how to deal with it', 'before things get messy.', 'If I am you,'],
      solution: ['If I were you,', 'I’d figure out', 'how to deal with it', 'before things get messy.'],
      grammarNote: 'Câu điều kiện loại 2 "If I were you, I’d..." dùng để khuyên cực khéo mà không áp đặt.',
      upgrade: {
        textbook: 'I cannot meet you tonight because I am very busy with many tasks.',
        options: [
          { text: "I'd love to, but I'm sort of swamped with work stuff tonight. Rain check?", natural: true, why: 'Dùng vague language ("sort of", "work stuff") + "Rain check?" (hẹn dịp khác nhé) cực kỳ tự nhiên.' },
          { text: 'No, I am busy so I refuse to meet you tonight.', natural: false, why: 'Từ "refuse" quá nặng nề, nghe như cãi nhau.' }
        ]
      }
    },
    shadowing: [
      {
        text: 'It turned out way better than I expected.',
        guide: 'It <span class="cs-stress">TURNED‿OUT</span> way <span class="cs-stress">BETTER</span> than‿I ex<span class="cs-stress">PECTED</span>.',
        vi: 'Nó hóa ra tốt hơn nhiều so với mình tưởng.'
      },
      {
        text: 'Would you mind sending me the link when you get a chance?',
        guide: 'Would‿you <span class="cs-stress">MIND</span> sending me the <span class="cs-stress">LINK</span> when you get‿a <span class="cs-stress">CHANCE</span>?',
        vi: 'Bạn có phiền gửi mình cái link lúc nào tiện không?'
      },
      {
        text: 'We ended up chatting until midnight about travel and stuff like that.',
        guide: 'We <span class="cs-stress">ENDED‿UP</span> chatting until <span class="cs-stress">MIDNIGHT</span> about travel and <span class="cs-stress">STUFF</span> like that.',
        vi: 'Rốt cuộc tụi mình tám đến nửa đêm về du lịch và mấy thứ tương tự.'
      }
    ],
    fluency432: {
      topic: 'Kể lại 1 lần kế hoạch của bạn bị đổi phút chót hoặc gặp sự cố nhỏ nhưng kết quả hóa ra lại rất vui',
      outline: [
        { tag: 'Plan', text: 'Ban đầu bạn định làm gì? (We originally planned to...)' },
        { tag: 'Twist', text: 'Sự cố gì xảy ra? Rốt cuộc bạn đã làm gì? (We ended up...)' },
        { tag: 'Ending', text: 'Kết quả bất ngờ ra sao? (Surprisingly, it turned out...)' }
      ],
      targetChunks: ['ended up', 'turned out', 'figure out', 'sort of']
    },
    roleplay: {
      partnerName: 'Liam',
      partnerRole: 'Bạn mới người Úc 🇦🇺',
      accent: 'en-AU',
      context: 'Liam nhờ bạn giúp tìm đường đến sân bay hoặc xử lý lịch hẹn đi ăn tối bị đổi giờ.',
      missions: [
        { label: 'Dùng "figure out" hoặc "deal with"', keywords: ['figure out', 'deal with'] },
        { label: 'Dùng "If I were you" hoặc "Would you mind"', keywords: ['if i were you', 'would you mind', 'could you'] },
        { label: 'Dùng "turn out" / "end up" / "sort of"', keywords: ['turn out', 'turned out', 'end up', 'ended up', 'sort of', 'kind of'] }
      ],
      turns: [
        {
          partner: "Hey mate! Sorry to bother you, I'm trying to figure out the best way to get to the airport during rush hour. Any tips?",
          hints: [
            "If I were you, I'd leave an hour early and book a Grab — traffic gets kind of crazy.",
            "No worries! Let's figure out the fastest route together."
          ],
          nativeUpgrade: "No worries at all! If I were you, I'd leave an extra hour early because traffic gets kind of crazy."
        },
        {
          partner: "Good call! Last time I left late and ended up running to the gate. Would you mind checking if 5 PM is safe for an 8 PM flight?",
          hints: [
            "Yeah, leaving at 5 PM should turn out totally fine. Would you mind if I send you a pin for the right terminal?",
            "5 PM is sort of tight for international flights, so 4:30 might be safer."
          ],
          nativeUpgrade: "5 PM is sort of tight for an international flight, so leaving at 4:30 will turn out much less stressful."
        },
        {
          partner: "Legend! Thanks a ton for helping me sort that out. I owe you a coffee next time!",
          hints: [
            "Anytime! Have a safe flight and let me know how it turns out.",
            "No problem at all, hope we end up grabbing coffee when you're back!"
          ],
          nativeUpgrade: "Anytime! Have a safe flight — let's definitely grab coffee when you're back."
        }
      ]
    }
  },

  // ================= STAGE 3 =================
  {
    id: 'w7-addon-discourse',
    stageId: 3,
    week: 'Tuần 7–8 • Bài 5',
    title: 'Công Thức "Add-on" & Cụm Dẫn Dắt Mạch Nói',
    desc: 'Xóa thói quen trả lời ngắn 1 câu của trình độ B1. Biết cách nối ý mượt bằng "The thing is...", "Speaking of which...", "At the end of the day...".',
    tags: ['Discourse Markers', 'Add-on Habit', '4/3/2 Fluency'],
    accent: 'en-US',
    dictation: [
      {
        audio: 'I love working remotely, though the thing is it can get a little lonely sometimes.',
        before: 'I love working remotely, though',
        blank: 'the thing is',
        after: 'it can get a little lonely sometimes.',
        accept: ['the thing is'],
        visualHtml: 'I love working remotely, though <span class="cs-link">the thing‿is</span> it can get‿a little lonely sometimes.',
        tip: '"The thing is..." dùng để đưa ra lý do cốt lõi hoặc mặt trái của vấn đề một cách siêu mượt.'
      },
      {
        audio: 'Speaking of which, have you seen how fast AI tools are changing our jobs?',
        before: '',
        blank: 'Speaking of which',
        after: ', have you seen how fast AI tools are changing our jobs?',
        accept: ['speaking of which'],
        visualHtml: '<span class="cs-link">Speaking‿of which</span>, have you seen how fast AI tools are changing our jobs?',
        tip: '"Speaking of which" (nhắc mới nhớ / nói tới chuyện đó) giúp chuyển chủ đề tự nhiên mà không bị đột ngột.'
      }
    ],
    lego: {
      promptVi: 'Mở rộng ý chuẩn B2: "Mình thích làm việc từ xa vì tiết kiệm thời gian đi lại, dù vấn đề là đôi lúc hơi khó tách biệt công việc và nghỉ ngơi."',
      blocks: ['I enjoy remote work', 'mainly because it saves commute time,', 'although the thing is,', "it's hard to switch off.", 'I like it because good.'],
      solution: ['I enjoy remote work', 'mainly because it saves commute time,', 'although the thing is,', "it's hard to switch off."],
      grammarNote: 'Kỹ thuật Add-on: Ý chính + Lý do ("mainly because...") + Góc nhìn bổ sung ("although the thing is...").',
      upgrade: {
        textbook: 'First, AI is fast. Second, it saves money. Finally, people must learn it.',
        options: [
          { text: 'What I love about AI is how much time it saves — at the end of the day, it comes down to how we use it.', natural: true, why: 'Thoát khỏi kiểu liệt kê First/Second/Finally khô khan của B1; dùng cấu trúc nhấn mạnh + kết luận tự nhiên.' },
          { text: 'In conclusion, firstly AI is good and secondly very useful.', natural: false, why: 'Nghe như đọc bài văn nghị luận IELTS Writing, không phải nói chuyện thật.' }
        ]
      }
    },
    shadowing: [
      {
        text: 'The thing is, I tend to focus way better in the morning.',
        guide: 'The <span class="cs-stress">THING</span> is, I tend to <span class="cs-stress">FOCUS</span> way better in the <span class="cs-stress">MORNING</span>.',
        vi: 'Vấn đề là mình có xu hướng tập trung tốt hơn hẳn vào buổi sáng.'
      },
      {
        text: 'Speaking of which, have you tried any new apps lately?',
        guide: '<span class="cs-stress">SPEAKING</span> of which, have you <span class="cs-stress">TRIED</span> any new apps <span class="cs-stress">LATELY</span>?',
        vi: 'Nhắc mới nhớ, gần đây bạn có thử ứng dụng nào mới không?'
      },
      {
        text: 'At the end of the day, consistency beats talent every time.',
        guide: 'At the <span class="cs-stress">END</span> of the day, con<span class="cs-stress">SISTENCY</span> beats <span class="cs-stress">TALENT</span> every time.',
        vi: 'Suy cho cùng, sự đều đặn luôn thắng tài năng.'
      }
    ],
    fluency432: {
      topic: 'Bạn thích làm việc tại văn phòng, làm từ xa (remote) hay kết hợp (hybrid)? Giải thích rõ vì sao.',
      outline: [
        { tag: 'Claim', text: 'Nêu rõ lựa chọn của bạn (From my perspective, hybrid work is ideal...)' },
        { tag: 'Detail', text: 'Nêu 1 lợi ích lớn + 1 hạn chế (Mainly because..., although the thing is...)' },
        { tag: 'Wrap-up', text: 'Chốt lại quan điểm cá nhân (At the end of the day, it depends on...)' }
      ],
      targetChunks: ['the thing is', 'mainly because', 'at the end of the day', 'tend to']
    },
    roleplay: {
      partnerName: 'Sarah',
      partnerRole: 'Đồng nghiệp quốc tế (Remote Team) 🇺🇸',
      accent: 'en-US',
      context: 'Giờ giải lao trên Zoom, bạn và Sarah trò chuyện sâu về làm việc từ xa và công nghệ AI.',
      missions: [
        { label: 'Dùng "the thing is" để mở rộng ý', keywords: ['the thing is'] },
        { label: 'Dùng "speaking of which" hoặc "at the end of the day"', keywords: ['speaking of which', 'at the end of the day', 'on the other hand'] },
        { label: 'Trả lời ít nhất 2 mệnh đề trở lên (không cụt lủn)', keywords: ['because', 'although', 'though', 'but', 'while'] }
      ],
      turns: [
        {
          partner: "Do you feel more productive working from home, or do you miss being in an office with people?",
          hints: [
            "I tend to focus better at home mainly because it's quiet, although the thing is I miss casual chats with teammates.",
            "From my perspective, hybrid is best. The thing is, you get both deep focus and real connection."
          ],
          nativeUpgrade: "I tend to get more done at home because there are fewer distractions, although the thing is I do miss casual office chats."
        },
        {
          partner: "Totally! That balance is tricky. Speaking of productivity, do you use AI tools in your daily routine?",
          hints: [
            "Yes, I use AI every day to brainstorm, though at the end of the day you still have to double-check everything.",
            "Speaking of which, I started using AI to practice English and summarize notes — it saves tons of time."
          ],
          nativeUpgrade: "All the time! Speaking of which, I use it to draft ideas faster — though at the end of the day, human judgment still matters most."
        },
        {
          partner: "Couldn't agree more! You explained that super clearly. Alright, let's get back to work before our next meeting!",
          hints: [
            "Great chatting with you, Sarah! Catch you in the next meeting.",
            "Yeah, time flew! Talk to you soon."
          ],
          nativeUpgrade: "Always great catching up, Sarah — see you in the next meeting!"
        }
      ]
    }
  },

  // ================= STAGE 4 =================
  {
    id: 'w10-interaction-b2',
    stageId: 4,
    week: 'Tuần 10–12 • Bài 6',
    title: 'Tương Tác B2: Cướp Lời Khéo, Phản Biện & Paraphrase',
    desc: 'Làm chủ nghệ thuật tranh luận nhẹ nhàng, nhượng bộ trước khi phản biện và xử lý tình huống quên từ mượt như người bản xứ.',
    tags: ['Turn-Taking', 'Diplomatic Disagreement', 'Paraphrase B2'],
    accent: 'en-GB',
    dictation: [
      {
        audio: 'Sorry to jump in, but I think we might be overlooking the budget.',
        before: '',
        blank: 'Sorry to jump in',
        after: ', but I think we might be overlooking the budget.',
        accept: ['sorry to jump in'],
        visualHtml: '<span class="cs-link">Sorry to jump‿in</span>, but‿I think we might be overlooking the budget.',
        tip: '"Sorry to jump in, but..." là chìa khóa vàng để xen vào cuộc họp/trò chuyện nhóm một cách chuyên nghiệp.'
      },
      {
        audio: 'I see where you are coming from, though I am not entirely convinced it will work.',
        before: '',
        blank: 'I see where you are coming from',
        after: ", though I'm not entirely convinced it will work.",
        accept: ['i see where you are coming from', "i see where you're coming from"],
        visualHtml: '<span class="cs-link">I see where you’re coming from</span>, though I’m not‿entirely convinced it’ll work.',
        tip: 'Quy tắc vàng giao tiếp quốc tế: Luôn công nhận góc nhìn đối phương trước ("I see where you’re coming from") rồi mới phản biện.'
      }
    ],
    lego: {
      promptVi: 'Phản biện khéo chuẩn B2: "Mình hiểu ý bạn, nhưng nhìn từ góc độ khác thì phương án này tốn khá nhiều thời gian."',
      blocks: ["I see where you're coming from,", 'but looking at it from another angle,', 'this option takes quite a lot of time.', 'You are wrong,', 'I completely disagree.'],
      solution: ["I see where you're coming from,", 'but looking at it from another angle,', 'this option takes quite a lot of time.'],
      grammarNote: 'Không bao giờ nói thẳng "You are wrong" trong giao tiếp chuyên nghiệp. Công thức: Công nhận + "but from another angle...".',
      upgrade: {
        textbook: 'I forgot the English word for that machine. Wait... I cannot say it.',
        options: [
          { text: "What do you call it — it's that small device you use to measure your heart rate while running.", natural: true, why: 'Đỉnh cao Paraphrase B2! Không bao giờ dừng mạch nói khi quên từ ("smartwatch/fitness tracker").' },
          { text: 'Sorry I do not know vocabulary, let me open Google Translate.', natural: false, why: 'Làm đứt gãy hoàn toàn dòng hội thoại và gây áp lực cho cả hai bên.' }
        ]
      }
    },
    shadowing: [
      {
        text: 'Sorry to jump in, but could I add one quick point?',
        guide: 'Sorry to <span class="cs-stress">JUMP‿IN</span>, but could‿I <span class="cs-stress">ADD</span> one quick <span class="cs-stress">POINT</span>?',
        vi: 'Xin lỗi đã xen ngang, mình thêm nhanh một ý được không?'
      },
      {
        text: "You have a point, though we shouldn't rush the decision.",
        guide: 'You have‿a <span class="cs-stress">POINT</span>, though we shouldn’t <span class="cs-stress">RUSH</span> the de<span class="cs-stress">CISION</span>.',
        vi: 'Bạn nói có lý đấy, nhưng tụi mình không nên vội quyết định.'
      },
      {
        text: 'To put it another way, quality matters more than speed here.',
        guide: 'To put‿it‿an<span class="cs-stress">OTHER</span> way, <span class="cs-stress">QUALITY</span> matters more than <span class="cs-stress">SPEED</span> here.',
        vi: 'Nói cách khác, ở đây chất lượng quan trọng hơn tốc độ.'
      }
    ],
    fluency432: {
      topic: 'Tranh luận nhẹ: "Mạng xã hội đang kết nối con người lại gần nhau hơn hay khiến chúng ta cô đơn hơn?"',
      outline: [
        { tag: 'Concede', text: 'Công nhận mặt tốt trước (While I accept that social media helps us stay in touch...)' },
        { tag: 'Counter', text: 'Đưa quan điểm chính của bạn (Looking at it from another angle...)' },
        { tag: 'Example', text: 'Ví dụ thực tế + Chốt (To put it another way, it depends on...)' }
      ],
      targetChunks: ['see where you are coming from', 'another angle', 'to put it another way', 'have a point']
    },
    roleplay: {
      partnerName: 'Oliver',
      partnerRole: 'Trưởng nhóm người Anh 🇬🇧',
      accent: 'en-GB',
      context: 'Buổi thảo luận quyết định có nên ra mắt sản phẩm sớm trong tuần này hay lùi lại 1 tuần để kiểm thử kỹ hơn.',
      missions: [
        { label: 'Dùng "jump in" hoặc "add one point"', keywords: ['jump in', 'add', 'point'] },
        { label: 'Công nhận trước khi phản biện ("see where you\'re coming from" / "have a point")', keywords: ['coming from', 'have a point', 'while i', 'agree'] },
        { label: 'Đề xuất phương án thay thế lịch sự', keywords: ['another angle', 'what if', 'put it another way', 'suggest', 'how about'] }
      ],
      turns: [
        {
          partner: "I think we should launch this Friday no matter what — speed is everything in this market, right?",
          hints: [
            "Sorry to jump in, I see where you're coming from, though launching with bugs could hurt our reputation.",
            "You have a point about speed, but looking at it from another angle, a 3-day delay might save us later."
          ],
          nativeUpgrade: "I see where you're coming from on speed, though from another angle, rushing out a buggy version could backfire."
        },
        {
          partner: "Fair enough, I hadn't thought about customer churn. So what would you propose instead?",
          hints: [
            "To put it another way, what if we release a beta to 10% of users on Friday and go full launch next Wednesday?",
            "Could we figure out a middle ground—like testing with a small group first?"
          ],
          nativeUpgrade: "What if we compromise—release a beta to a small group on Friday, then go live for everyone next Wednesday?"
        },
        {
          partner: "Now that's a really solid compromise! Glad you spoke up. Let's lock that plan in.",
          hints: [
            "Awesome, glad we're on the same page! I'll help coordinate the beta test.",
            "Sounds great! Thanks for being open to that idea."
          ],
          nativeUpgrade: "Awesome, glad we're on the same page! I'll take the lead on setting up the beta group."
        }
      ]
    }
  }
];

export const TABOO_CARDS = [
  {
    target: 'Jet lag',
    vi: 'Mệt mỏi lệch múi giờ sau chuyến bay dài',
    forbidden: ['sleep', 'airplane', 'tired'],
    sample: "It's that weird feeling your body gets when you travel across different time zones and your internal clock is totally confused."
  },
  {
    target: 'Freelancer',
    vi: 'Người làm việc tự do',
    forbidden: ['job', 'boss', 'money'],
    sample: "Someone who works independently for different clients instead of being employed full-time by a single company."
  },
  {
    target: 'Street food',
    vi: 'Ẩm thực đường phố',
    forbidden: ['eat', 'cheap', 'road'],
    sample: "Local dishes freshly cooked at small outdoor stalls where people grab a quick, delicious bite right on the sidewalk."
  },
  {
    target: 'Procrastinate',
    vi: 'Trì hoãn công việc',
    forbidden: ['later', 'lazy', 'delay'],
    sample: "When you keep pushing an important task to tomorrow and end up scrolling your phone instead."
  },
  {
    target: 'Small talk',
    vi: 'Trò chuyện xã giao làm quen',
    forbidden: ['chat', 'weather', 'stranger'],
    sample: "Light, polite conversation you have with someone you just met to break the ice before getting into deeper topics."
  }
];

export const MULTI_ACCENT_ARENA = [
  {
    id: 'ma-1',
    accent: 'en-US',
    badge: '🇺🇸 Giọng Mỹ (US)',
    sentence: "Wait, did you get a chance to look over the schedule for tomorrow?",
    question: 'Người nói đang hỏi bạn điều gì?',
    options: [
      { text: 'Bạn đã kịp xem qua lịch trình ngày mai chưa?', correct: true },
      { text: 'Bạn có muốn hủy cuộc họp ngày mai không?', correct: false },
      { text: 'Ngày mai mấy giờ bạn tới văn phòng?', correct: false }
    ],
    note: 'Âm /t/ trong "get a" đọc lướt kiểu Flap T gần giống "ge-da".'
  },
  {
    id: 'ma-2',
    accent: 'en-GB',
    badge: '🇬🇧 Giọng Anh (UK)',
    sentence: "Honestly, it is a bit pricey, isn't it? Maybe we should try somewhere else.",
    question: 'Ý của người nói về nơi/món này là gì?',
    options: [
      { text: 'Nơi này hơi đắt, có lẽ nên thử chỗ khác.', correct: true },
      { text: 'Nơi này rất rẻ và đáng để quay lại.', correct: false },
      { text: 'Nơi này đã đóng cửa mất rồi.', correct: false }
    ],
    note: 'Giọng Anh hay dùng câu hỏi đuôi "isn’t it?" và từ "pricey" (đắt đỏ) kèm "a bit" để nói giảm.'
  },
  {
    id: 'ma-3',
    accent: 'en-AU',
    badge: '🇦🇺 Giọng Úc (AU)',
    sentence: "No worries mate, we can sort it out first thing Monday morning.",
    question: 'Họ sẽ giải quyết việc này khi nào?',
    options: [
      { text: 'Việc đầu tiên vào sáng thứ Hai.', correct: true },
      { text: 'Ngay tối hôm nay.', correct: false },
      { text: 'Cuối tuần sau.', correct: false }
    ],
    note: '"No worries" (không sao đâu) và "sort it out" (giải quyết ổn thỏa) cực kỳ phổ biến ở Úc và Anh.'
  }
];

export const STARTER_SRS_CARDS = [
  {
    id: 'srs-seed-1',
    promptVi: 'Khi nghe người nước ngoài nói nhanh quá và bị hụt ý, nói lịch sự thế nào?',
    phrase: "didn't quite catch that",
    example: "Sorry, I didn't quite catch that. Could you say it again?",
    note: 'Thay thế cho "What?" cộc lốc — cực cần ở Giai đoạn 1.',
    source: 'Giai đoạn 1 • Survival',
    intervalDays: 1,
    dueAt: 0
  },
  {
    id: 'srs-seed-2',
    promptVi: 'Đồng ý rằng lời giải thích của đối phương rất hợp lý:',
    phrase: 'makes total sense',
    example: 'That makes total sense, thanks for explaining it so clearly!',
    note: 'Tránh dịch word-by-word "That has reason".',
    source: 'Giai đoạn 2 • Collocation',
    intervalDays: 1,
    dueAt: 0
  },
  {
    id: 'srs-seed-3',
    promptVi: 'Công nhận quan điểm người khác trước khi nêu ý kiến trái chiều:',
    phrase: "see where you're coming from",
    example: "I see where you're coming from, though I'm not sure it fits our budget.",
    note: 'Kỹ năng Diplomatic Disagreement chuẩn B2.',
    source: 'Giai đoạn 4 • Interaction',
    intervalDays: 1,
    dueAt: 0
  }
];

export const PRONUNCIATION_TRAPS = [
  {
    id: 'trap-1',
    title: 'Cặp âm /ɪ/ ngắn vs. /iː/ dài',
    badge: 'Lỗi #1 người Việt',
    pair: [
      { word: 'ship', ipa: '/ʃɪp/', vi: 'con tàu' },
      { word: 'sheep', ipa: '/ʃiːp/', vi: 'con cừu' }
    ],
    extraPair: 'live /lɪv/ (sống) vs. leave /liːv/ (rời đi)',
    mouthGuide: '• /ɪ/ ngắn: Thả lỏng miệng, phát âm gọn giữa "i" và "ê" (rất nhanh).\n• /iː/ dài: Kéo khóe miệng sang hai bên như đang cười và ngân dài hơn gấp đôi.',
    practiceSentence: 'I live near the port and watch the big ship leave.'
  },
  {
    id: 'trap-2',
    title: 'Âm /θ/ (th vô thanh) vs. /s/',
    badge: 'Lỗi #2 người Việt',
    pair: [
      { word: 'think', ipa: '/θɪŋk/', vi: 'suy nghĩ' },
      { word: 'sink', ipa: '/sɪŋk/', vi: 'chìm / bồn rửa' }
    ],
    extraPair: 'thank /θæŋk/ (cảm ơn) vs. sank /sæŋk/ (đã chìm)',
    mouthGuide: '• /θ/: Đặt nhẹ đầu lưỡi ra GIỮA hai hàm răng rồi thổi luồng hơi ra (không rung cổ họng).\n• Đừng đọc thành "thờ" tiếng Việt hoặc "xờ" (/s/).',
    practiceSentence: 'I think we should thank them before the boat sinks.'
  },
  {
    id: 'trap-3',
    title: 'Âm /ð/ (th hữu thanh) vs. /d/',
    badge: 'Lỗi #3 người Việt',
    pair: [
      { word: 'they', ipa: '/ðeɪ/', vi: 'họ' },
      { word: 'day', ipa: '/deɪ/', vi: 'ngày' }
    ],
    extraPair: 'breathe /briːð/ (hít thở) vs. breed /briːd/ (giống loài)',
    mouthGuide: '• /ð/: Đặt đầu lưỡi giữa hai hàm răng giống /θ/ NHƯNG làm rung dây thanh quản ở cổ họng.\n• Chạm tay vào cổ để kiểm tra độ rung khi đọc "this, that, they".',
    practiceSentence: 'They go there together every single day.'
  },
  {
    id: 'trap-4',
    title: 'Cặp âm /æ/ (e bẹt) vs. /e/',
    badge: 'Lỗi #4 người Việt',
    pair: [
      { word: 'bad', ipa: '/bæd/', vi: 'tệ' },
      { word: 'bed', ipa: '/bed/', vi: 'cái giường' }
    ],
    extraPair: 'man /mæn/ (1 người đàn ông) vs. men /men/ (nhiều người)',
    mouthGuide: '• /æ/: Hạ hàm dưới thật thấp, mở rộng miệng ngang như chuẩn bị nói "a" nhưng phát ra âm "e".\n• /e/: Mở miệng vừa phải, gọn và nhanh như "e" tiếng Việt.',
    practiceSentence: 'That man had a bad back and stayed in bed.'
  },
  {
    id: 'trap-5',
    title: 'Âm cuối /s/ vs. /z/ (Mất âm cuối)',
    badge: 'Ending Sounds',
    pair: [
      { word: 'ice', ipa: '/aɪs/', vi: 'nước đá' },
      { word: 'eyes', ipa: '/aɪz/', vi: 'đôi mắt' }
    ],
    extraPair: 'price /praɪs/ (giá cả) vs. prize /praɪz/ (giải thưởng)',
    mouthGuide: '• /s/: Luồng hơi xì nhẹ không rung cổ họng.\n• /z/: Rung cổ họng như tiếng ong kêu "z-z-z" và kéo dài nguyên âm đứng trước nó.',
    practiceSentence: 'Her eyes lit up when she saw the prize and the ice cream.'
  },
  {
    id: 'trap-6',
    title: 'Đuôi quá khứ -ed (/t/ vs. /d/ vs. /ɪd/)',
    badge: 'Ngữ pháp nói',
    pair: [
      { word: 'worked', ipa: '/wɜːrkt/', vi: 'đã làm việc (đuôi /t/)' },
      { word: 'wanted', ipa: '/ˈwɒntɪd/', vi: 'đã muốn (đuôi /ɪd/)' }
    ],
    extraPair: 'played /pleɪd/ (đuôi /d/) — KHÔNG đọc "quốc-kịt" hay "pờ-lây-ịt"!',
    mouthGuide: '• Chỉ đọc thêm 1 âm tiết /ɪd/ sau âm /t/ và /d/ (wanted, needed).\n• Các từ còn lại như worked, watched, stopped chỉ bật nhẹ 1 hơi /t/ ở cuối.',
    practiceSentence: 'She worked late, finished the slides, and wanted a coffee.'
  },
  {
    id: 'trap-7',
    title: 'Flap T giọng Mỹ (/t/ giữa 2 nguyên âm → /d/ nhẹ)',
    badge: 'Connected Speech',
    pair: [
      { word: 'better', ipa: '/ˈbeɾər/', vi: 'nghe gần như "be-đờ"' },
      { word: 'water', ipa: '/ˈwɔːɾər/', vi: 'nghe gần như "woa-đờ"' }
    ],
    extraPair: 'get it up → "ge-di-tup" · what about → "wha-da-bout"',
    mouthGuide: '• Trong tiếng Anh Mỹ, chữ /t/ kẹp giữa 2 nguyên âm được chạm lưỡi siêu nhanh lên vòm miệng, nghe gần giống âm /d/ nhẹ.\n• Hiểu quy luật này giúp tai nghe tốc độ thật tăng vọt!',
    practiceSentence: 'Could I get a bottle of water? That would be way better.'
  }
];

export const GROWTH_STAGES = [
  { id: 1, icon: '🌱', name: 'Hạt giống B1', minXp: 0 },
  { id: 2, icon: '🌿', name: 'Mở khóa Tai', minXp: 120 },
  { id: 3, icon: '🪴', name: 'Ghép khối Lego', minXp: 280 },
  { id: 4, icon: '🌳', name: 'Phản xạ 4/3/2', minXp: 500 },
  { id: 5, icon: '🌸', name: 'Tương tác B2', minXp: 800 },
  { id: 6, icon: '🍎', name: 'Giao tiếp Tự tin', minXp: 1200 }
];

export const DIAGNOSTIC_QUIZ = [
  {
    id: 'diag-1',
    axis: 'listening',
    axisLabel: 'Giải mã Nối âm (Giai đoạn 1)',
    prompt: 'Nghe câu nói tốc độ tự nhiên dưới đây — người bản xứ đang rủ bạn làm gì?',
    audio: 'Hey, what do you want to grab for lunch? I am going to check out that spot next door.',
    options: [
      { text: 'Rủ đi ăn trưa ở quán mới ngay sát bên.', correct: true },
      { text: 'Nhờ bạn kiểm tra cửa ra vào trước khi về.', correct: false },
      { text: 'Hỏi bạn có mang đồ ăn trưa ở nhà đi không.', correct: false }
    ],
    recommendedLessonId: 'w1-connected-speech'
  },
  {
    id: 'diag-2',
    axis: 'chunks',
    axisLabel: 'Khối Lego & Văn nói (Giai đoạn 2)',
    prompt: 'Đồng nghiệp giải thích 1 phương án rất hợp lý. Câu nào tự nhiên chuẩn bản xứ nhất?',
    options: [
      { text: 'That makes total sense! Let’s give it a try.', correct: true },
      { text: 'That has very good reason! Let’s do a try.', correct: false },
      { text: 'Your explanation is full of logic. I accept to try.', correct: false }
    ],
    recommendedLessonId: 'w4-power-collocations'
  },
  {
    id: 'diag-3',
    axis: 'interaction',
    axisLabel: 'Tương tác & Phản biện B2 (Giai đoạn 3–4)',
    prompt: 'Trong cuộc họp với khách hàng nước ngoài, bạn không đồng ý với deadline quá gấp. Cách mở lời khéo nhất là:',
    options: [
      { text: "I see where you're coming from, though from another angle, rushing might affect quality.", correct: true },
      { text: 'No, you are wrong. That deadline is impossible for us.', correct: false },
      { text: 'First, it is fast. Second, it is hard. Finally, I disagree.', correct: false }
    ],
    recommendedLessonId: 'w10-interaction-b2'
  }
];

