import sys
from PIL import Image
files=sys.argv[2:]; ims=[Image.open(f) for f in files]
n=len(ims); cols=4 if ims[0].width<ims[0].height else 2
w,h=ims[0].size; rows=(n+cols-1)//cols
S=Image.new('RGB',(w*cols+8*(cols-1),h*rows+8*(rows-1)),(255,255,255))
for i,im in enumerate(ims): S.paste(im,((i%cols)*(w+8),(i//cols)*(h+8)))
S.save(sys.argv[1])
