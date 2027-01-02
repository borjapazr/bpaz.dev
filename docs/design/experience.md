# Experience

How each page, transition and gesture behaves. What works is in the [roadmap](../product/roadmap.md#what-works-today). Requirement ids are in [Requirements](../product/requirements/README.md).

- [The website](#the-website) · [Transitions](#transitions) · [The entrance](#the-entrance) · [The world](#the-world) · [Time and seasons](#time-and-seasons) · [The sea](#the-sea) · [Secrets](#secrets) · [Visual identity](#visual-identity) · [Phones](#phones)

## The website

### Home

0. **Who he is, in one look.** Under the name: what he does, **where he works** and where he comes from. Language and theme are always up on the right, on every page. [B]
   On a phone the name takes one line and the drawing goes on behind the whole page: a hint under the texts, and whole in the gap that each section leaves, where the light shows the piece of the country that it talks about. The page has no other gaps. Touching it moves the light.

1. **A drawing that draws itself.** Thin blue lines on white paper, stroke by stroke, starting at the lighthouse. About three seconds. There is no 3D here: it is a canvas, and a picture under it.
2. **The light of the lighthouse.** The beam follows the cursor. **The circle where it lands becomes the real world**: coloured, with cars and wind. It behaves like light: the lantern burns, the sides of the beam blur as they go away, there are rays inside it, and what is near the lighthouse is warmer. The world takes shape along the way, and the edge of the circle is a stain of watercolour that moves as slowly as wet paint. It began as the light of sketch v18, and it is a small shader of our own. It only visits what no text covers, and it goes out while two sections change places. Beam and circle are one single shape. With no mouse, or when idle, it wanders from place to place.
3. **The title is traced and then filled**, like someone marking stone. Then the text comes in.
4. **One main button**, "Enter my world": an irregular brush stroke with a window onto the coloured map. The button in the bar is the same thing, smaller.

Scrolling is the browser's own. The camera follows a single smooth curve that goes through the five sections. Text never fades.

| Section                       | Camera                                            | Text on |
| ----------------------------- | ------------------------------------------------- | ------- |
| Hero                          | The whole country, lighthouse on the left         | Left    |
| Latest articles               | The sea                                           | Left    |
| Where curiosity has taken me  | The antenna. Pointing at a fact goes to its place | Right   |
| First, understand the problem | Arteixo                                           | Left    |
| Ask Jen                       | The lighthouse, up close                          | Left    |

### Every page

How all of them are made is [the design system](system.md): the sheet, its list, the lines, the marks and what happens on each screen. Here is only what each one does.

### Writing

List with emblem, title, summary and date. **At rest the whole sea is seen**, with every buoy, and the light goes from one to another, from the newest article to the oldest: **the one next to the lighthouse is always the last that he has written**. [B] Pointing at an article goes to its own, up close, and leaving it comes back to the sea. On the front page the list is shorter and the camera does not move: only the light goes. With two topics or more there is a filter; with one there is nothing to choose. Under the list, the feed.

### Article

A sheet, its list next to it and, below it, **the buoy of that article, real and in colour, inside the light**. Over the title, the sign of the buoy, the date and the minutes, in one line. The list stays in sight; a line goes down next to it as one reads, and the part where one is, is in bold.

### About

The camera goes along with what you read. Each stage of the career lights its own building, and its lamp in the margin turns on. Projects, tools and contact have their place too: the last thing that is lit are the stones with the networks.

The line where the eyes are goes down the screen while the page goes up. That is how the first text and the last one also get their turn.

Where the page takes the whole screen, each stage brings a postcard of its building. It comes in as a plan, in blue ink on white, and **the finger gives it its colours** on its way to the middle of the screen. It keeps them until it goes. The stage that is read is said by its lamp in the margin, and not by the picture: with both together, the picture came in with its colours already and lost them in front of whoever was looking at it.

| Stage                              | Shows                                  |
| ---------------------------------- | -------------------------------------- |
| Inditex, since 2026                | The Arteixo campus                     |
| Plexus Tech, 2016 to 2026          | The Plexus building, not the cathedral |
| Gradiant, 2015 to 2016             | The CITEXVI                            |
| Universidade de Vigo, 2011 to 2016 | The Teleco school                      |
| Frades                             | The village                            |

### Privacy

Ten chapters, in the same voice as the rest: what there is not, how visits are counted, what stays on the device, what is written to Jen, who comes with an assistant, how it is limited, where it passes through, what is outside, which rights there are and who answers. **Every sentence is true of the code.** Whoever changes what is stored or sent changes [the text](../../packages/content/src/privacy) in the same commit. Jen greets with it: "I keep nothing of what you write to me".

### The bar

One bar at the bottom, the same in both modes. Nothing else on screen in web mode.

**The site has two sides, and both say the same.** A section takes to that thing on the side where one is, and only the last button changes side. It keeps what was being seen:

| Section    | On the website | In the world                  |
| ---------- | -------------- | ----------------------------- |
| Home       | The front page | The whole country             |
| Writing    | The list       | The six buoys, seen from land |
| An article | Its page       | Its buoy                      |
| About me   | His page       | Him, in his square            |

A town, a festival or a secret have no page: from there one goes back to where they were. The rule is in [`two-sides.ts`](../../apps/web/src/shared/stage/two-sides.ts), and the name on the top bar follows it too.

|                  | On a computer                                                     | On a phone                                            |
| ---------------- | ----------------------------------------------------------------- | ----------------------------------------------------- |
| The pages        | Words. A pen draws a line under the one you are on                | Five buttons, each with a small drawing and its word  |
| The world        | The brush stroke, a window onto the coloured map                  | The same window, as small as an icon                  |
| Jen              | Perched on the bar, at the end that covers least                  | The button in the middle, with her head over the edge |
| The question box | Always there                                                      | Inside the conversation                               |
| The conversation | A panel over the box, that never moves the page. She hops onto it | A sheet from below, that stays above the keyboard     |

Her window closes when the screen changes from the website to the world, or back: nothing is in front of the change.

Before anything is asked, her window is one more sheet of the site: its pottery, a title where her name is going to be, a sentence that says what she knows of, and a list. **It is the same list as the one of the articles**, with a drawing, a title and what it is about, and it answers in the same way to who points at it. There are four things to ask, that make sense on that page and are not all of the same. What is told about her, that she keeps nothing and that one can bring an assistant, is at its foot and on another paper: it is not something to ask. When Jen does something on a phone the sheet closes, or it would cover what she did, and she says it in a line that goes away.

## Transitions

| From                | To                    | What happens                                                  | Time                  |
| ------------------- | --------------------- | ------------------------------------------------------------- | --------------------- |
| Home section        | Next section          | The camera follows the scroll                                 | –                     |
| List                | Article               | Lines fade, come back with the buoy in place, the light opens | 0.5 s                 |
| Article             | Its buoy in the world | Same buoy, same point on screen; the world opens around it    | 1.2 s                 |
| Buoy in the world   | Its article           | The world closes like an iris around the buoy                 | 1 s                   |
| Website, first time | World                 | [The entrance](#the-entrance), and in a hand a wave           | 9.2 s, can be skipped |
| Website, later      | World                 | A wave from the button you pressed                            | 1.2 s                 |
| World               | Website               | The wave goes back, to the page you were on                   | 1.2 s                 |
| Place               | Place                 | The camera flies in an arc and never goes through a hill      | 1 to 3 s              |

With reduced motion, all of them are direct cuts.

## The entrance

Five AI agents, shown as cursors with a model name, build Galicia on top of the drawing.

1. **The page steps aside.** Each part rises a little and fades, and the cursors come out of it.
2. **The title is the first piece.** The eight letters fly to the hill and become stone.
3. **Each agent brings its pieces.** It says what it is building and frames the empty spot. The piece comes down softly to its drawing. Pieces overlap in time, so something is always happening, but nothing is sudden.
4. **Colour spreads** around each piece like watercolour.
5. **The lighthouse comes last.** The camera goes to it while evening falls. The five agents melt into the lantern, it lights up, and its light sweeps the coast and brings the real time and weather. The camera goes back with it to the general view.

Rules: the ground never moves, no screen shake, no flash, and it can be skipped at any time, with its button or with Escape. It is shown once, only to who goes to the general view, and never to who asks for less movement. On the card of the map there is a button to see it again.

**Only on a computer.** On a phone and on a tablet the map is always built, also the first time, and it opens where he says hello. There the entrance was twelve seconds until anything could be moved, and up to a hundred and seventy megabytes more, in the visit when there is least room. The button is not there either.

### How it is made

- **The map falls exactly on its drawing.** The drawing of the home page was made from a camera, and that camera is known. The 3D starts from it, with the part of the sheet that is on the screen, so each building comes down on its own lines and nothing jumps when the page goes away.
- **Two canvases.** The one of the world is transparent until it has something to show. What has no colour yet lets the drawing through.
- **One map of times.** Every two metres of Galicia have an hour: when the colour arrives, and who brings it. Every wall, roof and tree has its own: when it lands. The graphics card does the rest, and the whole entrance is one number that grows.
- **First it gathers, and then it builds.** It used to load while it was seen, and on a phone that was a scene by jumps, or none: the map took it for a slow machine and skipped it. Now there is a sign with the percentage over the drawing, nothing in 3D moves until everything is here, and it is drawn three times for nobody. The third one is measured, and a weak card starts with fewer dots. Whoever comes to see a place can still look round while the rest arrives.
- **The names, the colours and the times** are in [`domain/entrance`](../../apps/web/src/world/domain/entrance): `builders.ts` for the five of them, and `pieces.ts` for the choreography.

## The world

### General view

The place where you arrive and where you always come back to. From the southwest and fairly low, so that there is **sky, clouds and horizon**. It was chosen by measuring: 31 landmarks visible and none hidden behind another.

### Calling attention, softly

When the visitor does nothing, every few seconds **one place at random lights up and says its name**, for under three seconds. Rules:

- Only in the general view or while looking around, never with a card open.
- Never while dragging, zooming or pointing at something.
- Never a place hidden behind another.
- Not one that has just come up. Remembering which ones have been visited is still to come.

### Pointing at something

A line goes round the place, drawn by a pen, like a hoop laid on the ground, a light comes up from it and a plate says its name, as the signs where a village starts. No icons over the landscape.

- **It goes round the thing, and not round where the camera looks**, that may be a door. No corner of a building is left outside, and the name is over its roof.
- **It stays almost level on a hillside.** What stands there does, and a hoop that leans as the hill is seen from its edge.
- **From very near there is only the name.** Who is at the door has the line behind too, and what is left of it is a stroke across what they look at.

A place is more than its centre: pressing any part of the farm opens the farm. Small places inside big ones win: the hórreo is the hórreo, not Frades.

### Moving

|                          | Mouse                                                                          | Fingers                              | Keyboard                                  |
| ------------------------ | ------------------------------------------------------------------------------ | ------------------------------------ | ----------------------------------------- |
| Move                     | Drag                                                                           | One finger                           | Arrows or WASD                            |
| Zoom                     | Wheel, towards the cursor, or the ring of the compass                          | Pinch, or the ring                   | + and −                                   |
| Turn and tilt            | Any other button, or Shift, Ctrl or Option while dragging. Or drag the compass | Two fingers, or drag the compass     | Shift and the arrows, or Q and E, R and F |
| Face north               | Click the edge of the compass                                                  | Tap the edge                         | Enter, on the compass                     |
| Go somewhere             | Click it, on the map or on the compass                                         | Tap it, on the map or on the compass |                                           |
| From above and in 3D     | The button on the edge of the compass                                          | Same                                 |                                           |
| Back to the general view | The yellow button on its edge. It is only there when you have left             | Same                                 | Escape or 0                               |

**On a trackpad** two fingers up and down come closer, sideways move, and with Shift turn and tilt. To open and close them comes closer too. In Safari the map also turns with them, as a sheet of paper: it is the only browser that tells a page how two fingers turn, so in the rest there is a key.

The keys are the ones that people already know: [Ctrl from Mapbox](https://docs.mapbox.com/mapbox-gl-js/guides/user-interactions/gestures/), [Shift from Google Earth](https://developers.google.com/maps/documentation/earth/use-keyboard-shortcuts) and [Option from the maps of Apple](https://support.apple.com/guide/maps/keyboard-shortcuts-and-gestures-mps36380d1ed/mac). The rules are in [`steering.ts`](../../apps/web/src/world/domain/steering.ts).

Zooming out raises the camera; zooming in lowers it.

**One instrument.** The compass keeps the map inside, as in the sketch. What was below it, two boxes as wide as the compass, goes round its edge now: the zoom is a ring, closer at the top and farther at the bottom, and the general view and the map from above are two small buttons. It takes less than half of the room, and on a phone it fits in a corner.

### Cards

One single panel, always the same: title, text, links and the list of places. **It folds**, and then it is only its title. What it covers is not part of the picture: the camera centres each place in what is left, and follows the card while it moves.

On a phone it is a sheet that goes up and down with a finger. When somebody drags the map it folds by itself, because that is the moment when the map needs the screen.

### The guided visit

Who comes for the first time finds only two things on the card: start the visit, or wander alone. It is offered once. After that it is the first button of the card, and Jen starts it too when somebody asks to be shown around.

| Chapter         | Stops                                                         | Hour                                   |
| --------------- | ------------------------------------------------------------- | -------------------------------------- |
| Where I am from | Frades, the hórreo, Ordes, the workshop                       | Noon                                   |
| My path         | Vigo, Santiago, Arteixo                                       | Noon                                   |
| What I write    | The lighthouse, the harbour                                   | Noon                                   |
| To get lost     | The hillfort, the furancho, the antenna, the fiesta, A Coruña | Noon, sunset, night, night and sunrise |

- **It goes round the map once**, and each stop is near the one before. The tours of before jumped from one end to the other and finished where they had started: nobody knew if it was over.
- **At each stop, two or three sentences:** what is seen there and why it is on this map. The whole card is one press away.
- **The evening falls on the way**, because some places are for the night. After the visit the map goes back to its own hour.
- **The bar is the visit:** four segments as long as their chapters, that also take there, and one big button to go on. The last one says _Finish_.
- **Looking at something else does not lose it.** Whoever presses the map in the middle finds a button to go on from the same stop.

The route is in [`visit/route.ts`](../../packages/content/src/visit/route.ts), with a test that checks that it goes round.

### The credential

Each place leaves its stamp, like on the Camino: one for each of the 39 places, and three for secrets that nobody tells. No order, no hurry and no score.

- **It lands on the card of the place**, at the right of the text, when somebody has been there for a moment. Who only passes by takes no stamp. Its box is there from the start, so nothing moves when it arrives.
- **The credential is in the card of the whole map**: the ones that are there, and an empty circle with the name of each one that is not. Pressing it goes there.
- **They are drawings of the sketch**, in one file that travels when the first one is seen, with a word of its own under each: _VISADO EN REGLA_ for Mr. Mars, _CÓDIGO HEREDADO_ for the hillfort. The ink is worn, and nobody stamps straight.
- A credential is always paper, also with the dark theme.

The browser remembers them, and nobody else.

## Time and seasons

- **Real time in Galicia by default**, with the sunrise and the sunset of that day. The clock is under the compass: pressing it opens the sky, where the visitor moves the hour and chooses the weather. A yellow dot says that somebody has moved the hands, and one button goes back to now.
- **The theme of the page asks for its hour.** Changing to dark on the map is asking for the night, and the other way round. It is what Jen does too, and she also knows about sunsets and storms.
- **Rain is not a storm.** [B] Rain is thin and grey. A storm is a black sky, water that comes from the side in gusts, a sea with foam on its waves, boats that pitch, and **lightning** over the horizon, mostly where one is looking. Its thunder comes later the farther it falls. No strike flashes more than twice, because three in a second can hurt somebody, and who asks for less movement has the storm without it: [`lightning.ts`](../../apps/web/src/world/domain/lightning.ts).
- **The weather is the one that there is in Galicia**, the same for every visitor: the server asks for it and keeps it for half an hour, so nobody outside finds out who is looking. The panel says where it comes from. If it does not answer, the map makes one up as it did before, eight periods of three hours a day, and the panel says that too. See [0027](../architecture/decisions/0027-real-weather-asked-once-for-everybody.md).
- **The moon** has the phase it really has that night, and hangs over the sea, where the general view can see it.
- **The year is under the weather.** Six festivals, each on its own days. What is on now is on the map without asking, and any of them can be seen whenever one wants: the map goes to that day, at its best hour. "Back to now" undoes it.
- **The fields go with the calendar.** The corn of Frades is sown in May, is over your head in August and is picked in September, from one side of the field to the other. In winter the land has turnips, and in March their greens are in flower. The vines lose their leaves in November. The card of the cornfield says what is going on today.
- **To go to another day is to go to all of it:** its festival, its fields and its sun, which in August goes down four hours later than at Christmas.
- **The year begins with fireworks.** The first quarter of an hour of 1 January, on the clocks of Galicia, over whatever the visitor is looking at.

### How the light is made

There are five palettes: day, night, golden, pink and grey. A moment is a mix of them, and everything takes its colour from there: sun, shadows, sky, clouds, haze, sea and windows. Noon with no clouds and midnight are exactly what the map had before.

- **Warm light and cold shadows.** The first dusk was brown all over. What was missing was blue in the shade.
- **At night the light is where somebody would be.** The promenade of A Coruña, the squares, the terrace of the furancho, the band. Roofs and fields stay dark, and that is what makes it a night and not a blue day.
- **The haze is not the colour of the horizon.** With the same one, a sunset paints the whole map.
- **The shadows are drawn again only when the sun has really moved**, which with the real hour is once every few minutes.

| Season              | Where         | What                                                            |
| ------------------- | ------------- | --------------------------------------------------------------- |
| Christmas ✓         | Vigo          | Lights, tree and big wheel. In real life they start in November |
| Carnival ✓          | Frades square | Masks with bells, from the Thursday before to Ash Wednesday     |
| All year ✓          | Cornfield     | Sowing, growth, harvest, stubble and turnips                    |
| San Juan, 23 June ✓ | Orzán beach   | Bonfires                                                        |
| Summer              | Chapel field  | The fiesta every night. The rest of the year, Saturdays         |
| September ✓         | Terraces      | Grape harvest                                                   |
| Samaín, magosto ✓   | Frades        | Pumpkins and chestnuts                                          |
| Winter to early May | N-550         | Grelos. In summer, lettuce                                      |

## The sea

**Distance is age.** The newest article floats next to the lighthouse and each one before it a bit farther, up to twelve. The rest are in the list. The paint fades with the years, and each buoy carries an emblem that says what the article is about. The one about Blood has the drop of that language, red over a buoy that is almost black. [B]

**A buoy with no article is not decoration: it waits.** The drawing of the front page has six, in the same places as the map and with the newest article next to the lighthouse: the first ones are the articles, and the others wait. On the map there is one for each article, and no more.

**Pressing a buoy opens its article.** The world closes around it like an iris and the page appears with the same buoy, on the right, in the light. From there, "See its buoy on the map" goes back to it. They come up from under the water when the map is complete, rock more when there is wind, and at night they flash in turns.

**The general view has room for them.** It goes as far as it takes to fit the whole country in what the card leaves free: from the first buoys to the campus of Vigo.

**Something lives under it.** A whale that breathes three times and says goodbye with its tail, three dolphins, an octopus with its eight arms and the Nautilus, on its way out with the gold of Rande. The first one comes a few seconds after the map is complete, and then one a minute, more or less. Never two at once, never the same one twice in a row, and better where the visitor is looking.

**Nothing crosses anything.** Before coming up, each one looks at where the boats are going to be while it is there. If one of them is going to pass too close, it waits for its turn or goes to another place. None of their places is near a buoy, not even near the ones of the articles that are not written yet. The rules are in [`sea-creatures.ts`](../../apps/web/src/world/domain/life/sea-creatures.ts), with a test for each place.

## Secrets

Nobody announces them on the map. Pressing something that keeps one makes it answer, and Jen has something to say about it. **The notebook appears with the first one**, in the card of the whole map: the ones that have been found, by their name, and a riddle for each of the rest. The browser of the visitor remembers them, and nobody else.

The list is in [`secret-id.ts`](../../packages/contracts/src/secret-id.ts) and what each one says in [`secrets`](../../packages/content/src/secrets/es.ts), in the three languages. The notebook counts only what is on the map.

| Secret                                                                                                                                                                                                                                                                                                                                                                                                                                                       | When                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- |
| The letters of the hill, which fall. Copita, who jumps. Mauro, who may be on the meadow, behind Borja or with a hose, and may not be there. The four bikes and who breathes in a basket: a story of forty seconds, that the camera follows. A stone of tons that rocks with a finger. A tractor that goes at eighty-eight. A bottle with a message, which is not always the same                                                                             | Always                            |
| The whale, the dolphins, the octopus and the Nautilus                                                                                                                                                                                                                                                                                                                                                                                                        | When they come up                 |
| A saucer that takes a cow of Frades, and brings it back a while later                                                                                                                                                                                                                                                                                                                                                                                        | Clear nights                      |
| A bike that crosses the moon, for who is looking at it                                                                                                                                                                                                                                                                                                                                                                                                       | Clear nights                      |
| Two brothers and two swords of light, on the meadow of Frades                                                                                                                                                                                                                                                                                                                                                                                                | Nights with no rain, some of them |
| **From the films of the eighties and nineties.** A torc of gold in the hillfort, somebody with a hat who takes it, and a stone that does not agree. An hórreo in the meadow by the road that gets up, walks and shoots corn. The Dinoseto of Vigo, which wakes up. Somebody on one leg, on a post, on the beach of the lighthouse. A speedboat with four engines and an empanada that must not get cold. A galleon in the cave, for who looks through a coin | Always                            |
| Seven lights that cross the footbridge of the lighthouse on their own. Nobody knows who carries them, and it stays that way                                                                                                                                                                                                                                                                                                                                  | Some nights, if it is dry         |
| The trasno, the goblin of the houses of Galicia. He waits in a corner of Frades and changes places when nobody looks                                                                                                                                                                                                                                                                                                                                         | Every night                       |
| An old code from a game of 1986, typed on the map. There are fireworks                                                                                                                                                                                                                                                                                                                                                                                       | With a keyboard                   |

**The parchment tells where everything is**, for who gives up or does not want to look for it. It opens from the card of the map, from the end of the visit and from Jen, and it has its own address: `/es/world?open=parchment`.

- **Riddles in sight, and the answer on the back of each one**: where it is, when it comes out and what to do. Whoever only wants a clue does not find out more than that. One line turns them all over. A card turns in its place, and moves no other.
- **It takes there, and what hides comes out.** Whoever goes to see the whale does not wait for its turn: `?secret=whale` calls it, and changes the hour or the sky only if with the ones of now it could not be seen, and if it leaves before anybody presses it, it comes back.
- **The sky changes only when it has to.** Every secret was looked at by day, by night, in the fog and in a storm. By day all of them are seen, whatever the weather. Five live at night, and of them the saucer and the bike of the moon want a clear sky, and the lights and the duel want no rain. Neither does Mauro, who is on the grass. Seven more would be lost in the dark: the two magpies, the stone, the torc, the bottle, the speedboat, the whale and the dolphins. The rest stay with the hour that it is. When people leave, they find the sky that they had. The list is in [`needed-sky.ts`](../../apps/web/src/world/domain/needed-sky.ts). A festival is another matter: it goes to its day, at its best hour.
- **The ones that have been found** have their name and a stamp. Being taken there and seeing it counts too.
- **At the end, what changes on its own**: the night, the bad weather, the seven dates of the year, the sounds and the credential.
- It is old paper, by day and by night, like the credential, torn by hand: no two edges are the same.

**The name falls as stone does.** Each letter weighs twelve tons and falls with one finger, away from whoever pushes it. It hits the real ground, slides, raises dust and lies there; the others tremble. A while later it stands up on its own. For who asks for less movement it is up or down, and nobody sees it fall. At night the name is lit from below, as it was in the sketch.

**The galleon.** [B] On top of the cave there is a doubloon with three holes, between two stones. Through the lowest one the lighthouse is seen, and the cave wakes up: a rumble, stones that fall, a light that grows, mist, and bats that go out over whoever looks. Then a bow with its siren comes out over the camera, which is almost on the water, and the sails open one after another over it. It is a galleon of the ones of Rande that has been hiding since 1702: it has moss, a cross of Saint James on its main sail, a scallop over its gallery, gold on its deck and five of its crew at work, besides the captain. The camera goes along it, and it says goodbye in front of the sun with all its guns. It is the wink to The Goonies, which went out of the sketch and came back because Borja missed it. What is of here came first: the cave is As Furnas, and the gold of Rande is a story of the ría. The times are in [`galleon.ts`](../../apps/web/src/world/domain/life/galleon.ts), and its music marks them: the sails open with the orchestra, and the guns fire when it comes back with everything it has. It comes out when the coin is pressed: no boat is ever in its way, and a test says so. Whoever was up in the sea makes room: one day the Nautilus was in front of the farewell.

**What is pressed answers, and nobody repeats themselves.** [B] A stone falls each time that it is pushed. **A scene never waits for anybody**: not for a boat, nor for a car, nor for its own music, that joins it where it is. It is the others who make way. From outside, a secret that waits is a secret that is broken. What Jen says of it is said once, and again only to who comes back after a while: with the eight letters one heard the same joke seven times. The rule is in [`telling.ts`](../../apps/web/src/world/domain/telling.ts). And to find a secret sounds once: a short flourish for the ones that have no scene, and nothing more. There was a melody made by the browser for each one, at each press: twenty of them, and they were tiring.

**Each scene has its music.** [B] The ones that the camera follows had it, and now so do the ones that go on in front of whoever presses: the stone that runs behind somebody with a hat, the duel, the Dinoseto, the hórreo that walks, the crane, the speedboat, the whale, the Nautilus, the octopus, the dolphins, the saucer, the bike of the moon and the seven lights. Seventeen, and no two alike. It begins with the scene, its blows are the ones of what is seen, and it goes when whoever was looking goes: the drum waits for the foot of the crane, the hórreo puts one on each beat, and the band of the speedboat comes in when the boat is at full speed. When it is over the map is heard again, and so is the music if somebody presses again. Which one belongs to each, and how long it is, is in [`stage.ts`](../../apps/web/src/world/domain/stage.ts).

**The ride of the four bikes.** Four friends come out of the hut of the hillfort, one of them in a red hoodie. There are cows on the road, so they go over them, round the lighthouse with a magpie next to them, and across a full moon. At the gate somebody comes to pick up who was in the basket. The times are in [`ride.ts`](../../apps/web/src/world/domain/life/ride.ts), the shots in [`ride-shots.ts`](../../apps/web/src/world/domain/life/ride-shots.ts), and [`film.ts`](../../apps/web/src/world/scene/camera/film.ts) brings the night, moves the camera, and leaves the hour and the view as they were. Whoever touches the map takes it back at once. With less movement there is no ride, only what Jen says. It has its own music, which goes with the scene and not with a place.

**The two magpies.** The English say that one brings sorrow and two bring joy. Whoever greets the one on the path of the lighthouse twice sees her fly to the village and become somebody that Borja was waiting for, and the two of them cross the country on a motorbike at sunset. She agreed to be here.

**How a wink to a film is made.** It is not the film: nobody has a name, nothing is copied, and the thing is from here first. An hórreo already had four legs, a hillfort already had a treasure, and Vigo already had a dinosaur. Whoever has not seen the film sees something that belongs to the map. The ones of the sky and the straight of Frades, the bikes and the tractor, were the first two.

## Visual identity

| Piece   | Choice                                                                                                          |
| ------- | --------------------------------------------------------------------------------------------------------------- |
| Colours | Cobalt `#15389b`, porcelain `#f1f5fb`, night `#0c2061`, yellow `#ffcd2e` only for what you can press or look at |
| Titles  | Piazzolla 900, optical size 30                                                                                  |
| Text    | Bricolage Grotesque, 400 to 800                                                                                 |
| Pattern | Own border inspired by Galician pottery. Never a copy of Sargadelos                                             |
| World   | Realistic scale model: granite, slate, tile, whitewash, old wood                                                |

Both typefaces are open (SIL OFL) and embedded as subsets.

## Phones

- The website is complete. The world opens on demand, in a lighter version.
- **It begins in the square, with somebody who says hello.** From afar the whole country is a stain of colours on a phone, and nobody knows what to do with it. From that near, one wants to touch it.
- In portrait the general view looks more from above, so the whole country fits.
- Each place has its own framing and is centred in the space left by the card.
- Labels shrink so the six buoys fit at once.
