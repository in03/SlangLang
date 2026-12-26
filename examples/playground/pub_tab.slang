oi THE PUB TAB
oi A tab nobody can argue with, shared straight between browsers over UHF.
oi No server keeps it. Everyone has their own copy, and they always end up the same.

oi Right arrow shouts a beer. Left arrow drinks one. Up arrow turns your radio off
oi and on, so you can wander out of range and see it all sort itself out after.
oi On a phone, tap the right or left half of the picture.

chuck in tune from uhf.
chuck in random, floor, max from maths.

Crikey! "Pick a secret channel, then get a mate to open this and pick the same one."
gimme the channel.
chuck in screen and keys from telly.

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
brush is screen then get context with "2d"
wide is grab width from screen
tall is grab height from screen
unit is tall dividedby 100

slab on the barbie with x, y, w, h, colour
  grab fillStyle from brush is colour
  brush then fill rect with x times unit, y times unit, w times unit, h times unit
fair go.

scrawl on the barbie with words, x, y, size, colour
  grab fillStyle from brush is colour
  grab font from brush is "bold " plus (howbout floor with size times unit) plus "px sans-serif"
  brush then fill text with words, x times unit, y times unit
fair go.

beer on the barbie with x, y
  howbout slab with x, y, 5, 9, "#e0a526"
  howbout slab with x, y, 5, 2.4, "#fff6dc"
  howbout slab with x plus 5, y plus 3, 1.4, 4, "#fff6dc"
fair go.

picture on the barbie
  left over is howbout add up with shouted minus howbout add up with drunk
  across is wide dividedby unit
  howbout slab with 0, 0, across, 100, "#4a2f1d"

  oi The esky
  howbout slab with 5, 10, 62, 7, "#f6f7f5"
  howbout slab with 5, 17, 62, 54, "#c8102e"
  howbout slab with 8, 20, 56, 48, "#cfe8f3"
  pass the pot, left over
    if pot tops 27, rack off.
    howbout beer with 10 plus (pot leftover 7) times 7.7, 22 plus (howbout floor with pot dividedby 7) times 11.5
  who's got it?
  if left over cops 1, howbout scrawl with "Empty. Shout!", 14, 47, 7, "#4a2f1d"
  if left over tops 28, howbout scrawl with "+" plus (left over minus 28) plus " more", 40, 8, 6, "#f6f7f5"

  oi The chalkboard
  howbout slab with 72, 10, across minus 77, 61, "#1f3a2d"
  row is 0
  dealin who and legend from names
    if row cops 6
      y is 20 plus row times 9
      howbout scrawl with legend, 75, y, 5.4, "#f6f7f5"
      tally is ((grab shouted at who) or 0) plus " in, " plus ((grab drunk at who) or 0) plus " out"
      howbout scrawl with tally, across minus 38, y, 4.6, "#ffc72c"
    make tracks.
    row is row plus 1
  who's full?

  oi Down the bottom
  howbout scrawl with "< Drink one", 5, 82, 5.4, "#f6f7f5"
  howbout scrawl with "Shout one >", across minus 38, 82, 5.4, "#f6f7f5"
  if listening
    howbout scrawl with "UHF " plus the channel plus ": " plus (grab mates from radio) plus " in range", 5, 94, 5.4, "#7fd6a8"
  otherwise
    howbout scrawl with "Radio off. You're on your own", 5, 94, 5.4, "#ffb08a"
  make tracks.
fair go.

oi ---------- The bar ----------
oi Only count a key once each time it goes down
held is tuckshop.
tapped on the barbie with key
  down is grab keys at key
  fresh one is down and not grab held at key
  grab held at key is down
  serve fresh one
fair go.

pour on the barbie
  howbout requestAnimationFrame with pour
  if howbout tapped with "right"
    howbout notch with shouted
    yell out
  make tracks.
  if howbout tapped with "left"
    howbout notch with drunk
    yell out
  make tracks.
  if howbout tapped with "up"
    our listening is not listening
    howbout yell out with yeah
  make tracks.
  picture
fair go.
pour
