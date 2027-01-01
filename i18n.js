/* English / Arabic for the site's own wording. Questions, code, answers and explanations are never touched.
   app.js keeps writing English; this layer swaps the text on screen and can swap it back. */
(function(){
'use strict';
const KEY='csq-lang',root=document.documentElement;
const get=()=>{try{return localStorage.getItem(KEY)==='ar'?'ar':'en'}catch(e){return'en'}};
let lang=get();

/* exact strings */
const D={
'Programming Language (CSE 141)':'لغة البرمجة (CSE 141)',
'C# MCQ Quiz, go to home':'اختبار C# MCQ، العودة للرئيسية',
'Loading C# MCQ Quiz':'جارٍ تحميل اختبار C#','Click anywhere to continue':'اضغط في أي مكان للمتابعة','Made by':'صُنع بواسطة','This quiz needs JavaScript.':'هذا الاختبار يحتاج إلى JavaScript.',
'Search all questions (Ctrl+K)':'ابحث في كل الأسئلة (Ctrl+K)','Search all questions':'ابحث في كل الأسئلة','Keyboard shortcuts (?)':'اختصارات لوحة المفاتيح (?)','Keyboard shortcuts':'اختصارات لوحة المفاتيح',
'Color theme':'مظهر الألوان','Settings':'الإعدادات','Choose theme':'اختر المظهر','Loading':'جارٍ التحميل','Start quiz':'ابدأ الاختبار','Mute sounds (M)':'كتم الأصوات (M)','Turn sounds on (M)':'تشغيل الأصوات (M)','Sounds on':'الأصوات مفعّلة','Sounds off':'الأصوات مكتومة',
/* themes and settings */
'New mix':'المزيج الجديد','Classic glass':'الزجاجي الكلاسيكي','Flat · light & dark (fastest)':'مسطّح · فاتح وداكن (الأسرع)',
'Fusion':'فيوجن','Fusion Dark':'فيوجن داكن','Midnight':'منتصف الليل','Daylight':'ضوء النهار','Light':'فاتح','Dark':'داكن','AMOLED Black':'أسود AMOLED',
'Language':'اللغة','Close settings':'إغلاق الإعدادات','Theme':'المظهر','Sound effects':'المؤثرات الصوتية','Volume':'مستوى الصوت','Text size':'حجم الخط','Animations':'الحركات','Go to next question automatically':'الانتقال للسؤال التالي تلقائيًا',
'Graphics':'الرسوميات','Graphics quality':'جودة الرسوميات','Auto':'تلقائي','Full':'كاملة','Balanced':'متوازنة','Lite':'خفيفة',
'Startup animation sound':'صوت حركة البداية','Replay startup animation':'إعادة حركة البداية','Replay tutorial':'إعادة الجولة التعريفية',
'Install':'التثبيت','Install app':'تثبيت التطبيق','On iPhone / iPad: tap':'على iPhone / iPad: اضغط','Share':'مشاركة',', then':'، ثم','Add to Home Screen':'إضافة إلى الشاشة الرئيسية','✓ Installed. You are using the app.':'✓ مثبَّت. أنت تستخدم التطبيق.',
'Danger zone':'منطقة الخطر','Reset All Progress…':'مسح كل التقدّم…','Factory reset…':'إعادة ضبط المصنع…','Factory reset erases everything, including settings and the tutorial, as if you were opening the site for the first time.':'إعادة ضبط المصنع تمسح كل شيء، بما في ذلك الإعدادات والجولة التعريفية، كأنك تفتح الموقع لأول مرة.',
'⚠️ This theme uses heavier visual effects that may reduce frame rates or increase battery usage on mobile and low-end devices. Dark (Full graphics) is recommended for best performance.':'⚠️ هذا المظهر يستخدم مؤثرات بصرية أثقل قد تقلّل سلاسة العرض أو تزيد استهلاك البطارية على الهواتف والأجهزة الضعيفة. للحصول على أفضل أداء ننصح بالمظهر الداكن (رسوميات كاملة).',
'Accent colour':'لون التمييز','Original blue':'الأزرق الأصلي',
'Balanced on phones for glass themes. Pick a mode to change it':'متوازنة على الهواتف مع المظاهر الزجاجية. اختر وضعًا لتغييرها','Lighter effects, easier on battery':'مؤثرات أخف وأوفر للبطارية','Auto adapts to this device':'تلقائي: يتكيّف مع هذا الجهاز',
/* heavy theme */
'Stutter or lag while scrolling and answering':'يتقطّع أو يتأخر أثناء التمرير والإجابة','Drain the battery faster':'يستهلك البطارية أسرع','Make the device run warm':'يرفع حرارة الجهاز','Light, Dark and AMOLED Black are the fastest.':'المظاهر الفاتح والداكن وأسود AMOLED هي الأسرع.',
/* home */
'Ready':'جاهز','C#?':'C#؟','practise':'على','Ready to practise C#?':'جاهز للتدرّب على C#؟','Resources':'المصادر','Lectures playlist (YouTube)':'قائمة تشغيل المحاضرات (YouTube)','Sections (Google Drive)':'السكاشن (Google Drive)',
'questions':'سؤال','question':'سؤال','Question bank total':'إجمالي بنك الأسئلة','Index of lectures':'فهرس المحاضرات','Choose a topic to practise':'اختر موضوعًا للتدرّب','Topics':'المواضيع','All Lectures':'كل المحاضرات','All lectures':'كل المحاضرات','Every course lecture combined':'كل محاضرات المقرر مجتمعة',
'From sanfoundry.com, not from our course':'من sanfoundry.com وليست من مقرّرنا','AI-written code & theory (':'أسئلة كود ونظري (',') practice on all lectures':') كتبها الذكاء الاصطناعي، للتدرّب على كل المحاضرات',
'Practise':'تدرّب','Not attempted':'لم تُجرَّب بعد','✓ all seen':'✓ شوهدت كلها','Lectures':'المحاضرات','From the web, not our course':'من الإنترنت، وليست من مقرّرنا','AI practice sets':'مجموعات تدريب بالذكاء الاصطناعي','AI practice':'تدريب بالذكاء الاصطناعي',
'Quick actions':'إجراءات سريعة','Search the bank':'ابحث في البنك','Ctrl K or /':'Ctrl K أو /','Starred drill':'تدريب المميَّزة','Star questions as you practise':'ميّز الأسئلة بنجمة أثناء التدريب','Retry queue':'قائمة الإعادة','Nothing to fix yet':'لا شيء للمراجعة بعد','Recurring':'المتكررة','No repeats found':'لا توجد تكرارات','Mastery':'الإتقان',
/* setup */
'Quiz setup':'إعداد الاختبار','Set up your quiz':'جهّز اختبارك','Lecture':'المحاضرة','Chosen from the list':'مختار من القائمة','Show answers':'إظهار الإجابات','Practice':'تدريب','Exam':'امتحان','after each question':'بعد كل سؤال','at the end':'في النهاية','How many questions':'عدد الأسئلة','All':'الكل',
'Past final-exam questions only':'أسئلة امتحانات نهائية سابقة فقط','Practise buttons use the same answer timing, count and shuffle.':'أزرار «تدرّب» تستخدم نفس توقيت الإجابة والعدد والخلط.',
'Start exam':'ابدأ الامتحان','Start practice':'ابدأ التدريب',
/* quiz */
'Question':'السؤال','Previous question':'السؤال السابق','Previous (←)':'السابق','Previous':'السابق','Next':'التالي','See results':'عرض النتيجة','Map':'الخريطة','Finish':'إنهاء','Star':'نجمة','Starred':'مميَّزة','Flag':'علامة','Flagged':'عليها علامة',
'Star this question (S)':'ميّز هذا السؤال بنجمة (S)','Star question':'تمييز بنجمة','Flag this question (F)':'ضع علامة على السؤال (F)','Flag question':'وضع علامة','Question map':'خريطة الأسئلة','Remove two wrong options (H)':'احذف إجابتين خاطئتين (H)','Jump to question':'الانتقال إلى سؤال','Question actions':'أزرار السؤال',
'Shaded: answered':'المظلَّل: تمت الإجابة','Green: correct':'أخضر: صحيحة','Red: wrong':'أحمر: خاطئة','Yellow dot: flagged':'نقطة صفراء: عليها علامة','starred':'مميَّزة','Filter question map':'تصفية خريطة الأسئلة','No questions match this filter.':'لا توجد أسئلة مطابقة لهذا الفلتر.',
'Unanswered':'بلا إجابة','Correct':'صحيحة','Wrong':'خاطئة','Skipped':'متروكة','Answered':'المُجابة','Left':'المتبقية','Accuracy':'الدقة','Time':'الوقت','Score':'النتيجة','streak':'متتالية','in a row':'على التوالي','Correct answers in a row':'إجابات صحيحة متتالية',
'Correct!':'إجابة صحيحة!','Not quite.':'ليست صحيحة.','Key point':'نقطة مهمة','Common trap':'فخ شائع','Quiz stats':'إحصائيات الاختبار','Score and stats':'النتيجة والإحصائيات','Progress':'التقدّم','Back to topics (progress is saved)':'العودة للمواضيع (التقدّم محفوظ)','Back (progress is saved)':'رجوع (التقدّم محفوظ)','Back':'رجوع',
'Keys: 1–4 or A–D answer, ← → move, F flag, S star':'المفاتيح: 1–4 أو A–D للإجابة، ← → للتنقل، F علامة، S نجمة',', V view code, / search, M mute, ? all keys':'، V عرض الكود، / بحث، M كتم، ? كل المفاتيح',
'From the Sanfoundry C# question set':'من مجموعة أسئلة C# في Sanfoundry','Mid-term exam question':'سؤال من امتحان منتصف الفصل','AI-generated practice question':'سؤال تدريبي من الذكاء الاصطناعي','From the lecture material':'من مادة المحاضرة',
'Mid Term':'ميدتيرم','AI generated':'ذكاء اصطناعي','◆ Recurring':'◆ متكرر',
/* code view and shortcuts */
'Code':'الكود','Code focus view':'عرض الكود المكبَّر','Open code in focus view':'افتح الكود مكبَّرًا','Focus view (V)':'عرض مكبَّر (V)','Copy code':'نسخ الكود','Code size':'حجم الكود','Smaller code':'تصغير الكود','Larger code':'تكبير الكود','Wrap lines':'التفاف الأسطر','Close code view':'إغلاق عرض الكود',
'Answer (or A–D)':'الإجابة (أو A–D)','Previous / next question':'السؤال السابق / التالي','50:50 (practice)':'50:50 (في التدريب)','Mute sounds':'كتم الأصوات','This list':'هذه القائمة','Close':'إغلاق',
/* results */
'Outstanding!':'ممتاز جدًا!','Great job!':'عمل رائع!','Good. Keep practising.':'جيد. واصل التدريب.','Keep going. Review the explanations below.':'واصل. راجع الشروحات بالأسفل.','New best score!':'أفضل نتيجة جديدة!','Best streak':'أطول سلسلة',
'Retry this set':'أعد نفس المجموعة','Retry missed only':'أعد الأخطاء فقط','Review mistakes':'راجع الأخطاء','New quiz':'اختبار جديد','Topic breakdown':'حسب الموضوع','Review answers':'مراجعة الإجابات','Filter answers':'تصفية الإجابات',
'No unanswered questions.':'لا توجد أسئلة بلا إجابة.','No correct answers in this quiz.':'لا توجد إجابات صحيحة في هذا الاختبار.','Nothing wrong. Every answer was correct.':'لا أخطاء. كل الإجابات صحيحة.','You didn’t flag any questions in this quiz.':'لم تضع علامة على أي سؤال في هذا الاختبار.','No starred questions in this quiz.':'لا توجد أسئلة مميَّزة في هذا الاختبار.','No recurring questions in this quiz.':'لا توجد أسئلة متكررة في هذا الاختبار.','Nothing to show.':'لا شيء لعرضه.',
'(skipped)':'(متروك)','Your answer:':'إجابتك:','Correct answer:':'الإجابة الصحيحة:',
/* stats */
'Attempts':'المحاولات','Sessions logged':'الجلسات المسجَّلة','In retry queue':'في قائمة الإعادة','Drill retry queue':'تدرّب على قائمة الإعادة','Drill weakest lecture':'تدرّب على أضعف محاضرة','By lecture':'حسب المحاضرة','Recent sessions':'آخر الجلسات','No finished quizzes yet. Complete one and it will show up here.':'لا توجد اختبارات منتهية بعد. أكمل واحدًا ليظهر هنا.',
'Not started':'لم تبدأ','No best yet':'لا توجد أفضل نتيجة','Drill':'تدرّب','Weakest lectures':'أضعف المحاضرات','Drill my weakest lecture':'تدرّب على أضعف محاضرة','Finish a quiz to see which lectures need work.':'أنهِ اختبارًا لتعرف المحاضرات التي تحتاج إلى مراجعة.',
/* search */
'Search questions':'البحث في الأسئلة','Search questions, options, code, explanations':'ابحث في الأسئلة والاختيارات والكود والشروحات','Results':'النتائج','move':'تنقّل','drill matches':'تدرّب على النتائج','Drill matches':'تدرّب على النتائج','Explanation':'الشرح','No matches':'لا نتائج','Type to search. Try “override”, “ref” or “jagged”.':'اكتب للبحث. جرّب “override” أو “ref” أو “jagged”.',
/* saves, dialogs, messages */
'Quizzes in progress':'اختبارات لم تكتمل','Resume':'متابعة','Discard':'تجاهل','Discard saved quiz':'حذف الاختبار المحفوظ','Discard saved quiz?':'حذف الاختبار المحفوظ؟','This cannot be undone.':'لا يمكن التراجع عن ذلك.','Saved quiz discarded':'تم حذف الاختبار المحفوظ','Cancel':'إلغاء',
'Finish now?':'إنهاء الآن؟','Finish quiz':'إنهاء الاختبار','Progress saved. Resume any time.':'تم حفظ التقدّم. تابع في أي وقت.','Storage is full, so progress may not be saved. Discard old saved quizzes.':'مساحة التخزين ممتلئة وقد لا يُحفظ التقدّم. احذف الاختبارات المحفوظة القديمة.',
'No past-final questions in this topic. Turn off the filter or pick another topic.':'لا توجد أسئلة امتحانات نهائية في هذا الموضوع. أوقف الفلتر أو اختر موضوعًا آخر.','No questions here yet.':'لا توجد أسئلة هنا بعد.',
'Copy failed':'تعذّر النسخ','Copied':'تم النسخ','Code copied':'تم نسخ الكود','Finish a quiz first':'أنهِ اختبارًا أولًا','Showing your mistakes':'عرض أخطائك',
'The site seems to be lagging. Try the lightest theme.':'يبدو أن الموقع بطيء. جرّب أخف مظهر.','Dismiss':'إغلاق','Not now':'ليس الآن','Switched to smoother graphics (Settings → Graphics)':'تم التحويل إلى رسوميات أخف (الإعدادات ← الرسوميات)',
'Loading questions…':'جارٍ تحميل الأسئلة…','Could not load questions. Check your connection and try again.':'تعذّر تحميل الأسئلة. تحقّق من الاتصال وحاول مجددًا.','This copy needs a web server. To open the quiz straight from disk, use dist/cs-quiz-offline.html.':'هذه النسخة تحتاج إلى خادم ويب. لفتح الاختبار من الجهاز مباشرة استخدم dist/cs-quiz-offline.html.','Could not load the question bank.':'تعذّر تحميل بنك الأسئلة.','Retry':'إعادة المحاولة','Could not load your saved progress. Reload to try again.':'تعذّر تحميل تقدّمك المحفوظ. أعد تحميل الصفحة.',
'⚠️ Reset All Progress?':'⚠️ مسح كل التقدّم؟','This will permanently erase your saved quizzes, best scores, weak-question history, stars and stats. Your theme, graphics mode and text-size settings will be kept. This action cannot be undone.':'سيُمسح نهائيًا: الاختبارات المحفوظة، وأفضل النتائج، وسجل الأسئلة الضعيفة، والنجوم، والإحصائيات. ستبقى إعدادات المظهر والرسوميات وحجم الخط. لا يمكن التراجع.','Reset everything':'امسح كل شيء',
'⚠️ Factory reset?':'⚠️ إعادة ضبط المصنع؟','This erases everything this site has saved on this device: saved quizzes, best scores, stars, history and stats, plus your theme, graphics, text-size and sound settings and the tutorial. It reloads as if you were opening it for the first time. This action cannot be undone.':'سيُمسح كل ما حفظه الموقع على هذا الجهاز: الاختبارات المحفوظة، وأفضل النتائج، والنجوم، والسجل، والإحصائيات، وإعدادات المظهر والرسوميات وحجم الخط والصوت، والجولة التعريفية. ثم يُعاد تحميل الموقع كأنها أول زيارة. لا يمكن التراجع.','Factory reset':'إعادة ضبط المصنع',
/* tutorial */
'Change the language':'غيّر اللغة','Use this button any time to switch between English and العربية. You can also do it in Settings. Questions, code and answers stay as written.':'استخدم هذا الزر في أي وقت للتبديل بين English والعربية. يمكنك أيضًا تغيير اللغة من الإعدادات. تبقى الأسئلة والأكواد والإجابات كما هي.',
'Skip tutorial':'تخطّي الجولة','Got it':'فهمت','Pick a topic':'اختر موضوعًا','Choose a lecture, All Lectures, or one of the extra practice tabs. Your best score shows on each card.':'اختر محاضرة، أو كل المحاضرات، أو إحدى مجموعات التدريب الإضافية. تظهر أفضل نتيجة لك على كل بطاقة.',
'Practice or Exam':'تدريب أم امتحان','Practice shows each answer straight away. Exam saves them for the end, but with animations on, a right first pick still sets off confetti.':'التدريب يُظهر الإجابة فورًا. الامتحان يؤجلها للنهاية، لكن مع تفعيل الحركات تظهر القصاصات الملوّنة إذا كان اختيارك الأول صحيحًا.',
'Start your quiz':'ابدأ اختبارك','Questions keep their original order unless you switch shuffle on. You can also pick past final-exam questions only. Keys: 1–4 answer, ← → move, F flag.':'تبقى الأسئلة بترتيبها الأصلي ما لم تفعّل الخلط. يمكنك أيضًا اختيار أسئلة الامتحانات النهائية السابقة فقط. المفاتيح: 1–4 للإجابة، ← → للتنقل، F علامة.',
'Switch themes':'غيّر المظهر','Pick Fusion, Fusion Dark, Midnight, Daylight, or the flat Light, Dark and AMOLED Black.':'اختر فيوجن، أو فيوجن داكن، أو منتصف الليل، أو ضوء النهار، أو المظاهر المسطّحة: فاتح وداكن وأسود AMOLED.',
'Drag around the wheel to change the accent colour in every theme. Original blue switches to blue.':'اسحب حول العجلة لتغيير لون التمييز في كل المظاهر. «الأزرق الأصلي» يعيد اللون الأزرق.',
'Performance tip':'نصيحة للأداء','Glass themes like this one look great but cost more power.':'المظاهر الزجاجية مثل هذا جميلة لكنها تستهلك طاقة أكثر.',
'⚠️ Themes other than the flat ones (Light, Dark, AMOLED Black) use heavier visual effects that may reduce frame rates or increase battery usage on mobile and low-end devices. Dark (Full graphics) is recommended for best performance.':'⚠️ المظاهر غير المسطّحة (أي غير الفاتح والداكن وأسود AMOLED) تستخدم مؤثرات أثقل قد تقلّل سلاسة العرض أو تزيد استهلاك البطارية على الهواتف والأجهزة الضعيفة. للحصول على أفضل أداء ننصح بالمظهر الداكن (رسوميات كاملة).',
'Use A− and A+ to resize all text, including settings and code blocks. Code views also have their own size buttons.':'استخدم A− و A+ لتغيير حجم كل النصوص، بما فيها الإعدادات والكود. وعرض الكود له أزرار حجم خاصة.',
'Install it like an app':'ثبّته كتطبيق','Tap Install App here to add it to your PC or phone home screen (or use the install icon in the Chrome/Edge address bar). On iPhone: Share, then Add to Home Screen. It then works offline.':'اضغط «تثبيت التطبيق» لإضافته إلى الحاسوب أو شاشة الهاتف الرئيسية (أو استخدم أيقونة التثبيت في شريط عنوان Chrome/Edge). على iPhone: مشاركة ثم إضافة إلى الشاشة الرئيسية. بعدها يعمل دون إنترنت.',
};

/* strings with changing parts; T() translates a captured part again */
const P=[
[/^(\d[\d,]*) multiple-choice questions for Programming Language \(CSE 141\)\. Pick a topic, set up your quiz and start\.$/,'$1 سؤال اختيار من متعدد في لغة البرمجة (CSE 141). اختر موضوعًا، وجهّز اختبارك، وابدأ.'],
[/^multiple-choice questions for Programming Language \(CSE 141\)\. Pick a topic, set up your quiz and start\.$/,'سؤال اختيار من متعدد في لغة البرمجة (CSE 141). اختر موضوعًا، وجهّز اختبارك، وابدأ.'],
[/^Keys: 1–4 or A–D answer, ← → move, F flag, S star(, H 50:50)?, V view code, \/ search, M mute, \? all keys$/,(m,h)=>'المفاتيح: 1–4 أو A–D للإجابة، ← → للتنقل، F علامة، S نجمة'+(h?'، H للحذف 50:50':'')+'، V عرض الكود، / بحث، M كتم، ? كل المفاتيح'],
[/^Lec (\d+)$/,'محاضرة $1'],[/^Lec (\d+): (.*)$/,'محاضرة $1: $2'],[/^Lec (\d+) drill$/,'تدريب محاضرة $1'],[/^(.+) drill$/,(m,a)=>'تدريب: '+T(a)],
[/^Practise (.+)$/,(m,a)=>'تدرّب على '+T(a)],
[/^(\d[\d,]*) (?:questions?)$/,'$1 سؤال'],[/^(\d[\d,]*) questions to fix$/,'$1 سؤال للمراجعة'],[/^1 question to fix$/,'سؤال واحد للمراجعة'],
[/^(\d[\d,]*) repeated questions?$/,'$1 سؤال متكرر'],[/^(\d+)% of the bank mastered$/,'أتقنت $1% من البنك'],
[/^Best (\d+)%$/,'الأفضل $1%'],[/^Best$/,'الأفضل'],[/^Last (.+)$/,'آخر مرة $1'],[/^(\d+)% accuracy$/,'الدقة $1%'],[/^(\d+)\/(\d+) seen$/,'شوهد $1/$2'],
[/^Start (exam|practice) · (\d+) questions?$/,(m,a,n)=>(a==='exam'?'ابدأ الامتحان':'ابدأ التدريب')+' · '+n+' سؤال'],
[/^of (\d+)$/,'من $1'],[/^(\d+) of (\d+)$/,'$1 من $2'],
[/^You chose ([A-D])$/,'اخترت $1'],[/^Option ([A-D])$/,'الاختيار $1'],
[/^Question (\d+)((?:, [a-z]+)*)$/,(m,n,f)=>'السؤال '+n+f.replace(/, ([a-z]+)/g,(x,w)=>'، '+({unanswered:'بلا إجابة',answered:'تمت الإجابة',correct:'صحيحة',wrong:'خاطئة',flagged:'عليها علامة',starred:'مميَّزة'}[w]||w))],
[/^(Unanswered|Correct|Wrong|Flagged|Starred|Recurring|All) \((\d+)\)$/,(m,a,n)=>T(a)+' ('+n+')'],
[/^(\d+) \/ (\d+) answered$/,'أُجيب $1 / $2'],[/^(\d+)\/(\d+) answered$/,'أُجيب $1/$2'],[/^(\d+) of (\d+) answered, (\d+) percent$/,'أُجيب $1 من $2، بنسبة $3%'],
[/^(Exam|Practice) mode$/,(m,a)=>'وضع ال'+(a==='Exam'?'امتحان':'تدريب')],
[/^This question appears (\d+) times in the bank$/,'يتكرر هذا السؤال $1 مرات في البنك'],[/^This question appeared in the (.+) exam$/,(m,a)=>'ورد هذا السؤال في امتحان '+T(a)],
[/^Show (\d+) more \((\d+) left\)$/,'عرض $1 أخرى (متبقٍ $2)'],
[/^Score (\d+) percent$/,'النتيجة $1%'],[/^Mastery (\d+) percent$/,'الإتقان $1%'],
[/^(\d+) of (\d+) correct, (.+), (exam|practice) mode(\.?)$/,(m,c,n,l,md,d)=>c+' من '+n+' صحيحة، '+T(l)+'، وضع '+(md==='exam'?'الامتحان':'التدريب')+d],
[/^([\d,]+) of ([\d,]+) questions answered correctly at least once$/,'أجبت $1 من $2 سؤالًا إجابة صحيحة مرة على الأقل'],
[/^(\d+) attempts$/,'$1 محاولة'],
[/^(\d+) match(?:es)? in (\d+) topics?(, showing first (\d+))?$/,(m,a,b,c,d)=>a+' نتيجة في '+b+' موضوع'+(d?'، تظهر أول '+d:'')],
[/^([\d,]+) questions: options, code and explanations$/,'$1 سؤال: الاختيارات والكود والشروحات'],[/^Drill (\d+) match(?:es)?$/,'تدرّب على $1 نتيجة'],[/^Nothing found for “(.*)”\.$/,'لا نتائج لـ “$1”.'],[/^Search “(.*)”$/,'بحث “$1”'],
[/^(\d+) questions? (?:is|are) still unanswered\. Unanswered questions count as skipped\.$/,'بقي $1 سؤال بلا إجابة. تُحسب الأسئلة غير المُجابة متروكة.'],
[/^Oldest saved quiz removed: (.*)$/,(m,a)=>'حُذف أقدم اختبار محفوظ: '+T(a)],
[/^Switched to (.+)$/,(m,a)=>'تم التبديل إلى '+T(a)],[/^Switch to (.+)$/,(m,a)=>'التبديل إلى '+T(a)],[/^Keep (.+)$/,(m,a)=>'البقاء على '+T(a)],
[/^(.+) is a heavier theme$/,(m,a)=>'مظهر «'+T(a)+'» أثقل'],
[/^It uses (the most|more) blur, glow and movement than (.+)\. On phones and older computers it can:$/,(m,q,a)=>'يستخدم تمويهًا وتوهجًا وحركة '+(q==='more'?'أكثر':'أكثر من أي مظهر آخر، أكثر')+' من «'+T(a)+'». على الهواتف والحواسيب القديمة قد:'],
[/^Auto picked: (Full|Balanced|Lite)$/,(m,a)=>'اختار الوضع التلقائي: '+T(a)],
[/^Turned (\d+)° from the original$/,'مُدار $1° عن الأصلي'],[/^(\d+) degrees from the original$/,'$1 درجة عن الأصلي'],
[/^(Exam|Practice), (.+)$/,(m,a,b)=>T(a)+'، '+b],
[/^(\d+) in a row$/,'$1 على التوالي'],[/^(\d+)% complete$/,'اكتمل $1%'],
];
const own=k=>Object.prototype.hasOwnProperty.call(D,k);
function T(s){
  const k=String(s).replace(/\s+/g,' ').trim();
  if(!k||!/[A-Za-z]/.test(k))return s;
  let out=null;
  if(own(k))out=D[k];
  else for(const[rx,to]of P)if(rx.test(k)){out=k.replace(rx,to);break}
  if(out===null)for(const[sep,ar]of[[' · ',' · '],[', ','، ']]){
    const a=k.split(sep);if(a.length<2)continue;
    const b=a.map(T);if(b.some((x,i)=>x!==a[i])){out=b.join(ar);break}}
  if(out===null||out===k)return s;
  out=out.replace(/C#/g,'C#\u200E');   /* keeps the # after the C inside Arabic */
  const m=/^(\s*)[\s\S]*?(\s*)$/.exec(s);return m[1]+out+m[2];
}

/* course content stays exactly as written; the small labels inside it are still ours */
const CONTENT='code,pre,kbd,textarea,script,style,.tx,.qcard h2,.xa,.xr,.st1,.st2,.rv summary,.rv .body p';
const skip=(el,s)=>{if(!el)return true;const c=el.closest(CONTENT);return!!c&&!el.matches('em,.l')&&!/^\s*\(skipped\)\s*$/.test(s)};
const ATTRS=['aria-label','title','placeholder','data-tip','aria-valuetext','alt'];
const SEL=ATTRS.map(a=>'['+a+']').join(',');
function text(n){
  if(n.nodeValue!==n._out)n._src=n.nodeValue;   /* the app wrote something new */
  const el=n.parentElement;let v=n._src;
  if(lang==='ar'&&!skip(el,v))v=el.matches('.intro h1>span')&&v==='to'?'للتدرّب':T(v);
  n._out=v;if(n.nodeValue!==v)n.nodeValue=v;
}
function attr(el,a){
  if(!el.hasAttribute(a))return;
  const cur=el.getAttribute(a),m=el._i18n||(el._i18n={}),r=m[a]||(m[a]={});
  if(cur!==r.out)r.src=cur;
  const v=lang==='ar'&&!el.closest('code,pre')?T(r.src):r.src;
  r.out=v;if(cur!==v)el.setAttribute(a,v);
}
const attrs=el=>ATTRS.forEach(a=>attr(el,a));
function walk(n){
  if(n.nodeType===3){text(n);return}
  if(n.nodeType!==1)return;
  if(n.matches(SEL))attrs(n);
  n.querySelectorAll(SEL).forEach(attrs);
  const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);let t;while((t=w.nextNode()))text(t);
}
const mo=new MutationObserver(list=>{for(const m of list){
  if(m.type==='childList')m.addedNodes.forEach(walk);
  else if(m.type==='characterData')text(m.target);
  else attr(m.target,m.attributeName)}});
const watch=()=>mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});

/* the page is only watched while Arabic is on, so English costs nothing */
let fontAsked=false;
const marks=()=>document.querySelectorAll('[data-lang]').forEach(x=>{const on=String(x.dataset.lang===lang);if(x.getAttribute('aria-pressed')!==on)x.setAttribute('aria-pressed',on)});
function paint(){
  const ar=lang==='ar';
  root.lang=ar?'ar':'en';root.dir=ar?'rtl':'ltr';
  mo.disconnect();walk(document.body);
  if(ar)watch();
  marks();
  const b=document.getElementById('lng');
  if(b){b.textContent=ar?'EN':'ع';const l=ar?'Switch to English':'التبديل إلى العربية';b.title=l;b.setAttribute('aria-label',l);b.lang=ar?'en':'ar'}
}
function setLang(v){lang=v;try{localStorage.setItem(KEY,v)}catch(e){}paint();dispatchEvent(new Event('resize'))}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#lng,[data-lang]');if(t&&t!==root)setLang(t.id==='lng'?(lang==='ar'?'en':'ar'):t.dataset.lang)});
/* Settings is rebuilt each time it opens: mark the current choice as it appears, in either language */
new MutationObserver(l=>{if(l.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&n.querySelector('[data-lang]'))))marks()}).observe(document.body,{childList:true});
/* another tab changed the language */
addEventListener('storage',e=>{if(e.key===KEY||e.key===null){const v=get();if(v!==lang){lang=v;paint()}}});
paint();
})();
