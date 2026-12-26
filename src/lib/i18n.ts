export type Language = 'en' | 'ar';

export interface LevelTranslation {
  title: string;
  report: string;
  focusInstruction: string;
  hint: string;
  explanation: string;
  steps: Record<string, string>;
}

export interface UIStrings {
  // Home & Menus
  play: string;
  score: string;
  exit: string;
  back: string;
  home: string;
  resume: string;
  restart: string;
  paused: string;
  playAgain: string;
  allBugsFixed: string;
  newBestScore: string;
  bestScore: string;
  bestStreak: string;
  runs: string;
  recentRuns: string;
  noRunsYet: string;
  fixedCountLabel: (fixed: number, total: number) => string;
  fixed: string;
  hints: string;
  streak: string;
  clearScores: string;
  confirmClear: string;
  cancel: string;
  thanksForPlaying: string;
  backToHome: string;
  continueRun: (bugNumber: number, total: number) => string;

  // Auth
  signIn: string;
  createAccount: string;
  signOut: string;
  authSubtitle: string;
  displayNameLabel: string;
  displayNamePlaceholder: string;
  emailLabel: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  pleaseWait: string;
  close: string;
  authDbUnavailable: string;
  authGenericError: string;
  signInWithGoogle: string;
  orDivider: string;
  googleSignInCancelled: string;

  // Language switcher
  switchLanguageAria: string;
  languageLabel: string;

  // Game HUD
  bugCounter: (current: number, total: number) => string;
  scoreLabel: string;
  soundOn: string;
  muted: string;
  soundOnAria: string;
  soundOffAria: string;
  soundOnTitle: string;
  soundOffTitle: string;
  soundEnabledSr: string;
  soundMutedSr: string;
  pauseAria: string;
  resumeAria: string;
  menuAria: string;
  optionsAria: string;
  viewModeLabel: string;

  // Bug report & layout switcher
  needsFix: string;
  bugFixed: string;
  fixedShort: string;
  buggyShort: string;
  editorLabel: string;
  layoutGroupAria: string;
  layoutAnnounce: (pos: 'left' | 'right' | 'top' | 'bottom') => string;
  editorPositions: Record<'left' | 'right' | 'top' | 'bottom', string>;

  // Editor & guided focus
  codeFilesAria: string;
  bugHere: string;
  fixedTab: string;
  hint: string;
  reset: string;
  editLabel: string;
  lineLabel: (line: number) => string;
  editorViewGroupAria: string;
  focusBug: string;
  fullFile: string;
  jumpToBug: string;
  resolvedMsg: string;
  readOnlyView: (file: string) => string;
  openFile: (file: string) => string;
  linesAboveHidden: (count: number) => string;
  linesBelowHidden: (count: number) => string;
  viewFullFile: (file: string) => string;
  editThisBlock: string;
  editedBlock: string;
  linesRange: (start: number, end: number) => string;
  allChecksPass: string;
  changeMarkedLine: string;
  changeMarkedLines: (count: number) => string;

  // Steps & Actions
  simpleStepsTitle: string;
  hintPrefix: string;
  fixedPrefix: string;
  checkFix: string;
  nextLocked: string;
  nextBug: string;
  seeScore: string;
  notFixedYet: (remaining: number) => string;

  // Topics & Difficulties
  topics: Record<'Syntax' | 'Flexbox' | 'Grid' | 'Box Model' | 'HTML' | 'Positioning', string>;
  difficulties: Record<'Easy' | 'Medium', string>;

  // Per-level translations
  levels: Record<number, LevelTranslation>;
}

export const TRANSLATIONS: Record<Language, UIStrings> = {
  en: {
    play: 'Play',
    score: 'Score',
    exit: 'Exit',
    back: 'Back',
    home: 'Home',
    resume: 'Resume',
    restart: 'Restart',
    paused: 'Paused',
    playAgain: 'Play Again',
    allBugsFixed: 'All Bugs Fixed',
    newBestScore: 'New Best Score',
    bestScore: 'Best Score',
    bestStreak: 'Best Streak',
    runs: 'Runs',
    recentRuns: 'Recent Runs',
    noRunsYet: 'No runs recorded yet.',
    fixedCountLabel: (fixed, total) => `${fixed}/${total} fixed`,
    fixed: 'Fixed',
    hints: 'Hints',
    streak: 'Streak',
    clearScores: 'Clear Scores',
    confirmClear: 'Confirm Clear',
    cancel: 'Cancel',
    thanksForPlaying: 'Thanks for playing.',
    backToHome: 'Back to Home',
    continueRun: (bugNumber, total) => `Continue (${bugNumber}/${total})`,

    signIn: 'Sign In',
    createAccount: 'Create Account',
    signOut: 'Sign Out',
    authSubtitle: 'Sign in to save your progress and scores across devices.',
    displayNameLabel: 'Name',
    displayNamePlaceholder: 'Your name',
    emailLabel: 'Email',
    passwordLabel: 'Password',
    passwordPlaceholder: 'At least 8 characters',
    pleaseWait: 'Please wait...',
    close: 'Close',
    authDbUnavailable:
      'Accounts require a connected PostgreSQL database. You can keep playing with local browser saves for now.',
    authGenericError: 'Something went wrong. Please try again.',
    signInWithGoogle: 'Sign in with Google',
    orDivider: 'or',
    googleSignInCancelled: 'Google sign-in was cancelled or blocked. Please allow pop-ups and try again.',

    switchLanguageAria: 'Switch language to Arabic',
    languageLabel: 'EN',

    bugCounter: (current, total) => `Bug ${current}/${total}`,
    scoreLabel: 'Score',
    soundOn: 'Sound On',
    muted: 'Muted',
    soundOnAria: 'Sound effects on. Activate to mute.',
    soundOffAria: 'Sound effects muted. Activate to unmute.',
    soundOnTitle: 'Mute sound effects (M)',
    soundOffTitle: 'Unmute sound effects (M)',
    soundEnabledSr: 'Sound effects enabled',
    soundMutedSr: 'Sound effects muted',
    pauseAria: 'Pause game',
    resumeAria: 'Resume game',
    menuAria: 'Return to menu',
    optionsAria: 'Options',
    viewModeLabel: 'View',

    needsFix: 'Needs Fix',
    bugFixed: 'Bug Fixed',
    fixedShort: 'Fixed',
    buggyShort: 'Buggy',
    editorLabel: 'Editor',
    layoutGroupAria: 'Choose editor and preview layout',
    layoutAnnounce: (pos) => `Layout: editor on ${pos}`,
    editorPositions: {
      left: 'Editor on left, preview on right',
      right: 'Editor on right, preview on left',
      top: 'Editor on top, preview on bottom',
      bottom: 'Editor on bottom, preview on top',
    },

    codeFilesAria: 'Code files',
    bugHere: 'Bug here',
    fixedTab: 'Fixed',
    hint: 'Hint',
    reset: 'Reset',
    editLabel: 'Edit',
    lineLabel: (line) => `Line ${line}`,
    editorViewGroupAria: 'Editor view mode',
    focusBug: 'Focus Bug',
    fullFile: 'Full File',
    jumpToBug: 'Jump to Bug',
    resolvedMsg: 'Bug resolved! Review your change below or advance to the next bug.',
    readOnlyView: (file) => `Read-only view — no bug in ${file}.`,
    openFile: (file) => `Open ${file}`,
    linesAboveHidden: (count) => `${count} lines above hidden · surrounding layout locked`,
    linesBelowHidden: (count) => `${count} lines below hidden`,
    viewFullFile: (file) => `View full ${file}`,
    editThisBlock: 'Edit this block',
    editedBlock: 'Edited block',
    linesRange: (start, end) => (end > start ? `Lines ${start}–${end}` : `Line ${start}`),
    allChecksPass: 'All checks pass',
    changeMarkedLine: 'Change the marked line',
    changeMarkedLines: (count) => `Change the ${count} marked lines`,

    simpleStepsTitle: 'Simple Steps to Fix This Bug',
    hintPrefix: 'Hint:',
    fixedPrefix: 'Fixed!',
    checkFix: 'Check Fix',
    nextLocked: 'Next Locked',
    nextBug: 'Next Bug',
    seeScore: 'See Score',
    notFixedYet: (remaining) =>
      `Not fixed yet — ${remaining} ${remaining === 1 ? 'step' : 'steps'} remaining.`,

    topics: {
      Syntax: 'Syntax',
      Flexbox: 'Flexbox',
      Grid: 'Grid',
      'Box Model': 'Box Model',
      HTML: 'HTML',
      Positioning: 'Positioning',
    },
    difficulties: {
      Easy: 'Easy',
      Medium: 'Medium',
    },

    levels: {
      1: {
        title: 'Missing Closing Brace',
        report:
          'A single missing closing curly brace inside .topbar breaks the rest of the stylesheet, collapsing the entire Meridian Studio landing page.',
        focusInstruction: 'Add the missing closing brace } at the bottom of the .topbar block.',
        hint: 'Add a closing curly brace } on the line after border-bottom: 1px solid #e2e8f0;',
        explanation:
          'Every CSS rule that opens with { must close with }. Leaving it open swallows every rule that comes after it.',
        steps: {
          'close-brace': 'Close the .topbar rule with }',
          'layout-restored': 'Restore the .hero and .topbar layout',
        },
      },
      2: {
        title: 'Missing Semicolon',
        report:
          'A missing semicolon after background breaks both the dark banner background and its white text color.',
        focusInstruction: 'Add the missing semicolon ; at the end of the background line.',
        hint: 'Add ; right after #102a43 so CSS separates background from color.',
        explanation:
          'Without a semicolon ; to end a declaration, CSS merges it with the next line and ignores both rules.',
        steps: {
          'banner-bg': 'Restore the dark blue banner background',
          'banner-color': 'Restore white text color on .hero-banner',
        },
      },
      3: {
        title: 'Unclosed Heading Tag',
        report:
          'The <h1> heading is missing its closing slash /, turning the paragraph, button, and stats below it into huge heading text.',
        focusInstruction: 'Add the missing slash / in the closing tag so it becomes </h1>.',
        hint: 'Change the second <h1> to </h1> right after Pacific.',
        explanation:
          'Without the closing slash /, HTML opens a second heading tag that wraps the rest of the card inside giant bold heading styling.',
        steps: {
          'single-h1': 'Close the heading properly with </h1>',
          'unwrap-body': 'Keep the paragraph outside the <h1> tag',
        },
      },
      4: {
        title: 'Unclosed CSS Comment',
        report:
          'A missing slash / at the end of a CSS comment hides the entire stylesheet from the browser, leaving the whole page completely unstyled.',
        focusInstruction: 'Add the missing slash / at the end of the comment so it closes with */.',
        hint: 'Change /* Product page layout styles * to /* Product page layout styles */',
        explanation:
          'A CSS comment starts with /* and ignores everything until it sees */. A missing slash disables your entire stylesheet.',
        steps: {
          'close-comment': 'Close the CSS comment with */',
          'styles-active': 'Restore the product page styles',
        },
      },
      5: {
        title: 'Cards Packed Left',
        report:
          'In the Meridian Studio landing page, the three service cards are pushed together on the left. Give them equal space between so they fit cleanly across the section.',
        focusInstruction:
          'Change justify-content from flex-start to space-between so the 3 cards spread evenly.',
        hint: 'In styles.css, change justify-content: flex-start; inside .cards-row to justify-content: space-between;',
        explanation:
          'justify-content: space-between anchors the outer cards to the edges and adds equal space between all three.',
        steps: {
          flex: 'Keep display: flex on .cards-row',
          'space-between': 'Set justify-content: space-between on .cards-row',
        },
      },
      6: {
        title: 'Stacked Header Navigation',
        report:
          'On the Roast & Co. coffee roaster landing page, the header brand, navigation links, and Order button are stacked vertically instead of on one clean row.',
        focusInstruction:
          'Change flex-direction from column to row so the brand, links, and button sit on one line.',
        hint: 'In styles.css, change flex-direction: column; inside .navbar to flex-direction: row;',
        explanation:
          'flex-direction: row arranges the brand, navigation links, and Order button along one clean top bar.',
        steps: {
          flex: 'Keep display: flex on .navbar',
          row: 'Change flex-direction to row',
        },
      },
      7: {
        title: 'Off-Center Hero Card',
        report:
          'On the North House coastal hotel landing page, the booking card sits stuck in the top-left corner instead of centered over the twilight ocean photo.',
        focusInstruction:
          'Change both justify-content and align-items from flex-start to center to center the card.',
        hint: 'In styles.css, set both justify-content: center; and align-items: center; inside .hero.',
        explanation:
          'justify-content: center and align-items: center position the booking card cleanly at the center of the ocean photo.',
        steps: {
          jc: 'Set justify-content: center on .hero',
          ai: 'Set align-items: center on .hero',
        },
      },
      8: {
        title: 'Collapsed Pricing Grid',
        report:
          'On the Ledger Cloud pricing page, all three subscription plans are stretched vertically in one column instead of sitting side by side in 3 equal columns.',
        focusInstruction:
          'Change grid-template-columns from 1fr to repeat(3, 1fr) for three equal columns.',
        hint: 'In styles.css, replace grid-template-columns: 1fr; inside .pricing-grid with repeat(3, 1fr);',
        explanation:
          'repeat(3, 1fr) divides the pricing section into three balanced equal columns.',
        steps: {
          grid: 'Keep display: grid on .pricing-grid',
          cols: 'Set grid-template-columns to repeat(3, 1fr)',
        },
      },
      9: {
        title: 'Overflowing Newsletter Input',
        report:
          'In the Field Notes editorial landing page, the email input pokes past the right border of the white card because padding adds on top of its 100% width.',
        focusInstruction:
          'Change box-sizing from content-box to border-box so padding fits inside width: 100%.',
        hint: 'In styles.css, change box-sizing: content-box; inside .email-input to box-sizing: border-box;',
        explanation:
          'border-box includes padding and border inside width: 100% so the input aligns flush inside the card.',
        steps: {
          'border-box': 'Change box-sizing to border-box on .email-input',
        },
      },
      10: {
        title: 'Broken Button Markup',
        report:
          'On the Kestrel Goods product landing page, "Add to Bag" is coded as a plain <div> instead of a real HTML <button>, breaking keyboard focus and accessibility.',
        focusInstruction:
          'Replace the opening <div> and closing </div> tags with <button> and </button>.',
        hint: 'In index.html, replace <div class="buy-btn">Add to Bag</div> with <button class="buy-btn">Add to Bag</button>.',
        explanation:
          'Real <button> elements automatically support Tab focus, Enter/Space activation, and assistive technologies.',
        steps: {
          'button-tag': 'Replace the <div> with a <button class="buy-btn">',
          'remove-div': 'Make sure no div.buy-btn remains',
        },
      },
    },
  },

  ar: {
    play: 'ابدأ',
    score: 'النتائج',
    exit: 'خروج',
    back: 'رجوع',
    home: 'الرئيسية',
    resume: 'استمرار',
    restart: 'إعادة',
    paused: 'متوقف مؤقتاً',
    playAgain: 'العب مجدداً',
    allBugsFixed: 'تم إصلاح كل الأخطاء',
    newBestScore: 'أفضل نتيجة جديدة',
    bestScore: 'أفضل نتيجة',
    bestStreak: 'أفضل سلسلة',
    runs: 'الجولات',
    recentRuns: 'أحدث الجولات',
    noRunsYet: 'لا توجد جولات مسجلة بعد.',
    fixedCountLabel: (fixed, total) => `أُصلح ${fixed}/${total}`,
    fixed: 'مُصلح',
    hints: 'التلميحات',
    streak: 'السلسلة',
    clearScores: 'مسح النتائج',
    confirmClear: 'تأكيد المسح',
    cancel: 'إلغاء',
    thanksForPlaying: 'شكراً للعب!',
    backToHome: 'العودة للرئيسية',
    continueRun: (bugNumber, total) => `متابعة (${bugNumber}/${total})`,

    signIn: 'تسجيل الدخول',
    createAccount: 'إنشاء حساب',
    signOut: 'تسجيل الخروج',
    authSubtitle: 'سجّل الدخول لحفظ تقدمك ونتائجك عبر جميع الأجهزة.',
    displayNameLabel: 'الاسم',
    displayNamePlaceholder: 'اسمك',
    emailLabel: 'البريد الإلكتروني',
    passwordLabel: 'كلمة المرور',
    passwordPlaceholder: '8 أحرف على الأقل',
    pleaseWait: 'يرجى الانتظار...',
    close: 'إغلاق',
    authDbUnavailable:
      'تتطلب الحسابات ربط قاعدة بيانات PostgreSQL. يمكنك متابعة اللعب والحفظ محلياً في المتصفح الآن.',
    authGenericError: 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.',
    signInWithGoogle: 'تسجيل الدخول بحساب Google',
    orDivider: 'أو',
    googleSignInCancelled: 'تم إلغاء تسجيل الدخول بحساب Google أو حظره. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.',

    switchLanguageAria: 'التبديل إلى اللغة الإنجليزية',
    languageLabel: 'AR',

    bugCounter: (current, total) => `خطأ ${current}/${total}`,
    scoreLabel: 'النقاط',
    soundOn: 'الصوت مفعل',
    muted: 'مكتوم',
    soundOnAria: 'المؤثرات الصوتية مفعلة. اضغط للكتم.',
    soundOffAria: 'المؤثرات الصوتية مكتومة. اضغط للتشغيل.',
    soundOnTitle: 'كتم الصوت (M)',
    soundOffTitle: 'تشغيل الصوت (M)',
    soundEnabledSr: 'تم تفعيل المؤثرات الصوتية',
    soundMutedSr: 'تم كتم المؤثرات الصوتية',
    pauseAria: 'إيقاف مؤقت',
    resumeAria: 'متابعة اللعب',
    menuAria: 'العودة إلى القائمة',
    optionsAria: 'خيارات',
    viewModeLabel: 'العرض',

    needsFix: 'يحتاج إصلاحاً',
    bugFixed: 'تم الإصلاح',
    fixedShort: 'مُصلح',
    buggyShort: 'به خطأ',
    editorLabel: 'المحرر',
    layoutGroupAria: 'اختيار موضع المحرر والمعاينة',
    layoutAnnounce: (pos) => {
      const map = { left: 'اليسار', right: 'اليمين', top: 'الأعلى', bottom: 'الأسفل' };
      return `التخطيط: المحرر في ${map[pos]}`;
    },
    editorPositions: {
      left: 'المحرر يساراً والمعاينة يميناً',
      right: 'المحرر يميناً والمعاينة يساراً',
      top: 'المحرر في الأعلى والمعاينة في الأسفل',
      bottom: 'المحرر في الأسفل والمعاينة في الأعلى',
    },

    codeFilesAria: 'ملفات الكود',
    bugHere: 'الخطأ هنا',
    fixedTab: 'مُصلح',
    hint: 'تلميح',
    reset: 'إعادة',
    editLabel: 'عدّل',
    lineLabel: (line) => `السطر ${line}`,
    editorViewGroupAria: 'وضع عرض المحرر',
    focusBug: 'الخطأ فقط',
    fullFile: 'الملف الكامل',
    jumpToBug: 'انتقل للخطأ',
    resolvedMsg: 'تم إصلاح الخطأ! راجع تعديلك أو انتقل للخطأ التالي.',
    readOnlyView: (file) => `للقراءة فقط — لا يوجد خطأ في ${file}.`,
    openFile: (file) => `افتح ${file}`,
    linesAboveHidden: (count) => `تم إخفاء ${count} أسطر بالأعلى · باقي التخطيط مقفل`,
    linesBelowHidden: (count) => `تم إخفاء ${count} أسطر بالأسفل`,
    viewFullFile: (file) => `عرض ${file} كاملاً`,
    editThisBlock: 'عدّل هذا الجزء',
    editedBlock: 'الجزء المعدل',
    linesRange: (start, end) => (end > start ? `الأسطر ${start}–${end}` : `السطر ${start}`),
    allChecksPass: 'كل الفحوصات ناجحة',
    changeMarkedLine: 'عدّل السطر المحدد',
    changeMarkedLines: (count) => `عدّل الأسطر المحددة (${count})`,

    simpleStepsTitle: 'خطوات بسيطة لإصلاح هذا الخطأ',
    hintPrefix: 'تلميح:',
    fixedPrefix: 'ممتاز!',
    checkFix: 'تحقق من الحل',
    nextLocked: 'التالي مقفل',
    nextBug: 'الخطأ التالي',
    seeScore: 'عرض النتيجة',
    notFixedYet: (remaining) =>
      remaining === 1
        ? 'لم يُصلح بعد — خطوة واحدة متبقية.'
        : `لم يُصلح بعد — متبقي ${remaining} خطوات.`,

    topics: {
      Syntax: 'الصياغة (Syntax)',
      Flexbox: 'فلكس بوكس',
      Grid: 'الشبكة',
      'Box Model': 'نموذج الصندوق',
      HTML: 'HTML',
      Positioning: 'التموضع',
    },
    difficulties: {
      Easy: 'سهل',
      Medium: 'متوسط',
    },

    levels: {
      1: {
        title: 'قوس إغلاق مفقود',
        report:
          'نسيان قوس الإغلاق } داخل .topbar يعطّل باقي ملف CSS ويفسد تنسيق الصفحة بالكامل.',
        focusInstruction: 'أضف قوس الإغلاق } المفقود في نهاية الكتلة .topbar.',
        hint: 'أضف } في سطر جديد بعد border-bottom: 1px solid #e2e8f0;',
        explanation:
          'كل قاعدة CSS تفتح بقوس { يجب أن تغلق بقوس }، وإلا سيبتلع المتصفح جميع القواعد التي تليها.',
        steps: {
          'close-brace': 'أغلق قاعدة .topbar باستخدام }',
          'layout-restored': 'استرجع تخطيط .topbar و .hero',
        },
      },
      2: {
        title: 'فاصلة منقوطة مفقودة',
        report:
          'نسيان الفاصلة المنقوطة ; بعد background يعطّل الخلفية الداكنة ولون النص الأبيض معاً.',
        focusInstruction: 'أضف الفاصلة المنقوطة ; في نهاية سطر background.',
        hint: 'أضف ; مباشرة بعد #102a43 ليفصل CSS بين الخلفية ولون النص.',
        explanation:
          'عند نسيان الفاصلة المنقوطة ; يدمج المتصفح السطرين معاً ويتجاهل الخاصيتين بالكامل.',
        steps: {
          'banner-bg': 'استرجع خلفية البانر الزرقاء الداكنة',
          'banner-color': 'استرجع لون النص الأبيض داخل .hero-banner',
        },
      },
      3: {
        title: 'وسم عنوان غير مغلق',
        report:
          'وسم العنوان <h1> ينقصه الشرطة المائلة / للإغلاق، مما يحوّل الفقرة والزر أسفله إلى عنوان ضخم.',
        focusInstruction: 'أضف الشرطة المائلة / في الوسم الثاني ليصبح </h1>.',
        hint: 'غيّر الوسم الثاني من <h1> إلى </h1> بعد كلمة Pacific.',
        explanation:
          'بدون الشرطة المائلة / يفتح المتصفح عنواناً جديداً يبتلع باقي عناصر البطاقة بتنسيق العنوان الكبير.',
        steps: {
          'single-h1': 'أغلق العنوان بشكل صحيح باستخدام </h1>',
          'unwrap-body': 'أبقِ الفقرة خارج وسم <h1>',
        },
      },
      4: {
        title: 'تعليق CSS غير مغلق',
        report:
          'نسيان الشرطة المائلة / في نهاية تعليق CSS يخفي ملف التنسيق بالكامل فتظهر الصفحة بدون أي تصميم.',
        focusInstruction: 'أضف الشرطة المائلة / في نهاية التعليق ليُغلق بـ */.',
        hint: 'غيّر /* Product page layout styles * إلى /* Product page layout styles */',
        explanation:
          'تعليق CSS يبدأ بـ /* ويتجاهل كل شيء بعده حتى يجد */. نسيان / يعطّل ملف التصميم كله.',
        steps: {
          'close-comment': 'أغلق تعليق CSS باستخدام */',
          'styles-active': 'استرجع تنسيقات صفحة المنتج',
        },
      },
      5: {
        title: 'البطاقات ملتصقة باليسار',
        report:
          'في صفحة Meridian Studio، البطاقات الثلاث مضغوطة نحو اليسار بدون فراغات. أضف مسافات متساوية بينها لتتوزع بشكل متناسق على عرض القسم.',
        focusInstruction:
          'غيّر justify-content من flex-start إلى space-between لتتوزع البطاقات الثلاث بالتساوي.',
        hint: 'في ملف styles.css، غيّر justify-content: flex-start; داخل .cards-row إلى justify-content: space-between;',
        explanation:
          'القيمة space-between تثبّت البطاقتين الطرفيتين على الحواف وتوزّع مسافة متساوية بين البطاقات الثلاث.',
        steps: {
          flex: 'أبقِ على display: flex داخل .cards-row',
          'space-between': 'اضبط justify-content: space-between داخل .cards-row',
        },
      },
      6: {
        title: 'شريط التنقل متكدس عمودياً',
        report:
          'في صفحة مقهى Roast & Co.، تظهر العلامة التجارية والروابط وزر الطلب فوق بعضها عمودياً بدلاً من صف واحد مرتب.',
        focusInstruction:
          'غيّر flex-direction من column إلى row لتظهر العناصر في صف أفقي واحد.',
        hint: 'في ملف styles.css، غيّر flex-direction: column; داخل .navbar إلى flex-direction: row;',
        explanation:
          'القيمة row ترتّب العلامة التجارية والروابط وزر الطلب على سطر واحد متناسق في أعلى الصفحة.',
        steps: {
          flex: 'أبقِ على display: flex داخل .navbar',
          row: 'غيّر flex-direction إلى row',
        },
      },
      7: {
        title: 'بطاقة الحجز غير متمركزة',
        report:
          'في صفحة فندق North House الساحلي، بطاقة الحجز عالقة في الزاوية العلوية اليسرى بدلاً من توسطها فوق صورة البحر.',
        focusInstruction:
          'غيّر كل من justify-content و align-items من flex-start إلى center لتوسيط البطاقة.',
        hint: 'في ملف styles.css، اضبط justify-content: center; و align-items: center; داخل .hero.',
        explanation:
          'الجمع بين justify-content: center و align-items: center يضع البطاقة في منتصف الصورة أفقياً وعمودياً.',
        steps: {
          jc: 'اضبط justify-content: center داخل .hero',
          ai: 'اضبط align-items: center داخل .hero',
        },
      },
      8: {
        title: 'شبكة الأسعار في عمود واحد',
        report:
          'في صفحة أسعار Ledger Cloud، تظهر الباقات الثلاث فوق بعضها في عمود واحد بدلاً من 3 أعمدة متساوية جنباً إلى جنب.',
        focusInstruction:
          'غيّر grid-template-columns من 1fr إلى repeat(3, 1fr) لإنشاء ثلاثة أعمدة متساوية.',
        hint: 'في ملف styles.css، استبدل grid-template-columns: 1fr; داخل .pricing-grid بالقيمة repeat(3, 1fr);',
        explanation:
          'الدالة repeat(3, 1fr) تقسم قسم الأسعار إلى ثلاثة أعمدة متساوية ومتوازنة.',
        steps: {
          grid: 'أبقِ على display: grid داخل .pricing-grid',
          cols: 'اضبط grid-template-columns على repeat(3, 1fr)',
        },
      },
      9: {
        title: 'حقل البريد يخرج خارج البطاقة',
        report:
          'في صفحة النشرة Field Notes، يمتد حقل البريد الإلكتروني خارج الحد الأيمن للبطاقة لأن الحشوة تُضاف فوق عرض 100%.',
        focusInstruction:
          'غيّر box-sizing من content-box إلى border-box ليدخل الحشو والحدود ضمن العرض 100%.',
        hint: 'في ملف styles.css، غيّر box-sizing: content-box; داخل .email-input إلى box-sizing: border-box;',
        explanation:
          'القيمة border-box تحسب الحشوة والحدود داخل العرض 100% فيبقى الحقل متناسقاً داخل البطاقة.',
        steps: {
          'border-box': 'غيّر box-sizing إلى border-box داخل .email-input',
        },
      },
      10: {
        title: 'وسم زر غير صحيح في HTML',
        report:
          'في صفحة منتج Kestrel Goods، زر "Add to Bag" مكتوب كوسم <div> عادي بدلاً من <button>، مما يعطّل التركيز بلوحة المفاتيح وإمكانية الوصول.',
        focusInstruction:
          'استبدل وسم البداية <div> والنهاية </div> بـ <button> و </button>.',
        hint: 'في ملف index.html، استبدل <div class="buy-btn">Add to Bag</div> بالوسم <button class="buy-btn">Add to Bag</button>.',
        explanation:
          'عنصر <button> الحقيقي يدعم تلقائياً التنقل بزر Tab والتفعيل بمفاتيح Enter وSpace وقارئات الشاشة.',
        steps: {
          'button-tag': 'استبدل <div> بعنصر <button class="buy-btn">',
          'remove-div': 'تأكد من عدم بقاء div.buy-btn',
        },
      },
    },
  },
};
