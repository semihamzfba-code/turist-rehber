from lib import L, N
P = []
def add(**k): P.append(k)

# ---------- beach tip builder ----------
GROUND = {
 'sand': L("ince kum", "fine sand", "feiner Sand", "мелкий песок", "drobny piasek", "дрібний пісок", "رمل ناعم", "fijn zand"),
 'mix': L("kum ve ince çakıl karışımı olabilir", "can be a mix of sand and fine pebbles", "kann aus Sand und feinen Kieseln gemischt sein", "возможна смесь песка и мелкой гальки", "może być mieszanką piasku i drobnych kamyków", "можлива суміш піску й дрібної гальки", "قد يكون خليطا من الرمل والحصى الناعم", "kan een mengsel van zand en fijne kiezels zijn"),
 'pebble': L("çakıl ağırlıklı olabilir; su ayakkabısı işe yarar", "can be mostly pebbles; water shoes help", "kann überwiegend Kiesel sein; Badeschuhe helfen", "может преобладать галька; пригодятся аквашузы", "mogą przeważać kamyki; przydadzą się buty do wody", "може переважати галька; стануть у пригоді аквашузи", "قد يغلب الحصى؛ تفيد الأحذية المائية", "kan vooral kiezel zijn; waterschoenen helpen"),
}
KIDS = {
 'ok': L("çocuklu ailelerce sık tercih edilir; yine de bayrak rengine bakın ve çocukları yalnız bırakmayın", "often chosen by families with children; still check the flag colour and never leave children alone", "bei Familien mit Kindern beliebt; dennoch auf die Flaggenfarbe achten und Kinder nie allein lassen", "часто выбирают семьи с детьми; всё равно смотрите на цвет флага и не оставляйте детей одних", "często wybierany przez rodziny z dziećmi; mimo to sprawdzaj kolor flagi i nie zostawiaj dzieci samych", "часто обирають родини з дітьми; усе одно дивіться на колір прапора й не залишайте дітей самих", "يختاره كثيرون من العائلات مع الأطفال؛ ومع ذلك انتبه للون العلم ولا تترك الأطفال وحدهم", "vaak gekozen door gezinnen met kinderen; let toch op de vlagkleur en laat kinderen nooit alleen"),
 'check': L("uygunluğu deniz ve dalga durumuna bağlıdır; bayrağa bakın ve çocukları yakından izleyin", "suitability depends on the sea and waves; check the flag and watch children closely", "die Eignung hängt von Meer und Wellen ab; Flagge beachten und Kinder gut im Blick behalten", "пригодность зависит от моря и волн; смотрите на флаг и внимательно следите за детьми", "przydatność zależy od morza i fal; sprawdź flagę i pilnuj dzieci", "придатність залежить від моря й хвиль; дивіться на прапор і пильнуйте дітей", "تعتمد ملاءمته على البحر والأمواج؛ انتبه للعلم وراقب الأطفال عن قرب", "geschiktheid hangt af van zee en golven; let op de vlag en houd kinderen goed in de gaten"),
}
SHADE = {
 'club': L("şezlong ve şemsiye genellikle ücretle kiralanır; doğal gölge sınırlıdır", "loungers and umbrellas are usually rented for a fee; natural shade is limited", "Liegen und Schirme werden meist gegen Gebühr vermietet; natürlicher Schatten ist begrenzt", "лежаки и зонты обычно сдают за плату; естественной тени мало", "leżaki i parasole zwykle są płatne; naturalnego cienia jest niewiele", "лежаки й парасолі зазвичай здають за плату; природної тіні мало", "تُؤجَّر المقاعد والمظلات عادة بمقابل؛ والظل الطبيعي محدود", "ligbedden en parasols worden meestal verhuurd; natuurlijke schaduw is beperkt"),
 'pine': L("arkadaki çam ağaçları gölge verir; şezlong ve şemsiye ücretli olabilir", "pine trees behind the beach give shade; loungers and umbrellas may cost money", "Kiefern hinter dem Strand spenden Schatten; Liegen und Schirme können kosten", "сосны за пляжем дают тень; лежаки и зонты могут быть платными", "sosny za plażą dają cień; leżaki i parasole mogą być płatne", "сосни за пляжем дають тінь; лежаки й парасолі можуть бути платними", "أشجار الصنوبر خلف الشاطئ تمنح الظل؛ وقد تكون المقاعد والمظلات بمقابل", "dennen achter het strand geven schaduw; ligbedden en parasols kunnen geld kosten"),
}
LAB = L("Zemin|Çocuklar|Gölge ve şezlong|Mavi Bayrak", "Ground|Children|Shade and loungers|Blue Flag", "Untergrund|Kinder|Schatten und Liegen|Blaue Flagge", "Грунт|Дети|Тень и лежаки|Голубой флаг", "Podłoże|Dzieci|Cień i leżaki|Błękitna Flaga", "Ґрунт|Діти|Тінь і лежаки|Блакитний прапор", "القاع|الأطفال|الظل والمقاعد|العلم الأزرق", "Ondergrond|Kinderen|Schaduw en ligbedden|Blauwe Vlag")
FLAG = L("durumu her yıl değişir; güncel listeyi kontrol edin", "status changes every year; check the current list", "Status ändert sich jedes Jahr; aktuelle Liste prüfen", "статус меняется каждый год; проверяйте актуальный список", "status zmienia się co roku; sprawdź aktualną listę", "статус змінюється щороку; перевіряйте актуальний перелік", "تتغير حالته كل عام؛ راجع القائمة الحالية", "status verandert elk jaar; raadpleeg de actuele lijst")
def beach_tips(g, k, s):
    out = {}
    for l in L(*range(8)):
        a, b, c, d = LAB[l].split('|')
        out[l] = f"{a}: {GROUND[g][l]}. {b}: {KIDS[k][l]}. {c}: {SHADE[s][l]}. {d}: {FLAG[l]}."
    return out

# ================= PLAJLAR =================
add(id='kleopatra-beach', cat='beach', coords=[36.5483, 31.9800], dur=[2, 6], acc='beach', best='swim', get='centre', fee='beach',
 name=N("Kleopatra Plajı", "Cleopatra Beach (Kleopatra Plajı)", "Пляж Клеопатры", "Пляж Клеопатри", "شاطئ كليوباترا", de="Kleopatra-Strand", pl="Plaża Kleopatry", nl="Cleopatra-strand"),
 ozet=L("Alanya'nın en bilinen, uzun ve ince kumlu şehir plajı; kale manzaralı.", "Alanya's best-known city beach: long, fine sand, with a view of the castle.", "Alanyas bekanntester Stadtstrand: lang, feiner Sand, mit Blick auf die Burg.", "Самый известный городской пляж Аланьи: длинный, мелкий песок, вид на крепость.", "Najbardziej znana miejska plaża Alanyi: długa, drobny piasek, widok na zamek.", "Найвідоміший міський пляж Аланії: довгий, дрібний пісок, вид на фортецю.", "أشهر شواطئ ألانيا داخل المدينة: طويل برمل ناعم وإطلالة على القلعة.", "Het bekendste stadsstrand van Alanya: lang, fijn zand, met zicht op het kasteel."),
 summary=L("Kleopatra Plajı, Alanya yarımadasının batısında uzanan uzun, ince kumlu şehir plajıdır; arkasında kale ve tepe görülür. Plaj boyunca restoran ve plaj işletmeleri bulunur; gün batımında manzarası güzeldir.",
  "Cleopatra Beach is a long, fine-sand city beach west of the Alanya peninsula, with the castle and hill behind it. Restaurants and beach businesses line the shore, and the view at sunset is lovely.",
  "Der Kleopatra-Strand ist ein langer, feinsandiger Stadtstrand westlich der Halbinsel von Alanya, dahinter Burg und Hügel. Entlang des Ufers gibt es Restaurants und Strandbetriebe; der Blick bei Sonnenuntergang ist schön.",
  "Пляж Клеопатры — длинный городской пляж с мелким песком к западу от полуострова Аланьи, за ним видны крепость и холм. Вдоль берега — рестораны и пляжные заведения; на закате вид особенно красив.",
  "Plaża Kleopatry to długa miejska plaża z drobnym piaskiem na zachód od półwyspu Alanyi, za nią widać zamek i wzgórze. Wzdłuż brzegu są restauracje i lokale plażowe; widok o zachodzie słońca jest piękny.",
  "Пляж Клеопатри — довгий міський пляж із дрібним піском на захід від півострова Аланії, за ним видно фортецю й пагорб. Уздовж берега — ресторани й пляжні заклади; на заході краєвид особливо гарний.",
  "شاطئ كليوباترا شاطئ مدينة طويل برمل ناعم غرب شبه جزيرة ألانيا، وخلفه القلعة والتلة. تصطف على الشاطئ مطاعم ومنشآت شاطئية، ومنظر الغروب جميل.",
  "Het Cleopatra-strand is een lang stadsstrand met fijn zand ten westen van het schiereiland van Alanya, met kasteel en heuvel erachter. Langs de kust liggen restaurants en strandtenten; de zonsondergang is mooi."),
 tips=beach_tips('sand', 'ok', 'club'))

add(id='damlatas-beach', cat='beach', coords=[36.5412, 31.9885], dur=[1, 4], acc='beach', best='swim', get='centre', fee='beach',
 name=N("Damlataş Plajı", "Damlataş Beach", "Пляж Дамлаташ", "Пляж Дамлаташ", "شاطئ دملاتاش", de="Damlataş-Strand", pl="Plaża Damlataş", nl="Damlataş-strand"),
 ozet=L("Mağaranın ve kalenin dibindeki, merkeze yürüyüş mesafesinde küçük şehir plajı.", "Small city beach at the foot of the cave and castle, within walking distance of the centre.", "Kleiner Stadtstrand am Fuß von Höhle und Burg, zu Fuß vom Zentrum erreichbar.", "Небольшой городской пляж у подножия пещеры и крепости, пешком от центра.", "Mała miejska plaża u stóp jaskini i zamku, w zasięgu spaceru od centrum.", "Невеликий міський пляж біля підніжжя печери й фортеці, пішки від центру.", "شاطئ مدينة صغير عند سفح الكهف والقلعة على مسافة مشي من المركز.", "Klein stadsstrand aan de voet van grot en kasteel, op loopafstand van het centrum."),
 summary=L("Damlataş Plajı, Damlataş Mağarası'nın hemen yanında, kalenin eteğinde yer alır. Merkeze yürüyerek ulaşılan, hizmet ve yeme-içme olanakları yakın, kısa bir yüzme ve mağara ziyaretini birleştirmek için uygun bir plajdır.",
  "Damlataş Beach lies right next to Damlataş Cave at the foot of the castle. It is within walking distance of the centre, with services and cafés nearby, and suits a short swim combined with a cave visit.",
  "Der Damlataş-Strand liegt direkt neben der Damlataş-Höhle am Fuß der Burg. Er ist zu Fuß vom Zentrum erreichbar, Dienstleistungen und Cafés sind nah, und er eignet sich für ein kurzes Bad mit Höhlenbesuch.",
  "Пляж Дамлаташ находится рядом с пещерой Дамлаташ у подножия крепости. Он в пешей доступности от центра, рядом услуги и кафе, и подходит для короткого купания в сочетании с посещением пещеры.",
  "Plaża Damlataş leży tuż obok jaskini Damlataş u stóp zamku. Jest w zasięgu spaceru od centrum, w pobliżu są usługi i kawiarnie; nadaje się na krótką kąpiel połączoną ze zwiedzaniem jaskini.",
  "Пляж Дамлаташ розташований поряд із печерою Дамлаташ біля підніжжя фортеці. Він у межах пішої доступності від центру, поруч послуги й кафе, і підходить для короткого купання разом із відвідуванням печери.",
  "يقع شاطئ دملاتاش بجوار كهف دملاتاش عند سفح القلعة. يمكن الوصول إليه سيرا من المركز وتتوفر الخدمات والمقاهي بالقرب منه، ويناسب سباحة قصيرة مع زيارة الكهف.",
  "Het Damlataş-strand ligt naast de Damlataş-grot aan de voet van het kasteel. Het is te voet vanaf het centrum bereikbaar, met voorzieningen en cafés dichtbij, en geschikt voor een korte zwempauze met grotbezoek."),
 tips=beach_tips('mix', 'check', 'club'))

add(id='keykubat-beach', cat='beach', coords=[36.5393, 32.0249], dur=[2, 6], acc='beach', best='swim', get='east', fee='beach',
 name=N("Keykubat Plajı", "Keykubat Beach", "Пляж Кейкубат", "Пляж Кейкубат", "شاطئ كيكوباد", de="Keykubat-Strand", pl="Plaża Keykubat", nl="Keykubat-strand"),
 ozet=L("Limanın doğusunda uzanan, uzun ve yürüyüş yoluyla çevrili şehir plajı.", "Long city beach east of the harbour, backed by a promenade.", "Langer Stadtstrand östlich des Hafens mit Promenade.", "Длинный городской пляж к востоку от гавани с променадом.", "Długa miejska plaża na wschód od portu z promenadą.", "Довгий міський пляж на схід від гавані з набережною.", "شاطئ مدينة طويل شرق الميناء تحيط به ممشى.", "Lang stadsstrand ten oosten van de haven met boulevard."),
 summary=L("Keykubat Plajı, limanın doğusunda Alanya'nın doğu yakasına doğru uzanan uzun bir şehir plajıdır. Plaj boyunca yürüyüş yolu, kafeler ve oteller bulunur; merkeze göre daha geniş ve sakin olabilir.",
  "Keykubat Beach is a long city beach stretching east of the harbour towards the eastern side of Alanya. A walkway, cafés and hotels line it, and it can feel wider and calmer than the beaches in the centre.",
  "Der Keykubat-Strand ist ein langer Stadtstrand, der sich östlich des Hafens zur Ostseite von Alanya zieht. Eine Promenade, Cafés und Hotels säumen ihn, und er kann weiter und ruhiger wirken als die Strände im Zentrum.",
  "Пляж Кейкубат — длинный городской пляж, тянущийся к востоку от гавани в сторону восточной части Аланьи. Вдоль него идут променад, кафе и отели; он может казаться шире и спокойнее центральных пляжей.",
  "Plaża Keykubat to długa miejska plaża ciągnąca się na wschód od portu w stronę wschodniej części Alanyi. Biegną przy niej promenada, kawiarnie i hotele; może wydawać się szersza i spokojniejsza niż plaże w centrum.",
  "Пляж Кейкубат — довгий міський пляж, що тягнеться на схід від гавані в бік східної частини Аланії. Уздовж нього — набережна, кафе й готелі; він може здаватися ширшим і спокійнішим за центральні пляжі.",
  "شاطئ كيكوباد شاطئ مدينة طويل يمتد شرق الميناء نحو الجانب الشرقي من ألانيا. يحيط به ممشى ومقاهٍ وفنادق، وقد يبدو أوسع وأهدأ من شواطئ المركز.",
  "Het Keykubat-strand is een lang stadsstrand ten oosten van de haven richting de oostkant van Alanya. Een boulevard, cafés en hotels omzomen het en het kan breder en rustiger aanvoelen dan de stranden in het centrum."),
 tips=beach_tips('mix', 'check', 'club'))

add(id='incekum-beach', cat='beach', coords=[36.6353, 31.7498], dur=[2, 6], acc='beach', best='swim', get='farwest', fee='beach',
 name=N("İncekum Plajı", "İncekum Beach", "Пляж Инджекум", "Пляж Інджекум", "شاطئ إنجه كوم", de="İncekum-Strand", pl="Plaża İncekum", nl="İncekum-strand"),
 ozet=L("Alanya'nın batısında, çam ormanıyla çevrili, ince kumlu ve sakin plaj.", "Calm, fine-sand beach west of Alanya, backed by pine forest.", "Ruhiger, feinsandiger Strand westlich von Alanya, von Kiefernwald gesäumt.", "Спокойный пляж с мелким песком к западу от Аланьи, за ним сосновый лес.", "Spokojna plaża z drobnym piaskiem na zachód od Alanyi, za nią las sosnowy.", "Спокійний пляж із дрібним піском на захід від Аланії, за ним сосновий ліс.", "شاطئ هادئ برمل ناعم غرب ألانيا تحيط به غابة صنوبر.", "Rustig, fijnzandig strand ten westen van Alanya met dennenbos erachter."),
 summary=L("İncekum, Alanya'nın batısında Avsallar yakınında, D400 karayolunun kıyısındaki bir plajdır; adı ‘ince kum’ anlamına gelir. Arkasında çam ormanı bulunur ve şehir plajlarına göre daha sakindir. Merkezden uzaktır; ulaşım için dolmuş veya taksi gerekir.",
  "İncekum is a beach on the coast by the D400 highway west of Alanya, near Avsallar; its name means ‘fine sand’. Pine forest lies behind it and it is calmer than the city beaches. It is far from the centre, so you need a dolmuş or a taxi.",
  "İncekum ist ein Strand an der Küste an der Fernstraße D400 westlich von Alanya nahe Avsallar; der Name bedeutet „feiner Sand“. Dahinter liegt Kiefernwald, und er ist ruhiger als die Stadtstrände. Er liegt weit vom Zentrum; Dolmuş oder Taxi nötig.",
  "Инджекум — пляж на побережье у трассы D400 к западу от Аланьи, возле Авсаллара; название означает «мелкий песок». За ним сосновый лес, здесь спокойнее, чем на городских пляжах. Он далеко от центра, нужен долмуш или такси.",
  "İncekum to plaża na wybrzeżu przy drodze D400 na zachód od Alanyi, koło Avsallar; nazwa znaczy „drobny piasek”. Za nią rośnie las sosnowy i jest spokojniej niż na plażach miejskich. Leży daleko od centrum, potrzebny dolmusz lub taksówka.",
  "Інджекум — пляж на узбережжі біля траси D400 на захід від Аланії, поблизу Авсаллара; назва означає «дрібний пісок». За ним сосновий ліс, тут спокійніше, ніж на міських пляжах. Він далеко від центру, потрібні долмуш або таксі.",
  "إنجه كوم شاطئ على الساحل عند الطريق السريع D400 غرب ألانيا قرب أفسالار؛ ويعني اسمه «الرمل الناعم». تقع خلفه غابة صنوبر وهو أهدأ من شواطئ المدينة. يبعد عن المركز فتحتاج دولموش أو تاكسي.",
  "İncekum is een strand aan de kust bij de snelweg D400 ten westen van Alanya, nabij Avsallar; de naam betekent ‘fijn zand’. Dennenbos ligt erachter en het is rustiger dan de stadsstranden. Het ligt ver van het centrum; neem een dolmuş of taxi."),
 tips=beach_tips('sand', 'ok', 'pine'))

add(id='avsallar-beach', cat='beach', coords=[36.6165, 31.7740], dur=[2, 6], acc='beach', best='swim', get='farwest', fee='beach',
 name=N("Avsallar Plajı", "Avsallar Beach", "Пляж Авсаллар", "Пляж Авсаллар", "شاطئ أفسالار", de="Avsallar-Strand", pl="Plaża Avsallar", nl="Avsallar-strand"),
 ozet=L("Alanya'nın batısındaki Avsallar tatil beldesinin kıyısında, otellerle çevrili plaj.", "Beach at the Avsallar resort west of Alanya, lined with hotels.", "Strand im Urlaubsort Avsallar westlich von Alanya, von Hotels gesäumt.", "Пляж курортного посёлка Авсаллар к западу от Аланьи, вдоль него отели.", "Plaża w kurorcie Avsallar na zachód od Alanyi, otoczona hotelami.", "Пляж курортного селища Авсаллар на захід від Аланії, поруч готелі.", "شاطئ في منتجع أفسالار غرب ألانيا تحيط به الفنادق.", "Strand in het badplaatsje Avsallar ten westen van Alanya, omzoomd door hotels."),
 summary=L("Avsallar, Alanya'nın batısında, D400 karayolu boyunca uzanan bir tatil beldesidir; kıyısında oteller ve plajlar yer alır. Merkezden uzaktır; konaklayanlar için pratik bir plaj, günü birlikçiler için ise ulaşım planı gerektiren bir seçenektir.",
  "Avsallar is a resort town west of Alanya along the D400 highway, with hotels and beaches on its shore. It is far from the centre: a convenient beach for those staying there, and an option that needs a transport plan for day visitors.",
  "Avsallar ist ein Urlaubsort westlich von Alanya entlang der D400 mit Hotels und Stränden am Ufer. Er liegt weit vom Zentrum: ein praktischer Strand für Gäste vor Ort, für Tagesbesucher ein Ziel, das Anreiseplanung braucht.",
  "Авсаллар — курортный посёлок к западу от Аланьи вдоль трассы D400, на берегу — отели и пляжи. Он далеко от центра: удобный пляж для тех, кто там живёт, а для тех, кто приезжает на день, нужен план передвижения.",
  "Avsallar to kurort na zachód od Alanyi wzdłuż drogi D400, z hotelami i plażami nad brzegiem. Leży daleko od centrum: wygodna plaża dla gości mieszkających na miejscu, a dla odwiedzających na jeden dzień wymaga planu dojazdu.",
  "Авсаллар — курортне селище на захід від Аланії вздовж траси D400, на березі — готелі й пляжі. Воно далеко від центру: зручний пляж для тих, хто там мешкає, а для тих, хто приїжджає на день, потрібен план пересування.",
  "أفسالار بلدة منتجعات غرب ألانيا على امتداد الطريق السريع D400، وعلى ساحلها فنادق وشواطئ. تبعد عن المركز: شاطئ مريح لمن يقيمون فيها، وخيار يحتاج لخطة تنقل للزوار ليوم واحد.",
  "Avsallar is een badplaats ten westen van Alanya langs de D400 met hotels en stranden aan de kust. Het ligt ver van het centrum: een handig strand voor wie er verblijft en voor dagbezoekers een bestemming die vervoer vraagt."),
 tips=beach_tips('mix', 'check', 'club'))

add(id='konakli-beach', cat='beach', coords=[36.5815, 31.8890], dur=[2, 6], acc='beach', best='swim', get='farwest', fee='beach',
 name=N("Konaklı Plajı", "Konaklı Beach", "Пляж Конаклы", "Пляж Конакли", "شاطئ كوناكلي", de="Konaklı-Strand", pl="Plaża Konaklı", nl="Konaklı-strand"),
 ozet=L("Alanya merkezinin batısındaki Konaklı beldesinde, oteller ve yürüyüş yoluyla çevrili plaj.", "Beach at Konaklı just west of Alanya centre, lined with hotels and a walkway.", "Strand in Konaklı westlich des Zentrums von Alanya, mit Hotels und Promenade.", "Пляж в Конаклы к западу от центра Аланьи, с отелями и променадом.", "Plaża w Konaklı na zachód od centrum Alanyi, z hotelami i promenadą.", "Пляж у Конакли на захід від центру Аланії, з готелями й набережною.", "شاطئ في كوناكلي غرب مركز ألانيا تحيط به فنادق وممشى.", "Strand in Konaklı net ten westen van het centrum van Alanya, met hotels en boulevard."),
 summary=L("Konaklı, Alanya merkezinin batısında, Antalya yolu üzerinde bir tatil beldesidir. Kıyıda oteller, plaj işletmeleri ve yürüyüş alanları bulunur; merkeze göre daha rahat ve düzenli bir tatil havası sunar.",
  "Konaklı is a resort town on the road to Antalya, west of Alanya centre. The shore has hotels, beach businesses and walkways, and it offers a calmer, more organised holiday atmosphere than the centre.",
  "Konaklı ist ein Urlaubsort an der Straße nach Antalya westlich des Zentrums von Alanya. Am Ufer gibt es Hotels, Strandbetriebe und Spazierwege; es herrscht eine ruhigere, geordnetere Urlaubsatmosphäre als im Zentrum.",
  "Конаклы — курортный посёлок на дороге в Анталию, к западу от центра Аланьи. На берегу — отели, пляжные заведения и прогулочные зоны; атмосфера спокойнее и размереннее, чем в центре.",
  "Konaklı to kurort przy drodze do Antalyi, na zachód od centrum Alanyi. Nad brzegiem są hotele, lokale plażowe i alejki spacerowe; panuje spokojniejsza, bardziej uporządkowana atmosfera wakacyjna niż w centrum.",
  "Конакли — курортне селище на дорозі до Анталії, на захід від центру Аланії. На березі — готелі, пляжні заклади й прогулянкові зони; атмосфера спокійніша й упорядкованіша, ніж у центрі.",
  "كوناكلي بلدة منتجعات على طريق أنطاليا غرب مركز ألانيا. على الساحل فنادق ومنشآت شاطئية وممرات للمشي، وأجواء العطلة فيها أهدأ وأكثر تنظيما من المركز.",
  "Konaklı is een badplaats aan de weg naar Antalya, ten westen van het centrum van Alanya. Aan de kust liggen hotels, strandtenten en wandelpaden; de vakantiesfeer is rustiger en geordender dan in het centrum."),
 tips=beach_tips('mix', 'check', 'club'))

add(id='mahmutlar-beach', cat='beach', coords=[36.4875, 32.0985], dur=[2, 6], acc='beach', best='swim', get='east', fee='beach',
 name=N("Mahmutlar Plajı", "Mahmutlar Beach", "Пляж Махмутлар", "Пляж Махмутлар", "شاطئ محمودلار", de="Mahmutlar-Strand", pl="Plaża Mahmutlar", nl="Mahmutlar-strand"),
 ozet=L("Alanya'nın doğusundaki Mahmutlar'da, uzun sahil şeridi ve yürüyüş yolu olan plaj.", "Beach at Mahmutlar east of Alanya, with a long coastline and promenade.", "Strand in Mahmutlar östlich von Alanya mit langer Küste und Promenade.", "Пляж в Махмутларе к востоку от Аланьи с длинной береговой линией и променадом.", "Plaża w Mahmutlar na wschód od Alanyi z długą linią brzegową i promenadą.", "Пляж у Махмутларі на схід від Аланії з довгою берегової лінією й набережною.", "شاطئ في محمودلار شرق ألانيا بساحل طويل وممشى.", "Strand in Mahmutlar ten oosten van Alanya met lange kustlijn en boulevard."),
 summary=L("Mahmutlar, Alanya'nın doğusunda, sahil boyunca uzanan bir yerleşimdir ve plajı uzun bir kıyı şeridine yayılır. Yerleşik yabancıların da çok yaşadığı bu bölgede market, kafe ve restoran bulmak kolaydır; merkeze dolmuşla ulaşılır.",
  "Mahmutlar is a settlement along the coast east of Alanya, and its beach spreads along a long shoreline. Many foreign residents live here and it is easy to find shops, cafés and restaurants; the centre is reached by dolmuş.",
  "Mahmutlar ist eine Siedlung entlang der Küste östlich von Alanya, und der Strand zieht sich über eine lange Uferlinie. Hier leben viele ausländische Residenten, Geschäfte, Cafés und Restaurants sind leicht zu finden; das Zentrum erreicht man per Dolmuş.",
  "Махмутлар — посёлок вдоль побережья к востоку от Аланьи, его пляж растянут вдоль длинной береговой линии. Здесь живёт много иностранцев, магазины, кафе и рестораны найти легко; в центр можно доехать на долмуше.",
  "Mahmutlar to osiedle wzdłuż wybrzeża na wschód od Alanyi, a jego plaża ciągnie się wzdłuż długiej linii brzegowej. Mieszka tu wielu obcokrajowców, łatwo znaleźć sklepy, kawiarnie i restauracje; do centrum dojedziesz dolmuszem.",
  "Махмутлар — селище вздовж узбережжя на схід від Аланії, його пляж розтягнутий уздовж довгої берегової лінії. Тут мешкає багато іноземців, магазини, кафе й ресторани знайти легко; до центру можна доїхати долмушем.",
  "محمودلار بلدة ساحلية شرق ألانيا ويمتد شاطئها على خط ساحلي طويل. يقيم فيها كثير من الأجانب ومن السهل إيجاد المتاجر والمقاهي والمطاعم؛ ويُوصل إلى المركز بالدولموش.",
  "Mahmutlar is een woonplaats langs de kust ten oosten van Alanya en het strand strekt zich uit langs een lange kustlijn. Veel buitenlandse inwoners wonen hier en winkels, cafés en restaurants zijn makkelijk te vinden; het centrum bereik je per dolmuş."),
 tips=beach_tips('pebble', 'check', 'club'))
