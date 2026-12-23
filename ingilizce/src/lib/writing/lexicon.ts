/** Temel kelimeler ve türleri. Buradaki her kelimenin ne olduğundan eminiz; sözlükte olup burada
    olmayan kelimenin türü bilinmez ve cümle için "emin değilim" denir. */
const list = (s: string) => s.trim().split(/\s+/);

/** Yalnızca sayılabilen isimler: tekilken a/an/the ya da my gibi bir kelime ister. */
const COUNT = list(`species charity environment band demand campus lecture participant facility schedule requirement surname venue brochure robot course researcher survey assignment source method outcome climate resource habitat threat theory device conclusion origin figure trend proportion percentage average peak chart graph opinion consequence solution advantage disadvantage personality landscape suburb generation challenge employee career lifestyle disease advertisement headline journalist audience candidate examiner strategy goal report essay paragraph carrot decision library region government result ear million thousand recipe tip owner desert lottery deadline department childhood nut century adventure view project thief witness prescription infection bandage injury loan ingredient vegetarian portion jumper memory allergy neighbourhood ladder culture skill company designer rider sweet secret album concert vitamin operation port olive refund benefit estimate delay connection rumour statement effect bruise ankle emergency drawback leak property plumber lease opportunity area organiser diagnosis employee mortgage document decision limit disaster fault airline chance lounge departure cab claim winner minister director arrival journalist doubt test result session pipe resident committee expert bargain copy crash fry offer deal victim shout smell thought dream dishwasher heartbeat x-ray journey career scholarship graduate degree mayor kingdom forecast article brand client department documentary election event expense feature festival fine flood goal habit illness increase invention joke lawyer method neighbour option order pair passport peak pension permit prediction purpose rate region report request review role route schedule source speech spider stranger style subject success suggestion surname tax tradition trick tune type university value version vote warning wedding workplace candidate application tent witness lake conference storm apple baby bag ball banana bathroom beach bedroom bicycle bike bird boat book bookshop bottle box boy branch bridge brother building bus cafe cake camera car card carrot cat chair child
  cinema city clock coat coin colleague computer contract corner country cousin cup customer daughter day desk dictionary dish doctor dog door dream dress driver egg elephant email engineer envelope exam eye
  factory family farm farmer father film flat flight flower foot forest fork friend fridge game garden gate girl glass grandfather grandmother group guest guide hand hat helmet hobby horse hotel hour house husband idea
  island jacket job key kilo king kitchen knife lake lamp language lawyer leg lemon lesson letter library machine magazine man manager map meal medicine meeting menu message minute mistake mobile month mother motorbike mountain
  mouse mouth museum neighbour neighbor newspaper nose notebook number nurse office onion orange packet page painting parasol parent park party passport patient pen pencil person pharmacy phone photo picture piece pilot plane plant plate player
  policeman pool postman potato present price problem question queen queue receipt relative restaurant river road room rule sandwich scarf seat secretary shelf ship shirt shoe shop signal singer sister sofa son song souvenir spoon
  stadium star station stomach stop story street student suitcase sweater symptom table tablet taxi teacher team teenager ticket tomato tooth tourist town toy train tree trip truck tv umbrella uncle uniform vegetable village waiter waitress wallet
  watch website week wife window woman worker writer year zoo airport ambulance animal answer appointment arm artist aunt accident account boss bill boyfriend girlfriend bowl button calendar candle carpet ceiling chef cloud cooker counter cow cupboard
  dentist driver ear face finger floor garage grandparent hill holiday interview kitten knee laptop lift lion market mirror monkey mosque neck necklace nephew niece painter pet platform programme program puppy rabbit radio reason ring roof scientist screen
  sheep shower sign skirt soldier square stamp suit supermarket swimmer theatre tiger tie toilet tower traveller bank noun word sentence plan slice habit place thing way wall balcony cloud poster bench backpack rucksack parcel headache fever cough actor actress
  bakery baker barber butcher cashier cleaner cook dancer dress flag gym headphone hairdresser kid lamp lady musician nap officer passenger photographer pillow blanket prize queue robot rocket shopkeeper snack vet wave vase pot pan plaster stone sticker sunset toe tooth towel trolley tyre visitor visa van`);
/** Sayılmayan isimler ve tekilken tek başına da kullanılabilenler. */
const MASS = list(`secret conclusion theory accommodation tuition reception evidence data pollution waste technology demand poverty crime society unemployment obesity privacy well-being atmosphere patience influence concern pronunciation Greek success health education tourism research advertising cycling learning walking south north east west insurance compensation productivity maintenance treatment surgery sushi storm power camping diving staff soccer pressure luggage patience heating rubbish truth addition culture childhood memory adventure charity recovery progress noise pollution unemployment tourism behaviour courage curiosity knowledge confidence electricity education justice loneliness maintenance respect safety shopping success talent technology transport violence public advice air baggage bread butter cash cheese coffee clothing electricity equipment english flour fruit furniture garlic hair health help homework housework ice information juice knowledge
  luggage meat milk money music news oil pasta pepper rain rice salt sand snow soup stress sugar sunshine tea tennis time traffic water weather wine wood work paper bed school home breakfast lunch dinner supper church university college
  hospital prison town class work holiday night morning evening afternoon noon midnight spring summer autumn winter fun love life football basketball volleyball chess history art science math maths fish chicken beef lamb ice-cream cream
  chocolate food fire war peace nature sleep exercise experience smoke pain rest luck space gold silver plastic glass fashion television internet practice permission currency balance change currency business progress research software
  yoga cricket baseball swimming shopping cooking reading writing flu diet salad kebab beer cola lemonade yoghurt yogurt honey jam soap shampoo grass wool cotton weight salary charge date stuff transport hope trouble noise light dessert sickness temperature blood
  nothing something anything everything breakfast danger dust fog wind darkness happiness freedom age size colour color part danger society camp court sea heart energy safety tax service cancer dirt mud ink petrol gas fuel lack need use care sugar`);
/** Yalnızca çoğul. */
const PLURAL = list('people children men women feet teeth mice clothes trousers jeans shorts scissors sunglasses glasses police sheep fish pyjamas tights thanks goods parents chips crisps fries headphones shoes vegetables olives grapes noodles stairs policemen postmen');
const IRR_PL: Record<string, string> = { child: 'children', man: 'men', woman: 'women', foot: 'feet', tooth: 'teeth', mouse: 'mice', person: 'people', knife: 'knives', wife: 'wives', life: 'lives', shelf: 'shelves', scarf: 'scarves', sheep: 'sheep', species: 'species', fish: 'fish', policeman: 'policemen', postman: 'postmen', potato: 'potatoes', tomato: 'tomatoes' };
export const PERSON = new Set(list(`mother father sister brother wife husband son daughter friend doctor nurse teacher student driver engineer man woman boy girl child boss manager customer waiter waitress uncle aunt cousin neighbour neighbor
  grandmother grandfather grandparent colleague guide family parent baby person policeman lawyer farmer actor singer artist dentist chef cook secretary pilot passenger tourist patient worker player writer scientist niece nephew boyfriend girlfriend kid lady
  postman soldier baker barber butcher cashier cleaner dancer hairdresser musician officer painter photographer visitor guest king queen teenager vet scientist traveller swimmer relative mum dad mom mummy daddy grandma grandpa`));
/** Akrabalık adları küçük harfle ve tek başına da özne olabilir ("Mum is here"). */
const FAMILY = list('mum dad mom grandma grandpa mummy daddy');

const ADJ = list(`strict annual optional environmental renewable extinct essential valuable accurate steady sharp slight average whole grateful generous reserved ambitious memorable convenient similar likely unlikely virtual significant widespread beneficial harmful nervous fluent simple serious social global effective suitable growing stressful electric mental allergic reasonable able worth olive flexible exhausted dizzy swollen obvious remote original regular stressed available coloured vegetarian proud divorced amazing scared common responsible reliable polite confident creative patient convenient efficient ordinary rare previous recent permanent temporary various major minor calm brief grateful guilty legal illegal likely unlikely mental physical political religious royal rural urban steep tough unfair upset violent visible voluntary worthwhile afraid alone amazing angry asleep awake awful bad beautiful big bitter black blind blonde blue bored boring brave bright brilliant broken brown busy careful careless cheap cheerful clever cloudy cold comfortable common correct crazy crowded curious
  curly dangerous dark dead deaf deep delicious different difficult dirty dry early easy elderly empty excellent excited exciting expensive extra fair false famous fantastic far fast fat favorite favourite fine foggy foreign fresh friendly frightened full funny generous gentle glad
  golden good great green grey gray happy hard healthy heavy high honest hot huge hungry ill important impossible interested interesting international intelligent jealous kind large late lazy left light little lonely long loud lovely low lucky main married massive modern narrow near necessary
  nervous new next nice noisy normal official old open orange own perfect pink plastic pleased polite poor popular possible pretty private professional proud public purple quick quiet rainy ready real red rich right rude sad safe salty same scared scary serious short shy sick similar simple
  single slim slow small smart snowy soft sore sorry sour special spicy straight strange strong stupid sunny sure surprised sweet tall tasty terrible thick thin thirsty tidy tiny tired tiring traditional true ugly unhappy unhealthy unusual upset useful usual warm weak well wet white whole wide
  windy wonderful worried wrong yellow yellowish young free cool clean closed absent available certain clear dear divorced lost local medical natural negative positive personal relaxed relaxing sharp sleepy smooth social useless valuable wooden fit engaged retired unemployed excited surprising worse better best worst more
  turkish german french italian spanish american british russian greek chinese japanese english european arabic dutch polish married missing pregnant silent annoyed annoying confused embarrassed disappointed shocked bald flat round square electric central`);
const VERB_REG = list(`afford register concentrate distinguish pollute reduce waste threaten consume affect decline preserve protect encourage argue disagree admire influence rely tend replace improve doubt prevent persuade guess revise achieve analyse conduct contradict measure compare remain decrease increase harm solve recover avoid breathe crash apply treat boil fry export camp increase destroy retire design admit approve commute install estimate delay confirm deny faint claim announce inform attach assume stress test continue doubt postpone reject decorate renovate leak heat fit report ignore insist manage order pretend raise reduce regret release replace request respond ruin seem separate settle silence support suspect tear threaten train translate treat trust vote whisper witness bother chase commit communicate concentrate connect consider contain control convince create criticise damage defend demand deserve develop disappear divide earn encourage establish examine exist expand gain gather generate hire identify inspire intend interrupt invest involve launch limit link locate lower operate organise persuade possess prevent process promote propose prove publish punish push qualify react recognise recycle refer reflect register relate rely remain research resign resist resolve restore reveal reward risk score select settle shock slow specialise state store stretch struggle succeed suffer suit supply surround survive tend accept add agree allow answer apologise apologize arrive ask bake believe belong borrow brush call care carry celebrate change charge chat check clean climb close collect compare complain complete cook copy cough count cover cross cry dance decide deliver depend describe
  die disagree discover discuss dress dream drop earn email end enjoy enter exercise expect explain fail fill finish fix follow guess happen hate help hope hurry improve include introduce invite iron join jump kill kiss knock land last laugh learn like listen live lock look love marry miss
  move need offer open order own pack paint park pass pay phone pick plan plant play point practise practice prefer prepare press print promise pull push rain reach receive recommend relax remember rent repair repeat reply reserve rest return save search serve share shop shout show sign smell smile smoke snow sound spell start
  stay stop study suggest surprise swap talk taste text thank touch train transfer travel try turn type use visit wait walk want warn wash watch water wave welcome wish work worry book cash contact hug taste post chat bark shine fish hike jog ski cycle rescue realize realise notice point carry cancel hand hang download
  arrange correct create cure damage depart exchange excuse explore fasten feed book guide hire hunt imagine invent joke judge lift list mark match measure mention mind mix name note obey pour pray produce protect provide queue refuse regret remind remove replace rush scream seem slip sneeze solve stare store succeed supply support suppose switch treat trust vote whisper wonder yawn`);
const VERB_IRR = `be was/were been;become became become;begin began begun;bite bit bitten;blow blew blown;break broke broken;bring brought brought;build built built;burn burnt/burned burnt/burned;buy bought bought;catch caught caught;choose chose chosen;come came come;cost cost cost;cut cut cut;do did done;
draw drew drawn;drink drank drunk;drive drove driven;eat ate eaten;fall fell fallen;feed fed fed;feel felt felt;fight fought fought;find found found;fly flew flown;forget forgot forgotten;forgive forgave forgiven;freeze froze frozen;get got got/gotten;give gave given;go went gone;grow grew grown;hang hung hung;have had had;
hear heard heard;hide hid hidden;hit hit hit;hold held held;hurt hurt hurt;keep kept kept;know knew known;lay laid laid;lead led led;learn learned/learnt learned/learnt;leave left left;lend lent lent;let let let;lie lay lain;lose lost lost;make made made;mean meant meant;meet met met;pay paid paid;put put put;read read read;ride rode ridden;
ring rang rung;rise rose risen;run ran run;say said said;see saw seen;sell sold sold;send sent sent;set set set;shake shook shaken;shine shone shone;show showed shown;shut shut shut;sing sang sung;sit sat sat;sleep slept slept;speak spoke spoken;spend spent spent;stand stood stood;steal stole stolen;swim swam swum;take took taken;teach taught taught;
tear tore torn;tell told told;think thought thought;throw threw thrown;understand understood understood;wake woke woken;wear wore worn;win won won;withdraw withdrew withdrawn;write wrote written;dream dreamed/dreamt dreamed/dreamt;spell spelled/spelt spelled/spelt;smell smelled/smelt smelled/smelt`.split(';').map((x) => x.trim().split(' '));
const ADV = list(`therefore gradually overall especially sharply slightly steadily significantly rapidly hardly aloud carefully definitely firstly secondly moreover otherwise ever recently lately otherwise instead nevertheless furthermore meanwhile somehow rather hopefully obviously eventually gradually immediately exactly nearly fortunately across forward again ago abroad ahead almost already also always anymore anywhere apart away back badly carefully certainly clearly closer completely daily definitely downstairs early easily else enough especially even ever everywhere exactly far fast finally first fluently forward further happily hard hardly here
  home however immediately indoors inside instead just late lately later left loudly maybe more much nearby nearly never next now nowadays nowhere often once online only outdoors outside perfectly perhaps possibly probably properly quickly quietly quite rarely really recently regularly right sadly safely seldom sometimes somewhere soon
  still straight suddenly there today together tomorrow tonight too twice unfortunately upstairs usually very well yesterday yet luckily fortunately actually slowly seriously strongly up down out off on over away along around by please better best most least a.m p.m am pm so either normally generally simply mostly mainly softly warmly afterwards then`);
/** Fiilden önce gelebilen zarflar. */
export const MID_ADV = new Set(list('yet recently easily always usually often sometimes never also really still just only already rarely seldom probably hardly ever normally generally even certainly definitely quickly slowly suddenly finally'));
const PREP = list('about above across after against along among around as at before behind below beside besides between beyond by despite down during except for from in inside into like near of off on onto opposite out outside over past round since than through to towards under until till up upon with without via within according');
const DET = list('a an the my your his her its our their this that these those some any no every each another both either neither all many much few little several enough most more other which what whose');
const CONJ = list('and or but so because when while if although though before after until since than that unless whether whereas as where how why what who then');
const NUMS = list('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million half');
const ORD = list('fifteenth sixteenth seventeenth eighteenth nineteenth twentieth twenty-first first second third fourth fifth sixth seventh eighth ninth tenth last');
export const DAYS = new Set(list('monday tuesday wednesday thursday friday saturday sunday'));
export const MONTHS = new Set(list('january february march april may june july august september october november december'));
export const PLACES = new Set(list(`turkey türkiye istanbul ankara izmir bursa antalya adana konya trabzon samsun kayseri eskişehir mersin gaziantep diyarbakır bodrum marmaris fethiye alanya kapadokya england germany france italy spain greece russia america canada
  australia china japan london paris rome berlin europe asia africa scotland ireland holland netherlands belgium austria switzerland sweden norway poland egypt india brazil mexico usa uk`));
/** Büyük harfle yazılan dil ve milliyet adları. */
export const NATIONS = new Set(list('turkish english german french italian spanish american british russian greek chinese japanese european arabic dutch polish'));
export const NAMES = new Set(list(`ali ayşe ayse mehmet fatma ahmet mustafa emine hatice zeynep elif emre murat kemal deniz can cem semih selin merve esra büşra busra kübra kubra yusuf ömer omer hasan hüseyin huseyin ibrahim ismail osman burak onur serkan volkan gökhan gokhan
  tolga barış baris ece eda ebru gül gul gizem hande irem melis nur özge ozge pınar pinar seda sevgi sibel sinem tuğba tugba yasemin aylin aslı asli berk bora caner efe ege enes eren furkan halil kaan kerem koray levent mert orhan oğuz oguz okan selim sinan tarık tarik ufuk uğur ugur yiğit yigit
  john mary tom anna jack emma james lucy peter sarah david maria kate mike ben sam lisa paul george jane susan nina oliver sophie leyla azra defne mira aras kemal nehir derya filiz nalan nihat recep ramazan süleyman suleyman salih cemal veli zehra songül sevda`));

export type Tag = 'N' | 'NS' | 'U' | 'A' | 'V' | 'VZ' | 'VD' | 'VN' | 'VG' | 'ADV' | 'PR' | 'D' | 'C' | 'M' | 'S' | 'O' | 'NUM' | 'NAME' | 'BE' | 'X' | 'WH' | 'NOT' | 'POSS' | 'TO' | 'PRON' | 'DAY';
const T = new Map<string, Set<Tag>>();
const add = (w: string, ...t: Tag[]) => { const s = T.get(w) ?? new Set<Tag>(); t.forEach((x) => s.add(x)); T.set(w, s); };

export const plural = (n: string) => IRR_PL[n] ?? (/(s|x|z|ch|sh)$/.test(n) ? n + 'es' : /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : n + 's');
const short = new Set(list('stop shop plan chat drop hug jog slip swap run swim sit get put cut let set shut win begin forget hit prefer regret travel cancel admit permit step clap rub beg nap refer commit'));
const dbl = (v: string) => (short.has(v) ? v + v.at(-1) : v);
export const third = (v: string) => (v === 'have' ? 'has' : v === 'be' ? 'is' : /(s|x|z|ch|sh|o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's');
export const ing = (v: string) => (/ie$/.test(v) ? v.slice(0, -2) + 'ying' : /[^eoy]e$/.test(v) && v !== 'be' ? v.slice(0, -1) + 'ing' : dbl(v) + 'ing');
const ed = (v: string) => (/e$/.test(v) ? v + 'd' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ied' : dbl(v) + 'ed');

/** Çekimli biçim → yalın fiil; yalın fiil → geçmiş ve üçüncü biçim. */
export const BASE = new Map<string, string>();
export const PAST = new Map<string, string>();
export const PART = new Map<string, string>();
export const SING = new Map<string, string>();
/** Kurallı sanılan düzensizler: goed → went, childs → children */
export const FALSE_FORMS = new Map<string, [string, string]>();

for (const n of COUNT) { add(n, 'N'); if (plural(n) !== n) add(plural(n), 'NS'); else add(n, 'NS'); if (!SING.has(plural(n))) SING.set(plural(n), n); }
for (const n of MASS) add(n, 'U');
for (const n of PLURAL) add(n, 'NS');
for (const n of FAMILY) { add(n, 'N', 'U'); add(n + 's', 'NS'); SING.set(n + 's', n); }
for (const n of list('rice milk money bread advice furniture information homework luggage baggage equipment housework news music')) FALSE_FORMS.set(n + 's', [n, `“${n}” sayılmaz; çoğul eki almaz.`]);
for (const n of list('night morning evening afternoon school hospital holiday class exercise pain diet salad soup coffee tea juice fruit chicken cake university college weekend dinner lunch breakfast colour color date size part service change charge salary dessert town light experience chocolate noise life summer winter temperature fire business sea heart rest need hope balance currency')) { add(plural(n), 'NS'); SING.set(plural(n), n); add(n, 'U', 'N'); }
for (const [s, p] of Object.entries(IRR_PL)) {
  if (s === p) FALSE_FORMS.set(s + 's', [p, `“${s}” kelimesinin çoğulu da “${p}”.`]);
  else for (const f of [s + 's', p + 's']) if (!T.has(f) && !['persons', 'peoples', 'mans'].includes(f)) FALSE_FORMS.set(f, [p, `“${s}” kelimesinin çoğulu düzensizdir: ${p}.`]);
}
for (const a of ADJ) add(a, 'A');
const verb = (v: string, past: string[], part: string[]) => {
  add(v, 'V'); BASE.set(v, v);
  if (v !== 'be') { add(third(v), 'VZ'); BASE.set(third(v), v); }
  add(ing(v), 'VG'); BASE.set(ing(v), v);
  past.forEach((p) => { add(p, 'VD'); if (!BASE.has(p)) BASE.set(p, v); });
  part.forEach((p) => { add(p, 'VN'); if (!BASE.has(p)) BASE.set(p, v); });
  PAST.set(v, past[0]); PART.set(v, part[0]);
};
for (const v of new Set(VERB_REG)) if (!VERB_IRR.some((x) => x[0] === v)) verb(v, [ed(v)], [ed(v)]);
for (const [v, p, n] of VERB_IRR) verb(v, p.split('/'), n.split('/'));
for (const [v, p] of VERB_IRR) for (const f of new Set([v + 'ed', ed(v), dbl(v) + 'ed', p + 'ed'])) if (!T.has(f) && !['lead', 'let'].includes(v)) FALSE_FORMS.set(f, [p.split('/')[0], `“${v}” düzensiz fiildir; geçmişi “${p.split('/')[0]}”.`]);
FALSE_FORMS.delete('ringed'); FALSE_FORMS.delete('costed');
for (const x of list('travelled travelling cancelled cancelling')) { add(x, x.endsWith('g') ? 'VG' : 'VD'); if (x.endsWith('d')) add(x, 'VN'); BASE.set(x, x.startsWith('t') ? 'travel' : 'cancel'); }
for (const x of list('traveled traveling canceled canceling')) { add(x, x.endsWith('g') ? 'VG' : 'VD'); if (x.endsWith('d')) add(x, 'VN'); BASE.set(x, x.startsWith('t') ? 'travel' : 'cancel'); }
for (const a of ADV) add(a, 'ADV');
for (const p of PREP) add(p, 'PR');
for (const d of DET) add(d, 'D');
for (const c of CONJ) add(c, 'C');
for (const n of NUMS) add(n, 'NUM');
for (const o of ORD) add(o, 'A');
for (const d of DAYS) { add(d, 'DAY', 'NAME'); add(d + 's', 'DAY', 'NS'); }
for (const m of MONTHS) add(m, 'NAME');
for (const p of PLACES) add(p, 'NAME');
for (const n of NATIONS) add(n, 'A', 'U');
for (const n of NAMES) add(n, 'NAME');
for (const s of list('i he she we they')) add(s, 'S');
for (const s of list('you it')) add(s, 'S', 'O');
for (const o of list('me him her us them')) add(o, 'O');
for (const o of list('mine yours hers ours theirs myself yourself himself herself itself ourselves themselves')) add(o, 'O');
for (const p of list('this that these those one ones some any many much both all everyone everybody someone somebody nobody anyone anybody everything something nothing anything enough half more')) add(p, 'PRON');
for (const m of list('can could will would shall should must may might')) add(m, 'M');
for (const b of list('am is are was were')) add(b, 'BE');
for (const x of list('do does did')) add(x, 'X');
for (const w of list('what where when who why how which whose')) add(w, 'WH');
for (const x of list('water medicine tv paper glass wine beer cola lemonade yogurt ice-cream sandwich')) add(x, 'N', 'U');
for (const x of list('beard moustache report guitar piano violin drum flute song camel duck bear wolf bee butterfly spider snake island castle palace ruin tent campfire balloon kite swing slide bucket barbecue picnic pavement crossing bus-stop roundabout helicopter ferry tram metro subway sofa armchair mat rug drawer mug fork napkin jug kettle oven microwave dishwasher vacuum earring bracelet sock boot sandal pocket button belt purse coat hoodie back fee form flight letter head throat pound clerk seller battery charger throat centre center review birthday gift moment invitation chair boat course list café town app selfie blog video podcast smartphone wall photo id emoji vlog movie cinema elevator church apartment office phone call shower dream job mark walk ride look smile kiss hug drink')) { add(x, 'N'); add(plural(x), 'NS'); SING.set(plural(x), x); }
for (const x of list('bed ticket window customer cake')) add(x, 'N');
for (const x of list('kebap börek simit ayran lahmacun döner baklava pilav menemen wifi internet sale rent course times')) add(x, 'U');
for (const x of list('double born worried sweet less vegan online')) add(x, 'A');
for (const x of list('hello goodbye bye yes hi hey course excuse')) add(x, 'ADV');
for (const x of list('less first last quiet alone')) add(x, 'ADV');
add('farther', 'A', 'ADV'); add('times', 'NS'); T.get('course')!.delete('ADV'); T.get('excuse')!.delete('ADV');
add('not', 'NOT'); add("'s", 'POSS', 'BE'); add('to', 'TO'); add('weekend', 'N'); add('weekends', 'NS'); add('ones', 'NS'); add('one', 'N'); add('euros', 'NS'); add('euro', 'N'); add('lira', 'N', 'NS'); add('liras', 'NS'); add('dollars', 'NS'); add('dollar', 'N'); add('years', 'NS'); add('lot', 'N'); add('few', 'A'); add('okay', 'A', 'ADV'); add('ok', 'A', 'ADV'); add('front', 'N', 'U'); add('middle', 'N'); add('side', 'N'); add('top', 'N'); add('end', 'N', 'U'); add('bit', 'N'); add('name', 'N'); add('names', 'NS'); add('world', 'N'); add('sky', 'N'); add('sun', 'N'); add('moon', 'N'); add('ground', 'N'); add('left', 'U'); add('right', 'U'); add('north', 'U'); add('south', 'U'); add('east', 'U'); add('west', 'U'); add('o\'clock', 'ADV'); add('past', 'PR'); add('quarter', 'NUM', 'N'); add('percent', 'N'); add('past', 'U'); add('future', 'U', 'N'); add('kitchen', 'N');
for (const v of list('am is are was were been being')) BASE.set(v, 'be');
for (const v of list('did does')) BASE.set(v, 'do');

// Kuralsız eklenmiş ekler: hobbys → hobbies, studys → studies, swiming → swimming, stoped → stopped
for (const n of COUNT) if (plural(n) !== n + 's' && !IRR_PL[n] && !T.has(n + 's')) FALSE_FORMS.set(n + 's', [plural(n), `“${n}” kelimesinin çoğulu “${plural(n)}” diye yazılır.`]);
for (const n of ['potato', 'tomato', 'knife', 'wife', 'shelf', 'scarf', 'life']) if (!T.has(n + 's')) FALSE_FORMS.set(n + 's', [IRR_PL[n], `“${n}” kelimesinin çoğulu “${IRR_PL[n]}” diye yazılır.`]);
for (const v of PAST.keys()) {
  for (const [bad, good] of [[v + 's', third(v)], [v + 'ing', ing(v)], [v.replace(/e$/, '') + 'ing', ing(v)], ...(VERB_IRR.some((x) => x[0] === v) ? [] : [[v + 'ed', ed(v)], [v + 'd', ed(v)]])])
    if (bad !== good && !T.has(bad) && !FALSE_FORMS.has(bad) && !['bes', 'beed', 'bed'].includes(bad)) FALSE_FORMS.set(bad, [good, `Doğru yazılışı: ${good}.`]);
}

/** Karşılaştırma biçimleri: big → bigger, biggest */
export const COMPARE = new Map<string, [string, string]>([['good', ['better', 'best']], ['bad', ['worse', 'worst']], ['far', ['further', 'furthest']]]);
for (const a of list('big hot fat thin wet sad slim red')) COMPARE.set(a, [a + a.at(-1) + 'er', a + a.at(-1) + 'est']);
for (const a of list('happy easy heavy early busy funny pretty hungry thirsty angry noisy dirty healthy lucky sunny windy cloudy lazy friendly tasty ugly spicy crazy tidy sleepy lovely')) COMPARE.set(a, [a.slice(0, -1) + 'ier', a.slice(0, -1) + 'iest']);
for (const a of list('small tall short long old young cheap clean cold warm cool dark deep fast slow high low hard kind light loud new near quick quiet rich poor short soft strong weak sweet thick great fresh bright clever narrow sharp smart tight')) COMPARE.set(a, [a + 'er', a + 'est']);
for (const a of list('nice large late safe wide strange simple brave fine rude')) COMPARE.set(a, [a + 'r', a + 'st']);
for (const [a, [c, sup]] of COMPARE) for (const [end, right] of [['er', c], ['est', sup]]) for (const f of [a + end, a.replace(/e$/, '') + end, a.replace(/y$/, 'i') + end]) if (f !== c && f !== sup && !T.has(f) && !['badder', 'farer', 'wetest'].includes(f)) FALSE_FORMS.set(f, [right, `“${a}” kelimesinin bu biçimi “${right}” diye yazılır.`]);
for (const a of list('beautiful expensive comfortable popular famous dangerous crowded difficult important interesting delicious modern careful intelligent')) { FALSE_FORMS.set(a.replace(/e$/, '') + 'er', ['more ' + a, 'Uzun sıfatlarda “more” kullanılır, -er gelmez.']); FALSE_FORMS.set(a.replace(/e$/, '') + 'est', ['most ' + a, 'Uzun sıfatlarda “most” kullanılır, -est gelmez.']); }
for (const m of ['should', 'could', 'would']) FALSE_FORMS.set(m + 's', [m, `“${m}” hiçbir öznede -s almaz.`]);
export const COMPARATIVES = new Set([...COMPARE.values()].map((x) => x[0]));
export const SUPERLATIVES = new Set([...COMPARE.values()].map((x) => x[1]));
for (const [c, s] of COMPARE.values()) { add(c, 'A', 'ADV'); add(s, 'A'); }

export const tagsOf = (w: string): Set<Tag> => T.get(w) ?? new Set();
export const known = (w: string) => T.has(w);
export const allWords = () => T.keys();
