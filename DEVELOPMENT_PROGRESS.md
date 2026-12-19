# ROVANT V42 · سجل التطوير المحلي
الفرع `feature/v42-graphics-overhaul`، أساسه آخر لقطة محلية V41 في `5e3fa3b` فوق `9fa0d1d`. بقي main المحلي عند `1944f29` وorigin/main عند `715adb9`. لا رفع أو دمج.
التشغيل من الجذر بالأمر `python3 -m http.server 8060 --bind 127.0.0.1` ثم فتح http://127.0.0.1:8060/ . يستخدم المشروع Three.js r160 محلياً.
عند الاستكمال افحص git status وgit log والفقرة الأخيرة هنا. الترتيب المتبقي بعد أي مرحلة يتبع الأرقام التالية.

## 01 · توثيق الأساس
فحص Git وملفات التشغيل واختلافات التجربة المحلية. كانت واجهة المعركة الجديدة والبوصلة والانبطاح والرمي وتعديلات الكاميرا غير محفوظة. ضُمّت في لقطة الأساس كما هي مع battle-ui.js وscenery.js. بقيت تسمية مؤيد والتاج على النموذج الأساسي خلافاً للمطلوب، وثلاث درجات فقط. لا يوجد نموذج بشري مرخّص جاهز في المشروع. عدد البيوت في Low وMedium وHigh هو 213 و215 و215. بقيت 35 شخصية آلية و12 جسراً و7 طرازات سيارات. يوجد 22 تجمعاً و36 منشأة. أعلى عينة في فحص العالم 460 م.
جرى تشغيل Chromium 156 مع SwiftShader عند 960×540 على Medium وحفظ عشر لقطات وزواياها في work/v42/reference وcameras.json. متوسط 12 إطاراً متزامناً مع قراءة GPU هو 1034.43 ms، 852 طلب رسم و378488 مثلثاً في آخر عينة. لا أخطاء مسجلة. هذا قياس مختبر برمجي. لا يختبر RTX أو هاتفاً حقيقياً. مساحة الاختبار الأولى هي مربع العاصمة x,z من -250 إلى +250، واختبار المياه مستقل عند الجسر الغربي. الخطوة التالية السماء ثم الضوء والأرض والجبال والنباتات والمياه والشخصية والمباني والجودة والأداء والاختبارات والتسليم.

## 02 Sky | animate licensed daylight cloud cover across the archipelago
تجربة 500×500 م داخل العاصمة من الكاميرا 04 في Chromium. فُحصت الخامة المحلية ومرحلة التحميل وWebGL. شمس مستقلة وغيوم متحركة وخط أفق جوي. التالي ظلال قريبة وإضاءة.

الملفات: scenery.js world.js surfaces.js main.js textures/day.webp ASSETS_LICENSES.md offline.js

## 03 Lighting | stable near-field PCF, contact shadow and daylight exposure
تم فحص 04 و06 و10 على Medium. ظهرت ظلال السقف والأشجار وتحسن تدرج السماء. رُفع الضوء المرتد قليلاً لتفاصيل الخشب. لم نعتمد CSM أو SSAO بسبب كلفة التمريرات الإضافية، وخصصنا إضاءة البيئة للجودتين الأعلى. التالي الخامات.

الملفات: lighting.js main.js scenery.js world.js offline.js

## 04 Terrain | blend slopes, fields, beaches and road shoulders
فحص 09 و04 و02 داخل اللعبة مع أطلس سبع خامات وتفاصيل سطحية. بقيت القمم مخروطيّة وتتطلب تنويع التضاريس. التالي الجبال.

الملفات: terrain.js surfaces.js world.js offline.js ASSETS_LICENSES.md textures/terrain.webp textures/field-normal.webp

## 05 Mountains | cut branching ridges and texture outcrops
نجح tests/world.mjs على Low وMedium وHigh مع قمة 460 م و12 جسراً و215 بيتاً في Medium. فحص كاميرا 04 و02 بلا أخطاء WebGL. التالي تجديد الغطاء النباتي.

الملفات: world.js terrain.js offline.js surfaces.js textures/cliff.webp ASSETS_LICENSES.md

## 06 Forest | six seeded branch models, near meadow and distant canopy LOD
استخدمت ستة نماذج إجرائية مع لحاء وأوراق ورياح خفيفة، ودفعات للعشب والزهور والحصى. فحص 04 و03 و09 ثم مراجعة 04 و03 لتقليل خطوط الأطلس وزيادة الأشجار على السفوح. نجح اختبار العالم قبل تنقيح السفوح. التالي المياه.

الملفات: world.js terrain.js vegetation.js scenery.js offline.js surfaces.js textures/bark.webp ASSETS_LICENSES.md

## 07 Water | moving wave normals, sunlight and shallow river shelves
مشهد 05 و08 بلا أخطاء. عدّلت اتجاه التموجات لتخفيف التكرار البعيد. الضفاف تقريبية للأنهار والبحيرات، البحر بلا خريطة أعماق. التالي الشخصية.

الملفات: water.js offline.js world.js

## 08 Scout | field uniform, headphones, cap and distance-driven procedural gait
لقطة 04 و05 سليمة. طوّرت الهيكل المفصلي الحالي مع الذراعين والحقيبة والقبعة والانحناء والهبوط. حل إجرائي جزئي، يلزم نموذج بشري مرخص وحركات متوافقة لاستبداله بهيكل عظمي وAnimationMixer ومعالجة تثبيت الأقدام. التالي العمران.

الملفات: player.js enemies.js main.js index.html

## 09 Architecture | local PBR road and room surfaces, entry lighting and street furniture
فحص 04 و06 و07 و10 فعلياً. ظهر الخشب في المناطق الداخلية داكناً فرُفعت إضاءته الذاتية قليلاً. أضيفت أحواض وزهور ومقاعد وعبور في العاصمة دون حواجز تصادم جديدة. التالي الجودة.

الملفات: housing.js offline.js surfaces.js world.js ASSETS_LICENSES.md textures/asphalt.webp textures/bark.webp textures/bricks.webp textures/cliff.webp textures/day.webp textures/field-normal.webp textures/oak.webp textures/road-normal.webp textures/stucco.webp textures/terrain.webp textures/tiles.webp

## 10 Profiles | scalable textures, forests, terrain, shadows, water and Ultra
تشغيل المستويات الأربعة بكروميوم. أظهر Low عند 640×360 سطح رسم 544×306 بلا أطلس ظل و213 منزلاً، وHigh وUltra حجم 640×360 و215 منزلاً مع ظلال. خصائص العالم تُقرأ عند بدء الجولة. التالي قياس الموارد وتحسينها.

الملفات: profiles.js index.html offline.js surfaces.js terrain.js world.js

## 11 Performance | pool pickups, instance house colours, compact doors, release detached resources and add admin telemetry
اختُبرت خمس عودات متتالية في Medium عند 640×360 في نسخة تحسين الموارد قبل ضغط ألواح الأبواب. بقيت 10 هندسات و0 خامات و0 أهداف ظل و159 مستمعاً في اللوبي. ارتفع JS Heap بعد GC من 6.27 إلى 6.88 MiB. لا فقدان للسياق ولا دليل حاسم لسبب إغلاق التبويب. نجح اختبار العالم والمركبات بعد دمج الأبواب في المستويات الأربعة. لوحة الأداء من F8 ثم الأداء. التالي مراجعة اللقطات وفحص اللعب الأوفلاين.

الملفات: enemies.js inventory.js main.js performance.js player.js world.js offline.js housing.js tests/world.mjs tests/visual/cycles.py tests/visual/measure.py tests/visual/cameras.json

## 12 · التحقق الميداني والمراجعة البصرية
اجتازت الدرجات الأربع اختبارات المنازل والأبواب واللوت والجسور والمركبات. نجحت الحركة وتبديل المنظور وقيادة السيارة، وتغيير موقع بيت وزاويته وحفظه والتراجع، وإظهار لوحة الأداء وإخفاؤها، والاحتفال والتخطي وتذكر Ultra. في Chromium بعد قطع الشبكة نجح اختبار اللمس الأفقي 844×390 والكمبيوتر 1024×576 على مسار /v42/. قائمة التخزين المحلية تضم 41 مدخلاً. تم قياس 100 إطار في جلسة منفصلة لكل نسخة لإظهار المتوسط و1% Low في V42_QA.md.
ركّز التنقيح الأخير على تقليل كلفة نماذج الشجر والظلال، وإخفاء تكرار بلاطات العشب، وضبط عمق السماء أمام القمم في المنظر الجوي. تحققت المحاكاة من القفز والانبطاح والمشي الجانبي وارتفاعات الحواف في خمس نقاط انتقال. تم التحقق من مواضع وزوايا ودقة أزواج الصور العشرة. تفاصيل أوامر إعادة الاختبار في README.md.

## 12 Review | verify matched views, offline controls and traversal, refine skyline and shading
نجحت المطابقة الآلية للكاميرات وقياس 100 إطار لكل نسخة. متوسط زمن الإطار في SwiftShader صار 945.91 بدلاً من 1063.38 ملّي ثانية. لا يمثل الاختبار عتادًا حقيقيًا مستهدفًا. بقيت الشخصية الإجرائية ومزج مستويات التفاصيل وعمق الماء جزئية. التالي تجهيز الحزمة المحلية.

الملفات: README.md editor.js lighting.js main.js offline.js scenery.js terrain.js vegetation.js world.js tests/offline-assets.mjs tests/traversal.mjs tests/visual/benchmark.py tests/visual/gameplay.py tests/visual/validate.py

## 13 Preview | document measured V42 results and remaining art and hardware checks
آخر مرحلة مكتملة هي تجهيز التجربة المحلية القابلة للتنزيل ضمن المعاينة الخاصة. V42_QA.md يلخّص القياسات والموارد والعوائق. بقيت معاينة العتاد الحقيقي واختبار طويل وتطوير الحركة وتنعيم الانتقالات. لاستكمال العمل افحص الفرع والحالة وآخر التزام ثم شغّل الخادم كما في README.md. لا دمج أو رفع. صور الاختبار محفوظة منفصلة عن المصدر في حزمة review.zip. يمكن استعادة الفرع من الحزمة المحلية بالأمر git clone -b feature/v42-graphics-overhaul ROVANT-V42.bundle rovant-v42.

الملفات: V42_QA.md

# ROVANT V43
فرع feature/v43-environment-upgrade. الأساس V42 عند 8b15d4b بحالة نظيفة، محفوظ في فرعه وحزمة V42.zip. يستخدم نفس طريقة التشغيل الموضحة في README.md. كل مرحلة أدناه تضيف اختبارات وملفات ونقطة استكمال. لا نشر ولا دفع.

## V43.00 | Preserve V42 and register profile and ridgeline cameras
مقارنة 12 زاوية ودقة 960×540 وMedium. أشارت لقطة الدوار إلى قمم منفصلة ومروج خالية وتكرار أسطح البيوت. المرجع فيه سفوح متصلة، غطاء نباتي متفاوت وشخصية أنحف. التالي إعادة تشكيل الجبال دون تعديل شبكة الطرق.

الملفات: index.html offline.js tests/visual/measure.py tests/visual/cameras.json

## V43.01 | Fold northern range and blend rock across three axes
مراجعة 04 و02 و12 من الدوار والقمم. حقل ارتفاع موحد مع حماية الطرق والأساسات، وصخور ثلاثية الإسقاط. فحص العالم نجح على المستويات الأربعة. عُدّلت تعرجات القمة بعد عينة 454م وستُعاد القراءة النهائية. التالي الأرض.

الملفات: world.js relief.js terrain.js offline.js

## V43.02 | Layer roughness, soil trails and wind-blown meadow ribbons
اختبرت صور الأرض والغابة والدوار دون أخطاء. خفّضت سمك النصل وصفرة العشب بعد المراجعة. التالي الغابات.

الملفات: ASSETS_LICENSES.md offline.js surfaces.js terrain.js world.js meadow.js textures/rough.webp

## V43.03 | Give forest belts alpine, orchard, fir and thicket silhouettes
رُسمت الغابة والدوار والأرض في Chromium على MEDIUM مع 215 بيتاً بلا أخطاء. عشرة نماذج بمستويي هندسة. سيُفحص عددها داخل الجولة. التالي الشخصية.

الملفات: vegetation.js world.js tests/visual/gameplay.py

## V43.04 | Skin the MakeHuman scout and blend gait cycles by travelled distance
عمل نموذج GLB مستقل للشخصية مع خمسة مقاطع مدمجة في AnimationMixer. أصلحت امتداد أصابع القفاز بعد مراجعة الخلف والجانب، وأعدت التصوير. نجح جرد أوفلاين 49 ملفاً. الزحف وتصويب اليدين تقريبيان ولا يوجد IK. التالي تفاصيل الحي.

الملفات: avatar.js player.js main.js enemies.js vendor/utils/BufferGeometryUtils.js vendor/utils/SkeletonUtils.js vendor/loaders/GLTFLoader.js models/scout.glb offline.js ASSETS_LICENSES.md tests/offline-assets.mjs tests/visual/gameplay.py

## V43.05 | Equip urban plots, open crossings and walkable street edges
فحص الدوار والطريق والغرفة. اجتازت الجسور والبيوت والسيارات اختبارات Node. ضيّقت الأرصفة بعد ملاحظة عجلة على الحافة وسأعيد الاختبار. حافظت على أماكن الوقوف. التالي الإضاءة.

الملفات: housing.js world.js

## V43.06 | Balance sky fill, local shadows and vehicle grounding
تصحيح اسم لقطة الظل إلى 10-light وإعادة اختبارها مع الغرفة بنجاح. لا أخطاء WebGL. التالي الماء ثم التقاطعات والسيارات والأسلحة حسب طلب المتابعة.

الملفات: main.js lighting.js world.js

## V43.07 | Reflect the drifting sky, sample stream depth and dress banks
تحميل الماء والجسر بنجاح. الانعكاس تقريب للسماء والأفق. الشفافية حسب عمق النهر وتقدير الساحل وليست قياساً كاملاً لقاع البحر. التالي فصل مساحات الإسفلت.

الملفات: water.js world.js

## V43.07a | Cover every map corner before the first zone contraction
32 محاكاة كاملة، الزوايا الأربع آمنة قبل التقلص، 7 مراحل متداخلة حتى 40 م. الجدار أعلى من القمم. التالي الطرق.

الملفات: safezone.js world.js atlas.js tests/zone.mjs

## V43.07b | Clip rural links to existing carriageways and round exposed corners
نجح فحص 118679 مثلثاً و30724 نقطة جانبية على الوصلات. لا ازدواج في العينات المفحوصة. التالي المركبات والأسلحة.

الملفات: junctions.js world.js offline.js tests/roads.mjs

## V43.07c | Batch vehicle trim, profiled wheels and reflective glazing
نجحت الطرازات السبعة وفحص Chromium عند التقاطع والسيارة من نفس مكان V42. التالي معدات اللاعب.

الملفات: workshop.js coachwork.js vehicles.js offline.js

## V43.07d | Give the arsenal distinct finishes, stocks, sights and glove poses
اختبرت الهندسة لـ25 سلاحاً في أربع حالات للمنظار. راجعت أول صور المسدس وM4 وأملت السلاح جانبياً أثناء المشي لإظهار التفاصيل. التالي تحسين الذاكرة.

الملفات: weapons.js player.js tests/armory.mjs

## V43.08 | Share tank geometry and thin distant animated bot index buffers
تطابقت 12 زاوية بلا خطأ WebGL. تراوح الرسم من 584 إلى 554 طلباً، وزاد الزمن الأولي من 1080 إلى 1369 مللي ثانية على SwiftShader. اختبار العودة للّوبي جارٍ. التالي مراجعة كلفة المساحات البعيدة.

الملفات: main.js avatar.js enemies.js housing.js vegetation.js offline.js

## V43.09 | Limit repeated terrain shading and distant sampling across all islands
خففت قراءة خرائط الخشونة والنتوء على البعد وطبقات العشب ومثلثات البحر. نجحت لقطات متوسطة إضافية وتشغيل HIGH وULTRA في المتصفح بلا أخطاء. اكتمل قبلها اختبار خمس جولات مع ارتفاع heap في اللوبي من 6.97 إلى 7.72 MiB. تغيير كلفة الرسم فقط، دون خفض عدد البيوت أو البوتات. التالي التحقق الأخير.

الملفات: meadow.js offline.js terrain.js world.js

## V43.10 | Validate sixteen camera pairs and capture reproducible QA steps
تماثلت الإحداثيات والاتجاهات وFOV والدقة في 16 زوجًا دون أخطاء. نجحت العودة للّوبي خمس مرات والأوفلاين باللمس والكمبيوتر والإعدادات والفوز والتخطي والأدمن. عينة MEDIUM الأخيرة 1316.46 مقابل 1080.22 مللي ثانية على SwiftShader. التالي حزم المشروع والتقرير.

الملفات: ASSETS_LICENSES.md tests/visual/measure.py tests/visual/RUN_V43.md tests/visual/validate_details.py

## V43.11 | Record release measurements, limitations and resumption point
تسليم محلي على feature/v43-environment-upgrade من 8b15d4b. رابط اللعبة الخاص على المنفذ 3000 بالمسار /v43/ وصفحة المقارنة والتنزيل /v43-review/. تم اختبار عرض التقرير عند 1280 و390 بكسل. للتشغيل من الجذر python -m http.server 8080 --bind 127.0.0.1. راجع V43_QA.md وtests/visual/RUN_V43.md. نقطة الاستكمال قياس HIGH على بطاقة فعلية واختبار لمس فعلي وتنعيم إمساك الأسلحة والقدمين. لم يتم نشر أو دمج أو رفع التغييرات.

الملفات: V43_QA.md

## V43.12 | Decode the lighter startup poster atomically and defer world loading
فرع feature/v43-lobby-wardrobe انطلاقاً من e9fc9a0. تم اختبار تأخير الصورة وحجبها في Chromium، بقي الشعار حتى اكتمال الصورة ودخل اللوبي في الحالتين. اجتاز فحص ملفات الأوفلاين. التالي تخصيص ملابس المجسم.

الملفات: textures/arrival.webp index.html main.js style.css offline.js ASSETS_LICENSES.md

## V43.13 | Add garment masks, woven camouflage, webbing and eyewear to Scout
تم التأكد من تطابق مواقع الرؤوس والألوان والمثلثات وأوزان العظام في النموذج قبل إضافة قناع الملابس وبعده. عاينت الطقم على المجسم داخل Chromium مع WebGL، وصححت اتجاه الشعار. التالي دمج الخزانة في اللوبي والجولة.

الملفات: avatar.js fieldwear.js offline.js models/scout.glb ASSETS_LICENSES.md

## V43.14 | Launch an interactive hangar and persist cosmetic outfits across matches
اللوبي متاح على feature/v43-lobby-wardrobe. معاينة فعلية وتدوير وتكبير و٤ أطقم و٥ قطع و٣ أنماط ونظارات وسترة. اجتاز wardrobe.py وgameplay.py وفحص الأوفلاين على Chromium مع محاكاة اللمس. تم التحقق من ٣٥ بوت ومن حفظ الزي عند إعادة التحميل ونقله للمباراة دون تغيير التخصص. التالي تجهيز المركبات الميدانية. التشغيل عبر python -m http.server 8080 من جذر المشروع.

الملفات: index.html interface.js main.js offline.js style.css hangar.js lobby.css lobby.js tests/visual/wardrobe.py

## V43.15 | Build five weathered off-road vehicles, a six-wheel chassis and seated driver poses
استُخدمت صور المستخدم الخمس مرجعاً فقط. Nomad باغي وRoyal شاحنة ست عجلات وRanger دفع رباعي وAtlas فان وDune بيك أب. بقي Falcon وVolt. اختبارات vehicles وworld وtraversal وroads وzone وarmory وgameplay ناجحة. التقط motorpool عشر لقطات من المواقف الفعلية بعد ثلاث جولات مراجعة في Chromium وSwiftShader. تم التحقق من الجلوس والنزول وعدم ظهور أخطاء WebGL. الأداء على هاتف فعلي غير مقاس. اللمسات تقريبية ووضع اليدين يحسب عند الجلوس. التالي إنهاء فحص الأوفلاين ودورات العودة للّوبي.

الملفات: ASSETS_LICENSES.md coachwork.js expedition.js main.js offline.js vehicles.js tests/vehicles.mjs tests/visual/RUN_V43.md tests/visual/motorpool.py

## V43.16 | Verify offline play and five lobby returns, guard against partial poster display
الفرع feature/v43-lobby-wardrobe. اختُبرت نسخة اللعبة f524eb1 على Chromium 156 باستخدام SwiftShader. اجتاز اختبار تأخير الصورة وحجبها وبدء المباراة أوفلاين على الكمبيوتر ومحاكاة اللمس مع الإعدادات والخريطة والمحرّر. خمس دورات مباراة ولوبي على LOW بنافذة 512×288 دون أخطاء WebGL أو فقدان للسياق. عند كل عودة 7 هندسات و2 خامات و169 مستمعاً. ذاكرة اللوبي بعد جمع المهملات 7.46 ثم 7.64 ثم 7.74 ثم 7.98 ثم 8.10 MiB. يلزم اختبار أطول على جهاز حقيقي لتقييم النمو والأداء. تعليمات الإعادة في tests/visual/RUN_V43.md. لا دمج أو نشر.

الملفات: tests/visual/arrival.py tests/visual/RUN_V43.md
