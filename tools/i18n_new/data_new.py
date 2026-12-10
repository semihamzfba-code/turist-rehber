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
