# NS Card – webshop adminos verzió

- a publikus menüsorban nincs külön Admin menüpont
- az admin felület közvetlenül az `admin.html` oldalon érhető el
- Netlify-n az `/admin` útvonal is az admin oldalra mutat
- kliensoldali admin belépés:
  - felhasználónév: `NSadmin`
  - jelszó: `123321rewREW!`
- termék CRUD (hozzáadás, szerkesztés, duplikálás, törlés)
- a leírás mező opcionális
- egy termékhez több kép is feltölthető (max. 5)
- a termék első képe fő kép, a többi galériakép
- a publikus terméklista a gyökérben lévő `catalog.json` fájlra is elő van készítve
- a gyökérben lévő `netlify.toml` már előre megadja a Netlify build parancsot és a publish mappát, ezért repo importnál a Build settings automatikusan felvehető
- az adminból GitHub API-val frissíthető a `catalog.json`, így a deploy után minden eszköz ugyanazt a kínálatot látja
- GitHub publikáláshoz elegendő a gyökérben lévő egyetlen `catalog.json` fájlt frissíteni
- JSON export / import
- helyi vázlat mentés (`localStorage`) + publikus cache kezelés


Megjegyzés: ez a csomag lapos (flat) szerkezetű, minden feltölthető fájl a gyökérben van, nincs szükség almappákra.
