oi Little functions, chaining, and waiting for things

mates is esky:
  tuckshop: name is "Shaz", beers is 3
  tuckshop: name is "Bruce", beers is 7
  tuckshop: name is "Davo", beers is 0

oi "givin" makes a small function. A line starting with "then" carries on the chain
drinkers is mates
  then filter with m givin grab beers from m tops 0
  then map with m givin grab name from m
Crikey! drinkers then join with " and "

total is (mates then map with m givin grab beers from m) then reduce with a and b givin a plus b, 0
Crikey! total

oi "our" changes something outside the function
tally is 0
sink one on the barbie:
  our tally is tally plus 1
fair go.
sink one
sink one
Crikey! tally

oi "hang on" waits for anything that takes a while
smoko on the barbie with ms:
  serve fresh Promise with done givin howbout setTimeout with done, ms
fair go.
Crikey! "Smoko..."
hang on howbout smoko with 50
Crikey! "Back to it"
