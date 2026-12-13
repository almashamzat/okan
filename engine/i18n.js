// Every message the consent tool sends, in English, Nigerian Pidgin and Yorùbá.
// Pidgin and Yorùbá are first drafts and must be checked by native speakers from the
// community before any real use (see docs/translations.md). REVIEWED tracks that.

export const LANGS = { en: 'English', pcm: 'Pidgin', yo: 'Yorùbá' };
export const REVIEWED = { en: true, pcm: false, yo: false };

export const LANG_PROMPT =
  'Ọkàn Commons. Choose your language / Yan èdè rẹ:\n1 English\n2 Pidgin\n3 Yorùbá';

const M = {
  en: {
    menu: 'Ọkàn Commons. Reply with a number:\n1 Requests to use my data\n2 My receipts\n3 Withdraw my consent\n4 How this works\n5 Change language\n6 Delete my details',
    invalid: 'Sorry, I did not understand. Please reply with one of the numbers.',
    back: '0 Back',
    none_open: 'There are no open requests right now. We will only ask you about requests the community panel has approved.',
    list_header: 'Requests the community panel has approved:',
    who: 'Who is asking', what: 'What data', why: 'Why', access: 'Who will see it',
    how_long: 'How long', months: 'months', until: 'until', benefit: 'What the community gets back',
    conditions: 'Conditions set by the panel',
    never_shared: 'Your name and phone number are never shared.',
    choose: '1 I agree\n2 I do not agree\n0 Back',
    agreed: 'Thank you. Your receipt: {code}\nYou agreed to: {title}, until {date}.\nTo change your mind, send WITHDRAW {code} at any time.',
    refused: 'That is fine. Nothing about you will be used for this request.',
    already: 'You already have a receipt for this request: {code}.',
    receipts_none: 'You have no receipts yet.',
    receipts_header: 'Your receipts:',
    st_active: 'active', st_withdrawn: 'withdrawn', st_ended: 'ended', st_refused: 'you said no',
    withdraw_choose: 'Which consent do you want to withdraw?',
    withdraw_none: 'You have no active consents to withdraw.',
    withdraw_confirm: 'Withdraw {code} ({title})?\n1 Yes, withdraw\n2 No',
    withdrawn: 'Done. {code} is withdrawn. Your data will not be used for this from now on. Anonymous reports already made cannot be taken back.',
    withdraw_unknown: 'We could not find that receipt. Check the code and try again.',
    how: 'Ọkàn Commons lets you decide how your mental health data is used. A community panel of young people, people with lived experience and community health workers checks every request before anyone can ask you. You can say yes or no, you get a receipt, and you can withdraw at any time. We do not store your phone number.',
    delete_confirm: 'This withdraws all your consents and removes the link between you and our records.\n1 Yes, delete\n2 No',
    deleted: 'Your details have been deleted. Send HELLO if you ever want to come back.',
    untranslated: '(Not yet translated. Shown in English.)'
  },
  pcm: {
    menu: 'Ọkàn Commons. Reply with number:\n1 Request wey wan use my data\n2 My receipt dem\n3 Comot my yes\n4 How e dey work\n5 Change language\n6 Delete my details',
    invalid: 'Sorry, I no understand. Abeg reply with one of di numbers.',
    back: '0 Go back',
    none_open: 'No request dey open now. We go only ask you about request wey di community panel don approve.',
    list_header: 'Request wey di community panel don approve:',
    who: 'Who dey ask', what: 'Which data', why: 'Why', access: 'Who go see am',
    how_long: 'How long', months: 'months', until: 'till', benefit: 'Wetin di community go get',
    conditions: 'Rules wey di panel put',
    never_shared: 'Nobody go share your name or phone number.',
    choose: '1 I gree\n2 I no gree\n0 Go back',
    agreed: 'Thank you. Your receipt: {code}\nYou gree for: {title}, till {date}.\nIf you change your mind, send WITHDRAW {code} anytime.',
    refused: 'No wahala. We no go use anything about you for dis request.',
    already: 'You don already get receipt for dis request: {code}.',
    receipts_none: 'You never get any receipt.',
    receipts_header: 'Your receipt dem:',
    st_active: 'still dey', st_withdrawn: 'you don comot am', st_ended: 'don end', st_refused: 'you talk no',
    withdraw_choose: 'Which one you wan comot?',
    withdraw_none: 'You no get any yes wey you fit comot.',
    withdraw_confirm: 'Comot {code} ({title})?\n1 Yes, comot am\n2 No',
    withdrawn: 'E don do. {code} don comot. We no go use your data for dis again. Report wey no get name wey we don already make no fit change.',
    withdraw_unknown: 'We no see dat receipt. Check di code try again.',
    how: 'Ọkàn Commons dey let you decide how dem go use your mental health data. One community panel of young people, people wey don pass through am, and community health workers dey check every request before anybody fit ask you. You fit talk yes or no, you go get receipt, and you fit comot your yes anytime. We no dey keep your phone number.',
    delete_confirm: 'Dis one go comot all your yes and cut di link between you and our records.\n1 Yes, delete\n2 No',
    deleted: 'We don delete your details. Send HELLO if you wan come back.',
    untranslated: '(We never translate am. Na English we show.)'
  },
  yo: {
    menu: 'Ọkàn Commons. Fi nọ́mbà kan dáhùn:\n1 Àwọn ìbéèrè láti lo dátà mi\n2 Àwọn ìwé-ẹ̀rí mi\n3 Yọ àṣẹ mi kúrò\n4 Bí èyí ṣe ń ṣiṣẹ́\n5 Yí èdè padà\n6 Pa àwọn àlàyé mi rẹ́',
    invalid: 'Má bínú, kò yé mi. Jọ̀wọ́ fi ọ̀kan nínú àwọn nọ́mbà náà dáhùn.',
    back: '0 Padà sẹ́yìn',
    none_open: 'Kò sí ìbéèrè tí ó ṣí sílẹ̀ báyìí. Àwọn ìbéèrè tí ìgbìmọ̀ àwùjọ bá fọwọ́ sí nìkan ni a ó béèrè lọ́wọ́ rẹ.',
    list_header: 'Àwọn ìbéèrè tí ìgbìmọ̀ àwùjọ ti fọwọ́ sí:',
    who: 'Ta ló ń béèrè', what: 'Dátà wo', why: 'Kí nìdí', access: 'Ta ni yóò rí i',
    how_long: 'Fún ìgbà tó', months: 'oṣù', until: 'títí di', benefit: 'Ohun tí àwùjọ yóò rí gbà',
    conditions: 'Àwọn àdéhùn ìgbìmọ̀',
    never_shared: 'A kò ní pín orúkọ tàbí nọ́mbà fóònù rẹ.',
    choose: '1 Mo gbà\n2 N kò gbà\n0 Padà sẹ́yìn',
    agreed: 'Ẹ ṣé. Ìwé-ẹ̀rí rẹ: {code}\nO gbà fún: {title}, títí di {date}.\nLáti yí ọkàn rẹ padà, fi WITHDRAW {code} ránṣẹ́ nígbàkúgbà.',
    refused: 'Kò burú. A kò ní lo ohunkóhun nípa rẹ fún ìbéèrè yìí.',
    already: 'O ti ní ìwé-ẹ̀rí fún ìbéèrè yìí: {code}.',
    receipts_none: 'O kò tíì ní ìwé-ẹ̀rí kankan.',
    receipts_header: 'Àwọn ìwé-ẹ̀rí rẹ:',
    st_active: 'ó ń ṣiṣẹ́', st_withdrawn: 'o ti yọ ọ́', st_ended: 'ó ti parí', st_refused: 'o kọ̀',
    withdraw_choose: 'Èwo ni o fẹ́ yọ kúrò?',
    withdraw_none: 'O kò ní àṣẹ kankan tí o lè yọ kúrò.',
    withdraw_confirm: 'Ṣé kí a yọ {code} ({title}) kúrò?\n1 Bẹ́ẹ̀ni, yọ ọ́\n2 Rárá',
    withdrawn: 'Ó ti parí. A ti yọ {code} kúrò. A kò ní lo dátà rẹ fún èyí mọ́. Àwọn ìjábọ̀ aláìlórúkọ tí a ti ṣe tẹ́lẹ̀ kò ṣeé yí padà.',
    withdraw_unknown: 'A kò rí ìwé-ẹ̀rí yẹn. Ṣàyẹ̀wò kóòdù náà kí o tún gbìyànjú.',
    how: 'Ọkàn Commons ń jẹ́ kí o pinnu bí a ṣe ń lo dátà ìlera ọpọlọ rẹ. Ìgbìmọ̀ àwùjọ (àwọn ọ̀dọ́, àwọn tó ní ìrírí, àti àwọn òṣìṣẹ́ ìlera àwùjọ) ń ṣàyẹ̀wò gbogbo ìbéèrè kí ẹnikẹ́ni tó lè béèrè lọ́wọ́ rẹ. O lè gbà tàbí kọ̀, o máa gba ìwé-ẹ̀rí, o sì lè yọ àṣẹ rẹ kúrò nígbàkúgbà. A kò tọ́jú nọ́mbà fóònù rẹ.',
    delete_confirm: 'Èyí yóò yọ gbogbo àṣẹ rẹ kúrò, yóò sì pa ìsopọ̀ láàrin rẹ àti àwọn àkọsílẹ̀ wa rẹ́.\n1 Bẹ́ẹ̀ni, pa á rẹ́\n2 Rárá',
    deleted: 'A ti pa àwọn àlàyé rẹ rẹ́. Fi HELLO ránṣẹ́ tí o bá fẹ́ padà.',
    untranslated: '(A kò tíì túmọ̀ èyí. A fi Gẹ̀ẹ́sì hàn.)'
  }
};

export function msg(lang, key, vars = {}) {
  const s = (M[lang] && M[lang][key]) ?? M.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
}

export function formatDate(iso, lang) {
  const d = new Date(iso);
  const months = {
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    pcm: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    yo: ['Ṣẹ́rẹ́', 'Èrèlè', 'Ẹrẹ̀nà', 'Ìgbé', 'Ẹ̀bibi', 'Òkúdu', 'Agẹmọ', 'Ògún', 'Owewe', 'Ọ̀wàrà', 'Bélú', 'Ọ̀pẹ̀']
  };
  return `${d.getUTCDate()} ${(months[lang] || months.en)[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
