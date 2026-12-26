oi ROO DODGE
oi Steer with the arrow keys, or hold down either side of the picture.
oi Dodge the roos. Scoff the pies. Get home before dark.

chuck in Scene, Color, Fog, PerspectiveCamera, WebGLRenderer from "three@0.180.0".
chuck in Mesh, Group, MeshLambertMaterial, MeshBasicMaterial from "three@0.180.0".
chuck in BoxGeometry, SphereGeometry, ConeGeometry, CylinderGeometry from "three@0.180.0".
chuck in HemisphereLight, DirectionalLight from "three@0.180.0".
chuck in screen, keys and room from telly.
chuck in random, sin, abs, min, max, floor from maths.

oi ---------- Set the scene ----------
arvo is "#f08a4b"
scene is fresh Scene
grab background from scene is fresh Color with arvo
grab fog from scene is fresh Fog with arvo, 40, 150

eyes is fresh PerspectiveCamera with 62, grab width from screen dividedby grab height from screen, 0.1, 400
grab position from eyes then set with 0, 5, 9
eyes then look at with 0, 1, -14

telly is fresh WebGLRenderer with tuckshop: canvas is screen, antialias is yeah
telly then set size with grab width from screen, grab height from screen, nah

scene then add with fresh HemisphereLight with "#ffd9b0", "#7a3b1e", 2
sunlight is fresh DirectionalLight with "#ffb066", 3
grab position from sunlight then set with -20, 18, -30
scene then add with sunlight

oi Someone's turned their phone, or gone full screen
fit on the barbie
  wide is grab wide from room
  tall is grab tall from room
  if wide is grab width from screen and tall is grab height from screen, serve
  telly then set size with wide, tall, nah
  grab aspect from eyes is wide dividedby tall
  eyes then update projection matrix
fair go.

oi ---------- Bits and pieces ----------
paint on the barbie with colour
  serve fresh MeshLambertMaterial with tuckshop: color is colour, flatShading is yeah
fair go.

oi Whack a shape onto something, at a spot
whack on the barbie with mob, shape, colour, x, y, z
  bit is fresh Mesh with shape, howbout paint with colour
  grab position from bit then set with x, y, z
  mob then add with bit
  serve bit
fair go.

box on the barbie with w, h, d
  serve fresh BoxGeometry with w, h, d
fair go.

oi ---------- The road ----------
howbout whack with scene, (howbout box with 400, 1, 400), "#b5532a", 0, -0.55, -100
howbout whack with scene, (howbout box with 11, 1, 400), "#4a4d50", 0, -0.5, -100

sun is fresh Mesh with (fresh SphereGeometry with 16, 24, 16), fresh MeshBasicMaterial with tuckshop: color is "#ffe08a", fog is nah
grab position from sun then set with -30, 12, -260
scene then add with sun

lines is esky.
pass the parcel, 14
  lines top up with howbout whack with scene, (howbout box with 0.25, 0.1, 4), "#f6f7f5", 0, 0, parcel times -12
who's got it?

oi ---------- The ute ----------
ute is fresh Group
scene then add with ute
howbout whack with ute, (howbout box with 2, 0.6, 4.4), "#00623b", 0, 0.8, 0
howbout whack with ute, (howbout box with 1.8, 0.8, 1.5), "#00623b", 0, 1.5, -0.5
howbout whack with ute, (howbout box with 1.6, 0.5, 0.1), "#bfe3f2", 0, 1.55, 0.27
howbout whack with ute, (howbout box with 0.15, 0.4, 1.9), "#0a7a4c", -0.95, 1.3, 1.25
howbout whack with ute, (howbout box with 0.15, 0.4, 1.9), "#0a7a4c", 0.95, 1.3, 1.25
howbout whack with ute, (howbout box with 2.2, 0.7, 0.2), "#d7dbde", 0, 0.9, -2.3
howbout whack with ute, (howbout box with 0.4, 0.2, 0.1), "#ff4433", -0.75, 0.9, 2.2
howbout whack with ute, (howbout box with 0.4, 0.2, 0.1), "#ff4433", 0.75, 0.9, 2.2
howbout whack with ute, (howbout box with 1, 0.6, 0.8), "#e3262e", 0, 1.4, 1.3
howbout whack with ute, (howbout box with 1.05, 0.15, 0.85), "#f6f7f5", 0, 1.75, 1.3

tyres is esky.
scoffin side from esky: -1, 1
  scoffin axle from esky: -1.4, 1.4
    tyre is howbout whack with ute, (fresh CylinderGeometry with 0.45, 0.45, 0.35, 10), "#1c1c1c", side, 0.45, axle
    grab z from grab rotation from tyre is 1.5708
    tyres top up with tyre
  who's full?
who's full?

oi ---------- Things you meet out there ----------
make roo on the barbie
  roo is fresh Group
  fur is "#8a5a3c"
  body is howbout whack with roo, (fresh SphereGeometry with 0.6, 7, 6), fur, 0, 1.2, 0
  grab scale from body then set with 1.3, 1.1, 0.8
  howbout whack with roo, (howbout box with 0.35, 0.8, 0.35), fur, 0.7, 1.9, 0
  howbout whack with roo, (howbout box with 0.65, 0.35, 0.35), fur, 0.95, 2.35, 0
  howbout whack with roo, (fresh ConeGeometry with 0.12, 0.45, 4), fur, 0.7, 2.7, 0.12
  howbout whack with roo, (fresh ConeGeometry with 0.12, 0.45, 4), fur, 0.7, 2.7, -0.12
  howbout whack with roo, (howbout box with 0.9, 0.25, 0.7), "#6e4429", 0.1, 0.35, 0
  tail is howbout whack with roo, (howbout box with 1.5, 0.22, 0.22), fur, -1.2, 0.8, 0
  grab z from grab rotation from tail is 0.45
  serve roo
fair go.

make pie on the barbie
  pie is fresh Group
  howbout whack with pie, (fresh CylinderGeometry with 0.8, 0.6, 0.45, 12), "#d99a4e", 0, 1, 0
  howbout whack with pie, (fresh SphereGeometry with 0.35, 8, 6), "#c8102e", 0, 1.25, 0
  serve pie
fair go.

make tree on the barbie
  tree is fresh Group
  tall is 4 plus howbout random times 4
  howbout whack with tree, (fresh CylinderGeometry with 0.15, 0.3, tall, 6), "#d8cfc0", 0, tall dividedby 2, 0
  pass the clump, 4
    leaves is howbout whack with tree, (fresh SphereGeometry with 1.3, 6, 5), "#6b7d4a", howbout random times 3 minus 1.5, (tall plus howbout random), howbout random times 2 minus 1
    grab y from grab scale from leaves is 0.6
  who's got it?
  serve tree
fair go.

make sign on the barbie
  sign is fresh Group
  howbout whack with sign, (howbout box with 0.15, 3, 0.15), "#c9cdd0", 0, 1.5, 0
  diamond is howbout whack with sign, (howbout box with 1.7, 1.7, 0.1), "#ffc72c", 0, 3.4, 0
  grab z from grab rotation from diamond is 0.785
  howbout whack with sign, (howbout box with 0.7, 0.4, 0.05), "#000000", 0, 3.4, 0.1
  serve sign
fair go.

oi ---------- Traffic ----------
traffic is esky.

send out on the barbie with kind, body, x, z is -150
  grab position from body then set with x, 0, z
  scene then add with body
  traffic top up with tuckshop: kind, body, hops is howbout random times 6, drift is howbout random times 4 minus 2
fair go.

roadside on the barbie
  side is 1
  if howbout random cops 0.5, side is -1
  serve side times (8 plus howbout random times 30)
fair go.

pass the parcel, 30
  howbout send out with "tree", (howbout make tree), (howbout roadside), parcel times -5
who's got it?

oi ---------- The trip ----------
speed is 24
metres is 0
pies is 0
best is 0
next roo is 2
next pie is 1
next sign is 3
next tree is 0
last is 0
bingle is nah

start again on the barbie
  scoffin thing from traffic
    if grab kind from thing isn't "tree", grab z from grab position from grab body from thing is 50
  who's full?
  our speed is 24
  our metres is 0
  our pies is 0
  our bingle is nah
  grab x from grab position from ute is 0
  grab z from grab rotation from ute is 0
fair go.

crash on the barbie
  our bingle is yeah
  score is howbout floor with metres
  Crikey! "Bugger! Bonnet full of roo after", score, "metres and", pies, "pies."
  if score tops best
    our best is score
    Crikey! "That's your best run yet."
  make tracks.
  grab z from grab rotation from ute is 0.35
  howbout setTimeout with start again, 2200
fair go.

steer on the barbie with dt
  spot is grab position from ute
  lean is 0
  if grab left from keys, lean is lean minus 1
  if grab right from keys, lean is lean plus 1
  across is grab x from spot plus lean times 11 times dt
  grab x from spot is howbout max with -4.4, howbout min with 4.4, across
  grab y from grab rotation from ute is lean times -0.12
  grab x from grab position from eyes is grab x from spot times 0.5
fair go.

oi Has the ute run into this thing?
touching on the barbie with spot, wide
  across is howbout abs with grab x from spot minus grab x from grab position from ute
  along is howbout abs with grab z from spot
  serve across cops wide and along cops 2.4
fair go.

roll on the barbie with thing, dt
  spot is grab position from grab body from thing
  kind is grab kind from thing
  grab z from spot is grab z from spot plus speed times dt

  if kind equals "roo"
    beat is grab hops from thing plus dt times 7
    grab hops from thing is beat
    grab y from spot is (howbout abs with (howbout sin with beat)) times 1.6
    grab x from spot is grab x from spot plus grab drift from thing times dt
    if howbout touching with spot, 1.7
      crash
    make tracks.
  make tracks.

  if kind equals "pie"
    grab y from grab rotation from grab body from thing is metres dividedby 8
    if howbout touching with spot, 1.9
      our pies is pies plus 1
      grab z from spot is 50
      Crikey! "Pie number", pies
    make tracks.
  make tracks.
fair go.

oi Counts a timer down. Says yeah when it's time for another one
due on the barbie with timer
  serve timer cops 0
fair go.

keep it coming on the barbie with dt
  our next roo is next roo minus dt
  our next pie is next pie minus dt
  our next sign is next sign minus dt
  our next tree is next tree minus dt
  if next roo cops 0
    howbout send out with "roo", (howbout make roo), howbout random times 8 minus 4
    our next roo is 26 dividedby speed times (0.6 plus howbout random)
  make tracks.
  if next pie cops 0
    howbout send out with "pie", (howbout make pie), howbout random times 8 minus 4
    our next pie is 1.5 plus howbout random times 3
  make tracks.
  if next sign cops 0
    howbout send out with "sign", (howbout make sign), 7
    our next sign is 6 plus howbout random times 5
  make tracks.
  if next tree cops 0
    howbout send out with "tree", (howbout make tree), (howbout roadside)
    our next tree is 4 dividedby speed
  make tracks.
fair go.

drive on the barbie with now
  howbout requestAnimationFrame with drive
  dt is howbout min with 0.05, (now minus last) dividedby 1000
  our last is now
  fit

  if not bingle
    our metres is metres plus speed times dt
    our speed is speed plus dt times 0.5
    howbout steer with dt
    howbout keep it coming with dt
    scoffin tyre from tyres
      grab x from grab rotation from tyre is minus metres
    who's full?
    scoffin line from lines
      spot is grab position from line
      grab z from spot is grab z from spot plus speed times dt
      if grab z from spot tops 12, grab z from spot is grab z from spot minus 168
    who's full?
    scoffin thing from traffic
      howbout roll with thing, dt
    who's full?
  make tracks.

  oi Chuck out anything that's gone past
  gone is traffic then filter with thing givin grab z from grab position from grab body from thing tops 14
  scoffin thing from gone
    scene then remove with grab body from thing
    ditch thing from traffic.
  who's full?

  telly then render with scene, eyes
fair go.

Crikey! "Steer with the arrow keys, or hold down either side of the picture."
howbout requestAnimationFrame with drive
