Generator for the /zodiac pages (static HTML in public/zodiac/).

    npm i --no-save lunar-javascript   # only if lichun.json needs more years
    python3 tools/zodiac/build.py public/zodiac          # 12 animal pages
    python3 tools/zodiac/hub.py public/zodiac/index.html # /zodiac hub

Copy per animal lives in data.py; layout in page.html; CSS in public/css/zodiac.css.
    python3 tools/zodiac/years.py                         # /zodiac/years hub, /zodiac/<year> 1924-2043, 60 /zodiac/<element>-<animal>

Lunar New Year dates and nayin per year are in lunar.json (lunar-javascript). After adding a topic hub, update tools/footer.py and run it.
