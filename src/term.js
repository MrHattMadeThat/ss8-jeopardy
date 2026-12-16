// This term's categories, from the class readings. The class has been tested on all of it,
// so every clue is quick: one short question, one short answer. Two clues for each square.

import { q } from './geography.js';

const image = {
  belt: {
    src: 'hiawatha-belt',
    alt: 'A purple belt with four white squares, a white tree in the centre, and a white line joining them.',
    caption: 'A drawing of the Hiawatha Belt',
  },
  island: {
    src: 'champlain-island',
    alt: 'An old printed map of a small island with buildings and gardens, and a river all around it.',
    caption: "Champlain's map of St. Croix Island, printed in 1613",
  },
  aboiteau: {
    src: 'aboiteau',
    alt: 'A side view of the sea, a wall of earth with a pipe through it, a flap on the pipe, and a field.',
    caption: 'An aboiteau, seen from the side',
  },
  louisbourg: {
    src: 'louisbourg-1758',
    alt: 'An old picture of the fortress of Louisbourg seen from a distance.',
    caption: 'Louisbourg, on Cape Breton, 1758',
  },
  winslow: {
    src: 'winslow-journal',
    alt: 'A printed page of old-fashioned English writing.',
    caption: "A printed page from John Winslow's journal",
  },
  jefferys: {
    src: 'jefferys-order',
    alt: 'A painting of soldiers and a crowd of men inside a church while an officer reads from a paper.',
    caption: 'Painted by C. W. Jefferys',
  },
};

export const TERM = [
  {
    id: 'empowerment',
    name: 'Empowerment',
    clues: [
      [ // 100
        q('An empowered person has control over what?', 'Their own life', 'Also accept: their own choices.',
          ['Their own life', 'Other people', 'The government', 'Their classmates']),
        q('What do we call the right to make decisions and give orders?', 'Authority', null,
          ['Authority', 'Strength', 'Popularity', 'Equality']),
      ],
      [ // 200
        q('What gives a police officer the authority to stop a car?', 'The law', 'Also accept: the government.',
          ['The law', 'The siren', 'A vote', 'The driver']),
        q('Who has the authority to give a driver a speeding ticket?', 'A police officer', null,
          ['A police officer', 'A bus driver', 'A firefighter', 'A store owner']),
      ],
      [ // 300
        q('A bully grabs your hat and keeps it. Is that power or authority?', 'Power', 'They can do it, but they have no right to.',
          ['Power', 'Authority', 'Both of them', 'Neither of them']),
        q('A team picks its captain. Where does the captain get authority?', 'The team agreed to it', 'Authority comes from the law or from agreement.',
          ['The team agreed to it', 'The law says so', 'The captain is strongest', 'The captain is oldest']),
        q('Which word means you can make something happen, allowed or not?', 'Power', 'Power is being able to. Authority is being allowed to.',
          ['Power', 'Permission', 'Authority', 'Equality']),
      ],
      [ // 400
        q('Which document protects Canadians from unfair laws?', 'The Charter', 'The Canadian Charter of Rights and Freedoms.',
          ['The Charter', 'The Census', 'The Treaty', 'The Budget']),
        q('A law says one religion cannot vote. What is the word for that kind of unfairness?', 'Discrimination', null,
          ['Discrimination', 'Immigration', 'Confederation', 'Authority']),
      ],
      [ // 500
        q('A 14-year-old gets a part-time job. Name one way it empowers them.', 'They earn their own money', 'Also accept: more choices, new skills, experience for later.',
          ['They earn their own money', 'They get power over the boss', 'They can skip school for it', 'They become an adult']),
        q('Name one thing a teacher has the authority to do that a student does not.', 'For example: give marks', 'Accept anything true. You be the judge!',
          ['Give out marks', 'Ask a question', 'Read a book', 'Join a club']),
      ],
    ],
  },
  {
    id: 'woven-words',
    name: 'Woven Words',
    clues: [
      [ // 100
        q('What are wampum beads made of?', 'Shell', null,
          ['Shell', 'Stone', 'Bone', 'Glass']),
        q('Wampum beads come in two colours. Name one.', 'White or purple', 'Purple was rarer.',
          ['Purple', 'Green', 'Yellow', 'Orange']),
      ],
      [ // 200
        q('What is another name for the People of the Longhouse?', 'The Haudenosaunee', 'Say it hoh-dee-noh-SHOH-nee.',
          ['The Haudenosaunee', 'The Peskotomuhkati', 'The Wolastoqiyik', "The Mi'kmaq"]),
        q('Purple wampum comes from the shell of which animal?', 'A clam', 'The quahog. White beads came from the whelk, a sea snail.',
          ['A clam', 'A crab', 'A turtle', 'A lobster']),
      ],
      [ // 300
        q('The white line is open at both ends. What does that tell other nations?', 'They can join the peace', null,
          ['They can join the peace', 'They must stay away', 'They will have to pay', 'They should get ready for war'], image.belt),
        q('How many nations first joined together in the Great Peace?', 'Five', 'The Tuscarora made it six in the early 1700s.',
          ['5', '2', '10', '13']),
      ],
      [ // 400
        q('To read a wampum belt, what do you have to learn?', 'The speech that goes with it', 'The beads are not letters. They remind the reader what to say.',
          ['The speech that goes with it', 'The names of all the beads', 'How to count in French', 'How to make the beads']),
        q('Which nation followed the path of peace and made the Five Nations six?', 'The Tuscarora', null,
          ['The Tuscarora', 'The Penobscot', 'The Abenaki', "The Mi'kmaq"]),
      ],
      [ // 500
        q('Who was the last leader to say no to the peace?', 'Tadodaho', null,
          ['Tadodaho', 'Hiawatha', 'Champlain', 'Winslow']),
        q('Tadodaho kept saying no. What did they offer him to win him over?', 'An important job', 'He became a keeper of the peace.',
          ['An important job', 'A chest of gold', 'A fast canoe', 'An island']),
      ],
    ],
  },
  {
    id: 'wabanaki',
    name: 'People of the Dawn',
    clues: [
      [ // 100
        q('Which name means "People of the Dawn"?', 'Wabanaki', null,
          ['Wabanaki', 'Haudenosaunee', 'Onondaga', 'Acadian']),
        q('What happens at dawn?', 'The Sun comes up', 'The Wabanaki live in the east, where the Sun rises first.',
          ['The Sun comes up', 'The Sun goes down', 'The tide goes out', 'The Moon is full']),
      ],
      [ // 200
        q("Which tree's bark covers a traditional canoe?", 'Birch', null,
          ['Birch', 'Cedar', 'Spruce', 'Maple']),
        q('Name one of the Wabanaki nations.', "For example: the Mi'kmaq", "Accept Mi'kmaq, Wolastoqiyik, Peskotomuhkati (Passamaquoddy), Penobscot or Abenaki.",
          ["Mi'kmaq", 'Onondaga', 'Tuscarora', 'Inuit']),
      ],
      [ // 300
        q('Your birchbark canoe springs a leak. What do you seal it with?', 'Spruce gum', 'Also accept: pine gum or tree gum.',
          ['Spruce gum', 'Wet sand', 'Maple syrup', 'Clay']),
        q('Name one reason birchbark is good for canoes.', 'It is light', 'Also accept: it keeps water out, or it bends without cracking.',
          ['It is light', 'It is heavy', 'It is soft', 'It is sticky']),
      ],
      [ // 400
        q('What is another name for the Passamaquoddy?', 'The Peskotomuhkati', null,
          ['The Peskotomuhkati', 'The Haudenosaunee', 'The Wolastoqiyik', 'The Tuscarora']),
        q('A nation needed a new chief. How did messengers reach the other nations?', 'By canoe', null,
          ['By canoe', 'By horse', 'By sailing ship', 'By wagon']),
      ],
      [ // 500
        q('Other nations helped to choose a new chief. What did that stop?', 'One family or nation taking all the power', 'Also accept: it made sure everyone had a say.',
          ['One family taking all the power', 'The chief from ever travelling', 'The other nations from talking', 'Young people from having a say']),
        q('You can build your own canoe. What freedom does that give you?', 'You can go where you choose', 'Also accept: you can fix it anywhere, or nobody can cut off your supplies.',
          ['You can go where you choose', 'You can stop hunting for food', 'You can stay home all year', 'You can make others obey you']),
      ],
    ],
  },
  {
    id: 'island',
    name: 'The Island',
    clues: [
      [ // 100
        q("Which animal's fur did French traders want most?", 'Beaver', null,
          ['Beaver', 'Fox', 'Seal', 'Moose']),
        q('Besides furs, which fish did the French cross the ocean for?', 'Cod', null,
          ['Cod', 'Tuna', 'Trout', 'Shark']),
      ],
      [ // 200
        q('Swollen gums and loose teeth: which sickness is it?', 'Scurvy', null,
          ['Scurvy', 'Smallpox', 'Measles', 'Frostbite']),
        q('What did people in Europe make out of beaver fur?', 'Hats', null,
          ['Hats', 'Blankets', 'Boots', 'Sails']),
      ],
      [ // 300
        q('Ice trapped the men on this island. Name one thing they could not get.', 'Firewood or fresh water', 'Accept either one. They melted snow to drink.',
          ['Firewood', 'Snow', 'Salt water', 'Sand'], image.island),
        q('In what year did the French start their settlement on St. Croix Island?', '1604', null,
          ['1604', '1755', '1867', '1492']),
      ],
      [ // 400
        q('79 men spent the winter on St. Croix Island. How many died?', '35', 'Accept anything from 30 to 40.',
          ['35', '3', '12', '78']),
        q('In winter, the Peskotomuhkati did not stay in one place. Why?', 'They moved to where the food was', 'Also accept: to find shelter and firewood.',
          ['They moved to where the food was', 'They were lost in the snow', 'They were looking for gold', 'They were following the French']),
      ],
      [ // 500
        q('What causes scurvy?', 'Not eating fresh food', 'Also accept: no fruit or vegetables, or no vitamin C.',
          ['Not eating fresh food', 'Not getting any sleep', 'Being bitten by fleas', 'Drinking salt water']),
        q('By 1700, why did many Acadians no longer feel French?', 'They were born here', 'Also accept: they had never seen France.',
          ['They were born here', 'They had forgotten French', 'They came from Boston', 'They had a new king']),
      ],
    ],
  },
  {
    id: 'upheaval',
    name: 'The Upheaval',
    clues: [
      [ // 100
        q('Who bangs pots and makes noise every 15 August?', 'The Acadians', 'It is National Acadian Day. The message is "We are still here."',
          ['The Acadians', 'The Loyalists', 'The British', 'The Vikings']),
        q('In what year did the Upheaval begin?', '1755', null,
          ['1755', '1604', '1867', '1914']),
      ],
      [ // 200
        q('What did the Acadians build to keep the sea off their fields?', 'Dikes', null,
          ['Dikes', 'Bridges', 'Forts', 'Canals']),
        q("Who got the Acadians' farms after they were sent away?", 'Settlers from New England', null,
          ['Settlers from New England', 'Soldiers from Old Quebec', 'Soldiers from Spain', 'The Haudenosaunee']),
      ],
      [ // 300
        q('The tide is coming in. What does the flap do?', 'It shuts', 'It keeps the sea out. At low tide it opens and lets fresh water drain.',
          ['It shuts', 'It opens', 'It spins', 'It floats away'], image.aboiteau),
        q('Why was a salt marsh easier to farm than a forest?', 'There were no trees to cut down', 'Also accept: no stumps, or rich soil.',
          ['No trees to cut down', 'No tides to worry about', 'No mud on the ground', 'No need for any dikes']),
      ],
      [ // 400
        q('The Acadians would not pick a side, British or French. What is the word for that?', 'Neutral', null,
          ['Neutral', 'Loyal', 'Royal', 'Rebel']),
        q('What did the British want the Acadians to promise?', 'To fight for the king', null,
          ['To fight for the king', 'To speak only English', 'To move to Quebec', 'To give up farming']),
      ],
      [ // 500
        q('Name one group the Acadians did not want to fight against.', "The Mi'kmaq or the French", 'Their friends, and their cousins.',
          ["The Mi'kmaq", 'The British', 'The Spanish', 'The Vikings']),
        q('In 1759, the new settlers needed help from Acadian prisoners. What for?', 'To fix the dikes', 'The newcomers did not know how.',
          ['To fix the dikes', 'To sail the ships', 'To teach them French', 'To hunt for beaver']),
      ],
    ],
  },
  {
    id: 'sources',
    name: 'Primary or Secondary?',
    clues: [
      [ // 100
        q('You were there, and you wrote it down. Primary or secondary?', 'Primary', null,
          ['Primary', 'Secondary', 'Both of them', 'Neither of them']),
        q('A history textbook about 1604. Primary or secondary?', 'Secondary', 'It was made later, by someone who was not there.',
          ['Secondary', 'Primary', 'Both of them', 'Neither of them']),
        q('A soldier writes a letter home from the war. Primary or secondary?', 'Primary', null,
          ['Primary', 'Secondary', 'Both of them', 'Neither of them']),
      ],
      [ // 200
        q('Your class poster about the Upheaval. Primary or secondary?', 'Secondary', 'You were not there in 1755.',
          ['Secondary', 'Primary', 'Both of them', 'Neither of them']),
        q('A photo of a hockey game, taken from the stands. Primary or secondary?', 'Primary', 'The person who took it was there.',
          ['Primary', 'Secondary', 'Both of them', 'Neither of them']),
        q('A museum sign about the Upheaval, written last year. Primary or secondary?', 'Secondary', null,
          ['Secondary', 'Primary', 'Both of them', 'Neither of them']),
      ],
      [ // 300
        q('A captain stood here in 1758 and drew what he saw. Primary or secondary?', 'Primary', null,
          ['Primary', 'Secondary', 'Both of them', 'Neither of them'], image.louisbourg),
        q('This officer wrote in his journal as the Upheaval happened. Primary or secondary?', 'Primary', null,
          ['Primary', 'Secondary', 'Both of them', 'Neither of them'], image.winslow),
        q('A movie about the Titanic, made in 1997. Primary or secondary?', 'Secondary', 'The ship sank in 1912.',
          ['Secondary', 'Primary', 'Both of them', 'Neither of them']),
      ],
      [ // 400
        q('This scene of 1755 was painted over 150 years later. Primary or secondary?', 'Secondary', 'The painter was guessing what it looked like.',
          ['Secondary', 'Primary', 'Both of them', 'Neither of them'], image.jefferys),
        q('Why did so few Acadians write about 1755?', 'Most could not read or write', null,
          ['Most could not read or write', 'Most of them did not care', 'Most of them had no paper', 'Most forgot all about it']),
        q('Two people saw the same fight but tell it differently. Why?', 'They have different points of view', 'Also accept: they stood in different places, or each took a side.',
          ['They saw it differently', 'They were both asleep', 'They were not there', 'They are the same age']),
      ],
      [ // 500
        q('Most Acadians could not write. How did they pass down their story?', 'They told it out loud', 'Parent to child.',
          ['They told it out loud', 'They carved it in stone', 'They made a film of it', 'They wove it into belts']),
        q('Your grandmother tells you about a storm she lived through. Primary or secondary?', 'Primary', 'She was there. It does not have to be written down.',
          ['Primary', 'Secondary', 'Both of them', 'Neither of them']),
        q('Why should you check more than one source?', 'One could be wrong', 'Also accept: one could leave something out, or take a side.',
          ['One could be wrong', 'One could be heavy', 'One could be long', 'One could be free']),
      ],
    ],
  },
];

export const TERM_FINALS = [
  {
    category: 'Still Here',
    clue: 'The Acadians were sent away in 1755. Name one way you can tell that Acadians are still here today.',
    answer: 'For example: many people here speak French.',
    note: 'Accept the flag, the Tintamarre, 15 August, Acadian food, music, family names or towns.',
  },
];
