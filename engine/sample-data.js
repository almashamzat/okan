// Sample panel and requests for the demo and for local testing.
// Every person and organisation here is made up. Nothing here is a real request.

export const SAMPLE_MEMBERS = [
  { id: 'm-ife', name: 'Ifeoluwa (sample)', role: 'youth' },
  { id: 'm-chidi', name: 'Chidi (sample)', role: 'youth' },
  { id: 'm-kemi', name: 'Kemi (sample)', role: 'lived' },
  { id: 'm-halima', name: 'Halima (sample)', role: 'chw' },
  { id: 'm-adeyemi', name: 'Mr Adeyemi (sample)', role: 'chw' }
];

export const SAMPLE_REQUESTS = [
  {
    key: 'survey',
    sample: true,
    requester: { name: 'Ibadan Youth Wellbeing Study (sample)', type: 'University research team' },
    durationMonths: 12,
    title: {
      en: 'Youth wellbeing survey analysis',
      pcm: 'Check di youth wellbeing survey',
      yo: 'Ìtúpalẹ̀ ìwádìí àlàáfíà àwọn ọ̀dọ́'
    },
    purpose: {
      en: 'To find out which kinds of support young people in Ibadan need most, so local services can plan better.',
      pcm: 'To find out which kind support young people for Ibadan need pass, so local services fit plan beta.',
      yo: 'Láti mọ irú ìrànlọ́wọ́ tí àwọn ọ̀dọ́ ní Ìbàdàn nílò jù, kí àwọn iṣẹ́ àdúgbò lè ṣètò dáadáa.'
    },
    data: {
      en: 'Your answers to the wellbeing survey, with your age group and local government area. No names or phone numbers.',
      pcm: 'Your answers for di wellbeing survey, plus your age group and local government. No name, no phone number.',
      yo: 'Ìdáhùn rẹ sí ìwádìí àlàáfíà, pẹ̀lú ẹgbẹ́ ọjọ́-orí àti ìjọba ìbílẹ̀ rẹ. Kò sí orúkọ tàbí nọ́mbà fóònù.'
    },
    access: {
      en: 'Two named researchers, on a locked computer. Only totals are published.',
      pcm: 'Two researchers wey get name, for computer wey dem lock. Na only total dem go publish.',
      yo: 'Àwọn olùwádìí méjì tí a mọ̀ orúkọ wọn, lórí kọ̀ǹpútà tí a tì pa. Àpapọ̀ nìkan ni a ó tẹ̀ jáde.'
    },
    benefit: {
      en: 'A plain-language report back to the community in English, Pidgin and Yorùbá, and a public meeting on the results.',
      pcm: 'One simple report go come back to di community for English, Pidgin and Yorùbá, plus public meeting about wetin dem find.',
      yo: 'Ìjábọ̀ tí ó rọrùn láti kà padà sí àwùjọ ní Gẹ̀ẹ́sì, Pidgin àti Yorùbá, àti ìpàdé gbangba lórí àbájáde rẹ̀.'
    },
    votes: [
      ['m-ife', 'approve', '', 'Report back within 3 months of the analysis'],
      ['m-kemi', 'approve', '', 'No quotes that could identify anyone'],
      ['m-halima', 'approve', '', '']
    ]
  },
  {
    key: 'ads',
    sample: true,
    requester: { name: 'CalmApp Ltd (sample)', type: 'Wellness app company' },
    durationMonths: 24,
    title: { en: 'Mood data for app advertising' },
    purpose: { en: 'To show more relevant adverts to people who say they feel stressed.' },
    data: { en: 'Mood check-in answers linked to device identifiers.' },
    access: { en: 'The company marketing team and its advertising partners.' },
    benefit: { en: 'Discount codes for the app.' },
    votes: [
      ['m-chidi', 'decline', 'Using mental health answers to target adverts is not something the community agreed to.', ''],
      ['m-kemi', 'decline', 'Linking mood answers to device identifiers can identify people.', ''],
      ['m-adeyemi', 'decline', 'A discount is not a real benefit to the community.', '']
    ]
  },
  {
    key: 'clinic',
    sample: true,
    requester: { name: 'Oke-Ado Community Clinic (sample)', type: 'Primary health centre' },
    durationMonths: 6,
    title: {
      en: 'Planning a weekend counselling clinic',
      pcm: 'Plan weekend counselling clinic',
      yo: 'Ètò ilé-ìwòsàn ìmọ̀ràn ní òpin ọ̀sẹ̀'
    },
    purpose: { en: 'To decide whether to open a free counselling session on Saturdays, and for which age groups.' },
    data: { en: 'How many people in each age group said they would use weekend counselling. No answers about symptoms.' },
    access: { en: 'The clinic manager only.' },
    benefit: { en: 'If the numbers support it, a free Saturday counselling session from next quarter.' },
    votes: [
      ['m-ife', 'approve', '', '']
    ]
  }
];

export async function loadSampleData(okan) {
  const { desk, store } = okan;
  for (const m of SAMPLE_MEMBERS) await desk.addMember(m);
  const ids = {};
  for (const r of SAMPLE_REQUESTS) {
    const { votes, key, ...input } = r;
    const req = await desk.submitRequest(input);
    ids[key] = req.id;
    for (const [memberId, vote, reason, conditions] of votes) {
      await desk.vote(req.id, memberId, { vote, reason, conditions });
    }
  }
  return ids;
}
