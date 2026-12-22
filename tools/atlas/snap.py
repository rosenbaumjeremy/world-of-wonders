from playwright.sync_api import sync_playwright as P
import cv2,numpy as np,subprocess
from PIL import Image
with P() as p:
    b=p.chromium.launch()
    for f,w,h in [('fl',2560,1920),('us',1800,600)]:
        g=b.new_page(viewport={'width':w,'height':h});g.goto(f'file:///home/claude/geo/{f}.html');g.wait_for_timeout(1500);g.screenshot(path=f+'.png',omit_background=True)
I='../world-of-wonders/img/'
Image.open('fl.png').save(I+'atlas-flags.webp',quality=82,method=6);Image.open('us.png').convert('RGB').save(I+'atlas-states.webp',quality=82,method=6)
