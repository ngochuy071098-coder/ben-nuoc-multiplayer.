const express = require("express");

const http = require("http");

const { Server } = require("socket.io");

const path = require("path");

 

const app = express();

const server = http.createServer(app);

const io = new Server(server, { cors: { origin: "*" }, pingInterval: 25000, pingTimeout: 20000 });

app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000, MAX_PLAYERS = 7, ROOM_ID = "ben-nuoc";

const room = { players: new Map(), event: { text: "Trời đẹp, cá đang ăn!", until: Date.now()+30000 } };

app.get("/health", (_req,res)=>res.json({ok:true,game:"Ben Nuoc",players:room.players.size}));

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rand=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];

const safeName=v=>String(v||"Cần thủ").replace(/[<>]/g,"").trim().slice(0,16)||"Cần thủ";

 

const fishTable = [

 ["Cá rô đồng",8,.2,0.8,"Phổ thông"],["Cá diếc",10,.2,1,"Phổ thông"],["Cá mè trắng",12,.5,2,"Phổ thông"],

 ["Cá trôi",14,.5,2.5,"Phổ thông"],["Cá trê vàng",16,.4,2,"Phổ thông"],["Cá chép",20,.8,5,"Thường"],

 ["Cá rô phi",22,.5,3,"Thường"],["Cá lóc",26,.7,5,"Thường"],["Cá trắm cỏ",30,2,9,"Khá hiếm"],

 ["Cá mè hoa",35,2,8,"Khá hiếm"],["Cá trắm đen",42,3,14,"Hiếm"],["Cá nheo",48,2,12,"Hiếm"],

 ["Cá quả khổng lồ",55,4,16,"Hiếm"],["Cá chép đỏ",62,2,8,"Hiếm"],["Cá bống tượng",70,1,5,"Rất hiếm"],

 ["Cá tai tượng",78,3,12,"Rất hiếm"],["Cá lăng",88,4,18,"Rất hiếm"],["Cá hú",98,5,20,"Rất hiếm"],

 ["Cá anh vũ",115,1,4,"Cực hiếm"],["Cá chép koi",130,1,6,"Cực hiếm"],["Cá vàng ngũ sắc",150,.5,2,"Cực hiếm"],

 ["Cá hô",175,10,35,"Cực hiếm"],["Cá chiên",200,8,30,"Huyền thoại"],["Cá mặt quỷ",230,3,12,"Huyền thoại"],

 ["Cá rồng",270,4,15,"Huyền thoại"],["Cá thần tiên",320,2,8,"Huyền thoại"],["Cá trắm bạch kim",380,12,40,"Thần thoại"],

 ["Cá chép long môn",460,10,35,"Thần thoại"],["Cá trùm đại vương",600,18,48,"Cá trùm"],["Cá quẩy phá đám",700,1,3,"Cá quậy đặc biệt"]

].map(([name,points,minKg,maxKg,rarity],i)=>({id:i,name,points,minKg,maxKg,rarity}));

 

function moodOf(v){return v>=75?"Thư giãn":v>=50?"Thở dài":v>=25?"Quạu":"Tức giận";}

function pub(p){return {id:p.id,name:p.name,x:p.x,y:p.y,color:p.color,score:p.score,catches:p.catches,title:p.title,

 hooked:!!p.hook,hookPhase:p.hook?.phase||null,progress:p.hook?.progress||0,tension:p.hook?.tension||0,

 fishName:p.hook?.fish?.name||null,fishRarity:p.hook?.fish?.rarity||null,relax:p.relax,mood:moodOf(p.relax),

 stunnedUntil:p.stunnedUntil,smokeUntil:p.smokeUntil,tea:p.items.tea,cigarette:p.items.cigarette,

 bait:p.items.bait,float:p.items.float,net:p.items.net,shield:p.items.shield,strengthUntil:p.strengthUntil};}

function state(){return {players:[...room.players.values()].map(pub),event:room.event,maxPlayers:MAX_PLAYERS,now:Date.now()};}

function broadcast(){io.to(ROOM_ID).emit("state",state());}

function notice(id,message,kind="info"){io.to(id).emit("notice",{message,kind,at:Date.now()});}

function title(p){p.title=p.score>=1000?"Thần câu bến nước":p.score>=500?"Cao thủ cần cong":p.score>=200?"Tay câu cứng":"Tân thủ";}

function moodHit(p,amount){p.relax=clamp(p.relax-amount,0,100);}

function drop(p){if(p.hook?.timer)clearTimeout(p.hook.timer);p.hook=null;}

function pickFish(p){

 let pool=fishTable;

 if(p.baitBoostUntil>Date.now()) pool=fishTable.map(f=>({...f,weight:f.id>=18?5:1}));

 else pool=fishTable.map(f=>({...f,weight:f.id>=28?0.18:f.id>=24?0.35:f.id>=18?0.6:f.id>=12?1.2:3}));

 const total=pool.reduce((s,f)=>s+f.weight,0);let n=Math.random()*total;

 for(const f of pool){n-=f.weight;if(n<=0)return f;}return pool[0];

}

function bite(p){

 if(!room.players.has(p.id)||!p.hook||p.hook.phase!=="waiting")return;

 const f=pickFish(p),kg=rand(f.minKg,f.maxKg);

 p.hook.phase="biting";p.hook.fish={...f,kg:Math.round(kg*10)/10};p.hook.progress=0;p.hook.tension=10;

 notice(p.id,`CÁ CẮN CÂU! ${f.name} (${f.rarity}) đang kéo dây!`,"success");

 if(f.id===28){room.event={text:"CÁ TRÙM ĐẠI VƯƠNG XUẤT HIỆN!",until:Date.now()+18000};io.to(ROOM_ID).emit("notice",{message:room.event.text,kind:"event"});}

 broadcast();

}

function cast(p){

 if(p.hook)return notice(p.id,"Bạn vẫn còn dây dưới nước!");

 if(Date.now()<p.stunnedUntil)return notice(p.id,"Bạn đang choáng!","warning");

 p.hook={phase:"waiting",progress:0,tension:0,castAt:Date.now(),timer:setTimeout(()=>bite(p),p.baitBoostUntil>Date.now()?1000:rand(2500,6500))};

 notice(p.id,"Đã thả câu. Chờ phao động đậy...");broadcast();

}

function reel(p){

 if(!p.hook)return notice(p.id,"Bạn chưa thả cần.");

 if(p.hook.phase!=="biting")return notice(p.id,"Chưa có cá cắn, kiên nhẫn nhé!");

 if(Date.now()<p.stunnedUntil)return notice(p.id,"Bạn đang choáng!","warning");

 const strong=Date.now()<p.strengthUntil, calm=Date.now()<p.calmUntil;

 p.hook.progress+=strong?15:calm?12:9;

 p.hook.tension+=strong?3:calm?4:8;

 if(p.hook.tension>100){notice(p.id,"ĐỨT DÂY! Cá thoát mất rồi!","warning");moodHit(p,5);drop(p);broadcast();return;}

 if(p.hook.progress>=100){

  const f=p.hook.fish, double=Date.now()<p.doubleUntil?2:1, pts=f.points*double+Math.round(f.kg*2);

  p.score+=pts;p.catches++;title(p);p.relax=clamp(p.relax+8,0,100);

  notice(p.id,`KÉO LÊN: ${f.name} ${f.kg}kg • ${f.rarity} • +${pts} điểm`,"success");

  io.to(ROOM_ID).emit("catch",{player:p.name,fish:f.name,kg:f.kg,points:pts,rarity:f.rarity});

  drop(p);broadcast();

 } else {p.hook.tension=Math.max(0,p.hook.tension-2);broadcast();}

}

function nearest(p,dist=190){let best=null,d0=dist;for(const q of room.players.values()){if(q.id===p.id)continue;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<d0){d0=d;best=q;}}return best;}

function act(p,a){

 const now=Date.now();

 if(a==="cigarette"){

  if(!p.items.cigarette)return notice(p.id,"Bạn hết thuốc rồi!");

  p.items.cigarette--;p.relax=clamp(p.relax+24,0,100);p.calmUntil=now+10000;p.smokeUntil=now+6500;

  notice(p.id,"Rít một hơi thuốc... làn khói bay lên, tâm trạng dịu lại.","success");

 } else if(a==="tea"){

  if(!p.items.tea)return notice(p.id,"Bạn hết chè xanh rồi!");

  p.items.tea--;p.strengthUntil=now+16000;p.stunnedUntil=0;

  if(p.hook)p.hook.tension=Math.max(0,p.hook.tension-25);

  notice(p.id,"Chè xanh tiếp sức! Kéo cá khỏe hơn trong 16 giây.","success");

 } else if(a==="bait"){

  if(!p.items.bait)return notice(p.id,"Hết mồi đặc biệt!");

  p.items.bait--;p.baitBoostUntil=now+30000;notice(p.id,"Mồi thơm đã gắn: tăng cơ hội gặp cá hiếm trong 30 giây.","success");

 } else if(a==="float"){

  if(!p.items.float)return notice(p.id,"Bạn hết phao xịn!");

  p.items.float--;p.calmUntil=now+25000;if(p.hook)p.hook.tension=Math.max(0,p.hook.tension-20);

  notice(p.id,"Phao xịn ổn định dây câu trong 25 giây.","success");

 } else if(a==="net"){

  if(!p.items.net)return notice(p.id,"Bạn hết lưới vớt!");

  if(!p.hook||p.hook.phase!=="biting")return notice(p.id,"Chỉ dùng lưới khi cá đã cắn câu.");

  p.items.net--;p.hook.progress=100;notice(p.id,"Úp lưới thành công! Kéo cá lên ngay!","success");reel(p);return;

 } else if(a==="shield"){

  if(!p.items.shield)return notice(p.id,"Bạn hết ô che chắn!");

  p.items.shield--;p.shieldUntil=now+30000;notice(p.id,"Ô che chắn kích hoạt: chặn một đòn quậy trong 30 giây.","success");

 } else if(["splash","slipper","rod","steal"].includes(a)){

  const t=nearest(p,a==="steal"?220:190);

  if(!t)return notice(p.id,"Không có đối thủ đủ gần!");

  if(a==="steal"){

   if(!t.hook||t.hook.phase!=="biting")return notice(p.id,"Đối thủ gần nhất chưa dính cá!");

   if(t.shieldUntil>now){t.shieldUntil=0;notice(p.id,`${t.name} dùng ô che chắn, cú cướp bị chặn!`,"warning");return broadcast();}

   if(Math.random()<.45){

    const f=t.hook.fish;drop(t);p.score+=Math.round(f.points*.7);title(p);moodHit(t,25);moodHit(p,4);

    notice(p.id,`Cướp được ${f.name} từ ${t.name}!`,"success");notice(t.id,`${p.name} cướp mất ${f.name}! Điểm thư giãn giảm.`,"warning");

   }else notice(p.id,"Quăng phao hụt rồi!");

  } else {

   if(t.shieldUntil>now){t.shieldUntil=0;notice(p.id,`${t.name} chặn được đòn của bạn!`);notice(t.id,"Ô che chắn đã đỡ một đòn!","success");}

   else {t.stunnedUntil=now+(a==="slipper"?2600:1800);moodHit(t,18);

    if(t.hook?.phase==="biting"&&Math.random()<.28){drop(t);notice(t.id,`${p.name} làm bạn loạng choạng, cá sổng mất!`,"warning");}

    else notice(t.id,`${p.name} ${a==="splash"?"tạt nước":a==="slipper"?"ném dép":"vung cần"} làm bạn choáng! Tâm trạng giảm.`,"warning");

    notice(p.id,`Bạn vừa quậy ${t.name}!`,"success");}

  }

 }

 broadcast();

}

io.on("connection",socket=>{

 socket.on("join",data=>{

  if(room.players.has(socket.id))return;

  if(room.players.size>=MAX_PLAYERS)return socket.emit("joinError","Hồ đã đủ 7 người!");

  const colors=["#ffcf5a","#ff8b72","#72d6ff","#b89aff","#8ee0a1","#ff9bd2","#f4f4f4"];

  const p={id:socket.id,name:safeName(data?.name),x:rand(100,760),y:rand(450,570),color:colors[room.players.size%7],

   score:0,catches:0,title:"Tân thủ",hook:null,relax:100,stunnedUntil:0,smokeUntil:0,calmUntil:0,strengthUntil:0,baitBoostUntil:0,doubleUntil:0,shieldUntil:0,

   items:{tea:3,cigarette:3,bait:2,float:2,net:1,shield:1},lastMove:0};

  room.players.set(socket.id,p);socket.join(ROOM_ID);socket.emit("joined",{id:socket.id,name:p.name,room:ROOM_ID});

  io.to(ROOM_ID).emit("notice",{message:`${p.name} đã nhập hồ!`});broadcast();

 });

 socket.on("move",d=>{const p=room.players.get(socket.id);if(!p||Date.now()-p.lastMove<45)return;p.lastMove=Date.now();

  let dx=clamp(Number(d.dx)||0,-1,1),dy=clamp(Number(d.dy)||0,-1,1),len=Math.hypot(dx,dy)||1,speed=Date.now()<p.stunnedUntil?1.2:3.1;

  p.x=clamp(p.x+dx/len*speed,55,805);p.y=clamp(p.y+dy/len*speed,390,600);broadcast();});

 socket.on("cast",()=>{const p=room.players.get(socket.id);if(p)cast(p);});

 socket.on("reel",()=>{const p=room.players.get(socket.id);if(p)reel(p);});

 socket.on("action",a=>{const p=room.players.get(socket.id);if(p&&["tea","cigarette","bait","float","net","shield","splash","slipper","rod","steal"].includes(a))act(p,a);});

 socket.on("chat",raw=>{const p=room.players.get(socket.id);if(!p)return;const message=String(raw||"").replace(/[<>]/g,"").trim().slice(0,100);if(message)io.to(ROOM_ID).emit("chat",{name:p.name,message,at:Date.now()});});

 socket.on("disconnect",()=>{const p=room.players.get(socket.id);if(p){drop(p);room.players.delete(socket.id);io.to(ROOM_ID).emit("notice",{message:`${p.name} đã rời hồ.`});broadcast();}});

});

setInterval(()=>{

 const now=Date.now();

 for(const p of room.players.values()){

  if(p.hook){p.relax=clamp(p.relax+.35,0,100);}

 }

 if(now>=room.event.until){

  const events=[

   {text:"ĐÀN CÁ KÉO VỀ! Cá cắn câu nhanh hơn!",type:"bite",duration:22000},

   {text:"ĐẠI GIA BAO CHÈ! Điểm câu cá nhân đôi!",type:"double",duration:20000},

   {text:"CÁ TRÙM LỘ DIỆN! Thử vận may nào!",type:"boss",duration:22000},

   {text:"GIÓ LẶNG, MẶT HỒ ÊM!",type:"calm",duration:20000}

  ],e=pick(events);room.event={text:e.text,until:now+e.duration};

  if(e.type==="double")for(const p of room.players.values())p.doubleUntil=now+e.duration;

  if(e.type==="bite")for(const p of room.players.values())if(p.hook?.phase==="waiting"){clearTimeout(p.hook.timer);p.hook.timer=setTimeout(()=>bite(p),900);}

  io.to(ROOM_ID).emit("notice",{message:e.text,kind:"event"});broadcast();

 }

},1000);

server.listen(PORT,"0.0.0.0",()=>console.log("Ben Nuoc multiplayer listening on "+PORT));
