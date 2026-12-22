# World of wonders

An illustrated curiosity app for children of about nine. It has four lands (World, Geography, Animals and History) with 30 wonders each.

Every wonder has a question to guess, an experiment or game, extra reading, four "But why...?" questions, a quick quiz, a big open question and a real-life mission. Discoveries are kept in an Explorer's notebook, which can switch to a picture map.

A "Read to me" button reads any card aloud with the voices built into the device.

## Run it

Open `index.html` in a browser. There is nothing to install or build. Progress is saved in that browser only.

## Files

- `index.html`: the whole app (text, games, styles and code)
- `img/`: rendered characters, islands and backdrops
- `tools/`: scripts that render the images again from the drawings in `index.html`

To rebuild images: `python3 tools/build.py sprites`, or `python3 tools/build.py sprites octo moon` for a few, or `python3 tools/build.py bg` for the scenery, or `python3 tools/build.py icon` for the home screen icon.
