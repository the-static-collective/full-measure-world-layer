from pathlib import Path
import base64
p=Path(__file__).parent;s=(p/'shell.html').read_text().replace('/*COVER*/','data:image/svg+xml;base64,'+base64.b64encode((p.parent/'cover.svg').read_bytes()).decode())
for name,file in [('ENGINE','engine.js'),('CORE','tomorrow-core.js'),('STORY','story.js'),('UI','ui.js')]:s=s.replace('/*'+name+'*/',(p/file).read_text().replace('</script','<\\/script'))
(p/'Reclamation-Graphic-Novel.html').write_text(s)
