# Lessons

Mistakes already paid for. **Read this before you start, and add yours in the same commit that fixes it.**

How to write one: what happened in a sentence, why, and what to do from now on. If a check can catch it, write the check and say which one it is. A lesson that no longer applies is deleted.

- [Building the website](#building-the-website) · [The world on the web](#the-world-on-the-web) · [Tools and this computer](#tools-and-the-computer) · [Performance](#performance) · [Looks](#looks) · [Movement](#movement) · [Life](#life) · [Blender](#blender) · [Film](#film) · [Fingers](#fingers) · [Cards](#cards) · [Words](#words) · [Working method](#working-method)

## Building the website

- **What cleans before working can only be called once.** The function that painted the lines wiped the canvas first. With a second sheet it wiped the first one, and only when the last pencil stopped.
- **The middle of the screen is not where people read.** With the line fixed there, the first text of a page and the last one never had their turn. It goes from a third to three quarters of the screen as the page goes up.
- **Pieces talk through the page.** The drawing knows nothing about the career, nor the career about the drawing: the text says `data-spot="plexus"` and that is all. `blueprint/page.ts` has the list.
- **Prerendering a page does not mean that it gets served.** TanStack Start wrote 75 HTML files and the server drew each page again on every visit, because Nitro makes its list of files before they exist. Everything looked fine. `src/server.ts` reads them now, and a journey checks it. _Look at the headers of what really arrives, not at the folder of the build._
- **A budget that forgets something is not a budget.** The test of the world added up the models and not the two pictures of the ground: another megabyte. It counts what travels now, compressed.
- **Try that a guard bites.** `pnpm boundaries` passed because its pattern matched nothing. It was believed only after adding a forbidden import on purpose and watching it fail. Do the same with every new check.
- **A good fallback hides what is broken.** While developing, questions to Jen never reached her server, and nobody noticed because the search of the browser answered in her place. The proxy has to be in Nitro (`devProxy`), not in Vite. _When something has a plan B, look at who is really answering:_ `source` _says it._
- **When a test is slow, look for the reason before giving it more time.** Compiling one article took two seconds here and more than five in CI, because the highlighter read the grammar of every language. Now it takes 0.2.
- **Long words break phones.** One button in the bar pushed the whole page sideways at 360 px. Two journeys check that nothing scrolls sideways, and there is a short version of the text for phones.
- **Something fixed at the bottom ends up on top of something else.** Jen covered the card of the world. She now has a perch in each layout. After moving anything fixed, look at the world on a phone, and at 810 px of height on a computer.
- **A simple search needs a list of empty words.** Jen found nothing for a question about agents, because the words around it weighed as much as the one that mattered. Empty words are dropped in the three languages, and words of up to three letters have to match exactly.
- **Addresses are part of the code, so they are in English.** For a while each language had its own, `/es/quien-soy` and `/gl/quen-son`, with two functions in the middle of everything that wrote a link. They were right and nobody had asked for them. Without them there is one name for each page, and a language is changed by changing two letters.

- **The router fills what you do not say.** An optional part of an address that is missing takes the value of the current page, so "the whole map", seen from Vigo, led to Vigo. `wholeMap` says it, and a journey presses it.
- **A name that has to be explained is the wrong name.** The backend was called `guardian`, and Borja could not tell what it did or where Mastra was. It is `assistant` now, and everything of Mastra is in the folder of its documentation.
- **Try the questions of real people against the search.** Forty of them showed that nobody says "I live in", they ask "where does he live". `other-words.ts` keeps what they say.
- **The one who makes the pages follows every link.** A link to the trailer was enough: the build asked for the film as if it were a page, read it as text and wrote it over the good one, with the same name and twice the weight. The journey saw that the browser asked for it and was happy. It looks inside the file now.
- **Giving a canvas its own size wipes it.** The drawing behind every page measured itself again whenever the page changed its height, and `canvas.width = canvas.width` leaves it blank until the next turn: one empty frame on each change of page. Nobody could say what was wrong, only that it felt odd. It is measured now, and touched only if it is not the same; and when it is not, it is painted in that very moment.
- **What only happens while working is seen by who works.** React mounts twice in development. The title of the home page went into the world with whoever took its letters, and the first of the two threw them away: in production they flew to the hill, and on the screen of Borja they vanished. What is handed over once has to survive a second pair of hands.
- **What the address says is not what is on the screen.** The footer looked at the address, that changes at once, while the page was still on its way: for a moment there was only a footer, at the top of an empty page. What goes with a page asks for the match of the router.
- **`100%` and `100svh` move with the bar of a phone.** Each time it came or went the canvas had another size, was emptied and drawn again, and the screen looked cut. A canvas behind everything is `100lvh` high and stays.

## The world on the web

- **The guard of private data does not read binaries.** The pieces of the world went out with the names that whoever modelled them had given to each house. `tools/world` removes them now. Pictures and films have metadata too: look at it before adding one.
- **Never call `applyMatrix4` on a packed piece.** Its positions are small integers that its node unpacks. Applying a matrix to them turned the map into confetti. Compute with the matrix and leave the piece alone.
- **A material made with a shader does not travel in a GLB.** Roads arrived white. What it needs goes in the vertices (`_ROAD`, `_MARKS`) and the shader is rebuilt on arrival. Those numbers must stay exact, but only those: packing the rest halved the file.
- **Three.js writes the names of custom attributes in lower case.** `_ROAD` is `_road` in the shader.
- **When you add lines after an `#include` of a shader, start with a line break.** Without it they become part of a comment, with no error at all.
- **What was hidden in the sketch gets exported as visible**: umbrellas, Christmas lights, the saucer, and a buoy inside another one, which nobody saw until the light stopped on it. Filter by name before exporting and look at the result.
- **Colours brighter than white come back as another colour.** Grass was dark blue: a red of 1.17 does not fit in 8 bits and starts again from zero. `tools/world` cuts them at one.
- **What is invisible in the sketch is a white ball in the export.** Areas that only exist to be pressed have to be left out by name.
- **A picture taken in pieces has seams.** The sketch darkens the corners of the screen, and every tile brought its own. Take it in one go, with that effect off.
- **Bake once, not once for each thing.** Preparing the scene for each of 400 meshes took minutes. As one mesh, the whole map takes 40 seconds.
- **Three equal channels weigh three times.** Baked light travelled as grey colour and added 1.2 MB. As one number per point, 400 KB and it looks the same.
- **Numbers with seven digits do not compress.** Where each blade of grass stands weighed more than any city. Rounded to what can be seen, and sorted so that neighbours are together, the plants went from 950 to 270 KB.
- **The packer leaves things behind.** `quantize` moves the instances and keeps the old places in the file, where nobody reads them. Look inside a file that weighs too much before accepting its weight: `tools/world/src/instances.ts` throws them away.
- **A few waves added together draw a grid.** From high up, four sines looked like a tablecloth. Dozens of them, added once into a small picture that repeats and read at three sizes and three angles, do not.
- **Blurry letters are not always small pictures.** The signs had plenty of pixels, but stretched: the graphics card chose the small copy because of the short side. `anisotropy` fixes it for nothing.
- **What only exists by night must not be in the light that is baked.** It would leave its shadow on the empty lot by day. LP45 and Copita go in without it.
- **AVIF for big pictures.** Half of WebP with the same look. Browsers with WebGL 2 read it.
- **Loading and drawing fight for the same machine.** With no graphics card the world was complete, but the page did not answer to a finger: CI found it on its first day. Now, when a machine cannot keep up, it draws only what changes and arrives without the journey. The rules are in `world/domain/pace.ts`, with tests, because nobody here has a slow computer to notice.
- **The shadows are the hidden half of every drawing.** They draw the whole map again, and each piece that landed asked for them. With twice the triangles, CI never finished loading. A machine that cannot keep up now waits for the last piece and draws them once.
- **One layer that fails must not stop the rest.** The first version stopped at the first error and called it finished.
- **One thing, one name.** Pressing the headquarters of Inditex said Arteixo, and its card spoke of both. Three buildings of the campus of Vigo were one place, and three stones opened the same card as the harbour. Whoever presses something wants that thing. If its card would be the same as another one, it is not a place: the stones now open each network.
- **An empty seat is a promise.** The sea had six buoys and two articles: four of them said that they were waiting. Now there is one for each article, and nothing to apologise for.
- **What teaches a machine about itself cannot be the worst moment of its life.** The pace of the map learned while the pieces arrived, so a good phone was taken for a hopeless one and lost the entrance. Gather first, rehearse with nobody looking, measure, and then begin.
- **Nothing divided by nothing is silence for ever.** Where no source was near, the loudness of the rest was compared with a leader that was not there. The browser refuses such a number, and from then on no sound changed. It was seen by listening from a phone at the lighthouse, with the console open.
- **A file name in capitals was one that nobody found.** `takeOff` was recorded, listed and refused by a pattern of lower case letters, and what was heard was the voice made on the spot. Fifty six of fifty seven looked like all of them: a check has to ask for each file as the browser does.
- **A shader that is wrong does not say so in production.** Asking stops everything, so it is only done while working. A name used twice left the sky black and every test was green. A journey asks each browser about each program now, and the first time it found the lamps of the band, that were made before having a colour.
- **A sun with an edge is a drawing.** It was a disc of two colours, and Borja saw a doll. What makes it real is what it does to the rest: it has no border, the air round it is warmer, the clouds near it light up, and it leaves a road on the sea in as many pieces as waves.

## Jen and other agents

- **Try her with the real model as soon as you can.** Every test was green with one that follows a script. The first real afternoon found that she spoke as if she were Borja, that she answered in Galician to whoever wrote in Spanish, and that she wrote the word "null" where there was no action.
- **A field that can be missing gets forgotten.** With `nullable` and always there, a small model fills in every one. It costs four words.
- **What is at the end weighs more.** The language of the answer goes in the last line of the question, next to what she is going to write. In the instructions, fifty lines above, she forgot it one time out of five.
- **If the answer is strange, read what the model read.** She answered the question before the last one, and it was not her: the text had the whole talk in it and nowhere said who was speaking.
- **Check before speaking, not after.** An answer that is written in front of somebody cannot be taken back. Asking first for the sources and then for the words made both possible: to see her write, and to never show what stands on nothing.
- **"And after that?" finds nothing in a search.** What was being talked about has to go along, and what most questions are about, too.
- **Read the specification, not the guide.** Of ten guides about cards for MCP, four told the shape of last year. The final text had been out for two months, at another address.
- **A thing that throws inside WebMCP arrives as "something went wrong".** Give the reason back as an answer, with what to do next.
- **She was covering what she was showing.** An assistant that takes you to a place has to step aside when it arrives.
- **What only fails without `https` fails on the phone of who tries it.** `crypto.randomUUID` is not there on a plain address of the network. The error was swallowed, Jen went to her notes, and to "hello" she said that she had nothing about it. Now she needs none of that, and she has manners of her own when there is no model.
- **The types of a draft are not what a browser has.** They said that `waitForToolsUntil` was always there. Chrome 159 has the tools and not that, and with it the whole site was blank for whoever had the newest thing on: an error in an effect takes the page with it. The tests used another Chrome, two versions ahead. _What is new is asked for as if it could fail, and it is tried in the browser that people have._

## Tools and the computer

- **Which tool answers depends on the order of the `PATH`.** Hooks worked here and failed in Borja's terminal, where asdf found an old pnpm first. Writing the path of each program was a patch; running them inside mise is the solution. _Try the instructions in a clean terminal, not in the one where you prepared everything._
- **A check that suddenly takes minutes is reading something it should not.** The one of borders was going through the 14 MB bundle of the assistant. Excluding every `dist` hid `node_modules/hono/dist` too, and the rules stopped biting without a word. Generated folders are excluded with their whole path.
- **`minimumReleaseAge` hides the newest version.** If the documentation shows an option that does not exist here, compare versions before looking for a mistake.
- **If something refuses a package, do not go around it.** Somebody put that rule there. The one that stopped the server of Blender was gone the next day: ask, wait and try again.
- **Never print the settings of a package manager.** They carry credentials, and hiding them with a pattern fails on the day that matters. Ask for the one value you need. A hook now blocks reading those files.
- **A guard that barks at nothing is still right.** One coordinate out of six thousand looked like something private. The point moved a centimetre, and the pattern stayed as it was.
- **Zsh does not overwrite with `>` here.** It says "file exists" and goes on, and the old file stays. Check that the change is there.
- **The first page can take a second more in a test browser.** It looks for a proxy before connecting. Compare `connectStart` with the paint, not with zero.
- **One more test browser is not free.** Without a graphics card each world uses eight cores. Two at a time.
- **Hundreds of them are not free either, even one by one.** After a night of opening a browser with the graphics card for each picture, journeys began to fail at random and everything was slow. No process was to blame: the system itself was holding more than a hundred gigabytes of compressed memory, and only a restart gave them back. We cannot prove that it was the browsers, but it costs little to act as if it was: one browser for a whole round of pictures, and the complete journeys in CI. _When everything fails at once, look at the machine before looking at the code._
- **An image that changes only its first line does not go up a major.** Dependabot moved the image to Node 26 alone and it broke: Corepack left Node in version 25. The version of Node lives in `mise.toml`, the two stages of the image and `@types/node`, and the four go up together.
- **A hole in a tool is also a hole, but it is not the site's.** The eleven alerts of GitHub came from the documentation server and the command line of Mastra, which never leave the computer. `pnpm why -r` says it in a second. `overrides` closes them until who asks for the old version stops doing it.
- **A cancelled run is a broken main for whoever looks at the badge.** Three merges in a row, and GitHub cancelled the one in the middle, even with `cancel-in-progress` off: only one run can wait in each group. On main each commit is its own group.
- **What goes into the repository is downloaded by its robots too.** `uses: $/…` is safer than `./…`, and it brings the whole repository in one file for each job. With the trailer inside it doubled, and one day it did not arrive in time. `export-ignore` in `.gitattributes` leaves the films out of that file, and nobody who clones notices.
- **What is released has to be what was tried.** The image of a version was built again from its tag: the same code, another day, with nobody looking. It is the one of its commit now, with one more name.

## Performance

- **Say that something is finished when it can be seen.** The map said that it was complete when its last file arrived, and drew all of it afterwards: on a machine with no graphics card, six seconds without an answer just after saying that everything was there. A journey failed one run in three, always while pressing the compass, and the compass had no fault. Reading its code again would never have found it. A list of when the page answered, second by second, did: one hole, always in the same place.

- **Slow is not the same as late.** Each frame moved at most a tenth of a second, so that a stall was not a jump. On a slow machine every frame is late, and a turn of one second took five. One stall is a pause; two in a row are how that machine is, and `pace.step` lets the time go on.

- **A journey that runs out of time is a visitor that waits.** CI has no graphics card, and one journey was always at the edge of its ninety seconds. The easy answer was more seconds. The good one was to ask what a slow machine was doing: drawing without a pause while anything changed, and never listening. Leaving it a breath between drawings made the page thirteen times faster, for everybody who has one.

- **Do not ask a million triangles where the mouse is.** A map with the height of everything, made once while the pieces arrive, answers in microseconds: what is pointed at, what is hidden behind what, and where the ground is. Asking the triangles took a whole frame.
- **What only happens once must not be paid for every time.** The code of the entrance was in every material, asleep, and CI, which has no graphics card, stopped answering in time. Now the materials only know how to be built when they are going to be.
- **Ask first who can win.** The map of times asked thirty pieces for each spot, with their noise, and took 200 ms. Leaving out the ones that lose even with the best luck, 27.

- **Measure at Retina resolution.** Measuring at normal resolution hid the problem for several versions.
- **Post-processing was the biggest cost.** Bloom took more than the world itself. Sprites look the same.
- **Lights cost even when they are off.** Night lights became a texture.
- **Merge what does not move**, but by areas, so the camera only pays for what it sees.
- **Compile and upload before showing.** The first use of a shader or a model is a visible stall.
- **Do not change the set of lights while moving.** It recompiles every material: 700 ms.
- **Compare with the previous version at the same moment.** Other programs change the numbers.

- **Measure what the visitor gets, and not the workshop.** "It lags at the start" was true, and in the development server most of it was Three.js asking the card about each shader. The built website had something else: the height of each town, read at once while it came down. With the processor four times slower there were seven long stops, and now there are two. _Build it, slow it down, and look again before fixing anything._
- **99 % is the longest number.** The percentage only counted what travels, and what was left was putting it in its place and drawing it once. Count everything that takes time, and when only the last step is left say it with words.
- **What never changes should never be asked for again.** The pieces of the map kept their name, so each visit asked for all of them just in case. Now the version of the folder goes in their address, and a second visit downloads none. The pages answer 304.

## Looks

- **A guess about the colour is worth more than a megabyte.** The houses of the coast were boxes with a red lid. Roofs, walls and flat roofs are told apart by their colour and by where they look, and the graphics card draws the tiles, the lime and the gravel. It weighs nothing and costs nothing that can be measured. The first grass was made with the picture of the granite, and it had cracks: each material needs its own noise.

- **A letter of a font is not a drawing of a letter.** The ones of a variable font are built with pieces that lie over each other, and filled nobody sees it. Drawn as a line, the name showed a triangle inside the B and a cross in the r, and "the corners look odd" was all that could be said about it. `tools/pictures/outline-name.ts` joins the pieces, each line starts where there is no corner, and a test looks for lines that cross. _That test passed with the old letters the first time: it did not know how to read them. Now it refuses what it does not understand._
- **A sign does not light its own wall.** With light all around it, the neon of LP45 was pink on pink. What lies flat on a wall gives to the street, and the wall stays dark.
- **One number that is not a number puts out a whole square.** A triangle with no area looked nowhere, and nine metres around it were black. It looked like a decision. The tool refuses now to write a picture with one of those.

- **Look at it at the hour at which it will be seen.** In December it is night until nine, and the map has the real hour: most visitors of a morning would find the worst light of the day. Windows shone and lit nothing. The sketch had already learnt that night lights are a texture, and it had been left behind.

- **Read each card while you look at its place.** The one of the cornfield said that it grows with the calendar, and on 27 December the corn was half grown. A text is a promise: the map keeps it, or the text changes.

- **Take the pictures of the README yourself, and look at them as somebody who has never been here.** Three faults that had been there for days came out at once: a phone with a long screen lost the lighthouse, the map stood on the bar, and the tree of lights was white.

- **Draw the plan before placing anything.** From the camera, the masks of carnival had room; from straight above, their way went through a bench and against Borja. A plan with a grid, what stands up and the ways of whoever moves takes a minute and saves three rounds.
- **Many small lights are one big one.** Six hundred bulbs whose glows add up are a white cone. At night the brightest one wins in each pixel (`MaxEquation`), and the tree has its colours.

- **Lay the drawing over the picture before believing either.** The first render of the wide sheet grew to the wrong side: open sea where Vigo should be. The window of a camera moves with one sign here and the other one there. A small render with the lines on top takes ten seconds, and the good one takes minutes.
- **A line on one plane never crosses itself.** The line that goes round a place followed the ground exactly, and round the lighthouse, half cliff and half sea, it came out as a bow. With two waves it was better from near and still a bow from the general view, and somebody had written here that two waves were enough. Now it is a hoop laid on the ground: it leans and does not bend, so it is a hoop from everywhere. _When a fix is a number, look for the reason._
- **A place with the wrong name is a wrong fact.** The light of Gradiant was going to stop on the square next door. The centre of each piece says where a building is; memory does not. A test keeps them apart.

- **If nobody can see the sky, there is no sky.** The new clouds were there and the general view did not show them: it looked too much from above. Three degrees less and a bit higher, and the map has a horizon. _When something new is not seen, look at the camera before touching the thing._
- **At dusk the light is warm because the shade is cold.** Painting everything orange gives brown.

- **Two surfaces in the same plane flicker**, and only from some distances.
- **Everything baked for the distance must be checked from the distance.** People carried open umbrellas in the sun because they were baked that way.
- **Real plans beat memory.** The Inditex campus was turned 90° for several versions until it was compared with OpenStreetMap.
- **A sign needs contrast.** The official light green of Plexus is lost on white. The letters are a deeper green and stand out from the wall.
- **Low sun, clouds and horizon** do more for the general view than more detail.
- **A view that works on a computer can end inside a wall on a phone.** Each card needs its phone view.
- **Moving one place moves many others.** Shifting a village four metres dragged a river head, a bridge, a bus stop, a walk and three boat routes. Write places relative to each other.
- **What has a card must open it.** A funny line instead of the card made the fiesta look broken.
- **A global focus ring looks at its worst on a text field.** The yellow rectangle was drawn round the input, not round the box people see. The box carries the ring now, in ink, and yellow outlines nothing.
- **When one piece improves, look at its neighbours.** Next to Copita, the woman of the grelos looked broken, and she was the same as the day before.
- **A phone is not a narrow computer.** The bar in two rows, with the question box always there, took a fifth of the screen. In one row, with the box inside the conversation, there is more map and it is easier to press.
- **Anything that lands or stands somewhere needs to know what is there.** The magpie used to land inside houses, and once on Borja's feet.

- **Walk every way to its end.** From above the map was right, and for weeks nobody saw that the quay was closed by its own kerb, that a gangway went against a railing or that four roads ended in a bare circle. Whoever looks at a map goes with their finger along the road. So the check is the same: follow each road, stair and pier, one by one, and ask what is there and what is in the way. _From above one sees shapes; from the ground, whether they make sense._
- **Water does not need a valley: it needs a bed.** The rivers were laid on the ground, and at each corner of the terrain a piece of land came out. Raising the water made it worse. Digging the ground under it, half a metre more than its width, gave a clean shore everywhere.
- **What nobody saw is still there.** A bit of cliff under the water had a hole. When a car park was filled in next to it, the hole was in the middle of the picture. Whoever moves the ground has to look at what it was hiding.
- **The drawing and the map are two things that say the same.** The light of the home page already showed the new quay, and under it the lines were still those of the old one, next to the lighthouse, where everybody looks. When a piece changes, its strokes change too: the ones that came from it leave, and the edges that are seen from that same camera come in.
- **Compare before copying a folder over another.** The build had an old Borja, in one piece, and the website has the one who waves his hand. Copying everything would have left him with his arm down, and no test would have said so. What must not be copied is written in the script now, not in the memory of anybody.

- **A tour needs an end more than it needs stops.** There were two, by dates and by the best of it. The first one jumped from Frades to Vigo, went up to Arteixo and came back next to Frades, and there the button disappeared. Every stop was right and nobody understood it. Now there is only one: it goes round the map, says in which chapter one is, and the last button says _Finish_.
- **Too many doors are no door.** The first card had tours, a credential, a notebook, buoys and twenty-one places. Who arrives for the first time only needs to choose between being shown around and wandering alone.

- **A page moves when what is inside it changes its size.** On hover, a list gained eighteen pixels of margin, some titles needed one more line, and everything under it jumped. In the index of an article the current part was bold, and bold letters are wider. What answers to the mouse or to the scroll changes its place with `translate` or its ink with `-webkit-text-stroke`, and never its size.
- **A place that has parts is one place.** Each part lit its own circle and said the same name, and it looked like the same thing twice. Now there is one line round all of them, as a rubber band.
- **A light that is cut by a straight edge is a stain.** Beside the trailer there was no room for the whole circle. Then it goes out.
- **What unfolds pushes.** An answer that opened in a card made its whole row grow, with a hole in each of the others. If it has two sides, give both the same room and turn it.

## Movement

- **A rule can be right and leave somebody out.** Nobody comes up at sea if a boat is going to pass near, and there were tests for each place. But the Nautilus went along the way of the trawler, and a simulation of fifteen minutes said that it found room four times in a hundred: hardly anybody would ever have seen it. Now it has its own water, and a test asks how often each one can come, not only that it never crosses anybody.

- **A straight piece that will bend needs all of its joints.** The arms of the octopus are modelled straight and curl on the map. The tool that makes pieces lighter saw a cone, kept its two ends and threw the rest away: on the map there were eight shards of glass. What a piece will do has to be known by whoever packs it: `jointed`, in `optimise.ts`.
- **A place that was free may be taken now.** Whale and octopus came with their places from the sketch, and two of them were where the buoys of future articles will be. Nobody would have seen it until the seventh article. Now each place has a test against all the buoys, also the ones that do not exist yet.

- **Packing takes the joints away.** Each part comes out centred on itself, so an arm turned round its middle and the elbow was loose. Copita had been running like that, and at her speed nobody had noticed. `hinge` gives each part its joint back, and the joints are written where the piece is modelled.

- **What measures itself can undo what has just started.** The camera set off towards a buoy, the card told its size a moment later, and the general view was put back in its place. Whoever corrects a position has to know first if somebody is already going somewhere: `helm.isStill`. It came back with the compass, on slow machines only, and the journey of Safari saw it.

- **Look at where a piece is when you measure it.** The blades of the turbines would not come off, and it was because the hill was still landing from the sky, sixteen metres up. Whatever measures a layer has to know whether it has arrived.
- **Cars that share a road need eyes.** Each one had its route and none looked in front: at the first crossing two were one inside the other. Looking at who is ahead, whoever it is, fixed all of the crossings at once.

- **Two pictures of the same thing need the same camera.** In the sketch the drawing was 3D too, so that the pieces could fall on it. Here it is flat, and it did not matter: with the exact camera that made it, the world falls on every line. The camera was saved next to the picture, and that is what made it possible.
- **An entrance is the best loading screen.** Five seconds of something beautiful hide six megabytes. But the clock has to wait for the network, not the other way round.
- **A clock that has to wait must slow down first.** Stopping dead looks like a fault. A third of a second of braking looks like somebody thinking.
- **What leaves the page has to leave before the page does.** The letters of the title fly to the hill. Copied when the new page arrived, there were two tenths of a second without them, and it was all one could see.

- **One continuous path** beats several short trips. The article used to go through the general view first, and people got lost.
- **Pointing at something in a list should not move the camera.** Light it instead.
- **Overlap slow movements** instead of queueing fast ones.
- **Things that share a space need turns.** At sea, a small reservation system ended all collisions.
- **Never leave a transition half way.** If scrolling can stop anywhere, every point must look finished.

- **A limit on an angle does not keep the camera out of a hill.** The elevation had a minimum, and over flat ground it was enough; next to a slope the eye ended up inside, and the map was seen hollow and from below. What is asked now is the height of the ground under the eye, each time that somebody moves it.

- **A story needs somebody who holds the camera.** The four bikes flew round the lighthouse and nobody saw it: they went behind the visitor in three seconds. The sketch had shots, cows, a moon and a farewell, and on the way here only the flight had been kept, because the list said "the bikes fly". What is brought from the sketch is what happens, not what moves.
- **Arriving at a place twice looks like a hiccup.** The page read its data again when it got there, that made another object that said the same, and the camera began the same flight from the middle of it. What decides if something has changed is what it says, and not who made it.
- **A flight that begins in the middle of another has to begin with its speed.** Pressing one house after another stopped the camera dead each time. It carries on now, less and less, while it turns to the new place.
- **When the map moves, the mouse does not point.** It was still, the houses went by under it, and each one lit up and went out.
- **A camera sees nothing nearer than a metre.** The first shot through the coin went through the coin. The lens comes closer; the camera stays.

## Life

- **A foot that is on the ground does not move.** The hórreo that walks was going to swing its legs, and it would have looked like a toy that somebody drags. Each foot stays where it was planted until its turn comes, and knees and hips are worked out from there. A test looks for feet that slide.
- **Infinity is a time until somebody asks for its sine.** The dinosaur waited since for ever, its tail was at the sine of for ever, and it was not drawn at all: only its shadow was there. No error, no warning. What waits has a number, and the test asks for the infinite one too.
- **Say where they are and what they hold, and the rest comes on its own.** A round of football is thirty marks on the grass, with a second and a pose each. How they run, where each foot is and how high the ball goes is worked out from there, so a test can ask if the ball goes between the jumpers, if the foot that kicks it is there, and if the swords touch. _They did not: two people with their right hand forward miss each other by a palm. A search of thirty-six pairs of angles found the ones that meet._
- **Nobody can be in two places.** Borja plays on the meadow and says hello in his square. There is one Borja: he goes from one to the other when nobody is looking, and runs when somebody comes to see him.
- **A character is on the map for who comes to see them.** Borja goes for a walk, but only when nobody is near, and he hurries back if somebody arrives. Whoever presses his name must never find an empty square.
- **One body that bends is lighter than nine poses.** The herd was nine cows baked in place, 110 KB. Two of them that bend their necks in the shader, 43, and they are alive.
- **A tablet is neither a small computer nor a big phone.** Views were chosen for a wide screen and for a tall one, and on a tablet that stands up the card left a strip where one of the three stones was missing, and the lighthouse was under the compass. The general view already went back when it had less room; the places did not. Now all of them ask how much is free, and not what device it is.
- **Who goes back has something behind.** With less room the camera of a place goes back, and behind it there was a roof, a big wheel or a cathedral: on a tablet that stands up, the grelos were the tiles of the workshop. `farthest` says how far each place can be seen from. It is only found by looking at every place in that shape, one by one.
- **Going back from farther is not a view for a phone.** The stone that rocks was seen from eleven metres on a computer. Half as far again, for a phone, was the inside of a building of Vigo. And on the computer it was behind the bar, because its ground is lower than the one beside it. Now eight cameras are tried in one go and somebody looks at the eight.
- **What is loose on the map goes on the ground that is drawn, not on the one that is measured.** The grid of heights is coarser than the slope: a stone that weighs tons was floating by a hand. `smoothAt` reads between the points.

- **Six right sounds are a wrong one.** Each source of the map was where it had to be and as loud as it had to be, and in the square one heard a fountain, birds, an arc, cows, the wind and a sea that was ten kilometres away: noise. A film does not add, it mixes. What is nearest leads, one more goes with it, and the rest goes down.
- **A test can listen.** Nobody who works on this can hear, but which sound is the loudest of a place is a number. The first time that it was asked, the farm sounded like the fountain of the square, because the camera is beside it: the ear had to go nearer to what is looked at. And who welds is heard when his light is seen because both ask the same clock, not because somebody made them agree.
- **An arm that is nowhere.** His mother had only one arm for an hour. The time since the last visit was infinity, the rest of dividing infinity is not a number, and a joint turned by that disappears without an error. It was Borja who saw it, in a picture that had already been called good. Poses are now tested one by one, at every tenth of a second: all their numbers have to be numbers.
- **Many people, and one drawing.** Fifty people made of parts were a third of a megabyte and stood still. A hundred, with a face, are 90 KB and move: seven bodies, painted in pure red, green and blue, and each copy brings its own colours and the angle of each joint.
- **What does not move is not alive, even with the best model.** The band was on its stage with its instruments, and it was a photograph. The second question about any piece is what it does.

- **The light of a car is what it does to the road.** The cars had lamps at night, and they looked like cars with two stickers. With the beam on the asphalt, the tail in red and both of them going out by day, they drive.
- **A sun that is where it has to be is behind whoever looks.** The light of the map comes from the south for everything to have a face, so the sun could never be in front. The one that is seen is another one, as with the moon, and nobody has asked why there are no shadows towards it.
- **Music that ends before the farewell leaves it alone.** The ride of the bikes had its music, and Borja said that there was none: it was twelve decibels down just when the saucer came. Listen to what is remembered, and not to the whole.

## Blender

- **Before inventing where things go, look at what he had already approved.** The first village in Blender had the hairdresser's on the right of the house and a rest area with swings that nobody had asked for. The sketch had every building in its place, the picture of the ground still kept the shape of their yards, and even the sheet of the home page had them drawn: all of it was covered or taken away to fit the invention. _When three things of the map disagree with a new piece, the wrong one is the piece._
- **Noise is not hair, and scales are not either.** The coat of Copita was a noise over her body, and she looked like marble. Then it was a roof of tufts, and she looked like a pine cone. A dog has short hair on most of its body and long hair in five places: the body is smooth now, and there are locks on the chest, the cheeks, the elbows, the thighs and the tail, each one with a root, a way to fall and a point. _The first thing that one sees of an animal is its outline. Detail comes after, and only where it is._
- **A leg with one joint belongs to a table.** A gallop with four rigid legs looks like a toy, whatever the coat. With a knee that folds on the way forward and is straight when it pushes, she runs. And the same knee lets her sit down, so when she rests she is somebody who waits.
- **A good model with a flat colour looks like a cake.** The cathedral had every balustrade in its place and looked new, as if it were made of plastic. Nothing was missing in the geometry: what was missing was eight centuries of rain. Blocks, stripes of water and lichen are drawn in the shader, in metres of the map, and a wall keeps its courses round the corner.
- **The name of a place is what somebody reads when they get there.** Pressing the Tower opened a card that said A Coruña, and so did the stadium and the castle: for the map they were _parts_ of a city. A visitor does not know of parts. If it has a name in the street, it has a card, and the list of thirty-one is read by zones.
- **Count the windows.** The red house had seven where it has six, two where it has one, and none of them over another. From far it was a red house, and who has lived next to it saw it in a second. What is copied from a real thing is counted on its photo, and written down in the script.
- **A hobby is a fact too.** The brothers had half a basketball court, a hoop and a jersey, and all of it had been made up: they play football, on any meadow and in their own clothes. _Nobody invents a job or a date for him, and that looked like decoration, so nobody asked. What somebody plays, wears or likes is asked for before it is modelled, and until then they stand there and say hello._
- **A face is looked at from where a face is looked at.** For many versions Borja had a ball for a nose and eyebrows in the air, and nobody said so because every picture was taken from ten metres. Now his head is made with a portrait next to it, and each change is seen from the front, from both sides and from behind, at half a metre.
- **What is painted on the points goes away with the points.** The beard is a colour on the skin, not a shape, so whoever makes the model lighter thinks that a cheek is flat and can lose half of its points. It came out as a stain. A part that is painted is made light in Blender, before the paint, and nobody touches it after that: `untouched`, in `optimise.ts`.
- **An animal does not go inside a building.** The cow at the door was part of the village, and what is light enough for a village is a cow made of paper: its error is a part of forty metres. What is looked at from two metres travels on its own, with its own error, and then it may as well be alive.
- **The world was not slow to open: it stopped once.** It felt laggy, and the profile said that nine tenths of the longest stop were one call: the card asking for the picture of the ground, that the browser decodes in that very moment. It is decoded aside now, and it travels in strips of 256 rows, one in each frame. From 269 milliseconds to 68. _Before making a hundred things faster, look at who takes the longest stop._
- **How much a piece may lose depends on how large it is.** The error of the simplifier is a part of the size of the whole piece. When the court went away the village got smaller, and with the same number it came out heavier than before.
- **What is taken away with a net takes more than fish.** To clear two bushes from a corner of the village, a rule learnt a new name, and that name was also the one of thirty-four houses. Every test passed, and the village looked perfect: nobody was looking at the wood. _After touching the map, all its places are photographed next to the last ones, not only the one that was touched. And what has to be there is counted in a test._
- **What touches when it stands still is sewn together.** Both legs of some trousers met along the thigh, so they were one surface, and in a kick the cloth went from one leg to the other like a board. Nobody saw it in a second of real life; at a quarter of the speed it was all that one saw. What is going to open needs some air in between, a centimetre is enough.
- **A thousandth of the map is as tall as a person.** What makes a piece light may move its points by a part of its size. One with a fisherman in the west and a scarecrow in the east is as big as the country, and five people became nothing: only their hats and their cups were left. People are made light one by one, before they are put together.
- **A face looks to one side.** The old sheets of the farm came out almost black, and it passed for rust. Their faces were the wrong way round: what was seen was the dark lining underneath. If a colour is far from the one that was written, look at which way the face looks before touching the colour.
- **Try the picture small before the good one.** With twelve samples the whole country takes twenty seconds, and it is enough to see that something is missing. The good one takes six minutes.
- **A light that changes by chance is not a change.** Baking the whole map again touched twenty files, and in seventeen of them nobody could have told the difference. Only the pieces next to the new one went in.
- **A picture from above is not a plan if something covers the page.** A piece went eight metres to the west because the card of the map moves what is looked at, and the lines of metres were drawn from the middle of the screen. A tree that was next to it said so. Measure from something whose place is known.
- **Shade baked in the corners is for small faces.** A plaster wall is one face, its corners are its darkest points, and all of it came out brown. Big faces take a fifth of the shade that small ones do.
- **One good face, and not ten recipes.** Borja had a head measured on his portrait, and everybody else had one of the four simpler recipes that came before it. Next to him they looked like toys. Now there is one skull, and a list of what is different in each person: a jaw, a nose, a haircut, the years. A new neighbour is twenty lines, and none of them is worse than the first one.
- **What a hand holds is asked to the arm.** The rod of who welds ended a palm lower than its spark. Now his feet and his arm are worked out from where the iron is, and not the other way round.

## Film

- **A film sees what an eye forgives.** The trailer went through a test of flashes and it failed twice, and both were faults of the site: the camera of the entrance ran past white walls, and some flames trembled six times in a second. Both are slower now, for everybody. _Pass the site through the tests of a film from time to time._
- **Whoever films has to own the clock.** Frames, `performance.now`, dates, chance and animations: with the five in our hands, the same script gives the same pixels on any computer, and one take can last fourteen seconds. With one of them loose, December came into a summer evening.
- **A proof has to be the same page, only smaller.** Half of the window was the phone layout, and what was framed there had nothing to do with the film. Now the window is the same and what changes is its density.
- **What a set shows is public.** Working copies have layers that are only on one computer. The set closes the door to them before opening the page: it does not depend on who is filming remembering it.
- **A still is the hardest critic of a film.** At thirty frames a second the tail of the whale was a tail; stopped, it was a stick, because its fan lay flat and was always seen from its edge. It was wrong on the map too, and nobody had said it. Now it opens for who stays behind.
- **Let him hear twenty seconds before anybody edits a minute.** Six pieces of music were edited into the film, measured and published before he said no. A short test costs a third, is heard at once, and the one that he liked became the whole film without asking for another note.

## Fingers

- **A map that slips from the finger looks stuck.** On a phone, dragging folded the card, and folding the card moved the map down half a screen, against the finger that went up. Each part was right by itself. Now what is touched is a point of the ground, and everything else works to keep it there.
- **The first touch of the general view was a jump.** The view of the phone was farther than the limit of the zoom, so the first movement pulled it back. Every view that the site chooses has to fit in the limits that the visitor has: there is a test for it.
- **A straight cut looks like a mistake in the margins.** The text of the cards ended against the border, half a line inside and half outside. The padding was there, but at the end of a text that nobody had reached. It fades out now.

## Cards

- **Folded is a state to design, not what is left.** The card of the map was a whole column, and folded it was the same column with its text taken away: a wide empty bar, which in the guided visit cut a button in half. Its height was a number that somebody had measured once. Now what it says decides how high it is.
- **Taking something away leaves its room.** The line of the card went, and the eight pixels that were for it stayed over the title.

## Words

- **His own résumé knew more than we did.** For weeks his path was four lines, and in two public documents of his there were three stages of Plexus, a team of six, a table of courses and a template with more than five hundred stars. Before writing about somebody, read everything that they have already written about themselves, also the old versions.
- **A fact in the wrong place says something else.** “The finance area of Inditex, tech lead of a team of six” was true, and inside the years of Plexus. Next to a first line that says Inditex, everybody read that he leads that team today. A client is not an employer: say who paid, and when it ended. And what he does now is only what he has published about it: a title and a date.
- **One idea is enough, and small.** The waiting state of Jen had the footprints of a magpie, then a circle of light behind the words, and it ended as a gust that only touches the letters. Each version took something away, and each one was better. Drawing four of them side by side took five minutes, and decided it.
- **What gets lost on the way from the sketch.** In sketch v18 the world was seen along the whole beam, under a warm mist. The real website kept the beam and the circle and left the mist behind, because the requirement told the result and not the way. The first attempt to bring it back was from memory, with dots, and it was another thing. Opening the sketch and reading its numbers took ten minutes. When something is liked, write down what makes it good, and when it has to come back, look at it first.
- **An instruction is a request, not a lock.** Jen turned down every errand we tried, only because her instructions asked for it, and each no cost the same as an answer. What must not happen is stopped by code: before the model when it is plain, and after it when only the model can tell. And count both mistakes: a guard that turns away good questions also passes the exam of the bad ones.
- **Half a premise is still a premise.** The first article was going to say that many breaches are found thanks to models with no brakes. The sources said something else: flaws are found by the thousand with AI, but mostly by commercial models with their brakes on, and nobody knows how many breaches began with one. The article says that, and it is better for it. _Look for what contradicts the title before writing the text._
- **Two summaries of the same page did not agree.** One said that Spain had 1,771 notifications in eleven months, and the other that those were the ones of November. The page said 8,861. A figure is read where it is, not where somebody tells it.
- **Chrome does not know Galician.** `Intl` wrote the dates in English in the middle of a Galician page, and the server, which does know it, wrote them well: the page changed under the eyes of the reader. The months are ours now.
- **A dead link is a fact that is no longer true.** Two of his projects had lost their domain, and the website went on sending people there. A link has to be opened, not only written.
- **"Where does he work" and "how does he work" are the same words for a search.** It threw away the small ones, and the answer to both was the same. The words that ask say what kind of answer is wanted: they are a clue now, not noise.
- **A number written by hand gets old without a noise.** The parchment said fifteen secrets when there were already twenty-two, next to a card that counts them. If the code knows it, the code says it; if not, the text does without it.
- **The map of the site was written, and nobody could read it.** It is the same trap as the pages: Nitro makes its list of files before the build has finished. `robots.txt` sent search engines to an address that answered 404, and in the folder everything was in its place. A journey follows that link now, and opens every page of it. _A lesson is not learnt until it is looked for everywhere else._
- **Whoever measures also leaves traces.** The first memory test said that each visit to the map stayed for ever, and it was the test that was holding them: Playwright keeps what it waits for. Without that there was still a leak, a real one, and the path to it was another. _Before believing a leak, ask who is holding it._
- **What two visits share, joins them.** A material in a module is a good way of not making it twice. Three.js writes in it who has to be told when it goes, and that was enough to keep alive every map of the afternoon.
- **A phone gets hot with a picture that does not change.** The map was drawn sixty times a second also for whoever was reading a card over it. Thirty look the same when nobody moves.
- **Three signs that say the same say that something is wrong.** A ring, a bar and a number, and the card behind with the number again. There is one now, and never over a text.
- **A header that only works with HTTPS is an error in the console without it.** On the wifi of home the browser complained about `Cross-Origin-Opener-Policy`. The door sends it only to who can listen to it.
- **A library can ask for what your policy forbids, and go on as if nothing.** Zod tries `new Function` once, to see if it can. It works all the same, and leaves a complaint in the panel of whoever looks. It has a switch.
- **The first film of a phone began lying down.** Its picture was four by five and the film nine by sixteen: at the first press everything moved. What waits has the shape of what comes.

## Working method

- **A text is code too.** After all the journeys had passed, three spaces of a sentence were changed so that it did not break in two lines, and only the quick checks were run again. CI failed in the three browsers: the journey was looking for that sentence. What has been checked is what was there when it was checked.

- **The list of what must not be touched is also the list of what must be there.** For days it was only read before changing something. Read from the other side, it said that the eight letters of the name fall, and that they were lit at night, and in the real map they did neither. What somebody loves is missed before what they asked for.

- **What you cannot hear, you can see.** An agent has no ears. A spectrogram of each place told what was wrong: the horn hidden under the rumble of the sea, a square with no level at all, and gulls that did fall as gulls do. It does not tell if it is pleasant: that needs somebody.

- **A commit that is refused leaves its files waiting, and the next one takes them.** The title started with a name, the check said no, and all the work of an afternoon went out as `docs`. Titles start in lower case, also when the first word is a person: _"say hello when somebody comes"_. And commands that depend on each other go with `&&`.

- **Write down each request with an id** and check them all before delivering.
- **Take a picture of everything you change**, from near and from far, by day and by night.
- **Protect what he loves** by listing it. See [Vision](../product/vision.md#what-must-not-be-touched).
- **A test that fails once deserves a look**, even if it passes the second time.
- **Write documents after checking them against the code.** Writing "a layer that fails leaves a gap" is how we found out that it did not.
- **Slow it down and look at it frame by frame.** The trailer has found what no test did: flashes, a car through a wall, a car under a cow and a frame with nothing on it. `tools/film` with `--draft` makes a film of any moment of the site in half a minute, and the difference between two frames says where it trembles.
- **A guard that is written once and never read again says no for ever.** Jen would not talk about his godfather, who has his own bench on the map, because an old line said that his family was nobody's business. The website had moved on: he tells about all of them. When something becomes public, look for the rules that were protecting it.
- **A test that fails now and then is telling something.** The journey of the stamps failed once on a slow machine and got more time. The second time, its trace said that the next page had arrived in three milliseconds and asked for nothing more: Safari was stuck leaving a page that was sounding, on a machine with no sound card. More time would never have fixed it. The map lets go of the sound when somebody leaves, and only the journey of the sound has it on.
- **What is tried again has to be able to work twice.** A journey pressed a button until its name changed. On a slow machine the first press did it, late, and the second one looked for a name that was no longer there: it passed on the pull request and failed in `main`. Inside a retry, look at how things are before touching them.
- **A jump of one frame is felt and not seen.** He said that the trailer jumped at the beginning, and we looked at the cuts. There was something else: in the middle of the entrance, each time that the map changed its sharpness, one frame was drawn through the ordinary window and not through the one of the entrance. It happened on the website too. Compare each frame with its two neighbours: `tools/film/odd-frames.ts` does it, and the check of the film asks it.
- **A browser cuts a page by whole pixels.** A slow zoom over a page, asked for as a `clip`, jumps by one pixel or by none, and that is what trembling is. Take the whole page and cut it afterwards, in a picture with more pixels than the film.
- **A shell that does not overwrite fails in silence at the end of a chain.** Twice a check looked at the pictures of the time before. If a result does not change after a change, doubt the result first.
- **Look for who else is there before saying that somebody waits.** Cars stopped for the herd, and the herd was one point in the middle of three cows. What a rule knows about the world has to be as big as what is drawn.
- **Asking again for the same with more bass gives another song.** What was right stayed as it was, and what was missing was played over it. A model is asked for ideas; for a correction, a program is better.
- **A door cannot wait for a machine that may not come.** The journeys of the iPhone ran on a Mac of GitHub. One afternoon there was none free: a quarter of an hour in the queue, and the job was cancelled without starting. What has to be green before a delivery runs where there is always room, and the Mac looks on Mondays, when nobody is waiting.
- **Where something is on the screen depends on its shape, and not on the finger.** A journey pressed the map where a phone shows it because the device had fingers. The first tablet, lying down, was pressed in the sea.
- **Slow is a guess until it is measured.** Firefox took a quarter of an hour in CI, and the first answer was to give it more machines. It was not slow: on a Linux with no screen it has no WebGL, and each journey of the map waited for its whole time before giving up. With a screen that nobody looks at, `xvfb-run`, it is as fast as the others. A small probe on a branch of its own said it in three minutes.
- **In a shader, the square of a negative number is not always a number.** `pow(x, 2.0)` with `x` below zero is right on a Mac and on an iPhone, and black on the graphics card of some Android phones: GLSL does not say what it has to be. There were nine, one of them in the light that gives its colour to the map. It is `pow(abs(x), 2.0)`, and a test reads every shader. It was found by reading the code with the skill of the shaders open, and no picture taken here would have shown it: open the skill before writing, and not at the end.
- **A tool that says that all went well may not have done anything.** The pages are written when building, and inside a container the tool could not find its own server: it wrote none of the 141, said so in the middle of a thousand lines and ended with a zero. The image was a site that drew each page when asked for it, and nobody could tell by looking. A step that has to leave something checks that it is there. It was found because the journeys ran for the first time inside a container.
- **An angle that is right may be a whole turn away.** The camera flew by the short side, landed well, and then gave a turn round the place: the flight counted from where it came and the goal from zero. Two angles are compared after bringing them to the same turn.
- **Light over an empty canvas is not light.** `AdditiveBlending` adds to the alpha too, so a dim light over the page is a dark shape. While the canvas is transparent, light does not touch the alpha: `light-over-page.ts`.
- **What a page says first is what it is measured by.** The sign of the map waited half a second for a page that was not there to go away, and for Lighthouse that was a map that took nineteen seconds to say anything. Something that waits for another thing has to know if there is another thing.
- **Two widths with a reason are still two widths.** What has code and tables was wide and the rest was narrow. The rule was good and nobody who visits knows it: they only see that one page is not like the others. When somebody asks for consistency, the answer is one, and not a rule for when there are two.
- **Something that is highlighted has to be next to something that is not.** The first paragraph was bigger, in blue, in bold and underlined, all with good reasons one by one. Two or three words at a time, and never where the voice is already raised.
- **The pictures were taken without movement, and the movement was the error.** The line under each title was drawn as the page went down, so there was always one that was half done. All the pictures asked for less movement, to come out sharp, and in all of them it was whole. Look at things as whoever visits has them.
- **What comes out next to a word is placed by numbers, and not by hand.** A card that hung from its paragraph was right in one line and far away in another. Where it goes is a small function with its tests: under, in the middle, moved only to be whole, over it if there is no room.
- **In Safari a click does not say who pressed.** `pointerType` is in the `pointerdown` that comes before it.
