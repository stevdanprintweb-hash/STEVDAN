// Neighborhood and town pages for Long Island and New York City.
// One facility only: 459 S Broadway, Hicksville, NY 11801.
// Nassau jobs can pick up there. Suffolk and New York City jobs ship,
// or a person can drive to Hicksville. No local counters, vans, or drive times.

import { cleanNycNeighborhoods, nycNeighborhoods } from './nyc-neighborhoods.js'
import { cleanMoreNeighborhoods, moreNeighborhoods } from './more-neighborhoods.js'

export const neighborhoodRegions = {
  nassau: {
    label: 'Nassau County',
    hub: '/nassau-county.html',
    hubName: 'Nassau County',
    directory: '/long-island-places.html',
    directoryName: 'Long Island towns',
    access: 'pickup',
  },
  suffolk: {
    label: 'Suffolk County',
    hub: '/suffolk-county.html',
    hubName: 'Suffolk County',
    directory: '/long-island-places.html',
    directoryName: 'Long Island towns',
    access: 'ship',
  },
  queens: {
    label: 'Queens',
    hub: '/queens.html',
    hubName: 'Queens',
    directory: '/nyc-neighborhoods.html',
    directoryName: 'NYC neighborhoods',
    access: 'ship',
  },
  brooklyn: {
    label: 'Brooklyn',
    hub: '/brooklyn.html',
    hubName: 'Brooklyn',
    directory: '/nyc-neighborhoods.html',
    directoryName: 'NYC neighborhoods',
    access: 'ship',
  },
  manhattan: {
    label: 'Manhattan',
    hub: '/manhattan.html',
    hubName: 'Manhattan',
    directory: '/nyc-neighborhoods.html',
    directoryName: 'NYC neighborhoods',
    access: 'ship',
  },
  bronx: {
    label: 'the Bronx',
    hub: '/bronx.html',
    hubName: 'the Bronx',
    directory: '/nyc-neighborhoods.html',
    directoryName: 'NYC neighborhoods',
    access: 'ship',
  },
  'staten-island': {
    label: 'Staten Island',
    hub: '/staten-island.html',
    hubName: 'Staten Island',
    directory: '/nyc-neighborhoods.html',
    directoryName: 'NYC neighborhoods',
    access: 'ship',
  },
}

function place(region, slug, name, about, work, nearby, zip = '') {
  return { region, slug, name, about, work, nearby, zip }
}

const nassau = [
  place('nassau', 'garden-city', 'Garden City', 'Garden City is a Nassau village west of the Meadowbrook, between Mineola and Hempstead, with offices, shops, and professional practices around the downtown streets.', 'Cards, letterhead, and window film are the usual office pieces. Listing flyers are common for the surrounding residential streets.', ['mineola', 'hempstead', 'westbury', 'carle-place'], '11530'),
  place('nassau', 'mineola', 'Mineola', 'Mineola is the Nassau County seat, with courts, offices, and a downtown around the train station, just north of Garden City and west of Westbury.', 'Law offices and clinics order stationery and appointment cards. Storefronts along the avenue order window film.', ['garden-city', 'westbury', 'carle-place', 'williston-park'], '11501'),
  place('nassau', 'westbury', 'Westbury', 'Westbury sits on the Nassau spine between Mineola and Carle Place, with a downtown, the Music Fair site nearby, and neighborhoods toward Old Westbury.', 'Restaurants and shops order menus and posters. Offices order cards and flyers for local handouts.', ['mineola', 'carle-place', 'old-westbury', 'east-meadow'], '11590'),
  place('nassau', 'bethpage', 'Bethpage', 'Bethpage is a hamlet on the Nassau–Suffolk line, next to Hicksville, with residential streets and businesses along Hempstead Turnpike and Stewart Avenue.', 'Contractors and shops close to Hicksville often pick up. Banners and cards are the pieces that leave the facility fastest to hand-carry.', ['hicksville', 'plainview', 'farmingdale', 'old-bethpage'], '11714'),
  place('nassau', 'plainview', 'Plainview', 'Plainview is a hamlet north of Bethpage and south of Woodbury, with office parks, schools, and retail along South Oyster Bay Road.', 'Office suites order stationery. Local retailers order window graphics and sale posters.', ['bethpage', 'woodbury', 'syosset', 'old-bethpage'], '11803'),
  place('nassau', 'syosset', 'Syosset', 'Syosset is a hamlet in the Town of Oyster Bay, north of Woodbury and south of Cold Spring Harbor, with a downtown by the railroad and offices nearby.', 'Practices and agencies order cards and brochures. Storefronts order window film measured to the glass.', ['woodbury', 'jericho', 'plainview', 'oyster-bay'], '11791'),
  place('nassau', 'woodbury', 'Woodbury', 'Woodbury is a Nassau hamlet between Syosset and Jericho, known for office buildings and retail near the Long Island Expressway.', 'Corporate offices order cards, folders, and presentation print. Nearby retail orders posters and window graphics.', ['syosset', 'jericho', 'plainview', 'hicksville'], '11797'),
  place('nassau', 'jericho', 'Jericho', 'Jericho is a hamlet west of Syosset and east of Westbury, with offices, schools, and shopping along Jericho Turnpike.', 'Professional offices order cards and letterhead. Retail plazas order banners for openings and sales.', ['woodbury', 'syosset', 'westbury', 'hicksville'], '11753'),
  place('nassau', 'levittown', 'Levittown', 'Levittown is a large Nassau hamlet south of Hicksville, built as postwar housing, with shopping streets and community businesses.', 'Local trades order crew cards and yard-scale banners. Shops order flyers for neighborhood routes.', ['hicksville', 'east-meadow', 'wantagh', 'bethpage'], '11756'),
  place('nassau', 'hempstead', 'Hempstead', 'The Village of Hempstead is a busy Nassau downtown with courts, shops, and offices, south of Garden City and west of Uniondale.', 'Storefronts order window film and posters. Offices and community groups order flyers and cards.', ['garden-city', 'uniondale', 'west-hempstead', 'rockville-centre'], '11550'),
  place('nassau', 'uniondale', 'Uniondale', 'Uniondale is a hamlet south of East Meadow and east of Hempstead, with neighborhoods, the coliseum site, and businesses along Hempstead Turnpike.', 'Event and retail jobs use banners and flyers. Offices order cards for staff.', ['hempstead', 'east-meadow', 'roosevelt', 'freeport'], '11553'),
  place('nassau', 'east-meadow', 'East Meadow', 'East Meadow is a hamlet in the Town of Hempstead, east of Uniondale and west of Levittown, with medical offices, schools, and neighborhood retail.', 'Clinics order appointment cards and window graphics. Contractors order site banners.', ['uniondale', 'levittown', 'westbury', 'merrick'], '11554'),
  place('nassau', 'freeport', 'Freeport', 'Freeport is a South Shore village with a downtown, a Nautical Mile of restaurants and marinas, and neighborhoods inland toward Baldwin.', 'Restaurants on the water order menus and window film. Marine and retail shops order banners.', ['baldwin', 'merrick', 'roosevelt', 'oceanside'], '11520'),
  place('nassau', 'baldwin', 'Baldwin', 'Baldwin is a South Shore hamlet between Freeport and Rockville Centre, with a downtown by the railroad and residential streets toward the bay.', 'Shops and salons order appointment cards and front-window film. Local campaigns use postcards and flyers.', ['freeport', 'rockville-centre', 'oceanside', 'roosevelt'], '11510'),
  place('nassau', 'rockville-centre', 'Rockville Centre', 'Rockville Centre is a village with a walkable downtown, restaurants, and offices, between Baldwin and Oceanside on the South Shore.', 'Restaurants and boutiques order menus, cards, and window graphics. Offices order stationery.', ['baldwin', 'oceanside', 'lynnbrook-skip', 'west-hempstead'], '11570'),
  place('nassau', 'oceanside', 'Oceanside', 'Oceanside is a hamlet on the South Shore, west of Rockville Centre and north of Long Beach, with canals, schools, and neighborhood shopping.', 'Home-service businesses order cards and banners. Shops order posters and window film.', ['rockville-centre', 'long-beach', 'baldwin', 'island-park'], '11572'),
  place('nassau', 'long-beach', 'Long Beach', 'Long Beach is a barrier-island city on the South Shore, with the boardwalk, restaurants, and seasonal shops facing the Atlantic.', 'Seasonal storefronts order window film, menus, and event posters. Hospitality jobs often need a short reprint run.', ['oceanside', 'island-park', 'lido-beach', 'point-lookout'], '11561'),
  place('nassau', 'valley-stream', 'Valley Stream', 'Valley Stream is a village on the Queens border, with a downtown, Green Acres nearby, and neighborhoods toward Elmont and Lynbrook.', 'Retail and service shops order cards, flyers, and window graphics. Queens-border businesses still pick up in Hicksville.', ['elmont', 'lynbrook', 'franklin-square', 'hewlett'], '11580'),
  place('nassau', 'elmont', 'Elmont', 'Elmont is a hamlet on the Queens line, north of Valley Stream and west of Franklin Square, with Belmont Park nearby and neighborhood retail.', 'Event and neighborhood businesses order banners and flyers. Shops order cards for the counter.', ['valley-stream', 'franklin-square', 'floral-park', 'new-hyde-park'], '11003'),
  place('nassau', 'franklin-square', 'Franklin Square', 'Franklin Square is a hamlet between Elmont and West Hempstead, with a commercial strip and residential streets in western Nassau.', 'Local shops and trades order cards, flyers, and small banners.', ['elmont', 'west-hempstead', 'floral-park', 'valley-stream'], '11010'),
  place('nassau', 'floral-park', 'Floral Park', 'Floral Park is a Nassau village on the Queens border, north of Elmont and west of New Hyde Park, with a downtown along the railroad.', 'Downtown shops order window film and menus. Offices order cards and stationery.', ['new-hyde-park', 'elmont', 'bellerose', 'franklin-square'], '11001'),
  place('nassau', 'new-hyde-park', 'New Hyde Park', 'New Hyde Park is a village and hamlet area on the Nassau–Queens line, east of Floral Park and west of Garden City Park, with a hospital campus and local shops.', 'Medical offices order appointment cards and window graphics. Neighborhood retail orders posters.', ['floral-park', 'garden-city', 'manhasset', 'mineola'], '11040'),
  place('nassau', 'manhasset', 'Manhasset', 'Manhasset is a hamlet on the North Shore, east of Great Neck and west of Port Washington, with Miracle Mile retail and residential hills.', 'Retail and professional offices order cards, lookbooks, and window film.', ['great-neck', 'port-washington', 'roslyn', 'new-hyde-park'], '11030'),
  place('nassau', 'great-neck', 'Great Neck', 'Great Neck is a North Shore peninsula of villages and hamlets, west of Manhasset, with downtown streets, offices, and waterfront neighborhoods.', 'Practices and boutiques order cards, stationery, and window graphics.', ['manhasset', 'great-neck-plaza', 'kings-point', 'port-washington'], '11021'),
  place('nassau', 'great-neck-plaza', 'Great Neck Plaza', 'Great Neck Plaza is the downtown village around the Great Neck station, with shops, offices, and apartment buildings.', 'Storefronts order window film and counter cards. Office suites order stationery.', ['great-neck', 'kings-point', 'manhasset'], '11021'),
  place('nassau', 'port-washington', 'Port Washington', 'Port Washington is a peninsula hamlet on Manhasset Bay and Hempstead Harbor, east of Manhasset, with a downtown, marinas, and hillside neighborhoods.', 'Marine businesses and downtown shops order banners, menus, and window film.', ['manhasset', 'roslyn', 'sands-point', 'great-neck'], '11050'),
  place('nassau', 'roslyn', 'Roslyn', 'Roslyn is a North Shore village with a historic downtown, harbor views, and offices, between Manhasset and Roslyn Heights.', 'Boutiques and professional offices order cards, menus, and window graphics.', ['roslyn-heights', 'manhasset', 'port-washington', 'greenvale'], '11576'),
  place('nassau', 'roslyn-heights', 'Roslyn Heights', 'Roslyn Heights is a hamlet south of Roslyn village, with residential streets, schools, and retail toward Albertson and East Hills.', 'Local practices and shops order cards, flyers, and window film.', ['roslyn', 'albertson', 'mineola', 'williston-park'], '11577'),
  place('nassau', 'massapequa', 'Massapequa', 'Massapequa is a South Shore hamlet east of Seaford and west of the Suffolk line, with downtown streets, canals, and neighborhood retail.', 'Marine, restaurant, and trade businesses order menus, banners, and cards.', ['massapequa-park', 'seaford', 'north-massapequa', 'amityville'], '11758'),
  place('nassau', 'massapequa-park', 'Massapequa Park', 'Massapequa Park is a village east of Massapequa, close to the Nassau–Suffolk border, with residential streets and a small downtown.', 'Local shops and home services order cards, flyers, and banners.', ['massapequa', 'north-massapequa', 'amityville', 'seaford'], '11762'),
  place('nassau', 'seaford', 'Seaford', 'Seaford is a South Shore hamlet between Wantagh and Massapequa, with canals, the railroad, and neighborhood businesses.', 'Boating and neighborhood businesses order banners and cards. Shops order window film.', ['wantagh', 'massapequa', 'north-bellmore', 'levittown'], '11783'),
  place('nassau', 'wantagh', 'Wantagh', 'Wantagh is a South Shore hamlet between Bellmore and Seaford, with the parkway, the railroad, and residential streets toward the bay.', 'Local trades and shops order cards, flyers, and banners.', ['bellmore', 'seaford', 'levittown', 'north-bellmore'], '11793'),
  place('nassau', 'bellmore', 'Bellmore', 'Bellmore is a South Shore hamlet between Merrick and Wantagh, with a downtown by the railroad and streets toward the bay.', 'Downtown shops order window film and menus. Home services order cards.', ['merrick', 'wantagh', 'north-bellmore', 'east-meadow'], '11710'),
  place('nassau', 'merrick', 'Merrick', 'Merrick is a South Shore hamlet between Freeport and Bellmore, with a downtown, schools, and residential streets.', 'Practices and shops order appointment cards, flyers, and window graphics.', ['freeport', 'bellmore', 'north-merrick', 'east-meadow'], '11566'),
  place('nassau', 'lynbrook', 'Lynbrook', 'Lynbrook is a village in southwestern Nassau, east of Valley Stream and west of Rockville Centre, with a downtown around the railroad.', 'Downtown restaurants and shops order menus, cards, and window film.', ['valley-stream', 'malverne', 'east-rockaway', 'rockville-centre'], '11563'),
  place('nassau', 'malverne', 'Malverne', 'Malverne is a village between Lynbrook and Hempstead, with a small downtown and residential streets.', 'Local shops and offices order cards, flyers, and window graphics.', ['lynbrook', 'hempstead', 'west-hempstead', 'rockville-centre'], '11565'),
  place('nassau', 'island-park', 'Island Park', 'Island Park is a village on the bay side of Long Beach, connected by bridges, with marinas, shops, and residential streets.', 'Marine and seasonal businesses order banners, menus, and cards.', ['long-beach', 'oceanside', 'lido-beach', 'point-lookout'], '11558'),
  place('nassau', 'farmingdale', 'Farmingdale', 'Farmingdale is a village on the Nassau side of the Suffolk line, with a downtown, the college nearby, and businesses along Route 110 approaches.', 'Downtown restaurants and campus-area shops order menus, posters, and cards.', ['bethpage', 'south-farmingdale', 'melville', 'massapequa'], '11735'),
  place('nassau', 'old-bethpage', 'Old Bethpage', 'Old Bethpage is a hamlet west of Plainview and north of Bethpage, with residential streets and the restored village nearby.', 'Neighborhood businesses and schools-area groups order flyers, banners, and cards.', ['bethpage', 'plainview', 'hicksville', 'woodbury'], '11804'),
  place('nassau', 'carle-place', 'Carle Place', 'Carle Place is a hamlet between Westbury and Mineola, with retail along Old Country Road and residential streets to the north.', 'Retail plazas order sale posters and window graphics. Offices order cards.', ['westbury', 'mineola', 'garden-city', 'williston-park'], '11514'),
  place('nassau', 'williston-park', 'Williston Park', 'Williston Park is a village north of Mineola and east of Albertson, with a downtown along Hillside Avenue.', 'Downtown shops order window film and counter cards. Local offices order stationery.', ['mineola', 'albertson', 'east-williston', 'roslyn-heights'], '11596'),
  place('nassau', 'albertson', 'Albertson', 'Albertson is a hamlet north of Williston Park and south of Roslyn Heights, with neighborhood retail and residential streets.', 'Local shops and practices order cards, flyers, and window film.', ['williston-park', 'roslyn-heights', 'manhasset', 'mineola'], '11507'),
  place('nassau', 'glen-cove', 'Glen Cove', 'Glen Cove is a North Shore city on Hempstead Harbor, with a downtown, waterfront, and neighborhoods toward Sea Cliff and Locust Valley.', 'Downtown shops and waterfront businesses order menus, banners, and window film.', ['sea-cliff', 'locust-valley', 'oyster-bay', 'roslyn'], '11542'),
  place('nassau', 'sea-cliff', 'Sea Cliff', 'Sea Cliff is a hillside village on Hempstead Harbor, next to Glen Cove, with a small downtown and residential streets.', 'Local shops and community groups order posters, cards, and small banners.', ['glen-cove', 'glen-head', 'roslyn', 'port-washington'], '11579'),
  place('nassau', 'oyster-bay', 'Oyster Bay', 'Oyster Bay is a hamlet and town seat on the North Shore, with a downtown, harbor, and villages stretching toward Cold Spring Harbor.', 'Downtown shops and harbor businesses order menus, cards, and window film.', ['syosset', 'locust-valley', 'glen-cove', 'bayville'], '11771'),
  place('nassau', 'locust-valley', 'Locust Valley', 'Locust Valley is a North Shore hamlet between Glen Cove and Oyster Bay, with a downtown by the railroad and surrounding estates and villages.', 'Local shops and offices order cards, menus, and window graphics.', ['glen-cove', 'oyster-bay', 'bayville', 'glen-head'], '11560'),
  place('nassau', 'bayville', 'Bayville', 'Bayville is a village on the Centre Island peninsula, facing Oyster Bay and Long Island Sound, with shops and waterfront streets.', 'Seasonal and marine businesses order banners, menus, and cards.', ['oyster-bay', 'locust-valley', 'glen-cove'], '11709'),
  place('nassau', 'east-rockaway', 'East Rockaway', 'East Rockaway is a village on the South Shore, south of Lynbrook and west of Oceanside, with a downtown and bay streets.', 'Local shops and marine businesses order cards, flyers, and window film.', ['lynbrook', 'oceanside', 'hewlett', 'rockville-centre'], '11518'),
  place('nassau', 'hewlett', 'Hewlett', 'Hewlett is a hamlet in the Five Towns, with shopping streets and neighborhoods between Woodmere and Cedarhurst.', 'Local retail and offices order cards, flyers, and window graphics.', ['woodmere', 'cedarhurst', 'lawrence', 'valley-stream'], '11557'),
  place('nassau', 'lawrence', 'Lawrence', 'Lawrence is a village in the Five Towns, between Inwood and Cedarhurst, with residential streets and local shopping.', 'Practices and shops order appointment cards, stationery, and window film.', ['cedarhurst', 'inwood', 'hewlett', 'woodmere'], '11559'),
  place('nassau', 'cedarhurst', 'Cedarhurst', 'Cedarhurst is a village with a busy downtown shopping street in the Five Towns, next to Lawrence and Woodmere.', 'Downtown boutiques and restaurants order window film, menus, and cards.', ['lawrence', 'woodmere', 'hewlett', 'inwood'], '11516'),
  place('nassau', 'inwood', 'Inwood', 'Inwood is a Nassau hamlet on the Queens border, next to Far Rockaway, with neighborhood retail and residential streets. It is not the Manhattan neighborhood of the same name.', 'Local shops order cards, posters, and window film. Orders still print in Hicksville.', ['lawrence', 'far-rockaway-skip', 'hewlett', 'valley-stream'], '11096'),
  place('nassau', 'atlantic-beach', 'Atlantic Beach', 'Atlantic Beach is a village on the barrier island west of Long Beach, with oceanfront streets and seasonal businesses.', 'Seasonal shops and hospitality jobs order menus, posters, and banners.', ['long-beach', 'lawrence', 'east-atlantic-beach-skip'], '11509'),
  place('nassau', 'roosevelt', 'Roosevelt', 'Roosevelt is a hamlet between Freeport and Uniondale, with residential streets and neighborhood businesses.', 'Community groups and local trades order flyers, banners, and cards.', ['freeport', 'uniondale', 'baldwin', 'hempstead'], '11575'),
  place('nassau', 'west-hempstead', 'West Hempstead', 'West Hempstead is a hamlet west of Hempstead and north of Malverne, with neighborhood retail and residential streets.', 'Local shops and home services order cards, flyers, and banners.', ['hempstead', 'malverne', 'franklin-square', 'garden-city'], '11552'),
  place('nassau', 'north-bellmore', 'North Bellmore', 'North Bellmore is a hamlet north of Bellmore and east of Merrick, with residential streets and neighborhood shopping.', 'Home services and local shops order cards, flyers, and small banners.', ['bellmore', 'merrick', 'wantagh', 'east-meadow'], '11710'),
  place('nassau', 'north-merrick', 'North Merrick', 'North Merrick is a hamlet north of Merrick and south of East Meadow, with residential streets and local businesses.', 'Neighborhood practices and trades order cards, flyers, and banners.', ['merrick', 'east-meadow', 'north-bellmore', 'freeport'], '11566'),
  place('nassau', 'north-massapequa', 'North Massapequa', 'North Massapequa is a hamlet north of Massapequa and Massapequa Park, with residential streets toward the parkways.', 'Local trades and shops order cards, flyers, and banners.', ['massapequa', 'massapequa-park', 'farmingdale', 'seaford'], '11758'),
  place('nassau', 'plainedge', 'Plainedge', 'Plainedge is a hamlet area around Bethpage and Massapequa, used as a local name for the school district and nearby streets.', 'Schools-area groups and local businesses order flyers, banners, and cards.', ['bethpage', 'massapequa', 'farmingdale', 'north-massapequa']),
  place('nassau', 'south-farmingdale', 'South Farmingdale', 'South Farmingdale is a hamlet south of Farmingdale village, with residential streets and businesses toward Massapequa.', 'Local shops and trades order cards, flyers, and banners.', ['farmingdale', 'massapequa', 'bethpage', 'north-massapequa'], '11735'),
  place('nassau', 'old-westbury', 'Old Westbury', 'Old Westbury is a village of large properties and institutions, north of Westbury and south of Roslyn, with a college campus.', 'Campus-area and local offices order cards, posters, and banners.', ['westbury', 'roslyn', 'jericho', 'brookville'], '11568'),
  place('nassau', 'glen-head', 'Glen Head', 'Glen Head is a hamlet between Sea Cliff, Roslyn, and Old Brookville, with a small downtown by the railroad.', 'Local shops order window film, cards, and flyers.', ['sea-cliff', 'roslyn', 'glen-cove', 'locust-valley'], '11545'),
  place('nassau', 'east-williston', 'East Williston', 'East Williston is a small village east of Williston Park and south of Mineola’s northern edge, with residential streets.', 'Neighborhood businesses order cards, flyers, and window film.', ['williston-park', 'mineola', 'roslyn-heights', 'albertson'], '11596'),
  place('nassau', 'garden-city-park', 'Garden City Park', 'Garden City Park is a hamlet north of Garden City and west of New Hyde Park, with neighborhood retail along Jericho Turnpike.', 'Local shops and offices order cards, flyers, and window graphics.', ['garden-city', 'new-hyde-park', 'mineola', 'manhasset'], '11040'),
  place('nassau', 'manhasset-hills', 'Manhasset Hills', 'Manhasset Hills is a hamlet south of Manhasset and north of New Hyde Park, with residential streets and nearby shopping.', 'Local practices and shops order appointment cards and window film.', ['manhasset', 'new-hyde-park', 'north-hills', 'lake-success']),
  place('nassau', 'north-hills', 'North Hills', 'North Hills is a village between Manhasset, Roslyn, and Lake Success, with residential buildings and nearby offices.', 'Residential and office jobs order cards, stationery, and small posters.', ['manhasset', 'roslyn', 'lake-success', 'manhasset-hills']),
  place('nassau', 'lake-success', 'Lake Success', 'Lake Success is a village on the Queens border, west of North Hills, with offices, a hospital campus, and residential streets.', 'Medical and office jobs order cards, forms-style stationery, and window graphics.', ['north-hills', 'new-hyde-park', 'great-neck', 'manhasset'], '11020'),
  place('nassau', 'kings-point', 'Kings Point', 'Kings Point is a village at the tip of the Great Neck peninsula, with waterfront streets and institutional campuses.', 'Local offices and campus-area jobs order cards, posters, and banners.', ['great-neck', 'great-neck-plaza', 'sands-point', 'manhasset'], '11024'),
  place('nassau', 'sands-point', 'Sands Point', 'Sands Point is a village at the end of the Port Washington peninsula, with waterfront properties and village streets.', 'Local businesses and households-scale events order cards, invitations-style cards, and banners.', ['port-washington', 'kings-point', 'manorhaven'], '11050'),
  place('nassau', 'manorhaven', 'Manorhaven', 'Manorhaven is a village on Manhasset Bay, part of the Port Washington area, with marinas and residential streets.', 'Marine and local businesses order banners, cards, and window film.', ['port-washington', 'sands-point', 'manhasset'], '11050'),
  place('nassau', 'port-washington-north', 'Port Washington North', 'Port Washington North is a village on Hempstead Harbor, north of Port Washington, with waterfront and residential streets.', 'Local businesses order cards, banners, and window film.', ['port-washington', 'manorhaven', 'roslyn'], '11050'),
  place('nassau', 'woodmere', 'Woodmere', 'Woodmere is a hamlet in the Five Towns, between Hewlett and Cedarhurst, with shopping streets and residential neighborhoods.', 'Local retail and practices order cards, flyers, and window film.', ['hewlett', 'cedarhurst', 'lawrence', 'valley-stream'], '11598'),
  place('nassau', 'lido-beach', 'Lido Beach', 'Lido Beach is a hamlet on the barrier island east of Long Beach, with oceanfront streets and seasonal businesses.', 'Seasonal hospitality and beach businesses order menus, posters, and banners.', ['long-beach', 'point-lookout', 'island-park'], '11561'),
  place('nassau', 'point-lookout', 'Point Lookout', 'Point Lookout is a hamlet at the east end of the Long Beach barrier island, with ocean and bay streets.', 'Seasonal businesses order menus, banners, and cards.', ['lido-beach', 'long-beach', 'jones-beach-skip'], '11569'),
  place('nassau', 'east-norwich', 'East Norwich', 'East Norwich is a hamlet east of Oyster Bay, with residential streets and local businesses toward the Suffolk line.', 'Local shops and trades order cards, flyers, and banners.', ['oyster-bay', 'syosset', 'cold-spring-harbor-skip'], '11732'),
  place('nassau', 'brookville', 'Brookville', 'Brookville is a village of estates and institutions north of Old Westbury, with campus and residential roads.', 'Campus and office jobs order cards, posters, and banners.', ['old-westbury', 'glen-head', 'locust-valley', 'jericho'], '11545'),
  place('nassau', 'greenvale', 'Greenvale', 'Greenvale is a hamlet between Roslyn, Glen Head, and Old Brookville, with residential streets and local businesses.', 'Local shops and offices order cards, flyers, and window film.', ['roslyn', 'glen-head', 'brookville', 'sea-cliff'], '11548'),
  place('nassau', 'bellerose', 'Bellerose', 'Bellerose is a Nassau village on the Queens border, next to Floral Park, with residential streets and a small commercial edge. The Queens neighborhood of Bellerose is a separate place.', 'Local shops order cards, flyers, and window film. Pickup stays in Hicksville.', ['floral-park', 'elmont', 'new-hyde-park'], '11001'),
  place('nassau', 'lakeview', 'Lakeview', 'Lakeview is a hamlet on the South Shore between Rockville Centre and Malverne, sometimes grouped with Lakeview and nearby streets.', 'Neighborhood businesses order cards, flyers, and window film.', ['rockville-centre', 'malverne', 'west-hempstead', 'hempstead'], '11552'),
  place('nassau', 'north-valley-stream', 'North Valley Stream', 'North Valley Stream is a hamlet north of Valley Stream and west of Franklin Square, with residential streets and local retail.', 'Local shops and home services order cards, flyers, and banners.', ['valley-stream', 'franklin-square', 'elmont', 'floral-park'], '11580'),
]

// Fix the accidental placeholders before export.
nassau.find((item) => item.slug === 'rockville-centre').nearby = ['baldwin', 'oceanside', 'lynbrook', 'west-hempstead']
nassau.find((item) => item.slug === 'inwood').nearby = ['lawrence', 'far-rockaway', 'hewlett', 'valley-stream']
nassau.find((item) => item.slug === 'atlantic-beach').nearby = ['long-beach', 'lawrence', 'east-atlantic-beach']
nassau.find((item) => item.slug === 'point-lookout').nearby = ['lido-beach', 'long-beach', 'island-park']
nassau.find((item) => item.slug === 'east-norwich').nearby = ['oyster-bay', 'syosset', 'cold-spring-harbor', 'locust-valley']
const nassauClean = nassau

const suffolk = [
  place('suffolk', 'huntington', 'Huntington', 'Huntington is a North Shore town with a village downtown, harbor, and neighborhoods stretching toward Huntington Station and Cold Spring Harbor.', 'Downtown shops and restaurants order menus, cards, and window film. Most jobs ship east from Hicksville.', ['huntington-station', 'cold-spring-harbor', 'northport', 'melville'], '11743'),
  place('suffolk', 'huntington-station', 'Huntington Station', 'Huntington Station is a hamlet south of Huntington village, with a downtown by the railroad and commercial streets.', 'Local shops and trades order cards, flyers, and banners. Pickup means driving west to Hicksville.', ['huntington', 'south-huntington', 'melville', 'dix-hills'], '11746'),
  place('suffolk', 'melville', 'Melville', 'Melville is a hamlet on the Nassau–Suffolk line, with corporate campuses and retail along Route 110 and the expressway.', 'Office campuses order cards, folders, and presentation print. The job ships, or someone drives to Hicksville.', ['farmingdale', 'huntington-station', 'dix-hills', 'plainview'], '11747'),
  place('suffolk', 'dix-hills', 'Dix Hills', 'Dix Hills is a hamlet between Melville, Huntington, and Commack, with residential neighborhoods and local retail.', 'Home services and local practices order cards, flyers, and banners.', ['melville', 'huntington-station', 'commack', 'half-hollow-skip'], '11746'),
  place('suffolk', 'commack', 'Commack', 'Commack is a hamlet on the Smithtown–Huntington line, with shopping corridors and residential neighborhoods.', 'Retail and medical offices order window film, cards, and posters.', ['dix-hills', 'smithtown', 'hauppauge', 'east-northport'], '11725'),
  place('suffolk', 'smithtown', 'Smithtown', 'Smithtown is a town and hamlet on the North Shore, with a downtown, the Nissequogue River, and neighborhoods toward St. James.', 'Downtown shops order menus and window film. Offices order cards and stationery.', ['st-james', 'hauppauge', 'nesconset', 'kings-park'], '11787'),
  place('suffolk', 'hauppauge', 'Hauppauge', 'Hauppauge is a hamlet and county-seat area with industrial parks, offices, and the Long Island Expressway nearby.', 'Industrial and office tenants order cards, labels, and site banners.', ['smithtown', 'commack', 'islandia', 'lake-ronkonkoma'], '11788'),
  place('suffolk', 'st-james', 'St. James', 'St. James is a hamlet north of Smithtown, with a downtown by the railroad and neighborhoods toward the Sound.', 'Local shops and restaurants order menus, cards, and window film.', ['smithtown', 'nesconset', 'stony-brook', 'head-of-the-harbor-skip'], '11780'),
  place('suffolk', 'kings-park', 'Kings Park', 'Kings Park is a hamlet on the North Shore, west of Smithtown and east of Northport, with a downtown and harbor access.', 'Downtown shops and local trades order cards, flyers, and banners.', ['smithtown', 'northport', 'commack', 'fort-salonga-skip'], '11754'),
  place('suffolk', 'northport', 'Northport', 'Northport is a village on the North Shore with a harbor downtown, restaurants, and hillside streets.', 'Harbor restaurants and boutiques order menus, cards, and window graphics.', ['east-northport', 'kings-park', 'huntington', 'centerport-skip'], '11768'),
  place('suffolk', 'east-northport', 'East Northport', 'East Northport is a hamlet south of Northport village, with shopping streets and residential neighborhoods.', 'Local shops and practices order cards, flyers, and window film.', ['northport', 'commack', 'huntington-station', 'dix-hills'], '11731'),
  place('suffolk', 'babylon', 'Babylon', 'Babylon is a South Shore village with a downtown, Argyle Lake, and the railroad, west of West Islip.', 'Downtown restaurants and shops order menus, cards, and window film.', ['west-babylon', 'lindenhurst', 'west-islip', 'north-babylon'], '11702'),
  place('suffolk', 'west-babylon', 'West Babylon', 'West Babylon is a hamlet west of Babylon village, with neighborhood retail and residential streets.', 'Local shops and trades order cards, flyers, and banners.', ['babylon', 'lindenhurst', 'north-babylon', 'wyandanch'], '11704'),
  place('suffolk', 'lindenhurst', 'Lindenhurst', 'Lindenhurst is a South Shore village with a downtown, canals, and businesses along Wellwood and Sunrise Highway.', 'Downtown shops and marine businesses order menus, banners, and cards.', ['babylon', 'copiague', 'west-babylon', 'north-lindenhurst-skip'], '11757'),
  place('suffolk', 'copiague', 'Copiague', 'Copiague is a hamlet between Lindenhurst and Amityville, with neighborhood retail and streets toward the bay.', 'Local trades and shops order cards, flyers, and banners.', ['lindenhurst', 'amityville', 'north-amityville-skip', 'west-babylon'], '11726'),
  place('suffolk', 'amityville', 'Amityville', 'Amityville is a village on the Nassau–Suffolk line, with a downtown, bay streets, and businesses along Broadway.', 'Downtown shops order window film and menus. The job ships from Hicksville across the county line.', ['massapequa', 'copiague', 'north-amityville-skip', 'lindenhurst'], '11701'),
  place('suffolk', 'deer-park', 'Deer Park', 'Deer Park is a hamlet with shopping corridors, industrial streets, and neighborhoods between Babylon and Dix Hills.', 'Retail and warehouse businesses order banners, labels, and cards.', ['babylon', 'wyandanch', 'dix-hills', 'north-babylon'], '11729'),
  place('suffolk', 'wyandanch', 'Wyandanch', 'Wyandanch is a hamlet with a downtown by the railroad, between Deer Park and Wheatley Heights.', 'Local shops and community groups order flyers, banners, and cards.', ['deer-park', 'wheatley-heights', 'west-babylon', 'half-hollow-skip'], '11798'),
  place('suffolk', 'wheatley-heights', 'Wheatley Heights', 'Wheatley Heights is a hamlet between Wyandanch, Deer Park, and Dix Hills.', 'Neighborhood businesses order cards, flyers, and small banners.', ['wyandanch', 'deer-park', 'dix-hills', 'west-babylon']),
  place('suffolk', 'islip', 'Islip', 'Islip is a hamlet and town seat on the South Shore, with a downtown, the river, and the airport nearby.', 'Downtown shops and airport-area businesses order cards, menus, and banners.', ['east-islip', 'west-islip', 'central-islip', 'bay-shore'], '11751'),
  place('suffolk', 'bay-shore', 'Bay Shore', 'Bay Shore is a hamlet with a downtown, ferry to Fire Island, and restaurants along Main Street.', 'Restaurants and shops order menus, window film, and event posters.', ['islip', 'west-islip', 'brightwaters', 'north-bay-shore-skip'], '11706'),
  place('suffolk', 'brentwood', 'Brentwood', 'Brentwood is a large hamlet in the Town of Islip, with commercial streets and residential neighborhoods.', 'Local shops and trades order cards, flyers, and banners.', ['central-islip', 'bay-shore', 'hauppauge', 'north-bay-shore-skip'], '11717'),
  place('suffolk', 'central-islip', 'Central Islip', 'Central Islip is a hamlet with courts, the college nearby, and commercial streets along the expressway.', 'Offices and local shops order cards, flyers, and window film.', ['brentwood', 'islip', 'hauppauge', 'ronkonkoma'], '11722'),
  place('suffolk', 'east-islip', 'East Islip', 'East Islip is a hamlet east of Islip, with a downtown, the river, and residential streets toward Great River.', 'Local shops and restaurants order menus, cards, and window film.', ['islip', 'great-river', 'oakdale', 'west-islip'], '11730'),
  place('suffolk', 'west-islip', 'West Islip', 'West Islip is a hamlet between Babylon and Bay Shore, with neighborhood retail and streets toward the bay.', 'Local shops and trades order cards, flyers, and banners.', ['babylon', 'bay-shore', 'islip', 'north-babylon'], '11795'),
  place('suffolk', 'sayville', 'Sayville', 'Sayville is a hamlet with a downtown, a ferry to Fire Island, and neighborhoods toward the bay.', 'Downtown shops and seasonal businesses order menus, posters, and cards.', ['west-sayville', 'oakdale', 'bayport', 'bohemia'], '11782'),
  place('suffolk', 'oakdale', 'Oakdale', 'Oakdale is a hamlet between Sayville and Great River, with the Connetquot River and residential streets.', 'Local businesses order cards, flyers, and window film.', ['sayville', 'great-river', 'bohemia', 'west-sayville'], '11769'),
  place('suffolk', 'bohemia', 'Bohemia', 'Bohemia is a hamlet with industrial parks and the airport nearby, north of Oakdale and Sayville.', 'Industrial tenants order labels, banners, and cards.', ['oakdale', 'sayville', 'ronkonkoma', 'holbrook'], '11716'),
  place('suffolk', 'ronkonkoma', 'Ronkonkoma', 'Ronkonkoma is a hamlet with the train station, the airport corridor, and neighborhoods around Lake Ronkonkoma.', 'Commuter-area shops and offices order cards, flyers, and banners.', ['lake-ronkonkoma', 'holbrook', 'bohemia', 'hauppauge'], '11779'),
  place('suffolk', 'holbrook', 'Holbrook', 'Holbrook is a hamlet between Ronkonkoma, Holtsville, and Bohemia, with residential streets and local retail.', 'Local shops and trades order cards, flyers, and banners.', ['ronkonkoma', 'holtsville', 'bohemia', 'farmingville'], '11741'),
  place('suffolk', 'holtsville', 'Holtsville', 'Holtsville is a hamlet east of Holbrook, known locally for the ecology site and neighborhood streets.', 'Local businesses and groups order flyers, banners, and cards.', ['holbrook', 'farmingville', 'medford', 'ronkonkoma'], '11742'),
  place('suffolk', 'lake-grove', 'Lake Grove', 'Lake Grove is a village with shopping centers along Middle Country Road, between Stony Brook and Centereach.', 'Retail tenants order sale posters, window film, and cards.', ['stony-brook', 'centereach', 'lake-ronkonkoma', 'nesconset'], '11755'),
  place('suffolk', 'stony-brook', 'Stony Brook', 'Stony Brook is a hamlet with a historic village, the university, and the hospital campus nearby.', 'Campus-area and village businesses order posters, cards, and window film.', ['setauket', 'lake-grove', 'st-james', 'head-of-the-harbor-skip'], '11790'),
  place('suffolk', 'setauket', 'Setauket', 'Setauket is a hamlet on the North Shore, often named with East Setauket, with a historic green and neighborhoods toward the harbor.', 'Local shops and campus-adjacent businesses order cards, menus, and posters.', ['stony-brook', 'port-jefferson', 'east-setauket', 'st-james'], '11733'),
  place('suffolk', 'east-setauket', 'East Setauket', 'East Setauket is the commercial hamlet next to Setauket, with shops along Route 25A and neighborhoods toward Port Jefferson.', 'Shops order window film, menus, and cards.', ['setauket', 'port-jefferson', 'stony-brook', 'terryville-skip'], '11733'),
  place('suffolk', 'port-jefferson', 'Port Jefferson', 'Port Jefferson is a village with a harbor, ferry to Connecticut, and a walkable downtown of shops and restaurants.', 'Harbor restaurants and shops order menus, window film, and event posters.', ['port-jefferson-station', 'setauket', 'mount-sinai', 'east-setauket'], '11777'),
  place('suffolk', 'port-jefferson-station', 'Port Jefferson Station', 'Port Jefferson Station is a hamlet south of Port Jefferson village, with shopping streets and the railroad.', 'Local retail and trades order cards, flyers, and banners.', ['port-jefferson', 'terryville-skip', 'mount-sinai', 'coram'], '11776'),
  place('suffolk', 'miller-place', 'Miller Place', 'Miller Place is a hamlet on the North Shore between Mount Sinai and Rocky Point, with a small downtown and Sound beaches.', 'Local shops and seasonal businesses order cards, menus, and banners.', ['mount-sinai', 'rocky-point', 'sound-beach-skip', 'port-jefferson'], '11764'),
  place('suffolk', 'mount-sinai', 'Mount Sinai', 'Mount Sinai is a hamlet with a hospital campus, harbor, and neighborhoods between Port Jefferson and Miller Place.', 'Medical and local businesses order cards, posters, and window film.', ['port-jefferson', 'miller-place', 'coram', 'port-jefferson-station'], '11766'),
  place('suffolk', 'coram', 'Coram', 'Coram is a hamlet with shopping corridors along Route 112, between Selden and Middle Island.', 'Retail and service businesses order banners, cards, and flyers.', ['selden', 'middle-island', 'medford', 'port-jefferson-station'], '11727'),
  place('suffolk', 'selden', 'Selden', 'Selden is a hamlet between Centereach and Coram, with neighborhood retail and residential streets.', 'Local shops and trades order cards, flyers, and banners.', ['centereach', 'coram', 'farmingville', 'lake-grove'], '11784'),
  place('suffolk', 'centereach', 'Centereach', 'Centereach is a hamlet with shopping along Middle Country Road, between Lake Grove and Selden.', 'Retail and local services order cards, flyers, and window film.', ['lake-grove', 'selden', 'lake-ronkonkoma', 'stony-brook'], '11720'),
  place('suffolk', 'lake-ronkonkoma', 'Lake Ronkonkoma', 'Lake Ronkonkoma is a hamlet around the lake, shared across town lines, with beaches, shops, and residential streets.', 'Local shops and seasonal businesses order menus, banners, and cards.', ['ronkonkoma', 'centereach', 'hauppauge', 'holbrook'], '11779'),
  place('suffolk', 'farmingville', 'Farmingville', 'Farmingville is a hamlet between Holtsville, Selden, and Medford, with residential streets and local businesses.', 'Local trades and shops order cards, flyers, and banners.', ['holtsville', 'selden', 'medford', 'holbrook'], '11738'),
  place('suffolk', 'medford', 'Medford', 'Medford is a hamlet with shopping along Route 112 and neighborhoods between Coram and Yaphank.', 'Retail and local services order cards, flyers, and banners.', ['coram', 'farmingville', 'yaphank', 'holtsville'], '11763'),
  place('suffolk', 'patchogue', 'Patchogue', 'Patchogue is a village with a downtown, the river, and a theater district of restaurants and shops.', 'Downtown restaurants and shops order menus, window film, and event posters.', ['east-patchogue', 'north-patchogue', 'blue-point', 'medford'], '11772'),
  place('suffolk', 'bellport', 'Bellport', 'Bellport is a village on the Great South Bay, with a small downtown and neighborhoods toward North Bellport.', 'Village shops and restaurants order menus, cards, and window film.', ['north-bellport-skip', 'patchogue', 'brookhaven', 'east-patchogue'], '11713'),
  place('suffolk', 'shirley', 'Shirley', 'Shirley is a hamlet on the South Shore, with neighborhoods toward the bay and businesses along Montauk Highway.', 'Local shops and trades order cards, flyers, and banners.', ['mastic', 'moriches-skip', 'brookhaven', 'manorville'], '11967'),
  place('suffolk', 'mastic', 'Mastic', 'Mastic is a hamlet east of Shirley, with residential streets and local businesses toward Moriches Bay.', 'Local trades and shops order cards, flyers, and banners.', ['mastic-beach', 'shirley', 'center-moriches', 'moriches-skip'], '11950'),
  place('suffolk', 'mastic-beach', 'Mastic Beach', 'Mastic Beach is a village on the bay, south of Mastic, with waterfront streets and seasonal businesses.', 'Seasonal and marine businesses order banners, menus, and cards.', ['mastic', 'shirley', 'center-moriches'], '11951'),
  place('suffolk', 'manorville', 'Manorville', 'Manorville is a hamlet in the pine barrens, between the expressway and the South Shore roads.', 'Local businesses and outdoor sites order banners, cards, and flyers.', ['yaphank', 'shirley', 'riverhead', 'calverton'], '11949'),
  place('suffolk', 'riverhead', 'Riverhead', 'Riverhead is the county seat at the Peconic River, with a downtown, courts, and farms and outlets nearby.', 'Downtown shops, farms, and offices order cards, labels, and banners.', ['calverton', 'aquebogue', 'jamesport', 'wading-river'], '11901'),
  place('suffolk', 'wading-river', 'Wading River', 'Wading River is a hamlet on the North Shore, west of Riverhead, with residential streets and local businesses.', 'Local shops and trades order cards, flyers, and banners.', ['riverhead', 'shoreham', 'rocky-point', 'calverton'], '11792'),
  place('suffolk', 'shoreham', 'Shoreham', 'Shoreham is a village on the North Shore, between Rocky Point and Wading River, with residential streets and Sound access.', 'Local businesses order cards, flyers, and small banners.', ['rocky-point', 'wading-river', 'miller-place'], '11786'),
  place('suffolk', 'rocky-point', 'Rocky Point', 'Rocky Point is a hamlet on the North Shore, with a small downtown, beaches, and neighborhoods toward the Sound.', 'Local shops and seasonal businesses order menus, cards, and banners.', ['miller-place', 'shoreham', 'sound-beach-skip', 'wading-river'], '11778'),
  place('suffolk', 'southampton', 'Southampton', 'Southampton is a village on the South Fork, with a downtown, estates, and seasonal businesses.', 'Seasonal retail and restaurants order menus, cards, and window film. Jobs ship from Hicksville.', ['water-mill', 'bridgehampton', 'hampton-bays', 'north-sea-skip'], '11968'),
  place('suffolk', 'westhampton', 'Westhampton', 'Westhampton is a hamlet on the South Shore, inland from Westhampton Beach, with residential streets and local businesses.', 'Local shops and seasonal businesses order cards, menus, and banners.', ['westhampton-beach', 'hampton-bays', 'quogue', 'eastport'], '11977'),
  place('suffolk', 'westhampton-beach', 'Westhampton Beach', 'Westhampton Beach is a village with a downtown and ocean beaches, west of Quogue.', 'Seasonal restaurants and shops order menus, window film, and posters.', ['westhampton', 'quogue', 'hampton-bays', 'east-quogue-skip'], '11978'),
  place('suffolk', 'hampton-bays', 'Hampton Bays', 'Hampton Bays is a hamlet on Shinnecock Bay, with marinas, the canal, and businesses along Montauk Highway.', 'Marine and seasonal businesses order banners, menus, and cards.', ['southampton', 'westhampton', 'quogue', 'eastport'], '11946'),
  place('suffolk', 'sag-harbor', 'Sag Harbor', 'Sag Harbor is a village on the bay between the North and South Forks, with a historic downtown and harbor.', 'Harbor shops and restaurants order menus, cards, and window film.', ['bridgehampton', 'north-haven-skip', 'east-hampton', 'water-mill'], '11963'),
  place('suffolk', 'east-hampton', 'East Hampton', 'East Hampton is a village on the South Fork, with a downtown, beaches, and seasonal businesses.', 'Seasonal retail and hospitality order menus, cards, and window film.', ['wainscott', 'amagansett', 'sag-harbor', 'bridgehampton'], '11937'),
  place('suffolk', 'montauk', 'Montauk', 'Montauk is a hamlet at the eastern tip of Long Island, with a harbor, beaches, and seasonal businesses.', 'Seasonal hospitality orders menus, banners, and cards. The shipment is the same ground price as a closer town.', ['amagansett', 'east-hampton', 'montauk-harbor-skip'], '11954'),
  place('suffolk', 'greenport', 'Greenport', 'Greenport is a village on the North Fork, with a harbor, ferry, and a downtown of shops and restaurants.', 'Harbor shops and restaurants order menus, window film, and cards.', ['southold', 'east-marion-skip', 'shelter-island'], '11944'),
  place('suffolk', 'southold', 'Southold', 'Southold is a hamlet and town seat on the North Fork, with a downtown, farms, and Peconic Bay streets.', 'Farms, shops, and restaurants order labels, menus, and cards.', ['greenport', 'cutchogue', 'peconic-skip'], '11971'),
  place('suffolk', 'mattituck', 'Mattituck', 'Mattituck is a hamlet on the North Fork, with a downtown, inlet, and farms nearby.', 'Farm stands and local shops order labels, banners, and cards.', ['cutchogue', 'jamesport', 'laurel-skip'], '11952'),
  place('suffolk', 'cutchogue', 'Cutchogue', 'Cutchogue is a hamlet on the North Fork, with farms, a small downtown, and bay streets.', 'Wineries and farms order labels, tasting-room cards, and banners.', ['mattituck', 'southold', 'peconic-skip'], '11935'),
  place('suffolk', 'jamesport', 'Jamesport', 'Jamesport is a hamlet on the North Fork, with farms, a small downtown, and bay beaches.', 'Farm and seasonal businesses order labels, banners, and cards.', ['mattituck', 'aquebogue', 'riverhead'], '11947'),
  place('suffolk', 'aquebogue', 'Aquebogue', 'Aquebogue is a hamlet between Riverhead and Jamesport, with farms and businesses along Main Road.', 'Farms and local shops order labels, banners, and cards.', ['riverhead', 'jamesport', 'calverton'], '11931'),
  place('suffolk', 'calverton', 'Calverton', 'Calverton is a hamlet east of the expressway corridor, with industrial sites, farms, and residential streets.', 'Industrial and farm businesses order labels, banners, and cards.', ['riverhead', 'wading-river', 'manorville', 'yaphank'], '11933'),
  place('suffolk', 'yaphank', 'Yaphank', 'Yaphank is a hamlet with county offices nearby, the Carmans River, and streets between Medford and Manorville.', 'Local businesses and offices order cards, flyers, and banners.', ['medford', 'manorville', 'brookhaven', 'coram'], '11980'),
  place('suffolk', 'middle-island', 'Middle Island', 'Middle Island is a hamlet between Coram, Ridge, and Yaphank, with shopping streets and residential neighborhoods.', 'Local retail and trades order cards, flyers, and banners.', ['coram', 'ridge', 'yaphank', 'medford'], '11953'),
  place('suffolk', 'ridge', 'Ridge', 'Ridge is a hamlet east of Middle Island, with residential streets and local businesses toward the pine barrens.', 'Local shops and trades order cards, flyers, and banners.', ['middle-island', 'manorville', 'wading-river', 'coram'], '11961'),
  place('suffolk', 'center-moriches', 'Center Moriches', 'Center Moriches is a hamlet on Moriches Bay, with a downtown and streets toward the water.', 'Marine and local businesses order banners, menus, and cards.', ['east-moriches', 'mastic', 'moriches-skip', 'eastport'], '11934'),
  place('suffolk', 'east-moriches', 'East Moriches', 'East Moriches is a hamlet east of Center Moriches, with bay streets and local businesses.', 'Local shops and marine businesses order cards, banners, and menus.', ['center-moriches', 'eastport', 'manorville'], '11940'),
  place('suffolk', 'eastport', 'Eastport', 'Eastport is a hamlet on the South Shore, between East Moriches and Speonk, with bay streets.', 'Local businesses order cards, flyers, and banners.', ['east-moriches', 'speonk', 'westhampton', 'manorville'], '11941'),
  place('suffolk', 'speonk', 'Speonk', 'Speonk is a hamlet between Eastport and Westhampton, with residential streets and local businesses.', 'Local shops and trades order cards, flyers, and small banners.', ['eastport', 'westhampton', 'remsenburg'], '11972'),
  place('suffolk', 'quogue', 'Quogue', 'Quogue is a village on the South Shore, between Westhampton Beach and Hampton Bays, with beaches and village streets.', 'Seasonal businesses order menus, cards, and window film.', ['westhampton-beach', 'hampton-bays', 'east-quogue-skip'], '11959'),
  place('suffolk', 'bridgehampton', 'Bridgehampton', 'Bridgehampton is a hamlet between Water Mill and Sagaponack, with a downtown and seasonal businesses.', 'Seasonal shops and restaurants order menus, cards, and window film.', ['water-mill', 'sag-harbor', 'east-hampton', 'wainscott'], '11932'),
  place('suffolk', 'water-mill', 'Water Mill', 'Water Mill is a hamlet between Southampton and Bridgehampton, with ponds, village streets, and seasonal businesses.', 'Local and seasonal businesses order cards, menus, and banners.', ['southampton', 'bridgehampton', 'sag-harbor'], '11976'),
  place('suffolk', 'wainscott', 'Wainscott', 'Wainscott is a hamlet west of East Hampton village, with farms, beaches, and seasonal businesses.', 'Farm and seasonal businesses order labels, cards, and banners.', ['east-hampton', 'bridgehampton', 'sagaponack-skip'], '11975'),
  place('suffolk', 'amagansett', 'Amagansett', 'Amagansett is a hamlet east of East Hampton, with a small downtown, beaches, and farms.', 'Seasonal shops and restaurants order menus, cards, and posters.', ['east-hampton', 'montauk', 'springs-skip'], '11930'),
  place('suffolk', 'shelter-island', 'Shelter Island', 'Shelter Island sits between the North and South Forks and is reached by ferry. Print still starts in Hicksville, then ships.', 'Island businesses order cards, menus, and small banners. There is no Stevdan counter on the island.', ['greenport', 'sag-harbor', 'north-haven-skip'], '11964'),
  place('suffolk', 'cold-spring-harbor', 'Cold Spring Harbor', 'Cold Spring Harbor is a hamlet on the Nassau–Suffolk line, with a harbor, laboratories nearby, and a small downtown.', 'Local shops and offices order cards, menus, and window film.', ['huntington', 'syosset', 'oyster-bay', 'lloyd-harbor-skip'], '11724'),
  place('suffolk', 'south-huntington', 'South Huntington', 'South Huntington is a hamlet south of Huntington Station, with residential streets and local retail.', 'Local shops and practices order cards, flyers, and window film.', ['huntington-station', 'melville', 'dix-hills', 'west-hills-skip'], '11746'),
  place('suffolk', 'north-babylon', 'North Babylon', 'North Babylon is a hamlet north of Babylon and West Babylon, with neighborhood retail and residential streets.', 'Local shops and trades order cards, flyers, and banners.', ['babylon', 'west-babylon', 'deer-park', 'west-islip'], '11703'),
  place('suffolk', 'great-river', 'Great River', 'Great River is a hamlet between East Islip and Oakdale, with residential streets and the river nearby.', 'Local businesses order cards, flyers, and window film.', ['east-islip', 'oakdale', 'islip'], '11739'),
  place('suffolk', 'west-sayville', 'West Sayville', 'West Sayville is a hamlet west of Sayville, with bay streets and local businesses.', 'Local shops and marine businesses order cards, menus, and banners.', ['sayville', 'oakdale', 'bayport', 'bohemia'], '11796'),
  place('suffolk', 'bayport', 'Bayport', 'Bayport is a hamlet on the bay, east of Sayville and west of Blue Point, with marinas and local shops.', 'Marine and local businesses order banners, menus, and cards.', ['sayville', 'blue-point', 'west-sayville', 'patchogue'], '11705'),
  place('suffolk', 'blue-point', 'Blue Point', 'Blue Point is a hamlet between Bayport and Patchogue, with bay streets and neighborhood businesses.', 'Local shops order cards, flyers, and window film.', ['bayport', 'patchogue', 'east-patchogue'], '11715'),
  place('suffolk', 'east-patchogue', 'East Patchogue', 'East Patchogue is a hamlet east of Patchogue village, with neighborhood retail and streets toward Bellport.', 'Local shops and trades order cards, flyers, and banners.', ['patchogue', 'bellport', 'north-patchogue', 'blue-point'], '11772'),
  place('suffolk', 'north-patchogue', 'North Patchogue', 'North Patchogue is a hamlet north of Patchogue, with residential streets and local businesses.', 'Local shops and trades order cards, flyers, and banners.', ['patchogue', 'east-patchogue', 'medford', 'holbrook'], '11772'),
  place('suffolk', 'islandia', 'Islandia', 'Islandia is a village in the Hauppauge area, with hotels, offices, and the expressway nearby.', 'Hotel and office jobs order cards, posters, and banners.', ['hauppauge', 'central-islip', 'ronkonkoma', 'lake-ronkonkoma'], '11749'),
  place('suffolk', 'nesconset', 'Nesconset', 'Nesconset is a hamlet between Smithtown, Lake Grove, and St. James, with neighborhood retail.', 'Local shops and practices order cards, flyers, and window film.', ['smithtown', 'st-james', 'lake-grove', 'hauppauge'], '11767'),
  place('suffolk', 'brightwaters', 'Brightwaters', 'Brightwaters is a village next to Bay Shore, with canals, a small downtown, and residential streets.', 'Local shops order cards, menus, and window film.', ['bay-shore', 'west-islip', 'islip'], '11718'),
  place('suffolk', 'remsenburg', 'Remsenburg', 'Remsenburg is a hamlet on Moriches Bay, often named with Speonk, with residential and bay streets.', 'Local businesses order cards, flyers, and small banners.', ['speonk', 'westhampton', 'eastport'], '11960'),
  place('suffolk', 'brookhaven', 'Brookhaven', 'Brookhaven is a hamlet on the South Shore, not the whole town, with a small downtown and bay streets. Town of Brookhaven jobs still ship from Hicksville.', 'Local shops order cards, menus, and banners.', ['bellport', 'shirley', 'yaphank', 'mastic'], '11719'),
]

const skipAliases = {
  'chelsea-si': 'chelsea-staten-island',
  heartland: 'heartland-village',
  randalls: 'randalls-island',
  'battery-park': 'battery-park-city',
  lynnbrook: 'lynbrook',
  'montauk-harbor': 'montauk',
}

function listedPlaces(list) {
  return list
    .filter((item) => item.slug && !item.slug.endsWith('-hold') && item.name !== 'SKIP')
    .map((item) => ({ ...item, nearby: [...item.nearby] }))
}

function resolveNearby(list) {
  const known = new Set(list.map((item) => item.slug))
  known.add('hicksville')
  return list.map((item) => {
    const nearby = []
    for (const slug of item.nearby) {
      if (slug.endsWith('-hold')) continue
      const target = slug.endsWith('-skip') ? skipAliases[slug.slice(0, -5)] || slug.slice(0, -5) : slug
      if (slug.endsWith('-skip') && !known.has(target)) continue
      if (target === item.slug || nearby.includes(target)) continue
      nearby.push(target)
    }
    return { ...item, nearby }
  })
}

function linkAddedPlaces(list, addedSlugs) {
  const bySlug = new Map(list.map((item) => [item.slug, item]))
  for (const slug of addedSlugs) {
    const place = bySlug.get(slug)
    if (!place) continue
    for (const near of place.nearby) {
      const other = bySlug.get(near)
      if (!other || other.nearby.includes(slug) || other.nearby.length >= 6) continue
      other.nearby.push(slug)
    }
  }
  return list
}

const addedPlaces = cleanMoreNeighborhoods(moreNeighborhoods)
const neighborhoodsRaw = [
  ...listedPlaces(nassauClean),
  ...listedPlaces(suffolk),
  ...listedPlaces(cleanNycNeighborhoods(nycNeighborhoods)),
  ...listedPlaces(addedPlaces),
]

export const neighborhoods = linkAddedPlaces(
  resolveNearby(neighborhoodsRaw),
  addedPlaces.map((place) => place.slug),
)
