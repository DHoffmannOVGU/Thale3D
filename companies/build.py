"""Merge the raw place lists into the company map: python companies/build.py   (needs pyarrow, shapely; run fetch.py first)

Steps: cut to the municipality, set each place on its official address point, join listings of the same business, apply the hand
review (review.txt), grade how sure an entry is, compare with OpenStreetMap, blur the place of businesses that may be run from home, write companies-data.js.
Private people are left out, and telephone numbers and mail addresses never leave this script.
"""
import collections, difflib, json, math, re
import pyarrow.parquet as pq, shapely

D, OUT = 'data/companies/', 'ehw/site/companies-data.js'
KX, KY = 111320 * math.cos(math.radians(51.75)), 111240
dist = lambda a, b: math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY)
def world(lon, lat):  # as toWorld() in terrain.js
    e, n = (lon - 11.028333) * 111320 * math.cos(math.radians(51.745556)), (lat - 51.745556) * 111240
    c, s = math.cos(math.pi / 6), .5; return round(e * c + n * s), round(e * s - n * c)
read = lambda k: pq.read_table(f'{D}{k}.parquet').to_pylist()

# ---- areas and official address points
AREA = collections.defaultdict(list)
for r in read('division_area'):
    if r['subtype'] == 'locality': AREA[r['names']['primary']].append(shapely.from_wkb(r['geometry']))
AREA = {k: max(v, key=lambda g: g.area) for k, v in AREA.items()}
TOWN, PARTS = AREA['Thale'], ['Thale', 'Neinstedt', 'Westerhausen', 'Weddersleben', 'Warnstedt', 'Friedrichsbrunn', 'Allrode', 'Altenbrak', 'Treseburg', 'Stecklenberg']
def part(lon, lat):  # the business area on Warnstedter Straße lies in Warnstedt's district but is joined to the town, so it counts as Thale
    k = next((k for k in PARTS[1:] if AREA[k].contains(shapely.Point(lon, lat))), 'Thale'); return 'Thale' if k == 'Warnstedt' and world(lon, lat)[0] < 2200 else k
def key(s): return re.sub(r'[^a-zäöü0-9]', '', re.sub(r'str(asse|\.)?(?=\W|\d|$)', 'str', (s or '').lower().replace('ß', 'ss')))
def split(f):
    f = f or ''; f = f.split(',')[-1] if re.match(r'^[^,]*,.*\d', f) else f
    if m := re.match(r'^\s*(\d+\s*[a-zA-Z]?)\s+(\D+)$', f): return m[2].strip(), m[1].replace(' ', '').lower()
    m = re.match(r'^\s*(.*?)\s+(\d+)\s*([a-zA-Z]?)(?![a-z])', f); return (m[1], m[2] + m[3].lower()) if m else (f.strip(), '')
ADDR, STREET = collections.defaultdict(list), collections.defaultdict(list)
for a in read('address'):
    if 'Thale' in a['address_levels'][-1]['value']:
        g = shapely.from_wkb(a['geometry']); p = (g.x, g.y, a['street'], int(re.match(r'\d*', a['number'])[0] or 0)); ADDR[key(a['street']), a['number'].replace(' ', '').lower()].append(p); STREET[key(a['street'])].append(p)
def locate(street, no, near=None):
    h = ADDR.get((key(street), no)) or ADDR.get((key(street), re.sub('[a-z]', '', no))) or []
    q = min(h, key=lambda q: dist(near, q)) if h and near else h[0] if h else None
    return q if q and (not near or dist(near, q) < 1500) else None

# ---- the listings
P = []
for r in read('place'):
    g = shapely.from_wkb(r['geometry'])
    if TOWN.contains(g):
        r['at'] = g.x, g.y; r['street'], r['no'] = split((r['addresses'] or [{}])[0].get('freeform')); r['key'] = key(r['street'])
        if q := locate(r['street'], r['no'], r['at']): r['at'], r['street'], r['hit'] = q[:2], q[2], 1
        elif r['no'] and (q := [q for q in STREET[r['key']] if part(*q[:2]) == part(*r['at'])]) and min(dist(r['at'], p) for p in q) > 300:  # unknown house number, and the place is far off its street
            r['at'] = min(q, key=lambda q: (abs(q[3] - int(re.match(r'\d*', r['no'])[0] or 0)), dist(r['at'], q)))[:2]
        P.append(r)
P.sort(key=lambda r: r['id'])

# ---- listings of the same business
LEGAL = r'\b(gmbh|ug|haftungsbeschränkt|mbh|co|kg|ohg|gbr|ag|eg|e\.? ?v|e\.? ?k(fr)?|inh(aber)?\.?|und|u|der|die|das|am|in|im|an|zum|zur|für|by)\b'
COMMON = set('''thale harz harzer hotel pension ferienwohnung ferienwohnungen ferienhaus fewo restaurant gasthaus gasthof gaststätte café cafe
 praxis physiotherapie friseur salon versicherung versicherungen service autoservice apotheke bäckerei fleischerei tischlerei bodetal gästehaus
 haus markt imbiss elektro holz bau dipl med dr dent stom ing frau herr mr fachärztin facharzt allgemeinmedizin arztpraxis hauptvertretung
 generalvertretung agentur'''.split()) | {k.lower() for k in PARTS}
SHARED = r'facebook|instagram|gelbeseiten|bodetal\.de|google|booking|business.site|jimdo|myhermes|dhl|allianz|harzsparkasse|neinstedt.de|edeka|steinecke|thale.eckpunkt|feuerwehr|t-online|harzdrenalin|tripcombined|vlh.de|bahnhof.de|ihrefriseur|koch-baeck'
def words(n): return [t for t in re.findall(r'[a-zäöü0-9]+', re.sub(LEGAL, ' ', n.lower().replace('ß', 'ss').replace('&', ' '))) if len(t) > 1]
def host(w): return re.sub(r'^https?://(www\.)?', '', w.lower()).split('/')[0]
for r in P:
    r['w'] = words(r['names']['primary']); r['hosts'] = {h for h in map(host, r['websites'] or []) if h and not re.search(SHARED, h)}
    r['tel'] = {re.sub(r'^(49|0049|0)0?', '', re.sub(r'\D', '', p)) for p in r['phones'] or []}
def same(a, b):
    d = dist(a['at'], b['at'])
    if d > 1500: return
    x, y = set(a['w']) - COMMON, set(b['w']) - COMMON; j = len(x & y) / min(len(x), len(y)) if x and y else 0; num = lambda r: re.sub('[a-z]', '', r['no'])
    near = d < 40 or bool(a['key']) and a['key'] == b['key'] and (a['no'] == b['no'] and d < 400 or num(a) == num(b) and d < 120)
    if not near and not (d < 150 and j == 1): return bool(a['tel'] & b['tel']) and j >= .6 and d < 500
    s = difflib.SequenceMatcher(None, ''.join(a['w']), ''.join(b['w'])).ratio()
    return s > .9 or near and (j >= .5 or s > .75 or bool(a['hosts'] & b['hosts']) and s > .45)
up = list(range(len(P)))
def top(i):
    while up[i] != i: i = up[i]
    return i
for i in range(len(P)):
    for k in range(i):
        if top(i) != top(k) and same(P[i], P[k]): up[top(i)] = top(k)
G = collections.defaultdict(list)
for i, r in enumerate(P): G[P[top(i)]['id'][:6]].append(r)
G = {min(v, key=lambda r: r['id'])['id'][:6]: v for v in G.values()}
merged = len(G)

# ---- hand review
DROP, SET, NEW, why = {}, collections.defaultdict(dict), [], collections.Counter()
for l in open('companies/review.txt', encoding='utf8'):
    v = l.split()
    if not v or v[0] == '#': continue
    if v[0] == 'drop':
        for i in v[2:]: DROP[i] = v[1]
    elif v[0] == 'cat':
        for i in v[2:]: SET[i]['c'] = v[1]
    elif v[0] == 'set': SET[v[1]].update(x.split('=', 1) for x in l.split(None, 2)[2].strip().split('; '))
    elif v[0] == 'add': NEW.append([x.strip() for x in l[4:].split('|')])
    elif v[0] == 'same':
        for i in v[2:]:
            if i in G and v[1] in G and i != v[1]: G[v[1]] += G.pop(i)
CATS = {
 'stay': 'hotel inn motel resort hostel guest_house lodging lodge campground rv_park',
 'let': 'holiday_rental_home vacation_rental_agent cottage cabin service_apartment apartment',
 'food': 'restaurant cafe german_restaurant fast_food_restaurant bakery greek_restaurant coffee_shop italian_restaurant bistro ice_cream_shop doner_kebab_restaurant pizza_restaurant asian_restaurant persian_restaurant caterer dessert_shop mediterranean_restaurant european_restaurant thai_restaurant buffet_restaurant delicatessen kiosk',
 'shop': 'grocery_store clothing_store florist gift_shop butcher_shop bike_store furniture_store drugstore discount_store shopping shopping_mall convenience_store craft_store computer_store electronics_store eyewear_store window_treatment_store nursery_and_gardening_store antique_store pharmacy health_food_store specialty_foods_store candy_store shoe_store home_goods_store pet_store appliance_store denim_wear_store sporting_goods_store business_office_supplies_and_stationery childrens_clothing_store cosmetics_and_fragrance_store watch_store bookstore arts_crafts_and_hobby_store fashion_boutique womens_clothing_store fishmonger souvenir_store honey_farm_shop cheese_shop food_and_beverage_store flowers_and_gifts_store office_supply_store building_supply_store home_improvement_store electrical_supply_store civic_organization',
 'health': 'doctors_office physical_therapy dental_clinic internal_medicine ophthalmology family_practice veterinarian podiatry naturopathic_medicine midwifery occupational_therapy hospital retirement_home assisted_living_facility outpatient_care_facility nursing senior_citizen_service home_health_care speech_therapy pediatric_clinic general_dentistry audiology foot_care behavioral_or_mental_health_clinic complementary_and_alternative_medicine nutrition_service social_or_community_service alcohol_and_drug_treatment_center medical_supply_store hearing_aid_store',
 'craft': 'contractor carpenter electrician building_or_construction_service roofing painting hvac_service plumbing key_and_locksmith bathroom_remodeling tiling masonry_contractor home_developer road_contractor landscaping gardener tree_service window_supplier welder metal_fabricator furniture_reupholstery',
 'auto': 'automotive_repair gas_station taxi_service freight_and_cargo_service auto_dealer auto_parts_store freight_forwarding_agency motor_freight_trucking car_wash used_auto_dealer tire_dealer_and_repair motorcycle_repair automotive_service recreational_vehicle_dealer recreation_vehicle_repair airport_shuttle bike_rental crane_service car_rental_service',
 'make': 'manufacturer industrial_equipment_manufacturer metal_supplier electronic_equipment_supplier supplier_or_distributor jewelry_manufacturer apparel_manufacturer fabric_wholesaler sawmill recycling_center junkyard winery farm fish_farm wholesaler computer_wholesaler warehouse'}
CAT = {k: c for c, v in CATS.items() for k in v.split()}
# places that are not businesses, by their kind in the source
NOT = set('historic_site social_club hiking_trail museum fire_station park package_locker parking elementary_school school geographic_entities youth_organization civic_organization stadium_arena sports_complex sports_and_recreation charity_organization history_museum monument christian_place_of_worship government_department visitor_center train_station mountain wildlife_sanctuary castle public_school nature_reserve sport_league soccer_club preschool rail_facility_or_service high_school public_plaza bus_station religious_organization bridge playground lake national_park government_office atm race_track'.split())
SETS = {'meta': 'm', 'Foursquare': 'f', 'BrightQuery': 'b', 'Microsoft': 'i', 'Uberall': 'u', 'AllThePlaces': 'a'}
COMPANY = r'\b(gmbh|ug|mbh|kg|ohg|gbr|ag|eg|co|e\. ?k)\b'
OPEN_DOOR = set('hair_salon beauty_salon nail_salon tattoo tattoo_and_piercing tanning_salon gym pharmacy funeral_service credit_union bank bank_or_credit_union post_office travel_agent insurance_agency gas_station photography_service bike_rental car_wash'.split())
AT_HOME = set('midwifery naturopathic_medicine foot_care behavioral_or_mental_health_clinic complementary_and_alternative_medicine nutrition_service nursing'.split())
ALONE = r'hebamme|heilprak|\bmobile|fu(ß|ss)pflege|pflegedienst|physiotherapeut|büroservice|auftragskunst|kosmetik'
SMALL = {'Und': 'und', 'Für': 'für', 'Von': 'von', 'Mit': 'mit', 'Gmbh': 'GmbH', 'Ug': 'UG', 'Kg': 'KG', 'Gbr': 'GbR', 'Mbh': 'mbH', 'E.v.': 'e.V.', 'Kfz': 'Kfz', 'It': 'IT', 'Edv': 'EDV', 'Tv': 'TV', 'Bbq': 'BBQ'}
def tidy(n, shouty):
    n = re.sub(r'[⭐*]+', '', n).strip(' .-')
    if shouty: n = ' '.join(SMALL.get(w, w) if i else w for i, w in enumerate(n.split())); n = re.sub(r'-([a-zäöü])(?=[a-zäöü]{3})', lambda m: '-' + m[1].upper(), n); n = re.sub(r'\bInh\. ', 'Inh. ', n)
    return re.sub(r'\s+', ' ', re.sub(r'( Thale)?, Thale$', '', n))
def site(g, name):
    t = [w for w in words(name) if len(w) > 3 and w not in ('thale', 'harz')]; fold = lambda s: s.replace('ä', 'ae').replace('ö', 'oe').replace('ü', 'ue')
    for r in g:
        for w in r['websites'] or []:
            h = host(w)
            if not re.search(r'facebook|instagram|gelbeseiten|booking|business.site|whatsapp|tripcombined|kaufda|datenschutz', w) and any(fold(x) in h or x in h for x in t): return re.sub(r'[?#].*', '', w)
    return ''

rows, home_n = [], 0
for i, g in sorted(G.items()):
    kinds = [(r['taxonomy'] or {}).get('primary') for r in g]; s = SET.get(i, {})
    if i in DROP: why[DROP[i]] += 1; continue
    if 'c' not in s and all(k in NOT for k in kinds): why['not'] += 1; continue
    c = s.get('c') or next((CAT[k] for k in kinds if k in CAT), 'svc')
    src = {SETS[x['dataset']] for r in g for x in r['sources'] if x['dataset'] in SETS}; closed = any(r['operating_status'] == 'permanently_closed' for r in g)
    lead = next((r for r in g if r['id'][:6] == i), g[0]); n = s.get('n') or tidy(lead['names']['primary'], lead['sources'][0]['dataset'] == 'BrightQuery')
    st = int(s['st']) if 'st' in s else 1 if src & {'u', 'a'} and not closed else 4 if closed or src == {'f'} else 2 if len(src) > 1 else 3
    street, no, at = lead['street'], lead['no'], lead['at']
    if 'a' in s: street, no = split(s['a']); at = (locate(street, no) or at)[:2]
    if 'pos' in s: at = tuple(map(float, s['pos'].split(',')))
    if not re.search('[a-z]', street) or re.search(r'\+|unnamed|^L\d|^B\d', street, re.I): street = no = ''
    firm = re.search(COMPANY, n, re.I); door = any(k in OPEN_DOOR for k in kinds)
    home = st != 1 and not firm and (c == 'let' or re.search(ALONE, n, re.I) or c in ('craft', 'svc', 'auto', 'farm', 'make') and not door or any(k in AT_HOME for k in kinds) or c in ('shop', 'fun') and st > 2 and not any(r['websites'] for r in g))
    rows.append(dict(n=n, c=c, st=st, at=at, street=street, no=no, home=bool(home), w=site(g, n), src=''.join(sorted(src)), r=s.get('r', ''), e=s.get('e', ''), y=s.get('y', ''), id=i))
for n, c, a, r, *k in NEW:
    street, no = split(a.split(', ')[0]); q = locate(street, no) or min((p for p in STREET[key(street)] if a.endswith(part(*p[:2]))), default=None, key=lambda p: p[0])
    if not q: raise SystemExit(f'no address for {n}: {a}')
    rows.append(dict(n=n, c=c, st=1, at=q[:2], street=q[2], no=no, home=False, w='', src='', r=r, e='', y='', id='add', k=''.join(k)))

# ---- OpenStreetMap as an independent check: people who were there. A match raises an entry, and what is missing is added.
SKIP, LINK = set(), {}
for l in open('companies/review.txt', encoding='utf8'):
    v = l.split()
    if v[:1] == ['osm']: LINK[int(v[1])] = v[2]  # osm <OpenStreetMap id> <id of our entry, or skip>
OSM = {
 'food': 'amenity=restaurant cafe fast_food bar pub ice_cream biergarten;shop=bakery confectionery', 'auto': 'amenity=fuel car_wash;shop=car car_repair car_parts tyres motorcycle caravan',
 'health': 'amenity=doctors dentist veterinary clinic nursing_home;healthcare=*;shop=hearing_aids medical_supply', 'svc': 'amenity=bank post_office;shop=hairdresser beauty cosmetics travel_agency funeral_directors tattoo lottery massage;office=*',
 'fun': 'amenity=cinema theatre nightclub;tourism=museum theme_park zoo;leisure=fitness_centre water_park escape_game', 'stay': 'tourism=hotel guest_house hostel motel camp_site caravan_site', 'let': 'tourism=apartment chalet',
 'craft': 'craft=*', 'make': 'industrial=*', 'shop': 'amenity=pharmacy;shop=*'}
def osm_cat(t):
    for exact in (1, 0):
        for c, v in OSM.items():
            for q in v.split(';'):
                k, w = q.split('=')
                if k in t and (t[k] in w.split() if exact else w == '*'): return c
osm_n = collections.Counter(); extra = []
for o in json.load(open(D + 'osm.json', encoding='utf8')):
    t = o['tags']; at = o['x'], o['y']; c = osm_cat(t); n = t.get('name') or t.get('brand') or ''
    if not c or not n or t.get('office') in ('government', 'association', 'ngo', 'religion') or t.get('shop') in ('vacant', 'ticket') or not TOWN.contains(shapely.Point(at)): continue
    osm_n['all'] += 1; w = set(words(n)); best = None
    for r in rows if o['id'] not in LINK else [r for r in rows if r['id'] == LINK[o['id']]]:
        d = dist(at, r['at']); v = set(words(r['n'])); core = (w & v) - COMMON; s = difflib.SequenceMatcher(None, ''.join(words(n)), ''.join(words(r['n']))).ratio()
        good = d < 150 and (core and len(core) / max(1, min(len(w - COMMON), len(v - COMMON))) >= .5 and (c == r['c'] or s > .55) or s > .8)
        if (o['id'] in LINK or good) and (not best or (len(core) + s - d / 100) > best[0]): best = len(core) + s - d / 100, r, d
    if LINK.get(o['id']) == 'skip': osm_n['skip'] += 1; continue
    if best:
        r = best[1]; osm_n['match'] += 1; r['src'] = r['src'].replace('o', '') + 'o'
        if o['year'] >= 2022 and r['st'] > 2: r['st'] = 2  # still there for someone in 2022 or later
        r.setdefault('osm', []).append(n)
    elif not any(dist(at, q['at']) < 80 and set(words(q['n'])) == w for q in extra):
        street, no = t.get('addr:street', ''), t.get('addr:housenumber', '').lower()
        if not street: q = min((p for v in ADDR.values() for p in v), key=lambda p: dist(p, at)); street = q[2] if dist(q, at) < 60 else ''
        osm_n['new'] += 1; extra.append(dict(n=n, c=c, st=3 if o['year'] >= 2022 else 4, at=at, street=street, no=no, home=c in ('let', 'craft') and not re.search(COMPANY, n, re.I), w=re.sub(r'[?#].*', '', t.get('website', '')) if t.get('website', '').startswith('http') else '', src='o', r='', e='', y='', id=str(o['id']), osm=[n]))
for r in extra: s = SET.get(r['id'], {}); r.update({k: s[k] for k in 'ncrey' if k in s}); r['st'] = int(s.get('st', r['st']))
rows += extra
# ---- does it still exist: the town's paper and the own websites (checks.txt)
CHECK = collections.Counter(); byid = {r['id']: r for r in rows if r['id'] != 'add'}
for r in rows: r.setdefault('k', '')
for l in open('companies/checks.txt', encoding='utf8'):
    v = l.split()
    if not v or v[0] == '#': continue
    if miss := [i for i in v[2:] if i not in byid]: raise SystemExit(f'checks.txt: unknown ids {miss}')
    for r in (byid[i] for i in v[2:]):
        CHECK[v[0] if v[0] != 'web' else v[1]] += 1
        if v[0] == 'kurier': r['k'], r['st'] = v[1], 1
        elif v[0] == 'closed': r['k'], r['st'] = v[1], 4
        else:
            r['k'] = r['k'] or v[1]
            if v[1] == 'active': r['st'] = min(r['st'], 2)
            if v[1] == 'gone': r['w'] = ''
for r in rows:
    r['p'] = part(*r['at'])
    if r['home']:  # only the street: middle of its address points in that part of town, or of the whole part if the street is short
        home_n += 1; r['no'] = ''; near = [p for p in STREET[key(r['street'])] if part(*p[:2]) == r['p']]
        if len(near) < 6: near = [p for v in STREET.values() for p in v if part(*p[:2]) == r['p']]; r['street'] = ''
        r['at'] = tuple(sum(p[k] for p in near) / len(near) for k in (0, 1))

if __name__ == '__main__':
    order = ['make', 'craft', 'auto', 'farm', 'shop', 'food', 'stay', 'let', 'fun', 'health', 'svc']; rows.sort(key=lambda r: (order.index(r['c']), r['n'].lower()))
    out = [[r['n'], order.index(r['c']), PARTS.index(r['p']), r['st'], *world(*r['at']), (r['street'] + ' ' + r['no']).strip(), int(r['home']), r['w'], r['src'], r['r'], r['e'], r['y'], r['k']] for r in rows]
    C = collections.Counter
    stats = dict(listings=len(P), merged=merged, person=why['person'], shown=len(rows), osm=osm_n['all'] - osm_n['skip'], osmKnown=osm_n['match'], kurier=CHECK['kurier'], web=sum(CHECK[k] for k in ('active', 'undated', 'silent', 'gone')), active=CHECK['active'])
    with open(OUT, 'w', encoding='utf8') as f:
        f.write('// Written by companies/build.py, do not edit by hand. Listings: Overture Maps places, December 2026 (Meta, Microsoft and others CDLA-Permissive-2.0,\n// Foursquare Apache-2.0, AllThePlaces CC0). © OpenStreetMap contributors, ODbL 1.0, November 2024. Address points: © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, via OpenAddresses and Overture; streets of possible home businesses blurred.\n')
        f.write(f'export const PARTS = {json.dumps(PARTS, ensure_ascii=False)}, CATS = {json.dumps(order)}, STATS = {json.dumps(stats)};\n// name, category, part of town, how sure (1 checked, 2 several lists, 3 one list, 4 may be closed), x, z, address, street only, website, lists, reference, employees, founded, check (year-month in the town paper, or state of the website)\nexport const ROWS = [\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in out) + '\n];\n')
    print('OpenStreetMap', dict(osm_n)); print(stats, dict(why), 'street only', home_n); print(C(r['c'] for r in rows)); print(C(r['st'] for r in rows)); print(C(r['p'] for r in rows))
