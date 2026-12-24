"""Paper-cut pictures for the page generators (tools/blog, tools/zodiac, tools/compat).

    from pc import animal, hero, art

Pictures are made by tools/papercut/build.mjs. css/paper.css shows the small animals grey until
their card is hovered; heroes stay in colour.
"""
import json
import pathlib

LAYERS = json.loads((pathlib.Path(__file__).parent / 'layers.json').read_text())
# The five element colours, as text and flat fills.
EL_HEX = {'wood': '#257A4C', 'fire': '#CF3F27', 'earth': '#A8650A', 'metal': '#66717A', 'water': '#2F6FB0'}


def animal(a, el='', cls=''):
    """A small animal head; with el, the animal in that element's colours."""
    return (f'<img class="{" ".join(x for x in ("pc", "is-el" if el else "", cls) if x)}" src="/img/papercut/animals/{a}{"-" + el if el else ""}.webp" '
            'width="360" height="360" alt="" loading="lazy">')


def art(name, cls=''):
    """A picture whose parts move (animals, elements, Day Masters)."""
    if name in LAYERS:
        return f'<span class="an{" " + cls if cls else ""}" data-art="{name}">{LAYERS[name]}</span><!--an-->'
    return f'<img class="{cls}" src="/img/papercut/{name}.webp" width="620" height="620" alt="">'


def hero(a, el='', cls=''):
    """The big animal at the top of a page, in colour."""
    if el:
        return animal(a, el, cls).replace(' loading="lazy"', '')
    return art('tiger-head' if a == 'tiger' else a, cls).replace(' loading="lazy"', '')

