cart is esky:
  tuckshop: name is "pie", price is 5, qty is 2
  tuckshop: name is "sauce", price is 1, qty is 3
  tuckshop: name is "beer", price is 9, qty is 0
total is cart
  then filter with i givin grab qty from i tops 0
  then map with i givin grab price from i times grab qty from i
  then reduce with a and b givin a plus b, 0
Crikey! total
shouted is cart
  then map with i givin grab name from i then to upper case
  then join with ", "
Crikey! shouted
Crikey! (cart then some with i givin grab qty from i equals 0), (cart then every with i givin grab price from i tops 0)
Crikey! grab price from (cart then find with i givin grab name from i equals "beer")
