oi FIBONACCI PIES
oi Every arvo, the bakery needs as many pies as the last two arvos put together.
oi Each pie is as big as its number, and they fit together in a spiral.

chuck in screen from telly.
chuck in PI, min, sin, floor from maths.

brush is screen then get context with "2d"
wide is grab width from screen
tall is grab height from screen

oi ---------- The sums ----------
arvos is 12
pies is esky: 1, 1.
til grab length from pies equals arvos
  last one is pies sheepshear -1
  one before is pies sheepshear -2
  pies top up with last one plus one before
fully sick.
Crikey! "Pies per arvo:", pies then join with ", "

total is pies then reduce with a and b givin a plus b, 0
Crikey! "That's", total, "pies in", arvos, "arvos. Better ring the baker."

oi ---------- Where each one goes ----------
oi Work around the outside: right, up, left, down
boxes is esky.
left is 0
top is 0
right is 1
bottom is 1
boxes top up with tuckshop: x is 0, y is 0, size is 1.

pass the arvo, arvos minus 1
  size is grab pies at (arvo plus 1)
  way is arvo leftover 4
  if way is 0
    boxes top up with tuckshop: x is right, y is top, size.
    right is right plus size
  or if way is 1
    boxes top up with tuckshop: x is left, y is top minus size, size.
    top is top minus size
  or if way is 2
    boxes top up with tuckshop: x is left minus size, y is top, size.
    left is left minus size
  otherwise
    boxes top up with tuckshop: x is left, y is bottom, size.
    bottom is bottom plus size
  make tracks.
who's got it?

oi Make the lot fit on the telly
zoom is howbout min with wide dividedby (right minus left), tall dividedby (bottom minus top)
zoom is zoom times 0.94
shift x is (wide minus (left plus right) times zoom) dividedby 2
shift y is (tall minus (top plus bottom) times zoom) dividedby 2

oi ---------- Baking ----------
circle on the barbie with x, y, r, colour
  grab fillStyle from brush is colour
  brush then begin path
  brush then arc with x, y, r, 0, PI times 2
  brush then fill
fair go.

oi A pie from above: tin, pastry, crimped edge, lid, sauce
bake on the barbie with x, y, r
  howbout circle with x, y, r, "#8d9296"
  howbout circle with x, y, r times 0.95, "#b8742f"
  pass the crimp, 16
    turn is crimp times PI dividedby 8
    along is (howbout sin with (turn plus PI dividedby 2)) times r times 0.82
    down is (howbout sin with turn) times r times 0.82
    howbout circle with x plus along, y plus down, r times 0.15, "#e3a85a"
  who's got it?
  howbout circle with x, y, r times 0.76, "#d9944a"
  howbout circle with x minus r times 0.12, y minus r times 0.12, r times 0.58, "#e5ac62"
  howbout circle with x, y, r times 0.3, "#c8102e"
  howbout circle with x minus r times 0.08, y minus r times 0.1, r times 0.09, "#ee6a6a"
fair go.

tiles is esky: "#00623b", "#0a7a4c".

dish up on the barbie with arvo, grown
  box is grab boxes at arvo
  size is grab "size" from box times zoom
  x is shift x plus grab x from box times zoom
  y is shift y plus grab y from box times zoom
  grab fillStyle from brush is grab tiles at (arvo leftover 2)
  brush then fill rect with x, y, size, size
  middle is size dividedby 2
  howbout bake with x plus middle, y plus middle, middle times 0.92 times grown

  if size tops 34
    grab fillStyle from brush is "#ffffff"
    grab font from brush is "bold " plus (howbout floor with size times 0.17) plus "px sans-serif"
    grab textAlign from brush is "center"
    grab textBaseline from brush is "middle"
    brush then fill text with (grab pies at arvo), x plus middle, y plus middle
  make tracks.
fair go.

oi ---------- Opening time ----------
oi One pie at a time, with a bit of a bounce as each one lands
start is nothin
drawing on the barbie with now
  if start is nothin, our start is now
  beat is (now minus start) dividedby 450
  grab fillStyle from brush is "#26292b"
  brush then fill rect with 0, 0, wide, tall
  pass the arvo, arvos
    age is beat minus arvo
    if age tops 0
      grown is howbout min with 1, age times 1.6
      if age cops 1, grown is grown times (1 plus (howbout sin with age times PI) times 0.12)
      howbout dish up with arvo, grown
    make tracks.
  who's got it?
  if beat cops arvos plus 2, howbout requestAnimationFrame with drawing
fair go.
howbout requestAnimationFrame with drawing
