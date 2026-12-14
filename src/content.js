// Grade 8 Social Studies: term review Jeopardy.
// Built from the three unit tests (Empowerment, Wabanaki and Wampum, Acadie and Sources)
// and checked against the class readings. Reworded on purpose: no clue copies a test question.
// The categories that go past the readings are in geography.js and culture.js.
// A square can hold one clue or a list of them. With a list, the game picks one it has not used lately.

import { GEOGRAPHY, GEOGRAPHY_FINALS } from './geography.js';
import { CULTURE, CULTURE_FINALS } from './culture.js';

export const VALUES = [100, 200, 300, 400, 500];

const TERM = [
  {
    id: 'empowerment',
    name: 'Empowerment',
    clues: [
      {
        clue: 'An empowered person has control over what?',
        answer: 'Their own life',
        note: 'Also accept: their own choices or decisions. Empowered people can act on their needs, beliefs and feelings.',
        choices: ["Other people's lives", 'Their own life', 'The government', 'Their classmates'],
        correct: 1,
        source: 'Empowerment notes · p. 1',
      },
      {
        clue: 'Where does a police officer get the authority to stop a speeding car?',
        answer: 'From the law',
        note: 'Also accept: from the government. The other way to get authority is by agreement, like a team choosing its captain.',
        choices: ['From a vote', 'From being strong', 'From being older', 'From the law'],
        correct: 3,
        source: 'Empowerment notes · p. 1',
      },
      {
        clue: "An older student grabs your hat and won't give it back. Does he have power, authority or both?",
        answer: 'Only power',
        note: 'He can make it happen, but he has no right to. Authority is the right to make decisions.',
        choices: ['Only power', 'Only authority', 'Both of them', 'Neither of them'],
        correct: 0,
        source: 'Empowerment notes · p. 1',
      },
      {
        clue: 'Imagine a new law that stops people of one religion from voting. Why would it break the Charter?',
        answer: "It doesn't treat everyone equally.",
        note: 'Also accept: it is discrimination, or it takes away their right to vote. The Charter protects us from unfair laws.',
        choices: [
          'Only the police can make a new law',
          'Voting is only for people with jobs',
          'It does not treat everyone equally',
          'The Charter does not allow new laws',
        ],
        correct: 2,
        source: 'Empowerment notes · p. 1',
      },
      {
        clue: 'Priya is 14. She has a part-time job and volunteers at an animal shelter. Give two reasons she is empowered.',
        answer: 'Her job gives her money and choices. Volunteering lets her make a difference.',
        note: 'Accept any two: earning money gives her choices; work experience helps her later; she helps a cause she believes in; she is learning life skills. "She has a job" needs a because.',
        choices: [
          'She is an adult now and can live on her own',
          'She earns money and helps a cause she cares about',
          'She has power over her boss and over the other workers',
          'She gets her authority from the law and from her friends',
        ],
        correct: 1,
        source: 'Empowerment notes · p. 2',
      },
    ],
  },
  {
    id: 'woven-words',
    name: 'Woven Words',
    clues: [
      {
        clue: 'Wampum beads come from the sea. What are they made of?',
        answer: 'Shell',
        note: 'White beads came from the whelk, a sea snail. Purple beads came from the quahog, a clam. Purple was rarer.',
        choices: ['Stone', 'Fish bone', 'Shell', 'Driftwood'],
        correct: 2,
        source: 'Woven Words · p. 1',
      },
      {
        clue: 'The story of Hiawatha belongs to the People of the Longhouse. What is another name for them?',
        answer: 'The Haudenosaunee',
        note: 'Say it hoh-dee-noh-SHOH-nee. They come from what is now New York State.',
        choices: ['The Haudenosaunee', "The Mi'kmaq", 'The Peskotomuhkati', 'The Wolastoqiyik'],
        correct: 0,
        source: 'Woven Words · p. 2',
      },
      {
        clue: 'The white line on this belt is left open at both ends. What does that tell other nations?',
        answer: 'They can join the peace too.',
        note: 'The line is a path of peace. The Tuscarora followed it in the early 1700s, and the Five Nations became six.',
        choices: [
          'They must stay behind the border',
          'They will have to pay to pass through',
          'They should get ready for a war',
          'They can come and join the peace',
        ],
        correct: 3,
        source: 'Woven Words · p. 3',
        image: {
          src: 'hiawatha-belt',
          alt: 'A purple belt with four white squares, a white tree in the centre, and a white line joining them.',
          caption: 'A drawing of the Hiawatha Belt',
        },
      },
      {
        clue: "Why can't just anyone read a wampum belt?",
        answer: 'You have to learn the speech that goes with it.',
        note: 'The beads are not letters or words. The pattern reminds a trained reader what the speech says.',
        choices: [
          'The beads spell words in a very old alphabet',
          'You have to know the speech that goes with it',
          'The pattern is hidden on the back of the belt',
          'Only a chief is ever allowed to look at the beads',
        ],
        correct: 1,
        source: 'Woven Words · p. 1',
      },
      {
        clue: 'Tadodaho was the last leader to say no to the peace. Give two reasons not to fight him.',
        answer: 'Killing would bring more revenge, and the peace needed his nation too.',
        note: 'Accept any two: one killing brings revenge; it would start the war again; all five nations had to agree; he became a keeper of the peace when they gave him an important job instead.',
        choices: [
          'He had the biggest army, and he lived too far away',
          'He was very old, and his nation had already agreed to it',
          'It would bring revenge, and the peace needed his nation',
          'He had made the first belt, and only he could read it',
        ],
        correct: 2,
        source: 'Woven Words · p. 2',
      },
    ],
  },
  {
    id: 'wabanaki',
    name: 'People of the Dawn',
    clues: [
      {
        clue: 'Which word means "People of the Dawn"?',
        answer: 'Wabanaki',
        note: "Say it wah-bah-NAH-kee. The nations include the Mi'kmaq, Wolastoqiyik, Peskotomuhkati, Penobscot and Abenaki.",
        choices: ['Haudenosaunee', 'Onondaga', 'Acadian', 'Wabanaki'],
        correct: 3,
        source: 'Unit Review · The Wabanaki',
      },
      {
        clue: "Which tree's bark was used for the outside of a traditional canoe?",
        answer: 'Birch',
        note: 'Paper birch and white birch both count. The bark is light, keeps water out and bends without cracking.',
        choices: ['Cedar', 'Birch', 'Spruce', 'Maple'],
        correct: 1,
        source: 'The Canoe That Grew in the Woods',
      },
      {
        clue: 'You are far up a river and a seam in your traditional canoe starts to leak. What do you seal it with?',
        answer: 'Spruce gum',
        note: 'Also accept: pine gum or tree gum. Paddlers carried extra, heated it and sealed the seam on the riverbank.',
        choices: ['Spruce gum', 'Spruce roots', 'White cedar', 'Deer hide'],
        correct: 0,
        source: 'The Canoe That Grew in the Woods',
      },
      {
        clue: 'The Peskotomuhkati, or Passamaquoddy, asked other nations to help choose a new chief. Why not decide alone?',
        answer: 'So no single family or nation could take all the power.',
        note: 'Also accept: so everyone had a say, or so they all agreed. Messengers went by canoe to bring the other nations.',
        choices: [
          'So the new chief would be rich enough to lead',
          'So the oldest chief could always pick his own son',
          'So no single nation could take all the power',
          'So the other nations would have to obey them',
        ],
        correct: 2,
        source: 'Made by Hand, Chosen Together',
      },
      {
        clue: 'How did making their own canoes empower the People of the Dawn? Give two reasons.',
        answer: 'They could fix them anywhere, and they could go where they chose.',
        note: 'Accept any two: everything came from the forest nearby; nobody could cut off their supplies; they could repair a leak on the riverbank; they could travel to food, trade and other nations; messengers could reach meetings.',
        choices: [
          'They could sell them to France and stop hunting',
          'They could fix them anywhere and go where they chose',
          'They could stay in one place and let the food come to them',
          'They could keep other nations off the rivers and the lakes',
        ],
        correct: 1,
        source: 'The Canoe That Grew in the Woods',
      },
    ],
  },
  {
    id: 'island',
    name: 'The Island',
    clues: [
      {
        clue: "Which animal's fur did French traders want most?",
        answer: 'Beaver',
        note: 'Beaver felt hats were in fashion in Europe. The French also came here to fish for cod.',
        choices: ['Fox', 'Caribou', 'Beaver', 'Seal'],
        correct: 2,
        source: 'The Island · p. 1',
      },
      {
        clue: 'On St. Croix Island, men had swollen gums and their teeth came loose. What sickness did they have?',
        answer: 'Scurvy',
        note: 'It comes from going months without fresh food. That winter, 35 of the 79 men died.',
        choices: ['Smallpox', 'Frostbite', 'Measles', 'Scurvy'],
        correct: 3,
        source: 'The Island · p. 2',
      },
      {
        clue: 'In the winter of 1604, ice filled the river around this island. What could the men no longer get from shore?',
        answer: 'Firewood and fresh water',
        note: 'Accept either one. The ice moved with the tide, so boats could not cross. The men melted snow to drink.',
        choices: ['Firewood and water', 'Wheat and apples', 'Kettles and axes', 'Letters from France'],
        correct: 0,
        source: 'The Island · p. 2',
        image: {
          src: 'champlain-island',
          alt: 'An old printed map of a small island with buildings and gardens, and a river all around it.',
          caption: "Champlain's map of St. Croix Island, printed in 1613",
        },
      },
      {
        clue: 'How did the Peskotomuhkati, or Passamaquoddy, get through the same winter that killed so many French?',
        answer: 'They moved to where the food, shelter and firewood were.',
        note: 'Also accept: they moved with the seasons, or they knew the land. They had lived here for thousands of years.',
        choices: [
          'They stayed on the island in stone houses',
          'They moved to where food and firewood were',
          'They sailed south and came back in the summer',
          'They lived on food sent over on ships from France',
        ],
        correct: 1,
        source: 'The Island · p. 2',
      },
      {
        clue: 'By 1700, families in Acadie no longer thought of themselves as French. Give two reasons why.',
        answer: 'They were born here, and they had never seen France.',
        note: "Accept any two: born here; never saw France; this was their only home; their families had been here for generations; the Mi'kmaq were their neighbours, friends and sometimes family.",
        choices: [
          'They had stopped speaking French and going to church',
          'They were angry at the king and wanted a new one',
          'They had all moved here from England and Boston',
          'They were born here and had never seen France',
        ],
        correct: 3,
        source: 'The Island · p. 3; The Upheaval · p. 2',
      },
    ],
  },
  {
    id: 'upheaval',
    name: 'The Upheaval',
    clues: [
      {
        clue: 'Every 15 August, people in Acadian towns bang pots and blow horns. What message are they sending?',
        answer: '"We are still here."',
        note: 'It is National Acadian Day. About one in three New Brunswickers speaks French, and most of them are Acadian.',
        choices: ['"The harvest is done."', '"The ships are coming."', '"We are still here."', '"The war is over."'],
        correct: 2,
        source: 'The Upheaval · p. 4',
      },
      {
        clue: 'After the Acadians were sent away, Britain gave their farms to new settlers. Where did the settlers come from?',
        answer: 'New England',
        note: 'The newcomers did not know how to look after dikes. In 1759 they needed Acadian prisoners to fix them.',
        choices: ['New England', 'Scotland', 'France', 'Quebec'],
        correct: 0,
        source: 'The Upheaval · p. 4',
      },
      {
        clue: 'This is an aboiteau, a pipe through a dike. When the tide comes in, what does the flap do?',
        answer: 'It shuts and keeps the sea out.',
        note: 'The rising water pushes it shut. At low tide it opens, and fresh water drains out of the field.',
        choices: [
          'It opens and lets the sea in',
          'It shuts and keeps the sea out',
          'It spins and grinds the wheat',
          'It lifts and lets the boats pass',
        ],
        correct: 1,
        source: 'The Upheaval · p. 1',
        image: {
          src: 'aboiteau',
          alt: 'A side view of the sea, a wall of earth with a pipe through it, a flap on the pipe, and a field.',
          caption: 'An aboiteau, seen from the side',
        },
      },
      {
        clue: 'An Acadian family needs a new field. Why would they choose the salt marsh over the forest?',
        answer: 'The marsh was already flat and open, with rich soil.',
        note: "Accept one good reason: no trees to chop; no stumps; rich mud from the tides; some knew how from France; it left the Mi'kmaw hunting forests alone.",
        choices: [
          'The forest belonged to farmers from Boston',
          'The salt in the mud helped their wheat to grow',
          'The marsh was too high up for the tide to reach',
          'The marsh was already open, with rich soil',
        ],
        correct: 3,
        source: 'The Upheaval · p. 1',
      },
      {
        clue: 'The British wanted the Acadians to promise to fight for the king. Give two reasons they said no.',
        answer: "They might have to fight their Mi'kmaw friends or their French cousins.",
        note: "They wanted to stay neutral, on neither side. Accept any two: they might have to fight French soldiers; or Mi'kmaw friends; or cousins in Cape Breton; their villages might be attacked.",
        choices: [
          "They might have to fight Mi'kmaw friends and French cousins",
          'They wanted to sail back to France and join the French army there',
          'They were too busy building ships and had no men left to send',
          'They had already promised to fight for New England and for Boston',
        ],
        correct: 0,
        source: 'The Upheaval · p. 2',
      },
    ],
  },
  {
    id: 'sources',
    name: 'Primary or Secondary?',
    clues: [
      {
        clue: 'A British captain stood here in 1758 and drew what he saw. Is his drawing a primary or secondary source?',
        answer: 'Primary. He was there.',
        note: 'A primary source is made by someone who was there, at the time.',
        choices: [
          'Secondary, because it is a drawing',
          'Primary, because he was there',
          'Secondary, because he was British',
          'Primary, because it is in a museum',
        ],
        correct: 1,
        source: 'The Upheaval · p. 2',
        image: {
          src: 'louisbourg-1758',
          alt: 'An old picture of the fortress of Louisbourg seen from a distance.',
          caption: 'Louisbourg, on Cape Breton, 1758',
        },
      },
      {
        clue: 'You make a poster about the Upheaval for class. Is your poster a primary or secondary source?',
        answer: 'Secondary. It was made later.',
        note: 'A secondary source is made later, about the event. You were not there in 1755.',
        choices: [
          'Primary, because you made it yourself',
          'Primary, because it has true facts',
          'Secondary, because it was made later',
          'Secondary, because it is not in a real book',
        ],
        correct: 2,
        source: 'Acadie Vocabulary · Sources',
      },
      {
        clue: "This British officer's journal tells us a lot about 1755. Why did so few Acadians write about it?",
        answer: 'Most of them could not read or write.',
        note: 'They passed their story down by telling it, parent to child.',
        choices: [
          'Most of them could not read or write',
          'Most of them had already forgotten about it',
          'They were not allowed to own any paper',
          'They thought nobody would ever believe them',
        ],
        correct: 0,
        source: 'The Upheaval · p. 3',
        image: {
          src: 'winslow-journal',
          alt: 'A printed page of old-fashioned English writing.',
          caption: "A printed page from John Winslow's journal",
        },
      },
      {
        clue: 'Jefferys painted this scene of 1755 more than 150 years later. What could it be a primary source for?',
        answer: 'How people in his own time pictured the Upheaval',
        note: 'He was not in the church in 1755, so the painting is his guess. It does show how Canadians in the early 1900s imagined it.',
        choices: [
          'What the church looked like inside in 1755',
          'What the soldiers were wearing in 1755',
          'How many men were in the church in 1755',
          'How people in his time pictured it',
        ],
        correct: 3,
        source: 'The Upheaval · p. 3',
        image: {
          src: 'jefferys-order',
          alt: 'A painting of soldiers and a crowd of men inside a church while an officer reads from a paper.',
          caption: 'Painted by C. W. Jefferys',
        },
      },
      {
        clue: "John Winslow promised that whole families would sail on the same ship. How do we know that didn't happen?",
        answer: 'Acadians who were sent away wrote that families were split up.',
        note: 'For full marks, say why we can trust it: the writers were on the ships themselves, so their letter to the King is a primary source. They wrote it in Philadelphia.',
        choices: [
          'Winslow wrote a letter to the King to say he was sorry',
          'An old painting shows families on different ships',
          'Acadians who were sent away wrote about it in a letter',
          'Settlers from New England counted the people on each ship',
        ],
        correct: 2,
        source: 'The Upheaval · p. 3',
      },
    ],
  },
];

const TERM_FINAL = {
  category: 'Who Is in Control?',
  clue: 'Pick one: the Wabanaki, the Haudenosaunee or the Acadians. How did they keep control over their own lives?',
  answer: 'For example: the Wabanaki built their own canoes, so they could go where they chose.',
  note: 'Right means one people, plus one true thing they did to run their own lives. Haudenosaunee: made one law of peace, kept it with wampum. Acadians: grew their own food, stayed neutral, came back, kept their language.',
};

// A board is six categories, picked on the title page, where they are listed by group.
export const BOARD_SIZE = 6;
export const GROUPS = [
  { id: 'term', name: 'This term' },
  { id: 'geography', name: 'Canada and geography' },
  { id: 'culture', name: 'Culture and fun' },
];
const inGroup = (group, items) => items.map((item) => ({ ...item, group }));

export const CATEGORIES = [
  ...inGroup('term', TERM),
  ...inGroup('geography', GEOGRAPHY),
  ...inGroup('culture', CULTURE),
];
export const FINALS = [
  ...inGroup('term', [TERM_FINAL]),
  ...inGroup('geography', GEOGRAPHY_FINALS),
  ...inGroup('culture', CULTURE_FINALS),
];
export const cluesFor = (cat, row) => [].concat(cat.clues[row]);
