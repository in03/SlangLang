// The programs on the sign. Tests run every one of these.
module.exports = {
  "G'day": `oi Have a go. Change something and run it again

name is bloody Bruce mate
snags is flamin ripper

Crikey! bloody g'day mate, name
Crikey! "That's " plus snags plus " snags, one for each letter in ripper"

oi Hidden talent: anything JavaScript strings can do
Crikey! name then to upper case then repeat with 2`,

  "Esky and tuckshop": `oi An esky is a list. A tuckshop is a dictionary

sangas is esky: bloody ham, bloody cheese, bloody curried egg.
sangas top up with bloody vegemite
ditch bloody ham from sangas.
Crikey! sangas

menu is tuckshop: pie is 5, sauce is 1, roll is 4.
grab pie from menu is 6
Crikey! "Pies are up to $" plus grab pie from menu

dealin from menu!
  Crikey! item, price
who's full?`,

  "Round and round": `oi Loops

sangas is esky: bloody ham, bloody cheese, bloody salad.
scoffin snag from sangas!
  Crikey! snag
who's full?

oi Counts from 0
pass the parcel, 3!
  Crikey! "Unwrapping layer", parcel
who's got it?

oi "til" keeps going until it's true
beers is 5
til beers is 0.
  beers is beers minus 1
  if beers is 3, carry on.
  Crikey! beers, "left"
fully sick.`,

  "Yeah, nah": `oi Making decisions

verdict on the barbie with score:
  if score tops or equals 90,
    serve "Ripper!"
  or if score tops 50 and score cops 90,
    serve "Not bad"
  otherwise,
    serve "Yeah, nah"
  make tracks.
fair go.

scoffin score from esky: 95, 70, 12!
  Crikey! score, howbout verdict with score
who's full?`,

  "On the barbie": `oi Functions go on the barbie

shout on the barbie with name, drink is "beer":
  serve name plus "'s shouting a round of " plus drink
fair go.

Crikey! howbout shout with "Shaz"
Crikey! howbout shout with "Bruce", "lemon squash"

fibo on the barbie with n:
  if n cops 2, serve n
  serve howbout fibo with n minus 1 plus howbout fibo with n minus 2
fair go.

Crikey! howbout fibo with 15`,

  "Chain gang": `oi Little functions use "givin"
oi A line starting with "then" carries on from the one above

tabs is esky:
  tuckshop: name is "Shaz", beers is 3
  tuckshop: name is "Bruce", beers is 7
  tuckshop: name is "Davo", beers is 0

culprits is tabs
  then filter with t givin grab beers from t tops 0
  then map with t givin grab name from t then to upper case
  then join with " and "

Crikey! culprits`,

  "She's cooked": `oi When things go wrong

order on the barbie with item, stock:
  suss if stock is nothin.
  if grab item from stock is nothin,
    bugger "we don't do " plus item
  make tracks.
  serve grab item from stock
fair go.

stock is tuckshop: pie is 5, sauce is 1.

have a crack:
  Crikey! howbout order with "pie", stock
  Crikey! howbout order with "quinoa", stock
she's cooked with err:
  Crikey! "Sorry mate, " plus grab message from err
either way:
  Crikey! "Next!"`,

  "Chuck in a library": `oi Anything on npm, straight from the internet

chuck in dayjs.
chuck in shuffle and start case from "lodash-es".
chuck in round and sqrt from maths.

knockoff is howbout dayjs then add with 3, "hour"
Crikey! "Knock-off is at " plus (knockoff then format with "h:mm A")

mates is esky: bloody shaz, bloody bruce, bloody davo.
order is howbout shuffle with mates
Crikey! howbout start case with (order then join with " ")
Crikey! howbout round with howbout sqrt with 200`,
};
