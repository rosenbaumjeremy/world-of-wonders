# World of wonders

An illustrated curiosity app for children of about nine. It has four lands (World, Geography, Animals and History) with 30 wonders each.

Every wonder has a question to guess, an experiment or game, extra reading, four "But why...?" questions, a quick quiz, a big open question and a real-life mission. Discoveries are kept in an Explorer's notebook, which can switch to a picture map.

A "Read to me" button reads any card aloud with the voices built into the device.

## World map

The fifth tab is a map to drag and zoom. It has 197 countries, 41 territories, all 50 US states, 30 mountain ranges, 27 lakes, 35 seas and oceans and 36 rivers. Every place has a page with facts. Countries and states that a child visits are coloured in. There are three games: find it on the map, whose flag is it, and guess the capital.

Leaders, populations and US governors are as of December 2026. To change them, edit the files in `tools/atlas/` and run the build again.

## Famous people

The sixth tab has 30 short biographies, each with a childhood story, a life in dates, a surprising fact, a question to think about and a quiz. "Who am I?" is a guessing game. The pictures show an object from each life, not the person's face.

## Run it

Open `index.html` in a browser. There is nothing to install or build. Progress is saved in that browser only.

## Files

- `index.html`: the whole app (text, games, styles and code)
- `img/`: rendered characters, islands and backdrops
- `atlas.js`, `atlas-data.js`: the world map and its facts
- `people.js`, `people-data.js`: the famous people and their stories
- `tools/people/`: draws their pictures (`python3 tools/people/build.py`)
- `tools/atlas/`: the texts and scripts behind the map
- `tools/`: scripts that render the images again from the drawings in `index.html`

To rebuild images: `python3 tools/build.py sprites`, or `python3 tools/build.py sprites octo moon` for a few, or `python3 tools/build.py bg` for the scenery, or `python3 tools/build.py icon` for the home screen icon.

To rebuild the map data, work in a separate folder. Install `world-atlas us-atlas world-countries flag-icons us-state-flags d3-geo topojson-client topojson-simplify polylabel react react-dom` with npm. Add the Natural Earth GeoJSON files that `build.cjs` reads, plus `population.txt` and `states-population.txt` saved as `pop.txt` and `spop.txt`. Then run `mk.py` and `node <repo>/tools/atlas/build.cjs`.

Map shapes and terrain: [Natural Earth](https://www.naturalearthdata.com/) (public domain) and the US Census Bureau. Flags: `flag-icons` and `us-state-flags`.
