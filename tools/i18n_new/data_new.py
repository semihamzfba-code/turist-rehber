import json
L=['pl','uk','ar','nl']
ph={
'p01':["Dzień dobry / Cześć","Добрий день / Привіт","مرحبا","Hallo"],
'p02':["Dzień dobry (rano)","Доброго ранку","صباح الخير","Goedemorgen"],
'p03':["Dobry wieczór","Добрий вечір","مساء الخير","Goedenavond"],
'p04':["Dziękuję","Дякую","شكرا لك","Dank u wel"],
'p05':["Proszę","Будь ласка","من فضلك","Alstublieft"],
'p06':["Tak / Nie","Так / Ні","نعم / لا","Ja / Nee"],
'p07':["Przepraszam","Вибачте","عفوا / آسف","Pardon / Sorry"],
'p08':["Nie rozumiem","Я не розумію","لا أفهم","Ik begrijp het niet"],
'p09':["Czy mówi Pan/Pani po angielsku?","Ви говорите англійською?","هل تتحدث الإنجليزية؟","Spreekt u Engels?"],
'p10':["Do widzenia","До побачення","مع السلامة","Tot ziens"],
'p11':["Czy jest menu?","Чи є меню?","هل لديكم قائمة طعام؟","Heeft u een menu?"],
'p12':["Ile to kosztuje?","Скільки це коштує?","كم سعر هذا؟","Hoeveel kost dit?"],
'p13':["Wodę, poproszę","Воду, будь ласка","ماء من فضلك","Water, alstublieft"],
'p14':["Rachunek, poproszę","Рахунок, будь ласка","الحساب من فضلك","De rekening, alstublieft"],
'p15':["Czy macie dania wegetariańskie?","Чи є у вас вегетаріанські страви?","هل لديكم أطباق نباتية؟","Heeft u vegetarische gerechten?"],
'p16':["Mam alergię na orzeszki ziemne","У мене алергія на арахіс","لدي حساسية من الفول السوداني","Ik ben allergisch voor pinda's"],
'p17':["Chcę jechać na lotnisko","Я хочу поїхати до аеропорту","أريد الذهاب إلى المطار","Ik wil naar het vliegveld"],
'p18':["Proszę włączyć taksometr","Увімкніть, будь ласка, лічильник","شغّل العداد من فضلك","Zet de taximeter aan, alstublieft"],
'p19':["Czy może się Pan/Pani tu zatrzymać?","Чи можете ви зупинитися тут?","هل يمكنك التوقف هنا؟","Kunt u hier stoppen?"],
'p20':["Gdzie jest toaleta?","Де туалет?","أين المرحاض؟","Waar is het toilet?"],
'p21':["Pomocy!","Допоможіть!","النجدة!","Help!"],
'p22':["Potrzebuję lekarza","Мені потрібен лікар","أحتاج إلى طبيب","Ik heb een dokter nodig"],
'p23':["Proszę wezwać karetkę","Викличте швидку допомогу","اتصلوا بالإسعاف","Bel een ambulance"],
}
fd={
'piyaz':(["Piyaz","П'яз","بياز","Piyaz"],["Sałatka z białej fasoli z cebulą i pietruszką. Wersja z Antalyi jest polana gęstym sosem tahini i często podawana do grillowanych klopsików.","Салат із білої квасолі з цибулею та петрушкою. Анталійський варіант заправляють густим соусом тахіні; часто подається до смажених котлет.","سلطة فاصولياء بيضاء مع البصل والبقدونس. تُتبَّل في أنطاليا بصلصة الطحينة الكثيفة وتُقدَّم غالبا مع الكفتة المشوية.","Een salade van witte bonen met ui en peterselie. De Antalya-variant wordt aangemaakt met een dikke tahinisaus en vaak bij gegrilde gehaktballetjes geserveerd."]),
'hibes':(["Hibeş","Хібеш","هيبيش","Hibeş"],["Pasta lub dip na bazie tahini, często jedzony z chlebem jako przystawka. Jeśli unikasz sezamu, zapytaj, jak jest zrobiony.","Паста або дип на основі тахіні, часто подається з хлібом як закуска. Якщо уникаєте кунжуту, запитайте, з чого він зроблений.","معجون أو غموس أساسه الطحينة، يؤكل غالبا مع الخبز كمقبلات. اسأل عن طريقة تحضيره إذا كنت تتجنب السمسم.","Een spread of dip op basis van tahini, vaak met brood als voorgerecht gegeten. Vraag hoe hij is gemaakt als je sesam vermijdt."]),
'sis-kofte':(["Şiş köfte","Шиш кьофте","شيش كفتة","Şiş köfte"],["Przyprawione mięso mielone uformowane na szpadzie i grillowane. Zwykle podawane z sałatką, ryżem lub chlebem. Niektóre wersje zawierają bułkę tartą.","Приправлений фарш, сформований навколо шампура й засмажений на грилі. Зазвичай подається із салатом, рисом або хлібом. У деяких варіантах є панірувальні сухарі.","لحم مفروم متبَّل يُشكَّل حول سيخ ويُشوى. يُقدَّم عادة مع السلطة أو الأرز أو الخبز. بعض الأنواع تحتوي على فتات الخبز.","Gekruid gehakt dat rond een spies wordt gevormd en gegrild. Meestal geserveerd met salade, rijst of brood. Sommige versies bevatten paneermeel."]),
'meze':(["Meze","Мезе","مزة","Meze"],["Zestaw małych zimnych dań, takich jak faszerowane liście winogron, bakłażan, dipy jogurtowe i sałatki. Wiele jest wegetariańskich, ale sprawdź każde z osobna.","Добірка невеликих холодних страв: фаршировані виноградні листки, баклажани, йогуртові дипи та салати. Багато з них вегетаріанські, але перевіряйте кожну окремо.","تشكيلة من الأطباق الباردة الصغيرة مثل ورق العنب المحشي والباذنجان وغموس اللبن والسلطات. كثير منها نباتي لكن تحقق من كل طبق.","Een selectie kleine koude gerechtjes zoals gevulde wijnbladeren, aubergine, yoghurtdips en salades. Veel zijn vegetarisch, maar controleer elk gerecht."]),
'grilled-fish':(["Grillowana dorada lub labraks","Смажена дорада або сібас","سمك الدنيس أو القاروص المشوي","Gegrilde zeebrasem of zeebaars"],["Częste na wybrzeżu. Ryby wycenia się zwykle na wagę – zapytaj o cenę za kilogram i poproś o zważenie ryby przed przyrządzeniem.","Поширена страва на узбережжі. Рибу часто продають на вагу — запитайте ціну за кілограм і попросіть зважити рибу до приготування.","شائع على الساحل. يُسعَّر السمك غالبا بالوزن – اسأل عن سعر الكيلو واطلب وزن السمكة قبل الطهي.","Gebruikelijk aan de kust. Vis wordt vaak op gewicht geprijsd – vraag naar de prijs per kilo en laat de vis wegen voordat hij wordt bereid."]),
'gozleme':(["Gözleme","Гьозлеме","غوزليمه","Gözleme"],["Cienki, ręcznie rozwałkowany placek nadziewany serem, szpinakiem lub ziemniakami i smażony na blasze. Tania, sycąca przekąska, często wegetariańska.","Тонкий розкатаний вручну корж із начинкою із сиру, шпинату або картоплі, спечений на пательні. Дешева ситна закуска, часто вегетаріанська.","خبز رقيق مفرود يدويا محشو بالجبن أو السبانخ أو البطاطا ويُطهى على صاج. وجبة خفيفة رخيصة ومشبعة، وغالبا نباتية.","Dun met de hand uitgerold platbrood gevuld met kaas, spinazie of aardappel en gebakken op een plaat. Een goedkope, vullende snack, vaak vegetarisch."]),
'menemen':(["Menemen","Менемен","منمن","Menemen"],["Jajecznica z pomidorami i papryką, zwykle jedzona na śniadanie prosto z patelni z chlebem.","Яєчня-болтанка з помідорами та перцем, зазвичай на сніданок, прямо з пательні з хлібом.","بيض مخفوق مطبوخ مع الطماطم والفلفل، يؤكل عادة في الفطور مباشرة من المقلاة مع الخبز.","Roerei gebakken met tomaat en paprika, meestal als ontbijt rechtstreeks uit de pan met brood gegeten."]),
'baklava':(["Baklava","Пахлава","بقلاوة","Baklava"],["Warstwowe cienkie ciasto z orzechami i syropem. Zawiera orzechy i gluten, zwykle także masło.","Шарувате тонке тісто з горіхами та сиропом. Містить горіхи та глютен, зазвичай і вершкове масло.","عجين رقيق مطبَّق مع المكسرات والقطر. يحتوي على مكسرات وغلوتين وعادة زبدة.","Gelaagd dun deeg met noten en siroop. Bevat noten en gluten, en meestal boter."]),
'orange-juice':(["Świeży sok pomarańczowy","Свіжовичавлений апельсиновий сік","عصير برتقال طازج","Vers sinaasappelsap"],["Antalya to region upraw cytrusów, a stragany ze świeżo wyciskanym sokiem są powszechne. Poproś o sok bez dodatku cukru.","Анталія — регіон вирощування цитрусових, тож кіоски зі свіжовичавленим соком трапляються скрізь. Просіть сік без додавання цукру.","أنطاليا منطقة لزراعة الحمضيات، والأكشاك التي تبيع العصير الطازج شائعة. اطلب بدون سكر مضاف.","Antalya is een citrusstreek en kraampjes met vers geperst sap zijn er overal. Vraag om geen toegevoegde suiker."]),
'ayran-tea':(["Ayran i turecka herbata (çay)","Айран і турецький чай (чай)","عيران والشاي التركي (çay)","Ayran en Turkse thee (çay)"],["Ayran to słony napój jogurtowy pasujący do potraw z grilla. Herbatę podaje się w małych szklaneczkach tulipanach przez cały dzień; dolewka jest zwyczajem.","Айран — солоний йогуртовий напій, що добре пасує до страв на грилі. Чай подають у маленьких склянках-тюльпанах цілий день; доливання — звичайна річ.","العيران مشروب لبن مالح يناسب المشويات. يُقدَّم الشاي في أكواب صغيرة على شكل التوليب طوال اليوم، وإعادة التعبئة أمر معتاد.","Ayran is een zoute yoghurtdrank die goed past bij gegrild eten. Thee wordt de hele dag in kleine tulpglaasjes geserveerd; bijschenken is gebruikelijk."]),
}
base='public/data/antalya/'
P=json.load(open(base+'phrases.json'))
for p in P:
    for i,l in enumerate(L): p['meaning'][l]=ph[p['id']][i]
json.dump(P,open(base+'phrases.json','w'),ensure_ascii=False,indent=2); open(base+'phrases.json','a').write('\n')
F=json.load(open(base+'food.json'))
for f in F:
    n,d=fd[f['id']]
    for i,l in enumerate(L): f['name'][l]=n[i]; f['description'][l]=d[i]
json.dump(F,open(base+'food.json','w'),ensure_ascii=False,indent=2); open(base+'food.json','a').write('\n')
