#!/usr/bin/env python3
"""Writes the prices on the panel's Services page into the website and the pricing PDF.

Run by .github/workflows/prices.yml. The panel is the only place prices are edited:
change them there, not in the HTML or the PDF.
"""
import base64, datetime, hashlib, html, json, os, pathlib, re, shutil, subprocess, sys, tempfile, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
TOOLS = ROOT / 'tools'
API = os.environ.get('PRICES_URL', 'https://pickpackship-admin.fly.dev/public/prices')
PDF = ROOT / 'PickPackShip-Pricing.pdf'

# Rows of the PDF, in order: (keys, title, small print under the title, description, unit).
ROWS = [
    ('unload_palletized', 'Container Unloading', '40′ palletized', 'Service of unloading pallets from a 40′ container', 'per pallet'),
    ('unload_floor', 'Container Unloading', '40′ floor load', 'Unloading all boxes from a 40′ container', 'per container'),
    ('pallet_storage', 'Pallet Storage', '', 'Storage of a standard US pallet', 'per month'),
    ('box_storage', 'Box Storage', '', 'Storing one box', 'per month'),
    ('bin_small bin_medium bin_large', 'Bin Storage', 'small / medium / large', 'Storing products in a warehouse bin', 'per month'),
    ('hourly', 'Labor', '', 'Warehouse personnel working on any task', 'per hour'),
    ('pallet_in', 'Pallet Inbound', '', 'Unloading a pallet from a truck or container', 'per pallet'),
    ('pallet_out', 'Pallet Outbound', '', 'Loading a pallet into a container or truck', 'per pallet'),
    ('box_in_out', 'Box Inbound / Outbound', '', 'Receiving or sending out one box', 'per box'),
    ('wood_pallet', 'Pallet (wood)', '', 'The pallet itself as a supply for palletization', 'per pallet'),
    ('palletization', 'Palletization', '', 'Wrapping a pallet of boxes with shrink wrap', 'per pallet'),
    ('order_first', 'Pick, Pack & Ship', '', 'Picking a product from a bin, packing it, and labeling it to ship out', 'per order'),
    ('mailer', 'Poly Mailer', '', 'Using a poly mailer for packing the items of an order (supplies cost)', 'per order'),
    ('item_extra', 'Additional Item Pick', '', 'Picking extra items when an order contains more than one', 'per item'),
    ('box_supply', 'Cardboard Box', '', 'Using a box for packing the items of an order (supplies cost)', 'per order'),
    ('return_box', 'Receiving a Return', '', 'Receiving a return box or mailer from marketplaces or customers', 'per box'),
    ('return_extra', 'Receiving Additional Item', '', 'Receiving more than one item in a return box requires an additional charge', 'per item'),
    ('port_nj', 'NJ Port to the Warehouse', '', 'Pulling a container from the New Jersey ports to our warehouse', 'per container'),
    ('port_ny', 'NY Port to the Warehouse', '', 'Pulling a container from the New York ports to our warehouse', 'per container'),
    ('crossdock', 'Cross Dock Transfer', '', 'Transferring pallets from one container into another', 'per container'),
]
# Shown only on the website (the parts of the pick, pack & ship price).
WEB_ONLY = {'pick_first', 'packing', 'shipping'}
NOTES = [
    'Our warehouse is insured. If you require insurance for your products, please arrange it yourself — we do not provide product insurance.',
    'Software integration for FBM sellers and seamless connectivity with almost all marketplaces. Orders arrive in real time and ship the same day if placed before 3:00 p.m. ET.',
    'Our warehouse does not have temperature-controlled storage.',
    'Our warehouse in Fairfield, New Jersey is close to the NY and NJ ports, and we can pull your container from the port.',
    'Need an additional service? Email us at <b>support@pickpackship.us</b>.',
]

esc = lambda text: html.escape(text, quote=False)


def money(price, decimals=True):
    if price is None:
        return 'On request'
    return f'${price:,.2f}' if decimals or price != int(price) else f'${int(price):,}'


def load():
    request = urllib.request.Request(API, headers={'User-Agent': 'pickpackship-price-sync'})
    items = json.load(urllib.request.urlopen(request, timeout=30))['items']
    keyed = {i['key']: i for i in items if i.get('key')}
    # A half-empty answer must never blank the website.
    if len(keyed) < 15 or 'order_first' not in keyed:
        sys.exit(f'Refusing to sync: the panel returned only {len(keyed)} website prices')
    return keyed, [i for i in items if not i.get('key')]


def total(keyed, keys):
    """A data-price attribute: "key", "key*3+other" or "(…)/500" written as "key*3+other/500".

    None (shown as "On request") if a part is hidden or unpriced.
    """
    terms, _, divisor = keys.partition('/')
    result = 0
    for term in terms.split('+'):
        key, _, quantity = term.partition('*')
        price = keyed.get(key, {}).get('price')
        if price is None:
            return None
        result += price * int(quantity or 1)
    return round(result / int(divisor or 1), 2)


def sync_html(path, keyed, extra):
    text = path.read_text()

    def fix(match):
        return match[1] + money(total(keyed, match[2]), '.' in match[3]) + match[4]

    new = re.sub(r'(<\w+\b[^>]*data-price="([^"]*)"[^>]*>)([^<]*)(</)', fix, text)

    # Services added in the panel: print them too, so they are readable without JavaScript.
    card = ''
    if extra:
        rows = ''.join(
            '<div style="display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-top:1px solid var(--line);font-size:15px">'
            f'<span>{esc(s["name"])}' + (f'<span style="color:var(--muted)"> — {esc(s["unit"])}</span>' if s.get('unit') else '') + '</span>'
            f'<strong style="font-weight:600;white-space:nowrap">{money(s["price"])}</strong></div>' for s in extra)
        card = ('<div style="margin-top:28px;padding:clamp(22px,5vw,28px) clamp(20px,5vw,32px);border-radius:24px;background:#fff;border:1px solid var(--line)">'
                '<h4 style="font-size:19px;font-weight:600;letter-spacing:-0.02em;margin:0 0 8px">Additional services</h4>' + rows + '</div>')
    block = f'<!--extra-->{card}<!--/extra-->'
    if '<!--extra-->' in new:
        new = re.sub(r'(?s)<!--extra-->.*?<!--/extra-->', lambda _: block, new)
    else:
        new = re.sub(r'(<\w+\b[^>]*data-extra-services[^>]*>)', lambda m: m[1] + block, new)

    if new != text:
        path.write_text(new)
        print('updated', path.name)


def pdf_rows(keyed, extra):
    rows = []
    for keys, title, small, description, unit in ROWS:
        shown = [keyed[k] for k in keys.split() if k in keyed]
        if not shown:
            continue  # hidden on the Services page
        fee = ' / '.join(money(keyed.get(k, {}).get('price')) for k in keys.split())
        rows.append((title, small, description, fee, unit))
    listed = {k for row in ROWS for k in row[0].split()} | WEB_ONLY
    for s in [keyed[k] for k in keyed if k not in listed] + extra:
        rows.append((s['name'], '', s['category'], money(s['price']), s.get('unit') or ''))
    return rows


def data_uri(name, kind):
    return f'data:{kind};base64,' + base64.b64encode((TOOLS / name).read_bytes()).decode()


def card_html(rows, year):
    first, later, notes_take = 11, 13, 4  # rows per page, and the rows the notes box takes
    pages = [rows[:first]]
    rest = rows[first:]
    while rest:
        pages.append(rest[:later])
        rest = rest[later:]
    if len(pages) == 1 or len(pages[-1]) > later - notes_take:
        pages.append([])

    def table(chunk):
        if not chunk:
            return ''
        body = ''.join(
            f'<div class="row{" hi" if title.startswith("Pick, Pack") else ""}"><div class="name">{esc(title)}<small>{esc(small)}</small></div>'
            f'<div>{esc(description)}</div><div class="fee">{esc(fee)}<small>{esc(unit)}</small></div></div>'
            for title, small, description, fee, unit in chunk)
        return '<div class="row head"><div>SERVICE</div><div>DESCRIPTION OF THE SERVICE</div><div class="fee">FEE</div></div>' + body

    sections = []
    for number, chunk in enumerate(pages, 1):
        if number == 1:
            top = (f'<header class="first"><img src="{data_uri("card-logo.png", "image/png")}" alt="">'
                   f'<div class="meta"><b>RATE CARD · {year}</b><br>www.pickpackship.us</div></header>'
                   '<div class="title"><h1>Services &amp; Prices</h1><span>No monthly fees · No hidden fees</span></div>')
        else:
            top = (f'<header><img src="{data_uri("card-logo-small.png", "image/png")}" alt="">'
                   '<div class="meta"><b>SERVICES &amp; PRICES · CONTINUED</b></div></header><div class="rule"></div>')
        notes = ''
        if number == len(pages):
            notes = '<div class="notes"><h2>ADDITIONAL INFORMATION</h2><ul>' + ''.join(f'<li>{n}</li>' for n in NOTES) + '</ul></div>'
        sections.append(
            f'<section>{top}{table(chunk)}{notes}<footer><div><b>7 Madison Rd, Fairfield, NJ 07004</b><br>'
            f'+1 (908) 244-6809 · support@pickpackship.us · www.pickpackship.us</div><div>{number} / {len(pages)}</div></footer></section>')

    css = '''@font-face{font-family:Card;font-weight:300 800;src:url(FONT) format('woff2')}
@page{size:8.5in 11in;margin:0}*{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:Card,sans-serif;color:#333336;font-size:15px;line-height:20px}
section{position:relative;width:816px;height:1055px;overflow:hidden;break-after:page;border-top:13px solid #22344f;padding:44px 53px 0}
header{display:flex;justify-content:space-between;align-items:flex-start}header img{width:176px}header.first img{width:260px}
.meta{text-align:right;color:#6e6e73}.meta b{font-size:13px;color:#22344f;letter-spacing:.8px}
.title{display:flex;justify-content:space-between;align-items:flex-end;margin-top:26px;padding-bottom:12px;border-bottom:2px solid #22344f}
h1{font-size:42px;line-height:48px;letter-spacing:-.85px;color:#1d1d1f}.title span{font-size:16px;font-weight:600;color:#22344f}
.rule{border-bottom:2px solid #22344f;margin-top:14px}
.row{display:grid;grid-template-columns:196px 1fr 152px;gap:0 8px;min-height:54px;padding:7px 0;border-bottom:1px solid #e3e3e8}
.row.head{min-height:0;padding:13px 0 11px;font-size:13px;font-weight:600;color:#6e6e73;letter-spacing:1.1px;border-color:#d2d2d7}
.row.hi{background:#f2f5fa}.name{font-weight:600;color:#1d1d1f}.hi .name{color:#22344f}
small{display:block;font-size:13.5px;font-weight:400;color:#6e6e73}
.fee{text-align:right}.row:not(.head) .fee{font-size:17px;font-weight:700;color:#22344f;white-space:nowrap}
.notes{margin-top:18px;background:#f2f5fa;border-radius:14px;padding:16px 24px}
.notes h2{font-size:13px;letter-spacing:.9px;color:#22344f;margin-bottom:8px}.notes ul{padding-left:18px}.notes li{margin-bottom:6px}.notes b{color:#22344f}
footer{position:absolute;left:0;right:0;bottom:0;height:76px;background:#22344f;color:#dde2ea;display:flex;justify-content:space-between;align-items:center;padding:0 52px;line-height:22px}
footer b{color:#fff}'''.replace('FONT', data_uri('card-font.woff2', 'font/woff2'))
    return f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>PickPackShip — Services &amp; Prices</title><style>{css}</style></head><body>{"".join(sections)}</body></html>'


def chrome():
    for name in ('CHROME', 'google-chrome', 'chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'):
        path = shutil.which(os.environ.get(name, name))
        if path:
            return path
    sys.exit('Chrome was not found')


def sync_pdf(keyed, extra):
    card = card_html(pdf_rows(keyed, extra), datetime.date.today().year)
    # Chrome stamps every PDF with the time, so compare what goes in rather than what comes out.
    stamp = hashlib.sha256(card.encode()).hexdigest()
    seen = TOOLS / 'rate-card.sha256'
    if PDF.exists() and seen.exists() and seen.read_text().strip() == stamp:
        return
    with tempfile.TemporaryDirectory() as folder:
        source, out = pathlib.Path(folder) / 'card.html', pathlib.Path(folder) / 'card.pdf'
        source.write_text(card)
        subprocess.run([chrome(), '--headless=new', '--disable-gpu', f'--user-data-dir={folder}/profile', '--no-pdf-header-footer',
                        '--virtual-time-budget=5000', f'--print-to-pdf={out}', source.as_uri()], check=True, capture_output=True, timeout=120)
        PDF.write_bytes(out.read_bytes())
    seen.write_text(stamp + '\n')
    print('updated', PDF.name)


def main():
    keyed, extra = load()
    parts = total(keyed, 'pick_first+packing+shipping')
    if parts is not None and parts != keyed['order_first']['price']:
        print(f'::warning::Pick, pack & ship is {keyed["order_first"]["price"]} but its three parts add up to {parts}')
    for path in sorted(ROOT.rglob('*.html')):
        if 'data-price' in path.read_text():
            sync_html(path, keyed, extra)
    sync_pdf(keyed, extra)


if __name__ == '__main__':
    main()
