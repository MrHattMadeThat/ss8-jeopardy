// Suggested replacement questions, for the review page only. The game does not read this file.
// swap: for a question that may be too hard. `old` is the start of its text, `why` says what is hard about it.
// spare: an extra for that square, to use in place of anything you ditch.
// Choices are [right, wrong, wrong, wrong], the same as in src/.

const swap = (value, old, why, clue, answer, note, choices, image) => ({ value, old, why, clue, answer, note, choices, image });
const spare = (value, clue, answer, note, choices, image) => ({ value, clue, answer, note, choices, image });

export const SUGGESTIONS = {
  empowerment: [
    swap(400, 'A law says one religion cannot vote', 'A long set-up for one word',
      'Treating people unfairly because of their skin colour is called what?', 'Discrimination', 'Also accept: racism.',
      ['Discrimination', 'Immigration', 'Confederation', 'Authority']),
    spare(100, 'Who has authority over the players in a hockey game?', 'The referee', null,
      ['The referee', 'The goalie', 'The fans', 'The announcer']),
    spare(300, 'Who has the authority to make laws in Canada?', 'The government', 'Also accept: Parliament.',
      ['The government', 'The police', 'The newspapers', 'The army']),
    spare(500, 'Name one right that people in Canada have.', 'For example: freedom of speech', 'Accept any true one: religion, voting at 18, being treated equally, a fair trial.',
      ['Freedom of speech', 'Free pizza', 'A free car', 'A day off every week']),
  ],
  'woven-words': [
    swap(400, 'Which nation followed the path of peace', 'A hard name to remember',
      'What did the nations bury under the Great Tree of Peace?', 'Their weapons', 'Some people say "bury the hatchet" comes from this.',
      ['Their weapons', 'Their gold', 'Their canoes', 'Their wampum']),
    swap(500, 'Who was the last leader to say no', 'A hard name to remember and to say',
      'The Peacemaker went from nation to nation. What did he ask them to stop doing?', 'Fighting each other', null,
      ['Fighting each other', 'Trading for furs', 'Building longhouses', 'Growing corn']),
    swap(500, 'Tadodaho kept saying no', 'One small detail of the story',
      'Why did makers use both purple and white beads in one belt?', 'To make a picture or pattern', null,
      ['To make a picture', 'To make it heavier', 'To make it float', 'To scare enemies']),
    spare(100, 'What is a wampum belt for?', 'Holding a message', 'Also accept: a promise, an agreement or a story. It does not hold up pants.',
      ['Holding a message', 'Holding up pants', 'Catching fish', 'Carrying water']),
    spare(200, 'What kind of home did many Haudenosaunee families share?', 'A longhouse', null,
      ['A longhouse', 'An igloo', 'A castle', 'A lighthouse']),
    spare(300, 'What does the tree in the centre of this belt stand for?', 'Peace', 'Also accept: the Onondaga Nation.',
      ['Peace', 'War', 'Winter', 'Money'], 'hiawatha-belt'),
  ],
  wabanaki: [
    swap(400, 'What is another name for the Passamaquoddy', 'Hard to say, and harder to remember',
      'Many Wabanaki families went to the coast in summer. What food did they get there?', 'Fish and clams', 'Accept any food from the sea.',
      ['Fish and clams', 'Bread and cheese', 'Maple syrup', 'Apples and pears']),
    swap(500, 'Other nations helped to choose a new chief', 'Needs a long answer about a small detail',
      'A birchbark canoe is light. How did that help between two rivers?', 'You could carry it', 'Carrying a canoe over land is called a portage.',
      ['You could carry it', 'You could burn it', 'You could sell it', 'You could eat it']),
    spare(100, 'Which ocean do the Wabanaki see the Sun rise over?', 'The Atlantic', null,
      ['The Atlantic', 'The Pacific', 'The Arctic', 'The Indian']),
    spare(200, 'What covers a wigwam, the traditional Wabanaki home?', 'Birchbark', 'Also accept: bark.',
      ['Birchbark', 'Snow', 'Bricks', 'Metal']),
    spare(300, 'Which big forest animal gave the Wabanaki meat, hides and bone tools?', 'The moose', 'Also accept: deer, caribou or bear.',
      ['The moose', 'The cow', 'The horse', 'The sheep']),
  ],
  island: [
    swap(400, '79 men spent the winter', 'A number to memorize',
      'Many men died on St. Croix Island that winter. What killed most of them?', 'Scurvy', null,
      ['Scurvy', 'A war', 'A shipwreck', 'A fire']),
    swap(500, 'By 1700, why did many Acadians', 'A big idea, hard to put into words',
      'In spring, the sick men on the island got better. What helped them?', 'Fresh food', 'The Peskotomuhkati traded them fresh meat.',
      ['Fresh food', 'A doctor', 'New blankets', 'A long rest']),
    spare(100, 'Which country did the men on St. Croix Island come from?', 'France', null,
      ['France', 'England', 'Spain', 'Portugal']),
    spare(200, 'Who drew this map of St. Croix Island?', 'Samuel de Champlain', null,
      ['Samuel de Champlain', 'Christopher Columbus', 'John Winslow', 'Jacques Cartier'], 'champlain-island'),
    spare(300, 'Why did the French choose an island to live on?', 'It was easy to defend', 'Also accept: safe from attack.',
      ['It was easy to defend', 'It had gold on it', 'It was warm all winter', 'It already had a town']),
    spare(500, 'The French left the island after one winter. Where did they move?', 'Port-Royal', 'Also accept: Nova Scotia, or across the bay.',
      ['Port-Royal', 'Boston', 'Montreal', 'Paris']),
  ],
  upheaval: [
    swap(500, 'In 1759, the new settlers needed help', 'One small detail, and a date',
      'What happened to many Acadian families when they were put on the ships?', 'They were split up', null,
      ['They were split up', 'They became rich', 'They took over the ships', 'They went to China']),
    spare(100, 'What happened to the Acadians in the Upheaval?', 'They were forced to leave', null,
      ['They were forced to leave', 'They won a great big war', 'They found a lot of gold', 'They all became soldiers']),
    spare(200, 'What did soldiers do to Acadian houses so nobody could come back?', 'They burned them', null,
      ['They burned them', 'They painted them', 'They moved them', 'They sold them']),
    spare(300, 'How were the Acadians sent away in 1755?', 'By ship', null,
      ['By ship', 'By train', 'By canoe', 'By wagon']),
    spare(400, 'Some Acadians got away before the ships left. Where did they hide?', 'In the woods', "The Mi'kmaq helped many of them.",
      ['In the woods', 'In the fort', 'In Boston', 'On the ships']),
  ],
  sources: [
  ],

  provinces: [
  ],
  capitals: [
    swap(400, 'In 1864, leaders met', 'Needs the history too',
      'Regina was named for Queen Victoria. Which other capital was named for her?', 'Victoria', 'It is the capital of British Columbia.',
      ['Victoria', 'Winnipeg', 'Edmonton', 'Halifax']),
    swap(500, 'In half the provinces', 'Needs two facts about each province',
      'Which provincial capital is the farthest east?', "St. John's", 'In Newfoundland and Labrador.',
      ["St. John's", 'Halifax', 'Charlottetown', 'Fredericton']),
    swap(500, 'Put these capitals in order', 'Four places to hold in your head',
      'Which of these is NOT a capital: Regina, Calgary, Halifax or Winnipeg?', 'Calgary', 'The capital of Alberta is Edmonton.',
      ['Calgary', 'Regina', 'Halifax', 'Winnipeg']),
    swap(500, 'In 1857, Queen Victoria chose', 'A history question in a capitals category',
      'Name the capitals of any three provinces.', 'For example: Fredericton, Halifax and Toronto', "Victoria, Edmonton, Regina, Winnipeg, Toronto, Quebec City, Fredericton, Halifax, Charlottetown, St. John's.",
      ['Fredericton, Halifax, Toronto', 'Moncton, Montreal, Calgary', 'Vancouver, Sydney, Halifax', 'Saint John, Regina, Toronto']),
    spare(100, "Where in Ottawa does Canada's government meet?", 'Parliament Hill', 'Also accept: the Parliament Buildings.',
      ['Parliament Hill', 'The White House', 'The CN Tower', 'Buckingham Palace']),
    spare(200, 'Which capital city has the CN Tower?', 'Toronto', null,
      ['Toronto', 'Ottawa', 'Halifax', 'Winnipeg']),
    spare(300, 'The Oilers play hockey in which capital city?', 'Edmonton', null,
      ['Edmonton', 'Winnipeg', 'Regina', 'Toronto']),
  ],
  'land-water': [
  ],
  maps: [
    swap(400, 'What is the latitude of the Equator', 'A number they may not have met',
      'You walked south to get to school. Which direction do you walk to get home?', 'North', null,
      ['North', 'South', 'East', 'West']),
  ],
  world: [
  ],
  canada: [
  ],

  culture: [
    swap(500, 'Is a wampum belt material culture', 'Two terms, and a reason as well',
      'Name one thing people here do in winter that is part of our culture.', 'For example: play hockey', 'Accept anything people do together: skating, ice fishing, a carnival, holiday meals.',
      ['Play hockey', 'Get cold', 'Grow taller', 'Breathe air']),
  ],
  money: [
  ],
  'new-brunswick': [
  ],
  inventions: [
  ],
  food: [
  ],
};

// The Last Voyage (the final question). These are written answers, so there are no choices.
export const FINAL_SUGGESTIONS = [
  { group: 'geography', old: 'Your boat is lost at sea', why: 'Two terms and two explanations',
    category: 'Three Seas', clue: 'Canada touches three oceans. Name all three.',
    answer: 'The Atlantic, the Pacific and the Arctic', note: 'Any order.' },
];

// Questions Claude put straight into the game to fill a square, which the teacher has not seen yet.
export const FRESH = [
  'This food is rice with fish, often wrapped in seaweed. What is it called?',
  'Which green fruit do you mash to make guacamole?',
  'Chocolate is made from the beans of a tree. What are those beans called?',
  'Which country do pizza, pasta and opera come from?',
  'Which country do tacos and mariachi bands come from?',
  'During which month do many Muslims not eat or drink until the Sun goes down?',
  'Which people of long ago built pyramids and made mummies?',
  'The Olympic Games began long ago in which country?',
  'Who has the authority to give a driver a speeding ticket?',
  'You put coins in a jar and do not spend them. What are you doing?',
  'You buy a $3 snack and pay with a $5 bill. How much change do you get?',
  'This company has gas stations all over the Maritimes and a big oil refinery in Saint John. Name it.',
];
