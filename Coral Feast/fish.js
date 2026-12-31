// 每组三种，依次为名字、体色、花纹色、身高比例、花纹。
const species=[
 ['霓虹灯鱼','#28cfff','#ff3263',.43,'line'],
 ['孔雀鱼','#ad87ff','#ff85bd',.52,'fan'],
 ['银汉鱼','#b9ecff','#338cd2',.38,'line'],
 ['小丑鱼','#ff7225','#fff7dc',.68,'bar'],
 ['斑马鱼','#5ccffc','#20396c',.5,'stripe'],
 ['柠檬蝶鱼','#ffdf34','#442f50',.88,'mask'],
 ['蓝倒吊','#3878ff','#ffe337',.7,'ring'],
 ['神仙鱼','#feecc8','#453c78',.94,'angel'],
 ['草莓鱼','#ef4b98','#ffc6ef',.62,'dot'],
 ['刺豚','#ffbc4c','#8a4638',.93,'spike'],
 ['鹦嘴鱼','#32debb','#fa729a',.72,'stripe'],
 ['狮子鱼','#e55932','#ffdeb1',.75,'lion'],
 ['石斑鱼','#a08acc','#493576',.72,'dot'],
 ['金枪鱼','#438cca','#ffdf5f',.48,'tuna'],
 ['旗鱼','#349cd5','#183570',.39,'sail'],
 ['虎鲨','#7a9cb2','#344466',.52,'tiger'],
 ['鲸鲨','#45779c','#ccffff',.57,'whale'],
 ['大白鲨','#6389b5','#294366',.56,'shark']
];
// 前 18 个编号保留给原图鉴和变身存档。后四组是幻想鱼。
const families=['珊瑚','彩晶','冰光','熔火','星夜'];
const familySize=species.length;
const schools=[
 ['粉晶灯鱼 紫玉扇鱼 金砂鱼 翡翠锦鱼 琥珀箭鱼 彩钻蝶鱼 水晶环鱼 玛瑙燕鱼 珍珠鱼 紫晶刺豚 碧玺龙鱼 彩虹狮鱼 宝石斑鱼 霞光飞鱼 晶角剑鱼 红玉鲨 蓝晶鲨 钻石鲨',
  ['#ff7ab2','#ae77ff','#ffc84e','#2edac5','#fa8b47','#84bdff'],'#ffefae'],
 ['雪粒鱼 极光尾鱼 冰梭鱼 霜纹鱼 银线飞鱼 冰镜鱼 月轮鱼 雪翼鱼 冰泡鱼 雪球豚 冰川鳕鱼 冰棘鱼 浮冰鳐 寒潮金枪鱼 冰锥旗鱼 霜牙鲨 极光鲨 冰冠鲨',
  ['#b8efff','#4ffac0','#749fff','#9bdcff','#9b8eff','#65ecfa'],'#165faf'],
 ['火苗鱼 焰尾鱼 铜光鱼 熔岩锦鱼 赤电鱼 太阳蝶鱼 金环鱼 火羽鱼 炭星鱼 爆米豚 烈焰龙鱼 火山狮鱼 赤岩鳐 流火鱼 熔金剑鱼 火纹鲨 岩浆鲨 烈日鲨',
  ['#ffad28','#ff515a','#f48546','#dc3e66','#ffdb47','#ff784f'],'#8a2244'],
 ['星尘鱼 彗尾鱼 流星鱼 星云锦鱼 极夜飞鱼 弦月蝶鱼 黑洞鱼 银河燕鱼 夜明鱼 星刺豚 星河龙鱼 星芒狮鱼 夜幕鳐 星轨鱼 月牙剑鱼 星纹鲨 银河鲨 苍穹王鲨',
  ['#677afa','#d979ff','#409dd8','#9854ef','#386cce','#8158bd'],'#74fff5']
];
const markings='line fan line bar stripe mask ring angel dot spike stripe lion dot tuna sail tiger whale shark'.split(' ');
schools.forEach(([names,colors,accent],group)=>{
 names.split(' ').forEach((name,i)=>{
  const h=species[i][3];
  species.push([name,colors[(i+Math.floor(i/6)*2)%6],i%3===1?'#fff5cb':accent,h,markings[i],group+1]);
 });
});
const hero=['金鳍鱼','#ffb021','#ff6426',.69,'gold'];
function oval(c,x,y,w,h,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}
function shape(c,color,...points){
 c.fillStyle=color;c.beginPath();
 for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.closePath();c.fill();
}
function fish(c,id,x,y,r,dir,t){
 const [,base,ink,h,pattern,family]=species[id]||hero;
 const shark=['shark','tiger','whale'].includes(pattern);
 const fork=shark||pattern==='tuna'||pattern==='sail';
 c.save();c.translate(x,y);c.scale(dir*r,r);
 const tail=(pattern==='fan'?1:.68)*(.88+.14*Math.sin(t*10));
 const fin=fork?base:ink;
 shape(c,fin,-.46,0,-1.42,-tail,-(fork?.96:1.3),0,-1.42,tail,-.46,0);
 if(pattern==='fan'||id<0)shape(c,base,-.68,0,-1.35,-tail*.65,-1.22,0,-1.35,tail*.65);
 shape(c,fin,-.56,-h*.6,pattern==='sail'?-.82:-.36,-h*(fork?2:1.34),.35,-h*.72);
 if(pattern==='angel')shape(c,ink,-.68,1.6,-.4,.5,.29,.4);
 if(pattern==='lion'||pattern==='spike'){
  for(let i=0;i<13;i++){
   const a=1+i*.36;
   shape(c,ink,.72*Math.cos(a-.2),.7*Math.sin(a-.2),1.14*Math.cos(a),1.2*Math.sin(a),.72*Math.cos(a+.2),.7*Math.sin(a+.2));
  }
 }
 if(pattern==='sail')shape(c,base,.7,-.1,1.65,-.13,.7,.12);
 // 晶簇、冰翼、火焰尾和发光触须让各组的轮廓也不同。
 if(family===1){
  for(let i=-1;i<=1;i++){
   const u=i*.32-.15,v=-h-.4+Math.abs(i)*.18;
   shape(c,ink,u-.2,-.4*h,u,v,u+.2,-.4*h);
   shape(c,'#ffffffbb',u,-.4*h,u,v,u+.16,-.4*h);
  }
 }else if(family===2){
  for(const sign of [-1,1]){
   shape(c,'#dbffff',.26,0,-1.06,sign*(h+.45),-.55,sign*.14);
   shape(c,'#40c8ff',.12,0,-.92,sign*(h+.26),-.52,sign*.18);
  }
 }else if(family===3){
  const flicker=.12*Math.sin(t*13);
  shape(c,'#ff5421',-.4,0,-1.47,-tail,-1.2,-.14,-1.74+flicker,0,-1.2,.14,-1.47,tail);
  shape(c,'#ffe457',-.45,0,-1.26,-tail*.56,-1.09,-.08,-1.55+flicker,0,-1.09,.08,-1.26,tail*.56);
 }else if(family===4){
  const u=.81+.09*Math.cos(t*4),v=-h-.27;
  c.beginPath();c.moveTo(.25,-h*.6);c.quadraticCurveTo(.41,v-.28,u,v);
  c.lineWidth=.055;c.strokeStyle='#95ffff';c.stroke();
  oval(c,u,v,.21,.21,'#63ffff66');oval(c,u,v,.11,.11,'#ffffa8');
 }
 const fill=c.createLinearGradient(0,-h,0,h);
 fill.addColorStop(0,'#fff');fill.addColorStop(.24,base);fill.addColorStop(.72,base);fill.addColorStop(1,'#fff5d8');
 c.save();oval(c,.05,0,.95,h,fill);c.clip();
 if(['bar','angel','lion','tiger','mask'].includes(pattern)){
  const step=pattern==='lion'?.29:.55;
  for(let i=-.68;i<.55;i+=step)shape(c,ink,i,-h,i+step*.52,-h,i+.08,shark?.09:h,i-(shark?-.05:.12),shark?.09:h);
 }
 if(pattern==='line'||pattern==='stripe'){
  for(let i=0;i<(pattern==='line'?1:3);i++)oval(c,-.25,i*.22-.13,1,.077,ink);
 }
 if(pattern==='dot'||pattern==='whale'||pattern==='spike'){
  for(let i=0;i<12;i++)oval(c,-.7+i%4*.27,(Math.floor(i/4)-1)*.27+.08*(i%2),.065,.064,ink);
 }
 if(pattern==='ring')oval(c,-.22,-.13,.45,.29,'#18244b');
 if(fork)oval(c,.2,h*1.16,1,h*.91,'#e1f6ff');
 if(family===1||family===4){
  for(let i=0;i<3;i++){
   const u=-.57+i*.35,v=h*(i===1?-.44:.06);
   shape(c,'#fff',u-.12,v,u,v-.16,u+.12,v,u,v+.16);
  }
 }
 if(id<0)for(let i=0;i<3;i++)oval(c,-.56+i*.25,-.25,.075,.11,'#fff49b');
 c.restore();
 shape(c,fin,.12,.09,-.49,.19,-.33,.44+.07*Math.sin(t*9),.05,.28);
 const eye=shark?.14:Math.min(.26,h*.45);
 oval(c,.57,-.11,eye,eye,'white');oval(c,.61,-.11,eye*.72,eye*.76,'#112244');
 oval(c,.65,-.16,eye*.25,eye*.25,'white');
 if(shark)shape(c,'#12243d',.34,-.35,.79,-.16,.68,-.15);
 c.beginPath();c.moveTo(.65,.12);c.quadraticCurveTo(.77,.26,.94,.1);
 c.strokeStyle='#34274c';c.lineWidth=.045;c.stroke();
 c.restore();
}
