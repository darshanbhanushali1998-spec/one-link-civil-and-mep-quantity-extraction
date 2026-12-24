import ezdxf,sys
d=ezdxf.new('R2010');d.header['$INSUNITS']=6;m=d.modelspace();d.layers.add('S-BEAM');d.layers.add('S-COL')
# 3 x 3 grid at 5 m and 4 m in METRES, beams 230x450, columns 300x300; line pairs broken at columns
xs=[0,5,10];ys=[0,4,8];h=.115;c=.15
for x in xs:
    for y in ys:m.add_lwpolyline([(x-c,y-c),(x+c,y-c),(x+c,y+c),(x-c,y+c)],close=True,dxfattribs={'layer':'S-COL'})
n=1
def lab(t,x,y,r):
    global n
    m.add_text(f'B{n}',height=.2,rotation=r).set_placement((x,y));m.add_text('230 X 450',height=.2,rotation=r).set_placement((x,y-.3) if not r else (x+.3,y));n+=1
for y in ys:
    for i in range(2):
        for s in(-h,h):m.add_line((xs[i]+c,y+s),(xs[i+1]-c,y+s),dxfattribs={'layer':'S-BEAM'})
        lab('',xs[i]+2,y+.6,0)
for x in xs:
    for i in range(2):
        for s in(-h,h):m.add_line((x+s,ys[i]+c),(x+s,ys[i+1]-c),dxfattribs={'layer':'S-BEAM'})
        lab('',x+.4,ys[i]+1.5,90)
b=d.blocks.new('LED DOWNLIGHT 12W');b.add_circle((0,0),.1)
for i in range(7):m.add_blockref('LED DOWNLIGHT 12W',(i,2))
d.saveas('grid.dxf')
