/**
 * The four messages of a purchase, cut to the lines that matter. Element names
 * follow NDC 21.3; the trip, the passenger and the ids are made up. A line with
 * a tie belongs to the field with the same tie on the agency's screen.
 */
type Line = [depth: number, text: string, tie?: string];
export const MESSAGES: { name: string; lines: Line[] }[] = [
  {
    name: "AirShopping",
    lines: [
      [0, "<IATA_AirShoppingRQ>"],
      [1, "<Request>"],
      [2, "<FlightRequest>"],
      [3, "<FlightRequestOriginDestinationsCriteria>"],
      [4, "<OriginDestCriteria>"],
      [5, "<DestArrivalCriteria>"],
      [6, "<IATA_LocationCode>MAD</IATA_LocationCode>", "to"],
      [5, "</DestArrivalCriteria>"],
      [5, "<OriginDepCriteria>"],
      [6, "<Date>2027-03-14</Date>", "date"],
      [6, "<IATA_LocationCode>LIM</IATA_LocationCode>", "from"],
      [5, "</OriginDepCriteria>"],
      [4, "…"],
      [2, "<PaxList>"],
      [3, "<Pax><PTC>ADT</PTC></Pax>", "pax"],
      [2, "…"],
    ],
  },
  {
    name: "OfferPrice",
    lines: [
      [0, "<IATA_OfferPriceRQ>"],
      [1, "<Request>"],
      [2, "<PricedOffer>"],
      [3, "<SelectedOfferList>"],
      [4, "<SelectedOffer>"],
      [5, "<OfferRefID>OFFER-7Q2</OfferRefID>", "offer"],
      [5, "<OwnerCode>UX</OwnerCode>", "owner"],
      [5, "<SelectedOfferItem>"],
      [6, "<OfferItemRefID>ITEM-1</OfferItemRefID>"],
      [6, "<PaxRefID>PAX1</PaxRefID>", "pax"],
      [5, "</SelectedOfferItem>"],
      [4, "…"],
    ],
  },
  {
    name: "OrderCreate",
    lines: [
      [0, "<IATA_OrderCreateRQ>"],
      [1, "<Request>"],
      [2, "<CreateOrder>"],
      [3, "<AcceptSelectedQuotedOfferList>"],
      [4, "<SelectedPricedOffer>"],
      [5, "<OfferRefID>OFFER-7Q2</OfferRefID>", "offer"],
      [4, "…"],
      [2, "<DataLists>"],
      [3, "<PaxList>"],
      [4, "<Pax>"],
      [5, "<Individual>"],
      [6, "<GivenName>ELENA</GivenName>", "given"],
      [6, "<Surname>SOTO</Surname>", "last"],
      [5, "</Individual>"],
      [4, "…"],
    ],
  },
  {
    name: "OrderChange",
    lines: [
      [0, "<IATA_OrderChangeRQ>"],
      [1, "<Request>"],
      [2, "<Order>"],
      [3, "<OrderID>UX-4T81</OrderID>", "order"],
      [3, "<OwnerCode>UX</OwnerCode>"],
      [2, "</Order>"],
      [2, "<PaymentFunctions>"],
      [3, "<PaymentProcessingDetails>"],
      [4, '<Amount CurCode="USD">320.00</Amount>', "fare"],
      [4, "<PaymentMethod>…</PaymentMethod>"],
      [3, "</PaymentProcessingDetails>"],
      [2, "…"],
    ],
  },
];
