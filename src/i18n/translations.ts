export type UILang = 'ar' | 'en';

export interface Translations {
  meta: {
    title: string;
  };
  common: {
    backToHome: string;
    back: string;
    printPdf: string;
    copy: string;
    copied: string;
    copyUnavailable: string;
    cancel: string;
    close: string;
    open: string;
    continue: string;
    start: string;
    quiz: string;
    comingSoon: string;
    soon: string;
    all: string;
    reset: string;
    remove: string;
    add: string;
    hide: string;
    show: string;
    retry: string;
    clear: string;
    done: string;
    optional: string;
    searchPlaceholder: string;
    subjectsCount: (n: number) => string;
    lessonsCount: (n: number) => string;
    questionsCount: (n: number) => string;
    skillsCount: (n: number) => string;
    minutesShort: (n: number) => string;
    completedOf: (done: number, total: number) => string;
  };
  nav: {
    home: string;
    subjects: string;
    schedule: string;
    lab: string;
    exam: string;
    path: string;
    mistakes: string;
    search: string;
    settings: string;
    menu: string;
    openMenuAria: string;
    languageToggleAria: string;
    themeToggleToLight: string;
    themeToggleToDark: string;
    study: string;
    assess: string;
    modeSwitchAria: string;
    breadcrumbHome: string;
    primaryNavAria: string;
    mobileNavAria: string;
  };
  hero: {
    badge: string;
    headline: string;
    subtitle: string;
    primaryCta: string;
    creatorButton: string;
    continueKicker: string;
    continueLabel: string;
  };
  stats: {
    ariaLabel: string;
    completion: string;
    skillsMastered: string;
    quizAccuracy: string;
    forReview: string;
    allGood: string;
    skillWord: string;
    reviewBannerAria: string;
    reviewBannerTitle: string;
    reviewBannerHint: string;
    practiceWeakCta: string;
  };
  quickTools: {
    sectionTitle: string;
    examTitle: string;
    examDesc: string;
    mistakesTitle: string;
    mistakesDesc: string;
    mistakesZero: string;
    mistakesDue: (n: number) => string;
    labTitle: string;
    labDesc: string;
    scheduleTitle: string;
    scheduleDesc: string;
  };
  home: {
    subjectsTitle: string;
    subjectsSubtitle: string;
    viewAll: string;
    active: string;
    lecturesLabel: string;
    examChipPrefix: string;
    nextLecturePrefix: string;
    openSubject: string;
    quizButton: string;
  };
  subject: {
    backToSubjects: string;
    courseProgress: string;
    startFirst: string;
    continueLesson: string;
    takeSubjectQuiz: string;
    openExamMode: string;
    openLab: string;
    lecturesSection: string;
    skillsSection: string;
    comingSoonTitle: string;
    comingSoonDesc: string;
    completed: string;
    notStarted: string;
    hasErrata: string;
    minutesUnit: string;
    mastered: string;
    needsReview: string;
    inProgress: string;
    examCountdownLabel: string;
    tabsAria: string;
    tabLectures: string;
    tabFormulas: string;
    tabErrata: string;
    tabSkills: string;
    mistakesShortcut: string;
    formulasSheetTitle: string;
    errataSheetTitle: string;
    skillsSheetTitle: string;
    errataWrittenLabel: string;
    errataCorrectionLabel: string;
    openLesson: string;
    practiceSkill: string;
    statusMastered: string;
    statusWeak: string;
    statusLearning: string;
    statusNew: string;
  };
  lecture: {
    bilingualPill: string;
    tabBreakdown: string;
    tabExamples: string;
    tabErrata: string;
    tabQuiz: string;
    markComplete: string;
    completedBadge: string;
    markedCompleteToast: string;
    unmarkedCompleteToast: string;
    prevLesson: string;
    nextLesson: string;
    nextSubjectQuiz: string;
    tocTitle: string;
    courseProgressTitle: string;
    lessonOf: (idx: number, total: number) => string;
    practiceCtaTitle: string;
    practiceCtaBtn: (n: number) => string;
    noExamplesTitle: string;
    noExamplesDesc: string;
    noErrataTitle: string;
    noErrataDesc: string;
    noQuizTitle: string;
    noQuizDesc: string;
    copiedCode: (title: string) => string;
    copyFailed: string;
    copyCodeAria: (title: string) => string;
    showSidebar: string;
    hideSidebar: string;
  };
  quiz: {
    smartAssessment: string;
    weakSkillsQuiz: string;
    subjectQuiz: string;
    lessonQuiz: string;
    questionOf: (current: number, total: number) => string;
    correct: string;
    wrong: string;
    streakLabel: (n: number) => string;
    soundOn: string;
    soundOff: string;
    soundToggleAria: string;
    submitAnswer: string;
    checkAnswer: string;
    nextQuestion: string;
    finishQuiz: string;
    skipQuestion: string;
    yourAnswer: string;
    correctAnswer: string;
    explanation: string;
    typeAnswerPlaceholder: string;
    trueLabel: string;
    falseLabel: string;
    fillBlankHint: string;
    resultsTitle: string;
    greatJob: string;
    goodEffort: string;
    keepPracticing: string;
    scoreLabel: string;
    accuracyLabel: string;
    correctCountLabel: string;
    wrongCountLabel: string;
    bestStreakLabel: string;
    retryQuiz: string;
    backToLesson: string;
    reviewMistakes: string;
    noQuestionsTitle: string;
    noQuestionsDesc: string;
    skillMasteredBadge: string;
    skillWeakBadge: string;
    difficultyEasy: string;
    difficultyMedium: string;
    difficultyHard: string;
    difficultyAll: string;
    levelFilterLabel: string;
    orderLabel: string;
    orderRandom: string;
    orderLeveled: string;
    remediationTriggered: string;
    answerRequiredHint: string;
    resumeBannerTitle: string;
    resumeBannerText: (current: number, total: number, answered: number) => string;
    startOver: string;
    continueQuiz: string;
    progressBadge: (answered: number, total: number) => string;
  };
  assessment: {
    title: string;
    subtitle: string;
    filterSubject: string;
    allSubjects: string;
    filterMode: string;
    modeAll: string;
    modeWeak: string;
    questionCount: string;
    startQuiz: string;
    weakQueueTitle: string;
    weakQueueEmpty: string;
    skillOverviewTitle: string;
    activeQuizHeader: string;
    exitQuiz: string;
    noWeakSkillsToast: string;
  };
  section: {
    label: string;
    all: string;
    /** Display names for known `question.section` values; unknown values fall back to the raw label. */
    names: Record<string, string>;
    noneInSelection: string;
  };
  exam: {
    title: string;
    subtitle: string;
    setupTitle: string;
    selectSubject: string;
    allSubjects: string;
    selectCount: string;
    selectDuration: string;
    shuffleLabel: string;
    startExam: string;
    timeRemaining: string;
    answeredProgress: (answered: number, total: number) => string;
    flagQuestion: string;
    unflagQuestion: string;
    flaggedCount: (n: number) => string;
    questionGridTitle: string;
    submitExam: string;
    confirmSubmitTitle: string;
    confirmSubmitDesc: (unanswered: number) => string;
    confirmSubmitYes: string;
    continueExam: string;
    prev: string;
    next: string;
    timeUpToast: string;
    resultsTitle: string;
    passedLabel: string;
    needsWorkLabel: string;
    scoreSummary: string;
    timeUsed: string;
    unansweredLabel: string;
    flaggedLabel: string;
    subjectBreakdown: string;
    reviewAnswers: string;
    filterAllReview: string;
    filterWrongOnly: string;
    filterFlaggedOnly: string;
    openMistakeVault: string;
    retakeExam: string;
    newExamSetup: string;
    noAnswer: string;
    leaveConfirmTitle: string;
    leaveConfirmDesc: string;
    leaveConfirmYes: string;
  };
  mistakes: {
    title: string;
    subtitle: string;
    activeCount: (n: number) => string;
    clearedCount: (n: number) => string;
    totalRecorded: string;
    dueForReview: string;
    filterSubject: string;
    allSubjects: string;
    practiceAllDue: string;
    emptyTitle: string;
    emptyDesc: string;
    goToExam: string;
    goToAssessment: string;
    wrongTimes: (n: number) => string;
    recoveryProgress: (curr: number, target: number) => string;
    lastWrongLabel: string;
    practiceOne: string;
    removeItem: string;
    removedToast: string;
    clearAllBtn: string;
    clearAllConfirm: string;
    clearedToast: string;
    hintText: string;
    masteredToast: string;
    backToList: string;
    subjectEmptyTitle: string;
    subjectEmptyDesc: string;
    showAllSubjects: string;
  };
  lab: {
    titlePrefix: string;
    subtitleBeforeTech: string;
    subtitleMiddle: string;
    subtitleAfterCarry: string;
    subtitleBetween: string;
    subtitleEnd: string;
    tabListAria: string;
    tabConverter: string;
    tabConverterShort: string;
    tabBinaryPrefix: string;
    tabHuffmanAnd: string;
    copiedItem: (label: string) => string;
    copyFailed: string;
    numberToConvert: string;
    baseSystem: string;
    presetsLabel: string;
    copyAria: (label: string) => string;
    octalGroupTitle: string;
    hexGroupTitle: string;
    divisionStepsTitle: string;
    divisionCol: string;
    quotientCol: string;
    remCol: string;
    digitCol: string;
    readBottomUp: string;
    readBottomUpBold: string;
    msbNotePrefix: string;
    fractionStepsTitle: (base: number) => string;
    productCol: string;
    expansionTitle: (base: number) => string;
    weightTermCol: string;
    valueCol: string;
    sumDecimalLabel: string;
    firstNumber: string;
    secondNumber: string;
    operation: string;
    bitWidth: string;
    step1Title: (b: string) => string;
    zeroPaddedB: string;
    onesCompLabel: string;
    twosCompLabel: string;
    step2SubTitle: string;
    step2AddTitle: string;
    overflowLabel: string;
    okLabel: string;
    resultInterpretation: string;
    binaryResultName: string;
    carryOutPos: string;
    finalBitsLabel: string;
    carryOutNeg: string;
    onesCompOfSum: string;
    twosCompPlus1: string;
    resultBitLabel: (w: number) => string;
    withCarryOut: string;
    modeDirectText: string;
    modeFreqTable: string;
    encodingAria: string;
    sizeKbPlaceholder: string;
    textToCompress: string;
    caseSensitive: string;
    addSymbol: string;
    removeSymbolAria: (sym: string) => string;
    fixedLengthLabel: string;
    entropyLabel: string;
    avgHuffmanLabel: string;
    compressionRatioLabel: string;
    symbolTableTitle: string;
    symbolCol: string;
    countCol: string;
    huffmanCodeCol: string;
    lenCol: string;
    encodedLabel: string;
    bitsName: string;
    treeTitle: string;
    treeSubtitle: string;
    zoomOutAria: string;
    zoomResetAria: string;
    zoomInAria: string;
    treeAria: string;
    baseLabel: (b: number) => string;
  };
  schedule: {
    title: string;
    subtitle: string;
    bannerNextExam: string;
    bannerInProgress: string;
    bannerAllHiddenTitle: string;
    bannerAllHiddenDesc: string;
    bannerCompleteKicker: string;
    bannerCompleteTitle: string;
    fullScheduleCta: string;
    studyQuizCta: string;
    upNext: string;
    completedRatio: (done: number, total: number) => string;
    completedBanner: (done: number, total: number) => string;
    viewCards: string;
    viewTable: string;
    viewModeAria: string;
    filterAll: string;
    filterUpcoming: string;
    filterAria: string;
    showHidden: (n: number) => string;
    restoreAllTitle: string;
    hideExamTitle: string;
    hideExamAria: (subject: string) => string;
    showExamTitle: string;
    showExamAria: (subject: string) => string;
    hiddenExamsLabel: string;
    hiddenExamsAria: string;
    statusDone: string;
    statusInProgress: string;
    statusNextUp: string;
    statusSoon: string;
    tableSubject: string;
    tableCode: string;
    tableDate: string;
    tableTime: string;
    tableCountdown: string;
    tableActions: string;
    emptyAllDone: string;
    emptyNoMatch: string;
    emptyHiddenHint: string;
    emptyFilterHint: string;
    showAllExamsBtn: string;
    footnote: string;
    printTitle: string;
    printSubtitle: string;
    ringDone: string;
    ringLive: string;
    ringInProgress: string;
    ringToday: string;
    ringTomorrow: string;
    ringDaysLeft: string;
    unitDays: string;
    unitHrs: string;
    unitMin: string;
    unitSec: string;
    liveAria: (h: number, m: number, s: number) => string;
    upcomingAria: (d: number, h: number, m: number, s: number) => string;
  };
  creator: {
    modalAria: string;
    madeBy: string;
    tagline: string;
    highlight1: string;
    highlight2: string;
    highlight3: string;
    closeBtn: string;
  };
  contact: {
    triggerLabel: string;
    triggerAria: string;
    modalAria: string;
    title: string;
    message: string;
    phoneLabel: string;
    ctaLabel: string;
    prefillMessage: string;
  };
  settings: {
    title: string;
    closeAria: string;
    uiLanguageTitle: string;
    uiLanguageDesc: string;
    lessonLangTitle: string;
    lessonLangDesc: string;
    lessonBilingual: string;
    lessonEnglishOnly: string;
    soundTitle: string;
    soundDesc: string;
    themeTitle: string;
    themeDesc: string;
    themeDark: string;
    themeLight: string;
    soundEnabled: string;
    soundMuted: string;
    backupTitle: string;
    backupDesc: string;
    exportBtn: string;
    importBtn: string;
    exportedToast: string;
    importedToast: string;
    importErrorToast: string;
    pwaTitle: string;
    pwaDesc: string;
    pwaInstallBtn: string;
    pwaInstalled: string;
    pwaHint: string;
    resetTitle: string;
    resetDesc: string;
    resetBtn: string;
    resetConfirmTitle: string;
    resetConfirmDesc: string;
    resetConfirmBtn: string;
    resetDoneToast: string;
  };
  palette: {
    ariaLabel: string;
    placeholder: string;
    emptyState: string;
    groupActions: string;
    groupSubjects: string;
    groupLectures: string;
    groupSkills: string;
    groupFormulas: string;
    groupErrata: string;
    actionHome: string;
    actionSchedule: string;
    actionLab: string;
    actionExam: string;
    actionMistakes: string;
    actionAssessment: string;
    actionToggleLang: string;
    actionSettings: string;
    actionCreator: string;
    hintNavigate: string;
    hintSelect: string;
    hintClose: string;
    resultsCount: (n: number) => string;
  };
  remediation: {
    title: string;
    subtitle: string;
    triggeredHint: string;
    openLessonBtn: string;
    practiceBtn: string;
    dismissBtn: string;
    skillLabel: string;
    missesBadge: (n: number) => string;
  };
  sidebar: {
    ariaLabel: string;
    backToSubject: string;
    courseProgress: string;
    lessonsCompleted: (done: number, total: number) => string;
    subjectQuizBtn: string;
    completedAria: string;
  };
  reportIssue: {
    label: string;
    ariaLabel: string;
    tooltip: string;
  };
  reportQuestion: {
    triggerLabel: string;
    triggerAria: string;
    triggerTooltip: string;
    modalTitle: string;
    modalAria: string;
    questionIdLabel: string;
    issueTypeLabel: string;
    typeWrongAnswer: string;
    typeTextRtl: string;
    typeExplanation: string;
    typeOther: string;
    noteLabel: string;
    notePlaceholder: string;
    sendCta: string;
    openingToast: string;
  };
  rescue: {
    title: string;
    subtitle: string;
    badgeLabel: string;
    badgeWithHours: (hoursLabel: string) => string;
    bannerTitle: string;
    bannerDesc: (hoursLabel: string) => string;
    bannerCta: string;
    manualButton: string;
    backToSubject: string;
    stepsAria: string;
    step1Short: string;
    step2Short: string;
    step3Short: string;
    step1Title: string;
    step1Desc: string;
    formulasTitle: string;
    errataTitle: string;
    fallbackTitle: string;
    fallbackDesc: string;
    coreSkillsTitle: string;
    keyLessonsTitle: string;
    doneReviewing: string;
    step2Title: string;
    step2Desc: string;
    zeroMistakesTitle: string;
    zeroMistakesDesc: string;
    openMistakesCount: (count: number) => string;
    practiceInline: string;
    openMistakeVault: string;
    markStep2Done: string;
    continueToStep3: string;
    step3Title: string;
    step3Desc: (count: number) => string;
    noQuestionsTitle: string;
    noQuestionsDesc: string;
    breakdownMistakes: (count: number) => string;
    breakdownWeak: (count: number) => string;
    breakdownFill: (count: number) => string;
    startMiniQuiz: string;
    rebuildMiniQuiz: string;
    markStep3Done: string;
    exitQuiz: string;
    allDoneTitle: string;
    allDoneDesc: string;
    resetPlan: string;
    reviewStep: string;
    stepCompleted: string;
    stepCompletedCount: (done: number) => string;
    mistakesInlineLabel: string;
    quizSessionLabel: string;
    revealAnswer: string;
    hideAnswer: string;
    yourWrongAnswer: string;
    correctAnswer: string;
    openLesson: string;
    practiceSkill: string;
    manualModeNote: string;
  };
  duel: {
    challengeCta: string;
    modalTitle: string;
    modalAria: string;
    nameLabel: string;
    namePlaceholder: string;
    trimmedNote: (original: number, included: number) => string;
    linkLabel: string;
    copyLink: string;
    copiedLink: string;
    copyFailed: string;
    shareWhatsapp: string;
    shareNative: string;
    whatsappMessage: (name: string, score: number, total: number, time: string, url: string) => string;
    introBadge: string;
    introHeadline: (name: string, score: number, total: number, time: string) => string;
    introSub: string;
    questionsCount: (count: number) => string;
    startDuel: string;
    backToPath: string;
    invalidTitle: string;
    invalidDesc: string;
    missingTitle: string;
    missingDesc: (missing: number, total: number) => string;
    playingLabel: (name: string) => string;
    winTitle: string;
    lossTitle: string;
    drawTitle: string;
    winSub: (name: string) => string;
    lossSub: (name: string) => string;
    drawSub: (name: string) => string;
    youLabel: string;
    challengerLabel: string;
    scoreLabel: string;
    accuracyLabel: string;
    timeLabel: string;
    breakdownTitle: string;
    clientNote: string;
    sendRematch: string;
    playAgain: string;
    reviewMissed: string;
    hideMissed: string;
    correctAnswer: string;
    defaultPlayerName: string;
    breadcrumbLabel: string;
  };
  emptyState: {
    defaultTitle: string;
    defaultDesc: string;
  };
  footer: {
    tagline: string;
    creatorLink: string;
    scheduleLink: string;
    labLink: string;
    examLink: string;
    mistakesLink: string;
    copyright: string;
  };
  print: {
    brandHeader: string;
  };
  branches: {
    sectionLabel: string;
    branchesCount: (n: number) => string;
    availableOf: (active: number, total: number) => string;
    backToGroup: (title: string) => string;
    openBranches: string;
    chooseBranchHint: string;
    emptyBranchNote: string;
    branchReady: string;
    mathPreview: string;
    physicsPreview: string;
  };
}

export const translations: Record<UILang, Translations> = {
  ar: {
    meta: {
      title: 'FINALIDO — فاينل الترم الأول',
    },
    common: {
      backToHome: 'رجوع للرئيسية',
      back: 'رجوع',
      printPdf: 'اطبع / PDF',
      copy: 'نسخ',
      copied: 'اتنسخ',
      copyUnavailable: 'النسخ مش متاح في المتصفح ده',
      cancel: 'إلغاء',
      close: 'إغلاق',
      open: 'فتح',
      continue: 'كمّل',
      start: 'ابدأ',
      quiz: 'كويز',
      comingSoon: 'قريباً',
      soon: 'قريباً',
      all: 'الكل',
      reset: 'إعادة ضبط',
      remove: 'حذف',
      add: 'إضافة',
      hide: 'إخفاء',
      show: 'إظهار',
      retry: 'حاول تاني',
      clear: 'مسح',
      done: 'تم',
      optional: 'اختياري',
      searchPlaceholder: 'ابحث عن محاضرة، مادة، أو مهارة...',
      subjectsCount: (n) => (n === 1 ? 'مادة واحدة' : n === 2 ? 'مادتان' : n <= 10 ? `${n} مواد` : `${n} مادة`),
      lessonsCount: (n) => (n === 1 ? 'محاضرة واحدة' : n === 2 ? 'محاضرتان' : n <= 10 ? `${n} محاضرات` : `${n} محاضرة`),
      questionsCount: (n) => (n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : n <= 10 ? `${n} أسئلة` : `${n} سؤال`),
      skillsCount: (n) => (n === 1 ? 'مهارة واحدة' : n === 2 ? 'مهارتان' : n <= 10 ? `${n} مهارات` : `${n} مهارة`),
      minutesShort: (n) => `${n} د`,
      completedOf: (done, total) => `${done} / ${total} مكتمل`,
    },
    nav: {
      home: 'الرئيسية',
      subjects: 'المواد',
      schedule: 'الجدول',
      lab: 'المختبر',
      exam: 'الامتحان',
      path: 'المسار',
      mistakes: 'الغلطات',
      search: 'بحث',
      settings: 'الإعدادات',
      menu: 'المزيد',
      openMenuAria: 'فتح القائمة',
      languageToggleAria: 'تبديل لغة الواجهة بين العربية والإنجليزية',
      themeToggleToLight: 'تبديل للوضع الفاتح',
      themeToggleToDark: 'تبديل للوضع الداكن',
      study: 'المذاكرة',
      assess: 'التقييم',
      modeSwitchAria: 'التبديل بين وضع المذاكرة والتقييم',
      breadcrumbHome: 'الرئيسية',
      primaryNavAria: 'التنقل الرئيسي',
      mobileNavAria: 'التنقل السريع للموبايل',
    },
    hero: {
      badge: 'فاينل الترم الأول',
      headline: 'لمّ فاينل الترم الأول — مكان واحد، صفر تشتيت.',
      subtitle: 'شرح المحاضرات، حلول الشيتات، وتدريبات سريعة في مكان واحد عشان تدخل الفاينل وإنت مطمّن.',
      primaryCta: 'ابدأ المذاكرة',
      creatorButton: 'مين عمل العظمة دي؟',
      continueKicker: 'كمّل من مكان ما وقفت',
      continueLabel: 'كمّل المحاضرة',
    },
    stats: {
      ariaLabel: 'ملخص تقدمك في المذاكرة',
      completion: 'نسبة الإنجاز',
      skillsMastered: 'المهارات اللي أتقنتها',
      quizAccuracy: 'دقة الكويزات',
      forReview: 'للمراجعة',
      allGood: 'كله تمام ✓',
      skillWord: 'مهارة',
      reviewBannerAria: 'مهارات محتاجة مراجعة',
      reviewBannerTitle: 'نقط محتاجة مراجعة سريعة',
      reviewBannerHint: 'راجع المهارات دي عشان تثبّت الدرجة في الامتحان:',
      practiceWeakCta: 'اتدرب عليها',
    },
    quickTools: {
      sectionTitle: 'أدوات الامتحان السريعة',
      examTitle: 'وضع الامتحان',
      examDesc: 'محاكاة امتحان بوقت ومراجعة شاملة قبل الفاينل.',
      mistakesTitle: 'بنك الغلطات',
      mistakesDesc: 'كل سؤال غلطت فيه متجمع هنا عشان تثبّته.',
      mistakesZero: 'مفيش غلطات حالياً ✓',
      mistakesDue: (n) => (n === 1 ? 'سؤال واحد للمراجعة' : n === 2 ? 'سؤالان للمراجعة' : n <= 10 ? `${n} أسئلة للمراجعة` : `${n} سؤال للمراجعة`),
      labTitle: 'مختبر الحاسوب',
      labDesc: 'تحويل الأنظمة، 2\'s Complement، وHuffman بالخطوات.',
      scheduleTitle: 'جدول الامتحانات',
      scheduleDesc: 'مواعيد الفاينل الرسمية بالعد التنازلي الدائري.',
    },
    home: {
      subjectsTitle: 'مواد الترم الأول',
      subjectsSubtitle: 'اختار المادة وابدأ الشرح أو افتح الكويز على طول.',
      viewAll: 'عرض الكل',
      active: 'متاح الآن',
      lecturesLabel: 'محاضرة',
      examChipPrefix: 'الامتحان',
      nextLecturePrefix: 'التالي:',
      openSubject: 'افتح المادة',
      quizButton: 'كويز',
    },
    subject: {
      backToSubjects: 'رجوع لكل المواد',
      courseProgress: 'تقدمك في المادة',
      startFirst: 'ابدأ أول محاضرة',
      continueLesson: 'كمّل المذاكرة',
      takeSubjectQuiz: 'كويز المادة',
      openExamMode: 'محاكاة امتحان',
      openLab: 'افتح المختبر',
      lecturesSection: 'المحاضرات والوحدات',
      skillsSection: 'مهارات المادة',
      comingSoonTitle: 'المادة دي لسه بتتجهّز',
      comingSoonDesc: 'بنجمعلك شرح المحاضرات وحلول الشيتات عشان تنزل منظمة وسهلة للمراجعة.',
      completed: 'مكتملة ✓',
      notStarted: 'لم تبدأ بعد',
      hasErrata: 'تنبيه خطأ سلايد',
      minutesUnit: 'د',
      mastered: 'متقن',
      needsReview: 'مراجعة',
      inProgress: 'جاري',
      examCountdownLabel: 'موعد الامتحان',
      tabsAria: 'أقسام المادة ومراجعها',
      tabLectures: 'المحاضرات',
      tabFormulas: 'القوانين',
      tabErrata: 'أخطاء السلايدات',
      tabSkills: 'المهارات',
      mistakesShortcut: 'بنك الغلطات',
      formulasSheetTitle: 'ملخص قوانين المادة',
      errataSheetTitle: 'أخطاء السلايدات وتصحيحاتها',
      skillsSheetTitle: 'تدريب مباشر حسب المهارة',
      errataWrittenLabel: '− المكتوب في السلايد',
      errataCorrectionLabel: '+ التصحيح',
      openLesson: 'افتح الشرح',
      practiceSkill: 'اتدرب',
      statusMastered: 'متقن ✓',
      statusWeak: 'يحتاج مراجعة',
      statusLearning: 'بتتعلّمه',
      statusNew: 'جديد',
    },
    lecture: {
      bilingualPill: 'شرح ثنائي اللغة: EN + AR',
      tabBreakdown: 'الشرح',
      tabExamples: 'أمثلة محلولة',
      tabErrata: 'تنبيهات السلايد',
      tabQuiz: 'كويز سريع',
      markComplete: 'علّم كمكتملة',
      completedBadge: 'خلصت المحاضرة ✓',
      markedCompleteToast: 'تمام! المحاضرة اتسجلت مكتملة 🎉',
      unmarkedCompleteToast: 'تم إلغاء علامة الإتمام للمحاضرة',
      prevLesson: 'المحاضرة السابقة',
      nextLesson: 'المحاضرة التالية',
      nextSubjectQuiz: 'كويز المادة',
      tocTitle: 'محتويات المحاضرة',
      courseProgressTitle: 'تقدم المادة',
      lessonOf: (idx, total) => `محاضرة ${idx} من ${total}`,
      practiceCtaTitle: 'جاهز تختبر فهمك؟',
      practiceCtaBtn: (n) =>
        n === 1 ? 'ابدأ كويز (سؤال واحد)' : n === 2 ? 'ابدأ كويز (سؤالين)' : n <= 10 ? `ابدأ كويز (${n} أسئلة)` : `ابدأ كويز (${n} سؤال)`,
      noExamplesTitle: 'مفيش أمثلة منفصلة هنا',
      noExamplesDesc: 'كل الأمثلة والخطوات موجودة داخل تبويب الشرح.',
      noErrataTitle: 'مفيش تنبيهات أخطاء في المحاضرة دي',
      noErrataDesc: 'محتوى السلايدات هنا تمام وما فيهوش أخطاء مرصودة.',
      noQuizTitle: 'مفيش كويز مخصص للمحاضرة دي لسه',
      noQuizDesc: 'تقدر تتدرب من خلال كويز المادة أو وضع الامتحان.',
      copiedCode: (title) => `اتنسخ ${title}`,
      copyFailed: 'النسخ التلقائي مش متاح — حدّد النص وانسخه',
      copyCodeAria: (title) => `نسخ ${title}`,
      showSidebar: 'إظهار قائمة المحاضرات',
      hideSidebar: 'إخفاء القائمة',
    },
    quiz: {
      smartAssessment: 'التقييم الذكي',
      weakSkillsQuiz: 'تدريب نقاط الضعف',
      subjectQuiz: 'كويز المادة',
      lessonQuiz: 'كويز المحاضرة',
      questionOf: (current, total) => `سؤال ${current} من ${total}`,
      correct: 'صح',
      wrong: 'غلط',
      streakLabel: (n) => `سلسلة ${n} صح 🔥`,
      soundOn: 'الصوت شغّال',
      soundOff: 'الصوت مكتوم',
      soundToggleAria: 'تشغيل أو كتم أصوات التقييم',
      submitAnswer: 'تأكيد الإجابة',
      checkAnswer: 'تحقق من الإجابة',
      nextQuestion: 'السؤال التالي',
      finishQuiz: 'عرض النتيجة',
      skipQuestion: 'تخطّي',
      yourAnswer: 'إجابتك',
      correctAnswer: 'الإجابة الصحيحة',
      explanation: 'التفسير',
      typeAnswerPlaceholder: 'اكتب إجابتك هنا...',
      trueLabel: 'صح (True)',
      falseLabel: 'غلط (False)',
      fillBlankHint: 'اكتب الإجابة المختصرة واضغط تأكيد.',
      resultsTitle: 'نتيجة الكويز',
      greatJob: 'شغل عالي جداً! 🔥',
      goodEffort: 'كويس أوي، كمّل كده!',
      keepPracticing: 'راجع الغلطات وجرّب تاني عشان تثبّتها.',
      scoreLabel: 'النتيجة',
      accuracyLabel: 'الدقة',
      correctCountLabel: 'صحيح',
      wrongCountLabel: 'غلط',
      bestStreakLabel: 'أطول سلسلة',
      retryQuiz: 'إعادة الكويز',
      backToLesson: 'رجوع للمحاضرة',
      reviewMistakes: 'راجع الغلطات',
      noQuestionsTitle: 'مفيش أسئلة متاحة هنا',
      noQuestionsDesc: 'جرّب اختيار مادة تانية أو ارجع لقائمة المحاضرات.',
      skillMasteredBadge: 'مهارة متقنة ✓',
      skillWeakBadge: 'محتاجة مراجعة',
      difficultyEasy: 'سهل',
      difficultyMedium: 'متوسط',
      difficultyHard: 'صعب',
      difficultyAll: 'الكل',
      levelFilterLabel: 'المستوى',
      orderLabel: 'ترتيب الأسئلة',
      orderRandom: 'عشوائي',
      orderLeveled: 'متدرّج (سهل ← صعب)',
      remediationTriggered: 'أخطأت مرتين في المهارة دي — جهّزنالك مراجعة سريعة!',
      answerRequiredHint: 'اختار أو اكتب إجابة الأول قبل التحقق.',
      resumeBannerTitle: 'تم استكمال الجلسة',
      resumeBannerText: (current, total, answered) =>
        `كمّلت من سؤال ${current} من ${total} (${answered} محلول)`,
      startOver: 'ابدأ من الأول',
      continueQuiz: 'كمّل الكويز',
      progressBadge: (answered, total) => `${answered} / ${total}`,
    },
    assessment: {
      title: 'التقييم الذكي',
      subtitle: 'اتدرب على أسئلة الفاينل بنظام متابعة المهارات والمراجعة التلقائية عند تكرار الغلط.',
      filterSubject: 'المادة',
      allSubjects: 'كل المواد',
      filterMode: 'نوع التدريب',
      modeAll: 'أسئلة متنوعة',
      modeWeak: 'نقاط الضعف فقط',
      questionCount: 'عدد الأسئلة',
      startQuiz: 'ابدأ التدريب',
      weakQueueTitle: 'المهارات اللي محتاجة تركيز',
      weakQueueEmpty: 'مفيش مهارات ضعيفة حالياً — استمر كده! ✓',
      skillOverviewTitle: 'خريطة المهارات',
      activeQuizHeader: 'جلسة التدريب',
      exitQuiz: 'إنهاء الجلسة',
      noWeakSkillsToast: 'مفيش مهارات ضعيفة حالياً عشان تبدأ مراجعة!',
    },
    section: {
      label: 'السكشن',
      all: 'الكل',
      names: {
        'Sheet #6 Old': 'شيت 6 القديم',
        'Sheet #4': 'شيت 4',
        'Sheet #6 / #8': 'شيت 6 و 8',
        'Sheet #1': 'شيت 1',
        'Sheet #2': 'شيت 2',
        'Sheet #5': 'شيت 5',
        'Sheet #7': 'شيت 7',
        'Chapter 1': 'الفصل الأول: التخطيط',
        'Chapter 2': 'الفصل الثاني: تكوين المجموعات والعمل في فريق',
        'Chapter 3': 'الفصل الثالث: الاتصال والعرض الفعال',
        'Chapter 4': 'الفصل الرابع: التفكير الإبداعي',
        'Chapter 5': 'الفصل الخامس: حل المشكلات وصنع القرار',
        'Chapter 6': 'الفصل السادس: السيرة الذاتية والمقابلة',
        'Lecture 1 — Working Life': 'محاضرة 1: حياة العمل',
        'Lecture 2 — Collocations': 'محاضرة 2: المتلازمات اللفظية (Collocations)',
        'Lecture 3 — Ambiguity & AI': 'محاضرة 3: الغموض اللغوي والذكاء الاصطناعي',
        'Lecture 4 — Writing a CV': 'محاضرة 4: كتابة السيرة الذاتية (CV)',
        'Lecture 5 — Presentations': 'محاضرة 5: العروض التقديمية (Presentations)',
        'Lectures 6 & 7 — Job Interviewing': 'محاضرتا 6 و 7: مقابلات العمل',
        'Lecture 8 — AI Recruiter': 'محاضرة 8: مسؤول التوظيف الآلي (AI Recruiter)',
        'Final Revision — Mixed Traps': 'المراجعة النهائية — فخاخ متنوعة',
      },
      noneInSelection: 'مفيش أسئلة في السكشن ده بالاختيارات الحالية — جرّب سكشن تاني أو "الكل".',
    },
    exam: {
      title: 'وضع الامتحان',
      subtitle: 'جرّب جو الفاينل الحقيقي بتايمر شغّال وتصحيح تفصيلي بعد ما تسلّم.',
      setupTitle: 'جهّز امتحانك',
      selectSubject: 'اختار المادة',
      allSubjects: 'كل المواد المتاحة',
      selectCount: 'عدد الأسئلة',
      selectDuration: 'مدة الامتحان',
      shuffleLabel: 'ترتيب عشوائي للأسئلة والاختيارات',
      startExam: 'ابدأ الامتحان',
      timeRemaining: 'الوقت المتبقي',
      answeredProgress: (answered, total) => `حليت ${answered} من ${total}`,
      flagQuestion: 'علّم للمراجعة',
      unflagQuestion: 'إلغاء العلامة',
      flaggedCount: (n) => `${n} معلّم`,
      questionGridTitle: 'خريطة الأسئلة',
      submitExam: 'تسليم الامتحان',
      confirmSubmitTitle: 'تأكيد تسليم الامتحان؟',
      confirmSubmitDesc: (unanswered) =>
        unanswered > 0
          ? `لسه فيه ${unanswered} سؤال من غير إجابة. متأكد إنك عايز تسلّم دلوقتي؟`
          : 'حليت كل الأسئلة! متأكد إنك عايز تسلّم وتشوف نتيجتك؟',
      confirmSubmitYes: 'أيوه، سلّم الامتحان',
      continueExam: 'كمّل الحل',
      prev: 'السابق',
      next: 'التالي',
      timeUpToast: 'الوقت خلص! تم تسليم الامتحان تلقائياً.',
      resultsTitle: 'تقرير الامتحان',
      passedLabel: 'ممتاز! جاهز للفاينل 🎉',
      needsWorkLabel: 'راجع الغلطات وحاول تاني',
      scoreSummary: 'الدرجة النهائية',
      timeUsed: 'الوقت المستغرق',
      unansweredLabel: 'غير محلول',
      flaggedLabel: 'معلّم للمراجعة',
      subjectBreakdown: 'الأداء حسب المادة',
      reviewAnswers: 'مراجعة الإجابات',
      filterAllReview: 'الكل',
      filterWrongOnly: 'الغلط فقط',
      filterFlaggedOnly: 'المعلّم فقط',
      openMistakeVault: 'افتح بنك الغلطات',
      retakeExam: 'إعادة نفس الامتحان',
      newExamSetup: 'امتحان جديد',
      noAnswer: 'بدون إجابة',
      leaveConfirmTitle: 'تخرج من الامتحان؟',
      leaveConfirmDesc: 'لو خرجت دلوقتي المحاولة الحالية مش هتتحسب.',
      leaveConfirmYes: 'أيوه، اخرج',
    },
    mistakes: {
      title: 'بنك الغلطات',
      subtitle: 'أي سؤال تغلط فيه بيتسجل هنا تلقائياً — جاوبه صح مرتين ورا بعض عشان يتمسح.',
      activeCount: (n) => (n === 1 ? 'غلط واحد نشط' : n === 2 ? 'غلطان نشطان' : n <= 10 ? `${n} غلطات نشطة` : `${n} غلط نشط`),
      clearedCount: (n) => `${n} اتثبّت`,
      totalRecorded: 'المسجّل حالياً',
      dueForReview: 'جاهز للمراجعة',
      filterSubject: 'فلتر بالمادة',
      allSubjects: 'كل المواد',
      practiceAllDue: 'اتدرب على الغلطات',
      emptyTitle: 'بنك الغلطات فاضي تماماً! 🎉',
      emptyDesc: 'مفيش أسئلة غلط مسجلة دلوقتي. حل كويز أو امتحان وأي سؤال يفوتك هيظهرلك هنا.',
      goToExam: 'جرّب وضع الامتحان',
      goToAssessment: 'افتح التقييم الذكي',
      wrongTimes: (n) => (n === 1 ? 'غلطت فيه مرة' : n === 2 ? 'غلطت فيه مرتين' : `غلطت فيه ${n} مرات`),
      recoveryProgress: (curr, target) => `تقدم التثبيت: ${curr}/${target}`,
      lastWrongLabel: 'آخر إجابة غلط:',
      practiceOne: 'حل السؤال',
      removeItem: 'حذف من البنك',
      removedToast: 'اتشال السؤال من بنك الغلطات',
      clearAllBtn: 'مسح الكل',
      clearAllConfirm: 'متأكد إنك عايز تمسح كل الأسئلة المسجلة في بنك الغلطات؟',
      clearedToast: 'اتمسح بنك الغلطات بالكامل',
      hintText: 'كل إجابة صح على سؤال في البنك بتقرّبه خطوة من الإتقان (مرتين ورا بعض = تثبيت).',
      masteredToast: 'عاش! ثبّت السؤال واتشال من بنك الغلطات ✓',
      backToList: 'رجوع لقائمة الغلطات',
      subjectEmptyTitle: 'مفيش غلطات مسجلة في المادة دي حالياً ✓',
      subjectEmptyDesc: 'ممتاز! تقدر تعرض غلطات باقي المواد أو تحل كويز جديد.',
      showAllSubjects: 'عرض كل المواد',
    },
    lab: {
      titlePrefix: 'مختبر',
      subtitleBeforeTech: 'حاسبات تفاعلية مخصوصة لمادة',
      subtitleMiddle: '— تحويل الأنظمة بالخطوات، حسابات',
      subtitleAfterCarry: 'بصف الـ carry، ورسم شجرة',
      subtitleBetween: 'وتحليل الـ',
      subtitleEnd: '.',
      tabListAria: 'أدوات مختبر Computing Tech',
      tabConverter: 'تحويل الأنظمة',
      tabConverterShort: 'التحويل',
      tabBinaryPrefix: 'جمع وطرح',
      tabHuffmanAnd: 'و',
      copiedItem: (label) => `اتنسخ ${label}`,
      copyFailed: 'النسخ مش متاح في المتصفح ده',
      numberToConvert: 'الرقم المطلوب تحويله (أعداد صحيحة، كسور، سالب، أو أرقام كبيرة)',
      baseSystem: 'النظام الأساسي',
      presetsLabel: 'الأمثلة الجاهزة:',
      copyAria: (label) => `نسخ ${label}`,
      octalGroupTitle: 'Binary → Octal (3-bit groups)',
      hexGroupTitle: 'Binary → Hex (4-bit groups)',
      divisionStepsTitle: 'الخطوات: القسمة المتكررة (باقي القسمة)',
      divisionCol: 'القسمة',
      quotientCol: 'الناتج',
      remCol: 'الباقي',
      digitCol: 'الرقم',
      readBottomUp: 'اقرأ باقي القسمة من',
      readBottomUpBold: 'تحت لفوق',
      msbNotePrefix: '(آخر رقم هو',
      fractionStepsTitle: (base) => `خطوات ضرب الكسر (× ${base})`,
      productCol: 'ناتج الضرب',
      expansionTitle: (base) => `الفك الموضعي (Base ${base} → Decimal)`,
      weightTermCol: 'الحد والوزن',
      valueCol: 'القيمة',
      sumDecimalLabel: 'المجموع (Decimal):',
      firstNumber: 'الرقم الأول',
      secondNumber: 'الرقم التاني',
      operation: 'العملية',
      bitWidth: 'عدد الـ Bits',
      step1Title: (b) => `الخطوة 1 — هات 2's Complement لـ B (${b})`,
      zeroPaddedB: 'B بعد زيادة الأصفار:',
      onesCompLabel: '1\'s complement (اعكس البتات):',
      twosCompLabel: '2\'s complement (+1):',
      step2SubTitle: 'الخطوة 2 — اجمع A + (2\'s comp of B)',
      step2AddTitle: 'الجمع العمودي المنظّم',
      overflowLabel: 'فيض / OVERFLOW',
      okLabel: 'تمام',
      resultInterpretation: 'تفسير النتيجة',
      binaryResultName: 'النتيجة بالثنائي',
      carryOutPos: 'Carry-out = 1 ← اتجاهل الـ carry (نتيجة موجبة)',
      finalBitsLabel: 'البتات النهائية:',
      carryOutNeg: 'Carry-out = 0 ← نتيجة سالبة (تأكد من المقدار)',
      onesCompOfSum: '1\'s comp للمجموع:',
      twosCompPlus1: '2\'s comp (+1):',
      resultBitLabel: (w) => `نتيجة ${w}-bit:`,
      withCarryOut: 'مع الـ carry-out:',
      modeDirectText: 'نص مباشر',
      modeFreqTable: 'جدول تكرارات',
      encodingAria: 'نظام الترميز الأصلي',
      sizeKbPlaceholder: 'Size KB (اختياري)',
      textToCompress: 'النص المطلوب ضغطه وتحليله',
      caseSensitive: 'حسّاس لحالة الحروف',
      addSymbol: 'إضافة رمز',
      removeSymbolAria: (sym) => `حذف ${sym}`,
      fixedLengthLabel: 'Fixed-length (log₂ N)',
      entropyLabel: 'Entropy H / Redundancy',
      avgHuffmanLabel: 'متوسط طول Huffman',
      compressionRatioLabel: 'نسبة الضغط',
      symbolTableTitle: 'احتمالات الرموز وأكواد Huffman',
      symbolCol: 'الرمز',
      countCol: 'التكرار',
      huffmanCodeCol: 'كود Huffman',
      lenCol: 'الطول',
      encodedLabel: 'الترميز:',
      bitsName: 'البتات',
      treeTitle: 'شجرة Huffman التفاعلية',
      treeSubtitle: 'ترتيب الدمج الثابت: أقل وزن أولاً، وعند التساوي حسب ترتيب الإنشاء وASCII.',
      zoomOutAria: 'تصغير الشجرة',
      zoomResetAria: 'إعادة ضبط التكبير',
      zoomInAria: 'تكبير الشجرة',
      treeAria: 'شجرة ترميز Huffman الثنائية',
      baseLabel: (b) => {
        if (b === 2) return 'Binary (Base 2)';
        if (b === 8) return 'Octal (Base 8)';
        if (b === 10) return 'Decimal (Base 10)';
        return 'Hexadecimal (Base 16)';
      },
    },
    schedule: {
      title: 'جدول امتحانات الفاينل',
      subtitle: 'الفرقة الأولى — الترم الأول (SIM)',
      bannerNextExam: 'الامتحان الجاي',
      bannerInProgress: 'شغّال دلوقتي!',
      bannerAllHiddenTitle: 'كل الامتحانات مخفية حالياً.',
      bannerAllHiddenDesc: 'افتح الجدول عشان ترجّع مواد الترم الأول اللي مسجلها.',
      bannerCompleteKicker: 'موسم الامتحانات خلص',
      bannerCompleteTitle: 'كل الامتحانات خلصت — بالتوفيق في النتيجة! 🎉',
      fullScheduleCta: 'جدول الامتحانات كامل',
      studyQuizCta: 'ذاكر / كويز',
      upNext: 'الجاي بعده',
      completedRatio: (done, total) => `خلصت: ${done} / ${total}`,
      completedBanner: (done, total) => `خلصت: ${done} / ${total} امتحان`,
      viewCards: 'كروت العد التنازلي',
      viewTable: 'الجدول الكامل',
      viewModeAria: 'طريقة عرض الجدول',
      filterAll: 'كل الامتحانات',
      filterUpcoming: 'القادم فقط',
      filterAria: 'فلترة الامتحانات',
      showHidden: (n) => `إظهار المخفي (${n})`,
      restoreAllTitle: 'رجّع كل الامتحانات المخفية',
      hideExamTitle: 'إخفاء الامتحان',
      hideExamAria: (subject) => `إخفاء ${subject}`,
      showExamTitle: 'إظهار الامتحان',
      showExamAria: (subject) => `إظهار ${subject}`,
      hiddenExamsLabel: 'امتحانات مخفية:',
      hiddenExamsAria: 'الامتحانات المخفية',
      statusDone: 'خلص ✓',
      statusInProgress: 'شغّال دلوقتي!',
      statusNextUp: 'الجاي',
      statusSoon: 'قريب',
      tableSubject: 'المادة',
      tableCode: 'الكود',
      tableDate: 'اليوم والتاريخ',
      tableTime: 'الموعد',
      tableCountdown: 'الباقي',
      tableActions: 'إجراءات',
      emptyAllDone: 'كل الامتحانات خلصت — بالتوفيق في النتيجة! 🎉',
      emptyNoMatch: 'مفيش امتحانات مطابقة للفلتر ده دلوقتي.',
      emptyHiddenHint: 'فيه امتحانات مخفية من جدولك. تقدر ترجّعها في أي وقت.',
      emptyFilterHint: 'ارجع لاختيار "كل الامتحانات" عشان تشوف جدول الترم الأول بالكامل.',
      showAllExamsBtn: 'عرض كل الامتحانات',
      footnote: 'ملحوظة: الجدول ده مطابق للمواعيد المعلنة لشعبة SIM. دايماً راجع إعلانات الكلية الرسمية لأي تحديثات.',
      printTitle: 'FINALIDO — جدول امتحانات الفاينل للفرقة الأولى (SIM)',
      printSubtitle: 'الفرقة الأولى — الترم الأول (SIM) · كلية العلوم، جامعة الإسكندرية · التوقيت بتوقيت القاهرة (UTC+2)',
      ringDone: 'خلص',
      ringLive: 'الآن',
      ringInProgress: 'شغّال',
      ringToday: 'النهاردة!',
      ringTomorrow: 'بكرا!',
      ringDaysLeft: 'يوم',
      unitDays: 'يوم',
      unitHrs: 'ساعة',
      unitMin: 'دقيقة',
      unitSec: 'ثانية',
      liveAria: (h, m, s) => `ينتهي بعد ${h} ساعة و${m} دقيقة و${s} ثانية`,
      upcomingAria: (d, h, m, s) => `باقي ${d} يوم و${h} ساعة و${m} دقيقة و${s} ثانية`,
    },
    creator: {
      modalAria: 'عن صانع المنصة',
      madeBy: 'اللي عمل المنصة',
      tagline: 'منصة مذاكرة سريعة ومركّزة عشان نلمّ فاينل الترم الأول سوا في مكان واحد ومن غير دوشة.',
      highlight1: 'شرح واضح EN + AR',
      highlight2: 'امتحانات ومختبر تفاعلي',
      highlight3: 'شغالة بدون حساب وبدون نت',
      closeBtn: 'تمام، تسلم!',
    },
    contact: {
      triggerLabel: 'كلم ليدو',
      triggerAria: 'افتح بطاقة التواصل مع ليدو على واتساب',
      modalAria: 'التواصل مع ليدو عبر واتساب',
      title: 'كلم ليدو',
      message: 'لو عندك اقتراح أو سؤال، ابعتلنا رسالة على واتساب.',
      phoneLabel: 'رقم واتساب',
      ctaLabel: 'تواصل على واتساب',
      prefillMessage: 'أهلاً ليدو، عندي اقتراح أو سؤال بخصوص الموقع:',
    },
    settings: {
      title: 'الإعدادات',
      closeAria: 'إغلاق الإعدادات',
      uiLanguageTitle: 'اللغة / Language',
      uiLanguageDesc: 'غيّر لغة الواجهة بالكامل بين العربي والإنجليزي مع الحفاظ على الشرح الثنائي.',
      lessonLangTitle: 'لغة شرح المحاضرات',
      lessonLangDesc: 'تفضيل عرض الشرح داخل المحاضرات (EN + AR أو إنجليزي فقط).',
      lessonBilingual: 'EN + AR',
      lessonEnglishOnly: 'EN فقط',
      soundTitle: 'أصوات التفاعل في الكويز',
      soundDesc: 'نغمات خفيفة ومريحة لما تجاوب صح أو غلط.',
      themeTitle: 'المظهر (الوضع)',
      themeDesc: 'اختار بين الوضع الداكن الافتراضي أو الوضع الفاتح المريح للقراءة الطويلة.',
      themeDark: 'داكن',
      themeLight: 'فاتح',
      soundEnabled: 'مفعّل',
      soundMuted: 'مكتوم',
      backupTitle: 'نسخة احتياطية من تقدمك',
      backupDesc: 'صدّر أو استورد تقدمك عشان تحفظ مذاكرتك على جهاز تاني.',
      exportBtn: 'تصدير التقدم',
      importBtn: 'استيراد ملف',
      exportedToast: 'اتحفظت نسخة من تقدمك ✓',
      importedToast: 'تم استيراد تقدمك بنجاح ✓',
      importErrorToast: 'الملف ده مش صالح — تأكد من اختيار ملف النسخة الاحتياطية الصح.',
      pwaTitle: 'تثبيت كتطبيق (PWA)',
      pwaDesc: 'ثبّت FINALIDO على موبايلك أو جهازك للمذاكرة السريعة حتى لو النت فصل.',
      pwaInstallBtn: 'تثبيت التطبيق',
      pwaInstalled: 'التطبيق مثبّت بالفعل ✓',
      pwaHint: 'افتح قائمة المتصفح واختر "Add to Home Screen" للتثبيت.',
      resetTitle: 'تصفير التقدم',
      resetDesc: 'يمسح المحاضرات المكتملة ودرجات المهارات وبنك الغلطات.',
      resetBtn: 'تصفير كل التقدم',
      resetConfirmTitle: 'متأكد إنك عايز تصفّر كل حاجة؟',
      resetConfirmDesc: 'الخطوة دي هتصفّر تقدمك ونتائج الكويزات وبنك الغلطات على الجهاز ده.',
      resetConfirmBtn: 'أيوه، صفّر',
      resetDoneToast: 'تم تصفير التقدم بنجاح',
    },
    palette: {
      ariaLabel: 'لوحة الأوامر السريعة',
      placeholder: 'اكتب أمر، اسم مادة، محاضرة، أو مهارة...',
      emptyState: 'مفيش نتائج مطابقة — جرّب كلمة تانية.',
      groupActions: 'انتقال سريع',
      groupSubjects: 'المواد',
      groupLectures: 'المحاضرات',
      groupSkills: 'المهارات',
      groupFormulas: 'القوانين',
      groupErrata: 'أخطاء السلايدات',
      actionHome: 'الرئيسية',
      actionSchedule: 'جدول الامتحانات',
      actionLab: 'مختبر الحاسوب',
      actionExam: 'وضع الامتحان',
      actionMistakes: 'بنك الغلطات',
      actionAssessment: 'التقييم الذكي',
      actionToggleLang: 'تبديل اللغة إلى EN',
      actionSettings: 'الإعدادات',
      actionCreator: 'مين عمل العظمة دي؟',
      hintNavigate: 'للتنقل',
      hintSelect: 'للاختيار',
      hintClose: 'للإغلاق',
      resultsCount: (n) => (n === 1 ? 'نتيجة واحدة' : n === 2 ? 'نتيجتان' : n <= 10 ? `${n} نتائج` : `${n} نتيجة`),
    },
    remediation: {
      title: 'مراجعة سريعة للمهارة دي',
      subtitle: 'لاحظنا إنك غلطت فيها أكتر من مرة — خلينا نثبّتها في دقيقتين.',
      triggeredHint: 'أسرع طريقة تثبّت بيها النقطة دي هي مراجعة الشرح المرتبط بها وبعدها حل سؤالين.',
      openLessonBtn: 'عرض الشرح المبسّط',
      practiceBtn: 'اتدرب عليها دلوقتي',
      dismissBtn: 'بعدين',
      skillLabel: 'المهارة',
      missesBadge: (n) => `${n} أخطاء`,
    },
    sidebar: {
      ariaLabel: 'محاضرات المادة',
      backToSubject: 'رجوع لصفحة المادة',
      courseProgress: 'تقدم المادة',
      lessonsCompleted: (done, total) => `${done} / ${total} محاضرة`,
      subjectQuizBtn: 'كويز المادة',
      completedAria: 'مكتملة',
    },
    reportIssue: {
      label: 'بلّغ عن خطأ',
      ariaLabel: 'الإبلاغ عن خطأ أو ملاحظة عبر واتساب',
      tooltip: 'لقيت خطأ أو ملاحظة؟ ابعتلنا على واتساب',
    },
    reportQuestion: {
      triggerLabel: 'بلّغ عن غلطة',
      triggerAria: 'بلّغ عن غلطة في السؤال ده على واتساب',
      triggerTooltip: 'لقيت غلطة في السؤال أو الإجابة؟ بلّغنا بسرعة',
      modalTitle: 'الإبلاغ عن غلطة في السؤال',
      modalAria: 'نموذج الإبلاغ عن غلطة في السؤال عبر واتساب',
      questionIdLabel: 'رقم السؤال',
      issueTypeLabel: 'نوع المشكلة',
      typeWrongAnswer: 'إجابة خاطئة',
      typeTextRtl: 'لخبطة في الكلام أو الاتجاه',
      typeExplanation: 'مشكلة في الشرح',
      typeOther: 'أخرى',
      noteLabel: 'ملاحظة قصيرة (اختياري)',
      notePlaceholder: 'اكتب وصف مختصر للمشكلة...',
      sendCta: 'إرسال على واتساب',
      openingToast: 'بنفتح واتساب ومعاه تفاصيل السؤال',
    },
    rescue: {
      title: 'وضع الإنقاذ — ليلة الامتحان',
      subtitle: 'خطة مراجعة مركّزة من 3 خطوات عشان تلمّ المهم بسرعة وهدوء قبل الامتحان.',
      badgeLabel: 'وضع الإنقاذ',
      badgeWithHours: (hoursLabel) => `وضع الإنقاذ · ${hoursLabel}`,
      bannerTitle: 'الامتحان قرّب! وضع الإنقاذ شغّال',
      bannerDesc: (hoursLabel) => `${hoursLabel} على الامتحان — راجع الملخص السريع، صفّي غلطاتك، وحل كويز الطوارئ.`,
      bannerCta: 'ابدأ خطة الإنقاذ',
      manualButton: 'وضع الإنقاذ',
      backToSubject: 'ارجع للمادة',
      stepsAria: 'خطوات خطة الإنقاذ',
      step1Short: 'الملخص السريع',
      step2Short: 'تصفية الغلطات',
      step3Short: 'كويز الطوارئ',
      step1Title: 'ملخص الإنقاذ السريع',
      step1Desc: 'عدّي بسرعة على القوانين وتصحيحات السلايدات عشان تسترجع أهم النقاط قبل ما تحل.',
      formulasTitle: 'القوانين المهمة',
      errataTitle: 'تصحيحات السلايدات',
      fallbackTitle: 'أهم المهارات والمحاضرات',
      fallbackDesc: 'المادة دي مفيهاش قوانين أو تصحيحات مسجّلة، فجمعنالك المهارات الأساسية والمحاضرات للمراجعة السريعة.',
      coreSkillsTitle: 'المهارات الأساسية',
      keyLessonsTitle: 'المحاضرات الأساسية',
      doneReviewing: 'خلصت المراجعة',
      step2Title: 'تصفية غلطاتك',
      step2Desc: 'ركّز على الغلطات المفتوحة في المادة دي بس عشان متغلطش فيها تاني بكرا.',
      zeroMistakesTitle: 'مفيش غلطات مفتوحة — جاهز للخطوة الجاية!',
      zeroMistakesDesc: 'أداء ممتاز! خلّصت كل غلطاتك في المادة دي أو لسه مفيش غلطات مسجّلة.',
      openMistakesCount: (count) =>
        count === 1 ? 'عندك غلطة واحدة مفتوحة' : count === 2 ? 'عندك غلطتين مفتوحتين' : `عندك ${count} غلطات مفتوحة`,
      practiceInline: 'تمرّن عليها هنا',
      openMistakeVault: 'افتح بنك الغلطات المفلتر',
      markStep2Done: 'خلصت تصفية الغلطات',
      continueToStep3: 'كمّل لكويز الطوارئ',
      step3Title: 'كويز الطوارئ',
      step3Desc: (count) => `كويز مركّز من ${count} سؤال مختارين بالأولوية: غلطاتك، المهارات الأضعف، وأسئلة متنوعة.`,
      noQuestionsTitle: 'مفيش أسئلة متاحة للمادة دي لسه',
      noQuestionsDesc: 'راجع الملخص والمحاضرات، ولما تتضاف أسئلة الكويز هيظهر هنا تلقائي.',
      breakdownMistakes: (count) => `${count} من غلطاتك`,
      breakdownWeak: (count) => `${count} مهارات ضعيفة/جديدة`,
      breakdownFill: (count) => `${count} أسئلة متنوعة`,
      startMiniQuiz: 'ابدأ كويز الطوارئ',
      rebuildMiniQuiz: 'اختيار أسئلة جديدة',
      markStep3Done: 'اعتماد إنهاء الخطوة',
      exitQuiz: 'رجوع لملخص الخطوة',
      allDoneTitle: 'أنت جاهز للامتحان!',
      allDoneDesc: 'خلّصت خطة الإنقاذ كلها. خد نفس عميق، ريّح شوية أو نام بدري، وبالتوفيق إن شاء الله!',
      resetPlan: 'إعادة ضبط الخطة',
      reviewStep: 'مراجعة الخطوة',
      stepCompleted: 'تمت',
      stepCompletedCount: (done) => `${done} / 3 خطوات مكتملة`,
      mistakesInlineLabel: 'مراجعة غلطات الإنقاذ',
      quizSessionLabel: 'كويز الطوارئ — ليلة الامتحان',
      revealAnswer: 'اعرض الإجابة',
      hideAnswer: 'اخفي الإجابة',
      yourWrongAnswer: 'إجابتك السابقة',
      correctAnswer: 'الإجابة الصح',
      openLesson: 'افتح المحاضرة',
      practiceSkill: 'تدرّب',
      manualModeNote: 'مراجعة مبكرة (تقدر تستخدم وضع الإنقاذ في أي وقت)',
    },
    duel: {
      challengeCta: 'تحدّى صاحبك',
      modalTitle: 'ابعت تحدي 1 ضد 1 لصاحبك',
      modalAria: 'إنشاء رابط تحدي 1 ضد 1 ومشاركته',
      nameLabel: 'اسمك اللي هيظهر لصاحبك',
      namePlaceholder: 'مثال: أحمد، سارة...',
      trimmedNote: (original, included) =>
        `المحاولة دي كان فيها ${original} سؤال، عشان اللينك يفضل شغّال وخفيف أخدنا أول ${included} سؤال وحسبنا نتيجتك فيهم بس.`,
      linkLabel: 'رابط التحدي',
      copyLink: 'نسخ اللينك',
      copiedLink: 'اتنسخ!',
      copyFailed: 'معرفناش ننسخ اللينك — انسخه يدوي',
      shareWhatsapp: 'ابعته على واتساب',
      shareNative: 'مشاركة',
      whatsappMessage: (name, score, total, time, url) =>
        `تحدي FINALIDO! «${name}» جاب ${score}/${total} في ${time} — تقدر تكسبه؟\n${url}`,
      introBadge: 'تحدي 1 ضد 1',
      introHeadline: (name, score, total, time) =>
        `«${name}» جاب ${score}/${total} في ${time} — تقدر تكسبه؟`,
      introSub: 'نفس الأسئلة بالظبط وبنفس الترتيب. أول ما تضغط ابدأ التايمر هيشتغل.',
      questionsCount: (count) => `${count} سؤال`,
      startDuel: 'ابدأ التحدي',
      backToPath: 'رجوع للمسار',
      invalidTitle: 'لينك التحدي بايظ أو ناقص',
      invalidDesc: 'مقدرناش نقرأ بيانات التحدي ده. اطلب من صاحبك يبعتلك لينك جديد.',
      missingTitle: 'الأسئلة اتعدّلت أو مش موجودة',
      missingDesc: (missing, total) =>
        `في ${missing} من ${total} سؤال اتغيّروا أو اتشالوا من بنك الأسئلة. ارجع للمسار وجرّب تحدي جديد.`,
      playingLabel: (name) => `تحدي ضد «${name}»`,
      winTitle: 'كسبت التحدي!',
      lossTitle: 'قريبة المرة دي!',
      drawTitle: 'تعادل جامد!',
      winSub: (name) => `عدّيت نتيجة «${name}». ابعتله رد التحدي!`,
      lossSub: (name) => `«${name}» سبقك المرة دي. راجع غلطاتك وجرّب تاني!`,
      drawSub: (name) => `نفس النتيجة ونفس الوقت بالظبط مع «${name}»!`,
      youLabel: 'أنت',
      challengerLabel: 'المتحدّي',
      scoreLabel: 'النتيجة',
      accuracyLabel: 'الدقة',
      timeLabel: 'الوقت',
      breakdownTitle: 'مقارنة سؤال بسؤال',
      clientNote: 'النتائج متسجّلة جوه الرابط فقط بدون سيرفر أو قاعدة بيانات.',
      sendRematch: 'اعمل لينك رد تحدي',
      playAgain: 'إعادة المحاولة',
      reviewMissed: 'مراجعة الأسئلة اللي غلطت فيها',
      hideMissed: 'إخفاء الأسئلة',
      correctAnswer: 'الإجابة الصح',
      defaultPlayerName: 'طالب',
      breadcrumbLabel: 'تحدي 1v1',
    },
    emptyState: {
      defaultTitle: 'مفيش محتوى هنا دلوقتي',
      defaultDesc: 'الجزء ده لسه بيتجهّز وهيتضاف قريب جداً.',
    },
    footer: {
      tagline: 'منصة مذاكرة مخصصة لطلاب الفرقة الأولى — شعبة SIM، كلية العلوم.',
      creatorLink: 'مين عمل العظمة دي؟',
      scheduleLink: 'جدول الامتحانات',
      labLink: 'مختبر الحاسوب',
      examLink: 'وضع الامتحان',
      mistakesLink: 'بنك الغلطات',
      copyright: 'صُنِع بحب لطلاب SIM',
    },
    print: {
      brandHeader: 'FINALIDO — منصة مذاكرة فاينل الترم الأول (SIM · كلية العلوم، جامعة الإسكندرية)',
    },
    branches: {
      sectionLabel: 'الفروع الدراسية',
      branchesCount: (n) => (n === 1 ? 'فرع واحد' : n === 2 ? 'فرعان' : `${n} فروع`),
      availableOf: (active, total) => `${active} من ${total} فرع متاح`,
      backToGroup: (title) => `رجوع إلى ${title}`,
      openBranches: 'عرض الفروع',
      chooseBranchHint: 'اختار الفرع اللي عايز تذاكره — كل فرع مستقل بمحتواه وأسئلته وتقدّمه.',
      emptyBranchNote: 'المحتوى بيتجهّز وهيتضاف قريب.',
      branchReady: 'متاح الآن',
      mathPreview: 'Math 0 · Math 1',
      physicsPreview: 'Heat · Properties of Matter',
    },
  },
  en: {
    meta: {
      title: 'FINALIDO — Term 1 Finals',
    },
    common: {
      backToHome: 'Back to Home',
      back: 'Back',
      printPdf: 'Print / PDF',
      copy: 'Copy',
      copied: 'Copied',
      copyUnavailable: 'Copy unavailable — select text to copy',
      cancel: 'Cancel',
      close: 'Close',
      open: 'Open',
      continue: 'Continue',
      start: 'Start',
      quiz: 'Quiz',
      comingSoon: 'Coming Soon',
      soon: 'Soon',
      all: 'All',
      reset: 'Reset',
      remove: 'Remove',
      add: 'Add',
      hide: 'Hide',
      show: 'Show',
      retry: 'Try Again',
      clear: 'Clear',
      done: 'Done',
      optional: 'Optional',
      searchPlaceholder: 'Search lectures, subjects, or skills...',
      subjectsCount: (n) => (n === 1 ? '1 subject' : `${n} subjects`),
      lessonsCount: (n) => (n === 1 ? '1 lesson' : `${n} lessons`),
      questionsCount: (n) => (n === 1 ? '1 question' : `${n} questions`),
      skillsCount: (n) => (n === 1 ? '1 skill' : `${n} skills`),
      minutesShort: (n) => `${n}m`,
      completedOf: (done, total) => `${done} / ${total} completed`,
    },
    nav: {
      home: 'Home',
      subjects: 'Subjects',
      schedule: 'Schedule',
      lab: 'Lab',
      exam: 'Exam',
      path: 'Path',
      mistakes: 'Mistakes',
      search: 'Search',
      settings: 'Settings',
      menu: 'More',
      openMenuAria: 'Open menu',
      languageToggleAria: 'Switch interface language between Arabic and English',
      themeToggleToLight: 'Switch to light mode',
      themeToggleToDark: 'Switch to dark mode',
      study: 'Study',
      assess: 'Assess',
      modeSwitchAria: 'Switch between Study and Assess modes',
      breadcrumbHome: 'Home',
      primaryNavAria: 'Primary navigation',
      mobileNavAria: 'Mobile quick navigation',
    },
    hero: {
      badge: 'Term 1 Finals',
      headline: 'Survive Term 1 Finals — one place, zero noise.',
      subtitle: 'Lecture breakdowns, sheet solutions, and quick practice built specifically for SIM first-year finals.',
      primaryCta: 'Start Studying',
      creatorButton: 'Who made this peak?',
      continueKicker: 'Pick up where you left off',
      continueLabel: 'Continue Lesson',
    },
    stats: {
      ariaLabel: 'Study progress summary',
      completion: 'Completion',
      skillsMastered: 'Skills Mastered',
      quizAccuracy: 'Quiz Accuracy',
      forReview: 'For Review',
      allGood: 'All clear ✓',
      skillWord: 'skills',
      reviewBannerAria: 'Skills needing review',
      reviewBannerTitle: 'Quick review recommended',
      reviewBannerHint: 'Revisit these skills to lock in your exam score:',
      practiceWeakCta: 'Practice Now',
    },
    quickTools: {
      sectionTitle: 'Quick Exam Tools',
      examTitle: 'Exam Mode',
      examDesc: 'Timed exam simulator with full answer review.',
      mistakesTitle: 'Mistake Vault',
      mistakesDesc: 'Every missed question saved automatically until mastered.',
      mistakesZero: 'No active mistakes ✓',
      mistakesDue: (n) => (n === 1 ? '1 question due' : `${n} questions due`),
      labTitle: 'Computing Tech Lab',
      labDesc: 'Base conversion, 2\'s Complement, and Huffman step by step.',
      scheduleTitle: 'Exam Schedule',
      scheduleDesc: 'Official Term 1 timetable with circular countdowns.',
    },
    home: {
      subjectsTitle: 'First-Year Subjects',
      subjectsSubtitle: 'Pick a course to read lecture breakdowns or launch a quick quiz.',
      viewAll: 'View All',
      active: 'Active',
      lecturesLabel: 'lectures',
      examChipPrefix: 'Exam',
      nextLecturePrefix: 'Next:',
      openSubject: 'Open',
      quizButton: 'Quiz',
    },
    subject: {
      backToSubjects: 'Back to Subjects',
      courseProgress: 'Course Progress',
      startFirst: 'Start First Lecture',
      continueLesson: 'Continue Studying',
      takeSubjectQuiz: 'Subject Quiz',
      openExamMode: 'Exam Simulator',
      openLab: 'Open Lab',
      lecturesSection: 'Lectures & Modules',
      skillsSection: 'Course Skills',
      comingSoonTitle: 'This course is coming soon',
      comingSoonDesc: 'We are organizing lecture breakdowns and worked solutions for fast exam prep.',
      completed: 'Completed ✓',
      notStarted: 'Not started',
      hasErrata: 'Slide Errata',
      minutesUnit: 'min',
      mastered: 'Mastered',
      needsReview: 'Review',
      inProgress: 'Learning',
      examCountdownLabel: 'Exam Date',
      tabsAria: 'Course sections and references',
      tabLectures: 'Lectures',
      tabFormulas: 'Formulas',
      tabErrata: 'Slide Errata',
      tabSkills: 'Skills',
      mistakesShortcut: 'Mistake Vault',
      formulasSheetTitle: 'Subject Formula Sheet',
      errataSheetTitle: 'Slide Errata & Corrections',
      skillsSheetTitle: 'Direct Practice by Skill',
      errataWrittenLabel: '− Written in Slide',
      errataCorrectionLabel: '+ Correction',
      openLesson: 'Open Guide',
      practiceSkill: 'Practice',
      statusMastered: 'Mastered ✓',
      statusWeak: 'Needs Review',
      statusLearning: 'Learning',
      statusNew: 'New',
    },
    lecture: {
      bilingualPill: 'Bilingual Guide: EN + AR',
      tabBreakdown: 'Breakdown',
      tabExamples: 'Worked Examples',
      tabErrata: 'Slide Errata',
      tabQuiz: 'Quick Quiz',
      markComplete: 'Mark Complete',
      completedBadge: 'Completed ✓',
      markedCompleteToast: 'Nice! Lecture marked as completed 🎉',
      unmarkedCompleteToast: 'Lecture marked as incomplete',
      prevLesson: 'Previous Lecture',
      nextLesson: 'Next Lecture',
      nextSubjectQuiz: 'Subject Quiz',
      tocTitle: 'On This Page',
      courseProgressTitle: 'Course Progress',
      lessonOf: (idx, total) => `Lecture ${idx} of ${total}`,
      practiceCtaTitle: 'Ready to test yourself?',
      practiceCtaBtn: (n) => `Start Quiz (${n} ${n === 1 ? 'Q' : 'Qs'})`,
      noExamplesTitle: 'No separate examples here',
      noExamplesDesc: 'All worked steps are included inside the Breakdown tab.',
      noErrataTitle: 'No slide errata reported',
      noErrataDesc: 'Everything in this lecture matches the official material.',
      noQuizTitle: 'No dedicated quiz yet',
      noQuizDesc: 'Practice via the Subject Quiz or Exam Mode instead.',
      copiedCode: (title) => `Copied ${title} to clipboard`,
      copyFailed: 'Unable to copy automatically — select text to copy',
      copyCodeAria: (title) => `Copy ${title} snippet`,
      showSidebar: 'Show Lectures',
      hideSidebar: 'Hide Sidebar',
    },
    quiz: {
      smartAssessment: 'Smart Assessment',
      weakSkillsQuiz: 'Weak Skills Review',
      subjectQuiz: 'Subject Quiz',
      lessonQuiz: 'Lesson Quiz',
      questionOf: (current, total) => `Question ${current} of ${total}`,
      correct: 'Correct',
      wrong: 'Wrong',
      streakLabel: (n) => `${n} streak 🔥`,
      soundOn: 'Sound On',
      soundOff: 'Muted',
      soundToggleAria: 'Toggle quiz feedback sound effects',
      submitAnswer: 'Submit Answer',
      checkAnswer: 'Check Answer',
      nextQuestion: 'Next Question',
      finishQuiz: 'See Results',
      skipQuestion: 'Skip',
      yourAnswer: 'Your Answer',
      correctAnswer: 'Correct Answer',
      explanation: 'Explanation',
      typeAnswerPlaceholder: 'Type your answer here...',
      trueLabel: 'True',
      falseLabel: 'False',
      fillBlankHint: 'Type a concise answer and click Check Answer.',
      resultsTitle: 'Quiz Results',
      greatJob: 'Crushed it! 🔥',
      goodEffort: 'Solid work — keep going!',
      keepPracticing: 'Review the misses and try again to lock them in.',
      scoreLabel: 'Score',
      accuracyLabel: 'Accuracy',
      correctCountLabel: 'Correct',
      wrongCountLabel: 'Wrong',
      bestStreakLabel: 'Best Streak',
      retryQuiz: 'Retry Quiz',
      backToLesson: 'Back to Lecture',
      reviewMistakes: 'Review Mistakes',
      noQuestionsTitle: 'No questions available',
      noQuestionsDesc: 'Try selecting another subject or return to your courses.',
      skillMasteredBadge: 'Skill Mastered ✓',
      skillWeakBadge: 'Needs Review',
      difficultyEasy: 'Easy',
      difficultyMedium: 'Medium',
      difficultyHard: 'Hard',
      difficultyAll: 'All',
      levelFilterLabel: 'Difficulty',
      orderLabel: 'Question Order',
      orderRandom: 'Random',
      orderLeveled: 'Leveled (Easy → Hard)',
      remediationTriggered: 'Missed twice in this skill — quick review unlocked!',
      answerRequiredHint: 'Select or enter an answer first.',
      resumeBannerTitle: 'Session resumed',
      resumeBannerText: (current, total, answered) =>
        `Resumed from question ${current} of ${total} (${answered} answered)`,
      startOver: 'Start Over',
      continueQuiz: 'Continue Quiz',
      progressBadge: (answered, total) => `${answered} / ${total}`,
    },
    assessment: {
      title: 'Smart Assessment',
      subtitle: 'Practice exam questions with live skill tracking and automatic remediation after repeated misses.',
      filterSubject: 'Subject',
      allSubjects: 'All Subjects',
      filterMode: 'Practice Mode',
      modeAll: 'Mixed Practice',
      modeWeak: 'Weak Skills Only',
      questionCount: 'Questions',
      startQuiz: 'Start Practice',
      weakQueueTitle: 'Skills Needing Focus',
      weakQueueEmpty: 'No weak skills right now — keep it up! ✓',
      skillOverviewTitle: 'Skill Breakdown',
      activeQuizHeader: 'Practice Session',
      exitQuiz: 'Exit Session',
      noWeakSkillsToast: 'No weak skills queued right now!',
    },
    section: {
      label: 'Section',
      all: 'All',
      names: {
        'Sheet #6 Old': 'Sheet #6 Old',
        'Sheet #4': 'Sheet #4',
        'Sheet #6 / #8': 'Sheet #6 / #8',
        'Sheet #1': 'Sheet #1',
        'Sheet #2': 'Sheet #2',
        'Sheet #5': 'Sheet #5',
        'Sheet #7': 'Sheet #7',
        'Chapter 1': 'Chapter 1: Planning',
        'Chapter 2': 'Chapter 2: Teams & Teamwork',
        'Chapter 3': 'Chapter 3: Communication & Presentation',
        'Chapter 4': 'Chapter 4: Creative Thinking',
        'Chapter 5': 'Chapter 5: Problem Solving & Decision Making',
        'Chapter 6': 'Chapter 6: CV & Interview',
        'Lecture 1 — Working Life': 'Lecture 1 — Working Life',
        'Lecture 2 — Collocations': 'Lecture 2 — Collocations',
        'Lecture 3 — Ambiguity & AI': 'Lecture 3 — Ambiguity & AI',
        'Lecture 4 — Writing a CV': 'Lecture 4 — Writing a CV',
        'Lecture 5 — Presentations': 'Lecture 5 — Presentations',
        'Lectures 6 & 7 — Job Interviewing': 'Lectures 6 & 7 — Job Interviewing',
        'Lecture 8 — AI Recruiter': 'Lecture 8 — AI Recruiter',
        'Final Revision — Mixed Traps': 'Final Revision — Mixed Traps',
      },
      noneInSelection: 'No questions in this section for the current selection — try another section or "All".',
    },
    exam: {
      title: 'Exam Mode',
      subtitle: 'Simulate a timed final exam with question flagging and full answer review.',
      setupTitle: 'Configure Your Exam',
      selectSubject: 'Subject',
      allSubjects: 'All Active Subjects',
      selectCount: 'Question Count',
      selectDuration: 'Duration',
      shuffleLabel: 'Shuffle questions and answer options',
      startExam: 'Start Exam',
      timeRemaining: 'Time Left',
      answeredProgress: (answered, total) => `${answered} / ${total} answered`,
      flagQuestion: 'Flag for Review',
      unflagQuestion: 'Remove Flag',
      flaggedCount: (n) => `${n} flagged`,
      questionGridTitle: 'Question Navigator',
      submitExam: 'Submit Exam',
      confirmSubmitTitle: 'Submit your exam?',
      confirmSubmitDesc: (unanswered) =>
        unanswered > 0
          ? `You still have ${unanswered} unanswered ${unanswered === 1 ? 'question' : 'questions'}. Submit anyway?`
          : 'All questions answered! Ready to submit and see your score?',
      confirmSubmitYes: 'Yes, Submit',
      continueExam: 'Keep Working',
      prev: 'Previous',
      next: 'Next',
      timeUpToast: 'Time is up! Your exam was submitted automatically.',
      resultsTitle: 'Exam Report',
      passedLabel: 'Exam Ready! 🎉',
      needsWorkLabel: 'Review missed items and retry',
      scoreSummary: 'Final Score',
      timeUsed: 'Time Used',
      unansweredLabel: 'Unanswered',
      flaggedLabel: 'Flagged',
      subjectBreakdown: 'Score by Subject',
      reviewAnswers: 'Answer Review',
      filterAllReview: 'All',
      filterWrongOnly: 'Wrong Only',
      filterFlaggedOnly: 'Flagged Only',
      openMistakeVault: 'Open Mistake Vault',
      retakeExam: 'Retake Same Exam',
      newExamSetup: 'New Exam',
      noAnswer: 'No answer',
      leaveConfirmTitle: 'Leave current exam?',
      leaveConfirmDesc: 'Your in-progress attempt will not be saved.',
      leaveConfirmYes: 'Yes, Leave',
    },
    mistakes: {
      title: 'Mistake Vault',
      subtitle: 'Every wrong answer is saved here automatically — answer it right twice in a row to clear it.',
      activeCount: (n) => (n === 1 ? '1 active mistake' : `${n} active mistakes`),
      clearedCount: (n) => `${n} mastered`,
      totalRecorded: 'Active Items',
      dueForReview: 'Due for Review',
      filterSubject: 'Filter by Subject',
      allSubjects: 'All Subjects',
      practiceAllDue: 'Practice Mistakes',
      emptyTitle: 'Your Mistake Vault is empty! 🎉',
      emptyDesc: 'No missed questions right now. Take a quiz or exam and any miss will show up here.',
      goToExam: 'Try Exam Mode',
      goToAssessment: 'Open Smart Assessment',
      wrongTimes: (n) => (n === 1 ? 'Missed 1 time' : `Missed ${n} times`),
      recoveryProgress: (curr, target) => `Mastery progress: ${curr}/${target}`,
      lastWrongLabel: 'Last wrong answer:',
      practiceOne: 'Practice',
      removeItem: 'Remove',
      removedToast: 'Removed from Mistake Vault',
      clearAllBtn: 'Clear All',
      clearAllConfirm: 'Are you sure you want to clear all saved mistakes?',
      clearedToast: 'Mistake Vault cleared',
      hintText: 'Every correct answer moves an item closer to mastery (2 in a row clears it).',
      masteredToast: 'Mastered! Removed from Mistake Vault ✓',
      backToList: 'Back to Vault',
      subjectEmptyTitle: 'No mistakes recorded for this subject ✓',
      subjectEmptyDesc: 'Nice work! View mistakes from other subjects or practice a new quiz.',
      showAllSubjects: 'Show All Subjects',
    },
    lab: {
      titlePrefix: '',
      subtitleBeforeTech: 'Interactive calculators built for',
      subtitleMiddle: '— step-by-step base conversion,',
      subtitleAfterCarry: 'with carry row, plus',
      subtitleBetween: 'tree &',
      subtitleEnd: ' analysis.',
      tabListAria: 'Computing Tech Lab tools',
      tabConverter: 'Base Converter',
      tabConverterShort: 'Bases',
      tabBinaryPrefix: 'Add & Subtract',
      tabHuffmanAnd: '&',
      copiedItem: (label) => `Copied ${label}`,
      copyFailed: 'Copy unavailable in this browser',
      numberToConvert: 'Number to convert (integers, fractions, negatives, or large values)',
      baseSystem: 'Source Base',
      presetsLabel: 'Presets:',
      copyAria: (label) => `Copy ${label}`,
      octalGroupTitle: 'Binary → Octal (3-bit groups)',
      hexGroupTitle: 'Binary → Hex (4-bit groups)',
      divisionStepsTitle: 'Steps: Repeated Division (Remainders)',
      divisionCol: 'Division',
      quotientCol: 'Quotient',
      remCol: 'Rem',
      digitCol: 'Digit',
      readBottomUp: 'Read remainders from',
      readBottomUpBold: 'bottom to top',
      msbNotePrefix: '(last digit is',
      fractionStepsTitle: (base) => `Fraction Multiplication Steps (× ${base})`,
      productCol: 'Product',
      expansionTitle: (base) => `Positional Expansion (Base ${base} → Decimal)`,
      weightTermCol: 'Weight Term',
      valueCol: 'Value',
      sumDecimalLabel: 'Sum (Decimal):',
      firstNumber: 'First Number',
      secondNumber: 'Second Number',
      operation: 'Operation',
      bitWidth: 'Bit Width',
      step1Title: (b) => `Step 1 — Find 2's Complement of B (${b})`,
      zeroPaddedB: 'Zero-padded B:',
      onesCompLabel: '1\'s complement (flip bits):',
      twosCompLabel: '2\'s complement (+1):',
      step2SubTitle: 'Step 2 — Add A + (2\'s comp of B)',
      step2AddTitle: 'Aligned Column Addition',
      overflowLabel: 'OVERFLOW',
      okLabel: 'OK',
      resultInterpretation: 'Result Interpretation',
      binaryResultName: 'binary result',
      carryOutPos: 'Carry-out = 1 → Discard carry (POSITIVE result)',
      finalBitsLabel: 'Final bits:',
      carryOutNeg: 'Carry-out = 0 → NEGATIVE result (verify magnitude)',
      onesCompOfSum: '1\'s comp of sum:',
      twosCompPlus1: '2\'s comp (+1):',
      resultBitLabel: (w) => `${w}-bit result:`,
      withCarryOut: 'With carry-out:',
      modeDirectText: 'Direct Text',
      modeFreqTable: 'Frequency Table',
      encodingAria: 'Original encoding scheme',
      sizeKbPlaceholder: 'Size KB (optional)',
      textToCompress: 'Text to compress and analyze',
      caseSensitive: 'Case sensitive',
      addSymbol: 'Add Symbol',
      removeSymbolAria: (sym) => `Remove ${sym}`,
      fixedLengthLabel: 'Fixed-length (log₂ N)',
      entropyLabel: 'Entropy H / Redundancy',
      avgHuffmanLabel: 'Avg Huffman Length',
      compressionRatioLabel: 'Compression Ratio',
      symbolTableTitle: 'Symbol Probability & Huffman Codes',
      symbolCol: 'Symbol',
      countCol: 'Count',
      huffmanCodeCol: 'Huffman Code',
      lenCol: 'Len',
      encodedLabel: 'Encoded:',
      bitsName: 'bits',
      treeTitle: 'Interactive Huffman Tree',
      treeSubtitle: 'Deterministic merge order: lowest weight first, ties broken by creation order & ASCII label.',
      zoomOutAria: 'Zoom out tree',
      zoomResetAria: 'Reset zoom',
      zoomInAria: 'Zoom in tree',
      treeAria: 'Huffman coding binary tree',
      baseLabel: (b) => {
        if (b === 2) return 'Binary (Base 2)';
        if (b === 8) return 'Octal (Base 8)';
        if (b === 10) return 'Decimal (Base 10)';
        return 'Hexadecimal (Base 16)';
      },
    },
    schedule: {
      title: 'Final Exam Schedule',
      subtitle: 'First Year — First Semester (SIM)',
      bannerNextExam: 'NEXT EXAM',
      bannerInProgress: 'In Progress',
      bannerAllHiddenTitle: 'All exams are currently hidden.',
      bannerAllHiddenDesc: 'Open the schedule to restore your registered Term 1 courses.',
      bannerCompleteKicker: 'EXAM SEASON COMPLETE',
      bannerCompleteTitle: 'All finals complete — best of luck with your results! 🎉',
      fullScheduleCta: 'Full Exam Schedule',
      studyQuizCta: 'Study / Quiz',
      upNext: 'Up Next',
      completedRatio: (done, total) => `Completed: ${done} / ${total}`,
      completedBanner: (done, total) => `Completed: ${done} / ${total} exams`,
      viewCards: 'Countdown Cards',
      viewTable: 'Full Table',
      viewModeAria: 'Schedule view mode',
      filterAll: 'All Exams',
      filterUpcoming: 'Upcoming Only',
      filterAria: 'Filter exams',
      showHidden: (n) => `Show Hidden (${n})`,
      restoreAllTitle: 'Restore all hidden exams',
      hideExamTitle: 'Hide exam',
      hideExamAria: (subject) => `Hide ${subject}`,
      showExamTitle: 'Show exam',
      showExamAria: (subject) => `Show ${subject}`,
      hiddenExamsLabel: 'Hidden Exams:',
      hiddenExamsAria: 'Hidden exams',
      statusDone: 'Done ✓',
      statusInProgress: 'In Progress',
      statusNextUp: 'Next Up',
      statusSoon: 'Soon',
      tableSubject: 'Subject',
      tableCode: 'Code',
      tableDate: 'Date',
      tableTime: 'Exam Time',
      tableCountdown: 'Countdown',
      tableActions: 'Actions',
      emptyAllDone: 'All finals complete — best of luck with your results! 🎉',
      emptyNoMatch: 'No exams match this filter right now.',
      emptyHiddenHint: 'Some exams are hidden from your personal schedule. Restore them anytime.',
      emptyFilterHint: 'Switch back to All Exams to view the complete Term 1 timetable.',
      showAllExamsBtn: 'Show All Exams',
      footnote: 'Note: This schedule reflects the announced SIM timetable. Always double-check official faculty announcements for any updates.',
      printTitle: 'FINALIDO — First Year Final Exam Schedule (SIM)',
      printSubtitle: 'First Year — First Semester (SIM) · Faculty of Science, Alexandria University · Times in Egypt Standard Time (UTC+2)',
      ringDone: 'Done',
      ringLive: 'LIVE',
      ringInProgress: 'In Progress',
      ringToday: 'Today!',
      ringTomorrow: 'Tomorrow!',
      ringDaysLeft: 'days left',
      unitDays: 'DAYS',
      unitHrs: 'HRS',
      unitMin: 'MIN',
      unitSec: 'SEC',
      liveAria: (h, m, s) => `Ends in ${h} hours ${m} minutes ${s} seconds`,
      upcomingAria: (d, h, m, s) => `${d} days ${h} hours ${m} minutes ${s} seconds remaining`,
    },
    creator: {
      modalAria: 'About the creator',
      madeBy: 'Built by',
      tagline: 'A fast, distraction-free study platform built so SIM first-year students can survive Term 1 finals in one place.',
      highlight1: 'Clear EN + AR breakdowns',
      highlight2: 'Exam simulator & Computing Lab',
      highlight3: 'Offline-friendly, zero sign-up',
      closeBtn: 'Got it, thanks!',
    },
    contact: {
      triggerLabel: 'Text LIDO',
      triggerAria: 'Open WhatsApp contact card for LIDO',
      modalAria: 'Contact LIDO on WhatsApp',
      title: 'Text LIDO',
      message: 'If you have a suggestion or a question, send us a message on WhatsApp.',
      phoneLabel: 'WhatsApp number',
      ctaLabel: 'Chat on WhatsApp',
      prefillMessage: 'Hi LIDO, I have a suggestion or question about the site:',
    },
    settings: {
      title: 'Settings',
      closeAria: 'Close settings',
      uiLanguageTitle: 'Language / اللغة',
      uiLanguageDesc: 'Switch the entire interface between Arabic and English while preserving bilingual guides.',
      lessonLangTitle: 'Lecture Content Display',
      lessonLangDesc: 'Choose whether lecture breakdowns show EN + AR or English only.',
      lessonBilingual: 'EN + AR',
      lessonEnglishOnly: 'EN only',
      soundTitle: 'Quiz Feedback Sounds',
      soundDesc: 'Subtle audio chimes when answering correctly or incorrectly.',
      themeTitle: 'Appearance',
      themeDesc: 'Choose between the default Dark mode or the crisp Light mode for long study sessions.',
      themeDark: 'Dark',
      themeLight: 'Light',
      soundEnabled: 'On',
      soundMuted: 'Muted',
      backupTitle: 'Progress Backup',
      backupDesc: 'Export or import your saved study progress across devices.',
      exportBtn: 'Export Progress',
      importBtn: 'Import File',
      exportedToast: 'Progress backup exported ✓',
      importedToast: 'Progress imported successfully ✓',
      importErrorToast: 'Invalid backup file — please choose a valid FINALIDO export.',
      pwaTitle: 'Install App (PWA)',
      pwaDesc: 'Install FINALIDO on your phone or laptop for fast offline access.',
      pwaInstallBtn: 'Install App',
      pwaInstalled: 'Already installed ✓',
      pwaHint: 'Use your browser menu and select "Add to Home Screen".',
      resetTitle: 'Reset Progress',
      resetDesc: 'Clears completed lectures, skill stats, and your Mistake Vault.',
      resetBtn: 'Reset All Progress',
      resetConfirmTitle: 'Reset all saved progress?',
      resetConfirmDesc: 'This clears completed lectures, quiz history, and mistakes stored on this device.',
      resetConfirmBtn: 'Yes, Reset',
      resetDoneToast: 'Progress reset complete',
    },
    palette: {
      ariaLabel: 'Quick command palette',
      placeholder: 'Type a command, subject, lecture, or skill...',
      emptyState: 'No matching commands — try another keyword.',
      groupActions: 'Quick Jump',
      groupSubjects: 'Subjects',
      groupLectures: 'Lectures',
      groupSkills: 'Skills',
      groupFormulas: 'Formulas',
      groupErrata: 'Slide Errata',
      actionHome: 'Home',
      actionSchedule: 'Exam Schedule',
      actionLab: 'Computing Tech Lab',
      actionExam: 'Exam Mode',
      actionMistakes: 'Mistake Vault',
      actionAssessment: 'Smart Assessment',
      actionToggleLang: 'Switch Language to AR',
      actionSettings: 'Settings',
      actionCreator: 'Who made this peak?',
      hintNavigate: 'to navigate',
      hintSelect: 'to open',
      hintClose: 'to close',
      resultsCount: (n) => (n === 1 ? '1 result' : `${n} results`),
    },
    remediation: {
      title: 'Quick Skill Review',
      subtitle: 'You missed this skill twice — let’s lock it down in two minutes.',
      triggeredHint: 'Fastest fix: skim the linked lecture breakdown, then retry two practice questions.',
      openLessonBtn: 'Show Quick Explanation',
      practiceBtn: 'Practice This Skill',
      dismissBtn: 'Later',
      skillLabel: 'Skill',
      missesBadge: (n) => `${n} misses`,
    },
    sidebar: {
      ariaLabel: 'Course lectures',
      backToSubject: 'Back to Subject',
      courseProgress: 'Course Progress',
      lessonsCompleted: (done, total) => `${done} / ${total} lessons`,
      subjectQuizBtn: 'Subject Quiz',
      completedAria: 'Completed',
    },
    reportIssue: {
      label: 'Report Issue',
      ariaLabel: 'Report an issue or typo via WhatsApp',
      tooltip: 'Spotted an issue or typo? Message us on WhatsApp',
    },
    reportQuestion: {
      triggerLabel: 'Report issue',
      triggerAria: 'Report an issue with this question on WhatsApp',
      triggerTooltip: 'Spotted a typo, wrong answer, or RTL glitch? Report it',
      modalTitle: 'Report Question Issue',
      modalAria: 'Report an issue with this question on WhatsApp',
      questionIdLabel: 'Question ID',
      issueTypeLabel: 'Issue type',
      typeWrongAnswer: 'Wrong answer',
      typeTextRtl: 'Text / RTL issue',
      typeExplanation: 'Explanation issue',
      typeOther: 'Other',
      noteLabel: 'Short note (optional)',
      notePlaceholder: 'Add a brief detail about the issue...',
      sendCta: 'Send on WhatsApp',
      openingToast: 'Opening WhatsApp with question details',
    },
    rescue: {
      title: 'Night-Before Rescue Mode',
      subtitle: 'A calm, focused 3-step emergency review plan to lock in the essentials before your exam.',
      badgeLabel: 'Rescue Mode',
      badgeWithHours: (hoursLabel) => `Rescue Mode · ${hoursLabel}`,
      bannerTitle: 'Exam is within 48 hours — Rescue Mode is active',
      bannerDesc: (hoursLabel) => `${hoursLabel} until your exam — run the quick sheet, clear open mistakes, and take the emergency mini-quiz.`,
      bannerCta: 'Open Rescue Mode',
      manualButton: 'Rescue Mode',
      backToSubject: 'Back to Subject',
      stepsAria: 'Rescue plan steps',
      step1Short: 'Quick Sheet',
      step2Short: 'Mistakes',
      step3Short: 'Mini-Quiz',
      step1Title: 'Quick Sheet Review',
      step1Desc: 'Skim the key formulas and slide errata to refresh what matters most before practicing.',
      formulasTitle: 'Key Formulas',
      errataTitle: 'Slide Errata',
      fallbackTitle: 'Core Skills & Key Lessons',
      fallbackDesc: 'This subject has no formulas or slide errata yet, so here is your quick checklist of core skills and lessons.',
      coreSkillsTitle: 'Core Skills Checklist',
      keyLessonsTitle: 'Key Lessons',
      doneReviewing: 'Done reviewing',
      step2Title: 'Clear Your Mistakes',
      step2Desc: 'Focus only on unresolved mistakes for this subject so you stop repeating them tomorrow.',
      zeroMistakesTitle: 'No open mistakes — ready for the next step!',
      zeroMistakesDesc: 'Great job! You have cleared every mistake for this subject or none are logged yet.',
      openMistakesCount: (count) =>
        count === 1 ? '1 open mistake left' : `${count} open mistakes left`,
      practiceInline: 'Practice inline',
      openMistakeVault: 'Open filtered Mistake Vault',
      markStep2Done: 'Done clearing mistakes',
      continueToStep3: 'Continue to Mini-Quiz',
      step3Title: 'Emergency Mini-Quiz',
      step3Desc: (count) => `A targeted ${count}-question drill prioritized by your mistakes, weak skills, and fresh coverage.`,
      noQuestionsTitle: 'No questions available yet',
      noQuestionsDesc: 'Review the quick sheet and lessons; once questions are added they will appear here automatically.',
      breakdownMistakes: (count) => `${count} from mistakes`,
      breakdownWeak: (count) => `${count} weak/unattempted skills`,
      breakdownFill: (count) => `${count} random fill`,
      startMiniQuiz: 'Start Emergency Mini-Quiz',
      rebuildMiniQuiz: 'Shuffle a fresh set',
      markStep3Done: 'Mark step complete',
      exitQuiz: 'Back to step overview',
      allDoneTitle: "You're ready for the exam!",
      allDoneDesc: 'All 3 rescue steps are complete. Take a breath, get some sleep, and walk in confident.',
      resetPlan: 'Reset Plan',
      reviewStep: 'Review step',
      stepCompleted: 'Done',
      stepCompletedCount: (done) => `${done} / 3 steps done`,
      mistakesInlineLabel: 'Rescue Mistake Review',
      quizSessionLabel: 'Night-Before Emergency Mini-Quiz',
      revealAnswer: 'Show answer',
      hideAnswer: 'Hide answer',
      yourWrongAnswer: 'Your last answer',
      correctAnswer: 'Correct answer',
      openLesson: 'Open lesson',
      practiceSkill: 'Practice',
      manualModeNote: 'Early prep mode — Rescue Mode is always available here.',
    },
    duel: {
      challengeCta: 'Challenge a Friend',
      modalTitle: 'Send a 1v1 Quiz Duel',
      modalAria: 'Create and share a 1v1 quiz duel link',
      nameLabel: 'Your display name',
      namePlaceholder: 'e.g. Lido, Sara...',
      trimmedNote: (original, included) =>
        `This attempt had ${original} questions, so to keep the link compact and reliable this duel uses the first ${included} questions with recomputed score.`,
      linkLabel: 'Shareable duel link',
      copyLink: 'Copy Link',
      copiedLink: 'Copied!',
      copyFailed: 'Could not copy automatically — copy manually',
      shareWhatsapp: 'Share on WhatsApp',
      shareNative: 'Share',
      whatsappMessage: (name, score, total, time, url) =>
        `FINALIDO 1v1 Duel! ${name} scored ${score}/${total} in ${time} — Can you beat them?\n${url}`,
      introBadge: '1v1 Quiz Duel',
      introHeadline: (name, score, total, time) =>
        `${name} scored ${score}/${total} in ${time} — Can you beat them?`,
      introSub: 'Exact same questions in the exact same order. The timer starts as soon as you begin.',
      questionsCount: (count) => `${count} questions`,
      startDuel: 'Start Duel',
      backToPath: 'Back to Path',
      invalidTitle: 'Invalid or broken duel link',
      invalidDesc: 'We could not read this challenge payload. Ask your friend to send a fresh link.',
      missingTitle: 'Some duel questions changed',
      missingDesc: (missing, total) =>
        `${missing} of ${total} questions in this duel are no longer in the question bank. Return to Path and start a new challenge.`,
      playingLabel: (name) => `Duel vs ${name}`,
      winTitle: 'You won the duel!',
      lossTitle: 'Close one!',
      drawTitle: "It's a tie!",
      winSub: (name) => `You beat ${name}. Send a rematch link right back!`,
      lossSub: (name) => `${name} edged you out this time. Review your misses and try again.`,
      drawSub: (name) => `Exact same score and time as ${name}!`,
      youLabel: 'You',
      challengerLabel: 'Challenger',
      scoreLabel: 'Score',
      accuracyLabel: 'Accuracy',
      timeLabel: 'Time',
      breakdownTitle: 'Question-by-Question',
      clientNote: 'Scores travel inside the link itself — 100% client-side, no server or database.',
      sendRematch: 'Send Rematch Link',
      playAgain: 'Play Again',
      reviewMissed: 'Review missed questions',
      hideMissed: 'Hide missed questions',
      correctAnswer: 'Correct answer',
      defaultPlayerName: 'Student',
      breadcrumbLabel: '1v1 Duel',
    },
    emptyState: {
      defaultTitle: 'Nothing here yet',
      defaultDesc: 'This section is being prepared and will arrive soon.',
    },
    footer: {
      tagline: 'Focused exam-prep platform for first-year SIM students, Faculty of Science.',
      creatorLink: 'Who made this peak?',
      scheduleLink: 'Exam Schedule',
      labLink: 'Computing Lab',
      examLink: 'Exam Mode',
      mistakesLink: 'Mistake Vault',
      copyright: 'Built for SIM students',
    },
    print: {
      brandHeader: 'FINALIDO — Term 1 Finals Study Platform (SIM · Faculty of Science, Alexandria University)',
    },
    branches: {
      sectionLabel: 'Branches',
      branchesCount: (n) => (n === 1 ? '1 branch' : `${n} branches`),
      availableOf: (active, total) => `${active} of ${total} branches ready`,
      backToGroup: (title) => `Back to ${title}`,
      openBranches: 'View Branches',
      chooseBranchHint: 'Pick a branch to study — each branch has its own lessons, questions, and progress.',
      emptyBranchNote: 'Content is being prepared and will arrive soon.',
      branchReady: 'Available',
      mathPreview: 'Math 0 · Math 1',
      physicsPreview: 'Heat · Properties of Matter',
    },
  },
};
