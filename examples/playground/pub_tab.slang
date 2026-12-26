oi THE PUB TAB
oi A tab nobody can argue with, shared straight between browsers over UHF.
oi No server keeps it. Everyone has their own copy, and they always end up the same.

oi Turn your radio off to wander out of range, keep drinking, then turn it back
oi on and watch it all sort itself out.
oi Use the buttons, or the left, right and up arrows.

chuck in tune from uhf.
chuck in random, floor, min, max from maths.

Crikey! "Pick a secret channel, then get a mate to open this and pick the same one."
gimme the channel.
chuck in screen, keys, finger and room from telly.

oi ---------- Who's drinking ----------
legends is esky: "Shazza", "Davo", "Bluey", "Kaz", "Robbo", "Macca", "Shelley", "Big Trev".
me is (howbout random) then to string with 36 then slice with 2
nickname is grab legends at (howbout floor with (howbout random) times grab length from legends)
Crikey! "G'day, you're", nickname

oi ---------- The clever bit ----------
oi This is a CRDT. Everyone only ever adds to their own two numbers, so when two
oi copies disagree, the bigger number is always the newer one. That makes merging
oi safe in any order, any number of times, no matter who was out of range.
shouted is tuckshop.
drunk is tuckshop.
names is tuckshop.
grab names at me is nickname

oi One more on my own number
notch on the barbie with counts
  grab counts at me is ((grab counts at me) or 0) plus 1
fair go.

oi Keep the bigger of the two, for everybody
merge on the barbie with mine, theirs
  dealin who and amount from theirs
    grab mine at who is howbout max with ((grab mine at who) or 0), amount
  who's full?
fair go.

add up on the barbie with counts
  serve (Object then values with counts) then reduce with a and b givin a plus b, 0
fair go.

oi ---------- The radio ----------
radio is hang on howbout tune with the channel
listening is yeah
Crikey! "You're on channel", the channel plus "."

oi Send the whole tab. It's tiny, and merging it twice does no harm.
oi With asking, everyone who hears it sends theirs back
yell out on the barbie with asking is nah
  if listening, radio then yell with tuckshop: shouted, drunk, names, asking.
fair go.

radio then listen with theirs givin howbout hear with theirs
hear on the barbie with theirs
  if listening
    howbout merge with shouted, grab "shouted" from theirs
    howbout merge with drunk, grab "drunk" from theirs
    Object then assign with names, grab "names" from theirs
    if grab asking from theirs, yell out
  make tracks.
fair go.

radio then roll call with count givin howbout someone moved with count
someone moved on the barbie with count
  if count is 1
    Crikey! "1 mate on the channel."
  otherwise
    Crikey! count, "mates on the channel."
  make tracks.
  yell out
fair go.

oi ---------- The telly ----------
oi Everything's measured in units, so it fits any screen. There are 100 down the
oi short side, give or take
brush is screen then get context with "2d"
unit is 1
across is 100
down is 100

measure up on the barbie
  wide is grab wide from room
  tall is grab tall from room
  if wide isn't grab width from screen, grab width from screen is wide
  if tall isn't grab height from screen, grab height from screen is tall
  our unit is howbout min with wide dividedby 90, tall dividedby 100
  our across is wide dividedby unit
  our down is tall dividedby unit
fair go.

slab on the barbie with x, y, w, h, colour
  grab fillStyle from brush is colour
  brush then fill rect with x times unit, y times unit, w times unit, h times unit
fair go.

oi The last one is how much room the words have. They squash up if they have to
scrawl on the barbie with words, x, y, size, colour, space, side is "left"
  grab fillStyle from brush is colour
  grab font from brush is "bold " plus (size times unit) plus "px sans-serif"
  grab textAlign from brush is side
  brush then fill text with words, x times unit, y times unit, space times unit
fair go.

draw cooler on the barbie with x, y, left over
  howbout slab with x, y, 62, 7, "#f6f7f5"
  howbout slab with x, y plus 7, 62, 54, "#c8102e"
  howbout slab with x plus 3, y plus 10, 56, 48, "#cfe8f3"
  pass the pot, howbout min with 28, left over
    pot x is x plus 5 plus (pot leftover 7) times 7.7
    pot y is y plus 12 plus (howbout floor with pot dividedby 7) times 11.5
    howbout slab with pot x, pot y, 5, 9, "#e0a526"
    howbout slab with pot x, pot y, 5, 2.4, "#fff6dc"
    howbout slab with pot x plus 5, pot y plus 3, 1.4, 4, "#fff6dc"
  who's got it?
  if left over cops 1, howbout scrawl with "Empty. Shout!", x plus 31, y plus 37, 7, "#4a2f1d", 52, "center"
  if left over tops 28, howbout scrawl with "+" plus (left over minus 28) plus " more", x plus 59, y plus 5.5, 5, "#4a2f1d", 40, "right"
fair go.

draw chalkboard on the barbie with x, y, w, h
  howbout slab with x, y, w, h, "#1f3a2d"
  oi Skinny boards put the tally under the name
  skinny is w cops 70
  each is 9
  if skinny, each is 14
  row is y plus 9
  dealin who and legend from names
    if row plus each minus 9 cops y plus h
      ins is (grab shouted at who) or 0
      outs is (grab drunk at who) or 0
      tally is ins plus " in, " plus outs plus " out"
      howbout scrawl with legend, x plus 4, row, 5.6, "#f6f7f5", w dividedby 2
      if skinny
        howbout scrawl with tally, x plus 4, row plus 5.5, 4.6, "#ffc72c", w minus 8
      otherwise
        howbout scrawl with tally, x plus w minus 4, row, 5, "#ffc72c", w dividedby 2 minus 6, "right"
      make tracks.
    make tracks.
    row is row plus each
  who's full?
fair go.

oi ---------- Buttons ----------
button wide on the barbie, serve (across minus 16) dividedby 3
button top on the barbie, serve down minus 21

draw button on the barbie with spot, words, colour, ink
  w is howbout button wide
  x is 5 plus spot times (w plus 3)
  y is howbout button top
  howbout slab with x, y, w, 17, colour
  howbout scrawl with words, x plus w dividedby 2, y plus 10.7, 6.2, ink, w minus 4, "center"
fair go.

oi Which button's under the finger? 0, 1, 2 or nothin
poked on the barbie
  if grab y from finger dividedby unit cops howbout button top, serve nothin
  serve howbout floor with ((grab x from finger dividedby unit minus 5) dividedby (howbout button wide plus 3))
fair go.

picture on the barbie
  measure up
  howbout slab with 0, 0, across, down, "#4a2f1d"
  left over is howbout add up with shouted minus howbout add up with drunk
  floor line is howbout button top minus 4

  if down tops 150
    oi Tall and skinny, so stack them
    howbout draw cooler with (across minus 62) dividedby 2, 6, left over
    howbout draw chalkboard with 5, 74, across minus 10, floor line minus 82
  otherwise
    howbout draw cooler with 5, 5, left over
    howbout draw chalkboard with 71, 5, across minus 76, 61
  make tracks.

  words is "Radio's off. You're on your own"
  colour is "#ffb08a"
  if listening
    words is "UHF " plus the channel plus ": " plus (grab mates from radio) plus " in range"
    colour is "#7fd6a8"
  make tracks.
  howbout scrawl with words, 5, floor line, 5.4, colour, across minus 10

  switch is "Radio off"
  if not listening, switch is "Radio on"
  howbout draw button with 0, "Drink one", "#f6f7f5", "#000000"
  howbout draw button with 1, switch, "#7a4e30", "#ffffff"
  howbout draw button with 2, "Shout one", "#ffc72c", "#000000"
fair go.

oi ---------- The bar ----------
oi Only count a key or a tap once each time it goes down
held is tuckshop.
fresh go on the barbie with thing, what
  now down is grab thing at what
  before is grab held at what
  grab held at what is now down
  serve now down and not before
fair go.

drink one on the barbie
  howbout notch with drunk
  yell out
fair go.
shout one on the barbie
  howbout notch with shouted
  yell out
fair go.
flick the radio on the barbie
  our listening is not listening
  howbout yell out with yeah
fair go.

pour on the barbie
  howbout requestAnimationFrame with pour
  spot is nothin
  if howbout fresh go with finger, "down"
    spot is howbout poked
  make tracks.
  if (howbout fresh go with keys, "left") or spot is 0, drink one
  if (howbout fresh go with keys, "up") or spot is 1, flick the radio
  if (howbout fresh go with keys, "right") or spot is 2, shout one
  picture
fair go.
pour
