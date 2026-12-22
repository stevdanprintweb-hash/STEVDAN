// County, borough, and upstate pages. Neighborhood and town pages live in
// ny-neighborhoods.js. Upstate region pages stay noindex. Bronx and Staten
// Island are indexed with the other New York City boroughs.
export const nyPlaces = [
  {
    slug: 'hicksville',
    seoIndex: true,
    title: 'Printing Facility in Hicksville, NY | Stevdan Prints',
    description:
      'Our printing facility in Hicksville, NY is at 459 S Broadway. Pick up business cards, banners, signs, and other commercial print orders when ready.',
    h1: 'The Hicksville printing facility',
    kicker: 'Hicksville',
    lede: 'This is the Stevdan printing facility. The building is at 459 S Broadway, Hicksville, NY 11801. ZIP code 11801. Pickup at our Hicksville facility is free when the job is ready. Every other New York order is printed in this facility and then shipped.',
    points: [
      ['The facility', 'Pickup at our Hicksville facility. There is no second facility in Queens, Brooklyn, or Manhattan.'],
      ['What is printed here', 'Business cards, flyers, posters, stickers, banners, window film, and packaging are produced on the equipment in this facility.'],
      ['Phone', 'Call (646) 796-8947 before you drive over. Hours change, so the Google listing is the current source.'],
      ['Nearby', 'Nassau County towns can drive here. Suffolk is a longer drive. New York City is a shipment unless you come to Hicksville.'],
    ],
  },
  {
    slug: 'nassau-county',
    seoIndex: true,
    title: 'Commercial Printing in Nassau County | Stevdan Prints',
    description:
      'Commercial printing in Nassau County from our Hicksville facility. Garden City, Mineola, Hempstead, and Levittown can pick up locally or have jobs shipped.',
    h1: 'Printing for Nassau County',
    kicker: 'Nassau County',
    lede: 'Hicksville is in Nassau County, so this is the county where the press actually sits. A Nassau order can be picked up at 459 S Broadway or shipped to the business.',
    points: [
      ['Drive to the facility', 'Mineola, Garden City, Westbury, Bethpage, and Hicksville are a local drive to the facility. The job is not delivered by a Stevdan van.'],
      ['Or ship it', 'Hempstead, Levittown, Massapequa, and the rest of Nassau can use ground shipping. It is $8.95 and free at $75.'],
      ['What people order', 'Agents order cards and listing flyers. Restaurants order menus. Contractors order site banners.'],
      ['Town pages', 'Each Nassau town page says how that place gets the job. The facility is still only in Hicksville. See the Long Island town list.'],
    ],
  },
  {
    slug: 'suffolk-county',
    seoIndex: true,
    title: 'Commercial Printing in Suffolk County | Stevdan Prints',
    description:
      'Commercial printing in Suffolk County ships from our Hicksville facility. Order banners, cards, menus, and signs for delivery across Long Island.',
    h1: 'Printing for Suffolk County',
    kicker: 'Suffolk County',
    lede: 'Suffolk is the eastern half of Long Island. The press is west of here, in Hicksville. Most Suffolk jobs ship. Pickup means driving to Nassau.',
    points: [
      ['Huntington, Babylon, and Islip', 'These orders ship ground from Hicksville. We do not run a route along Sunrise Highway.'],
      ['Brookhaven and the East End', 'The same ground price applies. Faster shipping is $18.95 and is a carrier upgrade, not a local truck.'],
      ['Pickup', 'Pickup at our Hicksville facility: 459 S Broadway, NY 11801.'],
      ['Typical work', 'Restaurant menus, shop window film, and contractor banners. The product pages have the prices.'],
    ],
  },
  {
    slug: 'queens',
    seoIndex: true,
    title: 'Commercial Printing for Queens, NY | Stevdan Prints',
    description:
      'Commercial printing for Queens, NY from our Hicksville facility. Order cards, menus, posters, and window graphics for shipping or optional pickup.',
    h1: 'Printing for Queens',
    kicker: 'Queens',
    lede: 'Queens shares a border with Nassau, so it is the closest borough to the facility. That does not make it a same-day bicycle delivery. The piece is printed in Hicksville and shipped, or you pick it up.',
    points: [
      ['Flushing, Jamaica, and Forest Hills', 'Ship to the address. There is no Stevdan facility in those neighborhoods.'],
      ['Astoria and Long Island City', 'Same shipment. A banner goes by carrier, not by subway.'],
      ['The drive', 'Some Queens shops drive to Hicksville for pickup. That is optional. The site does not send a van.'],
      ['Order', 'Menus, cards, window film, and posters use the same product pages as the rest of the city.'],
    ],
  },
  {
    slug: 'brooklyn',
    seoIndex: true,
    title: 'Commercial Printing for Brooklyn, NY | Stevdan Prints',
    description:
      'Commercial printing for Brooklyn, NY from Hicksville. Order cards, menus, banners, and window graphics with ground shipping or facility pickup.',
    h1: 'Printing for Brooklyn',
    kicker: 'Brooklyn',
    lede: 'Brooklyn orders are printed on Long Island and shipped across the borough line. There is no Stevdan press in Williamsburg, Downtown Brooklyn, or Flatbush.',
    points: [
      ['How it arrives', 'Ground shipping is $8.95 and free at a $75 print total. Faster shipping is $18.95.'],
      ['What ships well', 'Cards and menus ship flat. Banners ship rolled. Window film ships to the storefront, and you install it.'],
      ['Pickup instead', 'The only facility is 459 S Broadway, Hicksville. That is a drive, not a Brooklyn pickup.'],
      ['Businesses', 'Restaurants, salons, and shops use the trade pages for the piece they actually need.'],
    ],
  },
  {
    slug: 'manhattan',
    seoIndex: true,
    title: 'Commercial Printing for Manhattan, NY | Stevdan Prints',
    description:
      'Commercial printing for Manhattan, NY from Hicksville. Order business cards, menus, banners, and window film for shipping or pickup on Long Island.',
    h1: 'Printing for Manhattan',
    kicker: 'Manhattan',
    lede: 'A Manhattan order is not picked up in Midtown. It is printed in Hicksville and shipped to the building. We do not run a same-day courier in the borough.',
    points: [
      ['Offices and restaurants', 'Cards and menus ship to the suite or the restaurant. Put the floor in the address.'],
      ['Banners', 'A vinyl banner ships rolled or flat. It is not walked over from a Manhattan loft.'],
      ['Window film', 'The film ships to the address. Installing it on the glass is done at the building.'],
      ['The alternative', 'Drive to Hicksville for pickup at our facility. Otherwise use ground or faster shipping.'],
    ],
  },
  {
    slug: 'bronx',
    seoIndex: true,
    title: 'Bronx Printing from Hicksville | Stevdan Prints',
    description:
      'Bronx print jobs are printed in Hicksville and shipped to the Bronx. There is no Bronx facility. Ground shipping is $8.95 and free at $75.',
    h1: 'Printing for the Bronx',
    kicker: 'The Bronx',
    lede: 'The Bronx is a shipment from Hicksville. There is no Stevdan facility in the borough, and we do not run a truck up the Major Deegan.',
    points: [
      ['Shipping', 'Ground is $8.95 and free when the print total is $75. Faster shipping is $18.95.'],
      ['Contractors and stores', 'Site banners and shop posters are the usual pieces. The prices are on those product pages.'],
      ['Pickup', 'Pickup is only at 459 S Broadway, Hicksville, NY 11801.'],
      ['File check', 'If the file is missing bleed, we email before it goes on press. Read the proof policy.'],
    ],
  },
  {
    slug: 'staten-island',
    seoIndex: true,
    title: 'Staten Island Printing | Stevdan Prints',
    description:
      'Staten Island print jobs ship from Hicksville. The ferry is not a delivery route. There is no Staten Island facility. Ground shipping is $8.95.',
    h1: 'Printing for Staten Island',
    kicker: 'Staten Island',
    lede: 'Staten Island orders are printed in Hicksville and shipped by carrier. The ferry is not a route we run, and there is no facility on the island.',
    points: [
      ['Shipping', 'Ground shipping is $8.95 and free at $75. Faster shipping is $18.95.'],
      ['Storefronts', 'Window film ships to the store. You install it on the glass.'],
      ['Pickup', 'The facility is in Hicksville. That is a drive through Brooklyn or a different route, not a local pickup.'],
      ['Products', 'Cards, flyers, banners, and posters are the priced pieces.'],
    ],
  },
  {
    slug: 'hudson-valley',
    seoIndex: false,
    title: 'Hudson Valley Printing | Stevdan Prints',
    description:
      'Hudson Valley print orders ship from Hicksville. Westchester, Rockland, and Poughkeepsie do not have a Stevdan facility. Ground shipping is $8.95.',
    h1: 'Printing for the Hudson Valley',
    kicker: 'Hudson Valley',
    lede: 'Westchester, Rockland, Newburgh, and Poughkeepsie are shipped from the Hicksville press. There is no valley facility and no Stevdan truck on I-87.',
    points: [
      ['Westchester and Rockland', 'Close to the city, still a shipment. Pickup means driving to Hicksville.'],
      ['Newburgh and Poughkeepsie', 'Same ground price as a New York City shipment. Distance does not change the $8.95 rate on this site.'],
      ['What is ordered', 'Office cards, shop window film, and event banners.'],
      ['Faster shipping', '$18.95 is a faster carrier, not a local courier.'],
    ],
  },
  {
    slug: 'albany',
    seoIndex: false,
    title: 'Albany Printing from Hicksville | Stevdan Prints',
    description:
      'Albany and Capital Region print jobs ship from Hicksville on Long Island. There is no Albany plant. Ground shipping is $8.95 and free at $75.',
    h1: 'Printing for Albany',
    kicker: 'Albany',
    lede: 'Albany, Troy, and Schenectady orders are printed on Long Island and shipped north. There is no Capital Region plant.',
    points: [
      ['State offices and contractors', 'Cards, presentation folders, and site banners use the same product pages.'],
      ['Shipping', 'Ground is $8.95 and free at $75. We do not quote a day count, because the carrier sets the transit.'],
      ['Pickup', 'Only at the Hicksville facility. That is not a practical same-day pickup from Albany.'],
      ['File', 'Send a print-ready PDF. If bleed is missing, we email before printing.'],
    ],
  },
  {
    slug: 'syracuse',
    seoIndex: false,
    title: 'Syracuse Printing from Hicksville | Stevdan Prints',
    description:
      'Syracuse and Central New York print jobs ship from Hicksville. There is no Syracuse plant. Ground shipping is $8.95 and free at $75.',
    h1: 'Printing for Syracuse',
    kicker: 'Syracuse',
    lede: 'Syracuse, Utica, and the rest of Central New York get the work by carrier from Hicksville. There is no press in Onondaga County.',
    points: [
      ['No local plant', 'The Colorado, the Xerox, and the cutter are in Hicksville.'],
      ['Shipping price', 'Ground shipping stays $8.95, free at $75, even though the drive is long. Transit time is the carrier’s, not a promised day.'],
      ['Usual pieces', 'Cards, flyers, and banners for shops and job sites.'],
      ['Pickup', 'Not available in Syracuse. The facility is 459 S Broadway, Hicksville.'],
    ],
  },
  {
    slug: 'rochester',
    seoIndex: false,
    title: 'Rochester Printing from Hicksville | Stevdan Prints',
    description:
      'Rochester and Finger Lakes print jobs ship from Hicksville on Long Island. There is no Rochester facility. Ground shipping is $8.95 and free at $75.',
    h1: 'Printing for Rochester',
    kicker: 'Rochester',
    lede: 'Rochester and the Finger Lakes are a western shipment from the Hicksville press. There is no facility on the lake.',
    points: [
      ['Where it is printed', 'Hicksville, NY 11801. Then a carrier brings it west.'],
      ['Price', 'The print price is on the product page. Shipping is $8.95 ground, free at $75, or $18.95 faster.'],
      ['Banners', 'A 2 by 4 or 3 by 6 foot vinyl banner ships rolled, with grommets.'],
      ['Proof', 'A bad file is stopped before press. A press error is reprinted. A mistake in the file is a new order.'],
    ],
  },
  {
    slug: 'buffalo',
    seoIndex: false,
    title: 'Buffalo Printing from Hicksville | Stevdan Prints',
    description:
      'Buffalo and Western New York print jobs ship from Hicksville. There is no Buffalo plant. Ground shipping is $8.95 and free at a $75 print total.',
    h1: 'Printing for Buffalo',
    kicker: 'Buffalo',
    lede: 'Buffalo and Niagara Falls orders are printed in Hicksville and shipped across the state. There is no Western New York plant.',
    points: [
      ['The long shipment', 'This is the far end of New York from the facility. The site still charges the same ground rate. It does not promise a delivery day.'],
      ['Faster shipping', '$18.95 buys a faster carrier service. It is not a Stevdan truck to Buffalo.'],
      ['What to order', 'Cards, posters, and banners. Large packaging needs a dieline or measurements in the notes.'],
      ['Pickup', 'Not in Buffalo. The only facility is Hicksville.'],
    ],
  },
  {
    slug: 'southern-tier',
    seoIndex: false,
    title: 'Southern Tier Printing | Stevdan Prints',
    description:
      'Binghamton and Elmira print jobs ship from Hicksville. There is no Southern Tier facility. Ground shipping is $8.95 and free when the print total is $75.',
    h1: 'Printing for the Southern Tier',
    kicker: 'Southern Tier',
    lede: 'Binghamton, Elmira, and Corning are shipped from Hicksville. There is no facility along the Southern Tier Expressway.',
    points: [
      ['One press', 'The job is printed at 459 S Broadway, then handed to a carrier.'],
      ['Shipping', 'Ground is $8.95 and free at $75. Faster is $18.95.'],
      ['Job sites', 'Contractors order vinyl banners. The hem and grommets are included.'],
      ['Cities we do not pretend to occupy', 'A separate page for every Southern Tier village would repeat this paragraph. The service is the same shipment.'],
    ],
  },
  {
    slug: 'north-country',
    seoIndex: false,
    title: 'North Country Printing | Stevdan Prints',
    description:
      'Plattsburgh and Watertown print jobs ship from Hicksville. There is no North Country facility. Ground shipping is $8.95 and free at a $75 print total.',
    h1: 'Printing for the North Country',
    kicker: 'North Country',
    lede: 'Plattsburgh, Watertown, and the Adirondacks are shipped from Hicksville. There is no facility north of Albany, and we do not run a winter route.',
    points: [
      ['Printed downstate', 'The press is in Hicksville. The carrier carries the box north.'],
      ['Same shipping price', 'Ground is $8.95 and free at $75. The map is longer. The checkout price is not.'],
      ['No delivery day on the site', 'The carrier sets transit. We email when the order ships.'],
      ['Order the piece', 'Cards, flyers, and banners are the priced products. Custom signs that are not on a product page go in the notes.'],
    ],
  },
]
