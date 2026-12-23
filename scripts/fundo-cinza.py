import sys, numpy as np
from PIL import Image, ImageFilter
# O fundo da foto vira cinza e preto, e os tubos viram luz branca. A pessoa fica com os pixels originais: só na borda
# (16px), onde a luz laranja dos tubos bate, a cor vai sumindo, para combinar com a luz branca.
foto, masc, saida, forca = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
im = np.asarray(Image.open(foto).convert('RGB')).astype(np.float32)
mi = Image.open(masc).convert('L')
m = np.asarray(mi).astype(np.float32)/255
lum = im @ np.array([.299,.587,.114], np.float32)
azul = np.clip(im[...,2]-lum, 0, None)
g = lum + azul*.16                      # o tecido azul vira um cinza escuro, em vez de sumir no preto
claro = np.clip((lum-120)/135, 0, 1)
g = g*(1-claro) + (g + (255-g)*.55)*claro   # os tubos, quase brancos
g = 17 + g*(238*forca/255)              # o preto chega no tom da capa
fundo = np.stack([g, g*1.003, g*1.008], -1)
dentro = np.asarray(mi.point(lambda v: 255 if v > 127 else 0).filter(ImageFilter.GaussianBlur(9))).astype(np.float32)/255
borda = 1-np.clip((dentro-.5)/.5, 0, 1)
quente = np.clip(np.maximum(im[...,0]-im[...,2], (im[...,2]-im[...,1])*2)/70, 0, 1)  # laranja dos tubos ou roxo do tecido
k = (borda*quente)[...,None]*.85
pessoa = im*(1-k) + lum[...,None]*k
r = pessoa*m[...,None] + fundo*(1-m[...,None])
Image.fromarray(np.clip(r,0,255).astype(np.uint8)).save(saida, quality=93)
