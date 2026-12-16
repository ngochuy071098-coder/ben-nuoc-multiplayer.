const socket = io();

const $ = id => document.getElementById(id);

const canvas = $("scene"), ctx = canvas.getContext("2d");

let myId = null, joined = false, players = [], eventData = null, keys = {};

const W = canvas.width, H = canvas.height;

 

function notice(message, kind="info") {

  $("feed").textContent = message;

  $("feed").className = "feed " + kind;

}

function joinGame() {

  const name = $("nameInput").value.trim() || "Cần thủ";

  socket.emit("join", { name });

}

$("joinBtn").addEventListener("click", joinGame);

$("nameInput").addEventListener("keydown", e => { if(e.key==="Enter") joinGame(); });

 

socket.on("connect", () => { $("connection").textContent = "Đã kết nối máy chủ"; $("connection").style.color="#9be0a9"; });

socket.on("disconnect", () => { $("connection").textContent = "Mất kết nối"; $("connection").style.color="#ff8d7e"; });

socket.on("joinError", msg => alert(msg));

socket.on("joined", data => {

  myId = data.id; joined = true;

  $("joinScreen").classList.add("hidden"); $("game").classList.remove("hidden");

  notice("Chào mừng bạn đến bến nước!", "success");

});

socket.on("state", data => {

  players = data.players || []; eventData = data.event;

  $("playerCount").textContent = `${players.length}/${data.maxPlayers}`;

  $("eventText").textContent = eventData?.text || "Trời đẹp, cá đang ăn!";

  renderPlayers(); updateMyStatus(); draw();

});

socket.on("notice", data => notice(data.message, data.kind));

socket.on("chat", data => {

  const line = document.createElement("div"); line.className="chat-line";

  const b=document.createElement("b"); b.textContent=data.name+": ";

  line.append(b, document.createTextNode(data.message)); $("chatLog").append(line);

  $("chatLog").scrollTop=$("chatLog").scrollHeight;

});

socket.on("catch", data => notice(`🐟 ${data.player} câu được ${data.fish} ${data.kg}kg (+${data.points})`, "success"));

 

function renderPlayers() {

  const sorted=[...players].sort((a,b)=>b.score-a.score);

  $("playersList").replaceChildren();

  sorted.forEach((p,i)=>{

    const row=document.createElement("div");row.className="player-row";

    const left=document.createElement("div");

    const name=document.createElement("div");name.className="player-name";name.style.color=p.color;

    name.textContent=`${i+1}. ${p.name}${p.id===myId?" (Bạn)":""}`;

    const meta=document.createElement("div");meta.className="player-meta";

    meta.textContent=`${p.title} • ${p.catches} cá • ${p.mood}${p.hooked?" • Đang dính cá":""}`;

    left.append(name,meta);

    const score=document.createElement("div");score.className="score";score.textContent=`${p.score} đ`;

    row.append(left,score);$("playersList").append(row);

  });

}

function updateMyStatus(){

  const me=players.find(p=>p.id===myId);if(!me)return;

  $("teaCount").textContent=me.tea;$("cigCount").textContent=me.cigarette;

  $("baitCount").textContent=me.bait;$("floatCount").textContent=me.float;

  $("netCount").textContent=me.net;$("shieldCount").textContent=me.shield;

  $("moodLabel").textContent=({ "Thư giãn":"😌 Thư giãn","Thở dài":"😮‍💨 Thở dài","Quạu":"😒 Quạu","Tức giận":"🤬 Tức giận" })[me.mood] || me.mood;

  $("relaxText").textContent=`${Math.round(me.relax)}/100`;

  $("relaxMeter").style.width=me.relax+"%";

  $("relaxMeter").style.background=me.relax>=75?"#75d69b":me.relax>=50?"#e7cf65":me.relax>=25?"#e99a4d":"#e75b55";

  if(me.hooked) $("hookStatus").textContent = me.hookPhase === "waiting"

    ? "Phao đang chờ tín hiệu... cá có thể cắn bất cứ lúc nào."

    : `🐟 ${me.fishName || "Có cá"} đang mắc câu! Nhấn KÉO CÁ.`;

  else $("hookStatus").textContent="Bạn chưa có cá mắc câu. Hãy thả cần!";

  const progress = me.progress || 0, tension = me.tension || 0;

  if(me.hooked && me.hookPhase==="biting") $("hookStatus").textContent=`🐟 ${me.fishName || "Cá"} • ${me.fishRarity || ""} • Đang kéo cá!`;

  $("progress").style.width=progress+"%";

  $("progressText").textContent=Math.round(progress)+"%";

  $("tension").style.width=tension+"%";

  $("tensionText").textContent=Math.round(tension)+"%";

}

$("castBtn").onclick=()=>socket.emit("cast");

$("reelBtn").onclick=()=>socket.emit("reel");

document.querySelectorAll("[data-action]").forEach(b=>b.onclick=()=>socket.emit("action",b.dataset.action));

$("chatForm").addEventListener("submit",e=>{e.preventDefault();const v=$("chatInput").value.trim();if(v){socket.emit("chat",v);$("chatInput").value="";}});

function sendMove(dx,dy){if(joined)socket.emit("move",{dx,dy});}

document.querySelectorAll("[data-move]").forEach(b=>{

  const [dx,dy]=b.dataset.move.split(",").map(Number);

  b.addEventListener("pointerdown",e=>{e.preventDefault();sendMove(dx,dy);});

});

window.addEventListener("keydown",e=>{

  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();

  keys[e.key.toLowerCase()]=true;

});

window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);

setInterval(()=>{

  if(!joined)return;

  let dx=0,dy=0;

  if(keys.w||keys.arrowup)dy--;

  if(keys.s||keys.arrowdown)dy++;

  if(keys.a||keys.arrowleft)dx--;

  if(keys.d||keys.arrowright)dx++;

  if(dx||dy)sendMove(dx,dy);

},90);

 

function ellipse(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}

function draw(){

  ctx.clearRect(0,0,W,H);

  // Grass and banks

  const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,"#386b48");bg.addColorStop(1,"#214a37");ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);

  // Grass texture

  for(let i=0;i<150;i++){const x=(i*97)%W,y=(i*53)%H;ctx.strokeStyle=i%2?"#6c9650":"#254c37";ctx.globalAlpha=.35;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+5,y-8);ctx.stroke();}ctx.globalAlpha=1;

  // Lake

  ellipse(430,300,365,235,"#8c7448");ellipse(430,292,350,220,"#287c83");

  const water=ctx.createLinearGradient(150,100,700,500);water.addColorStop(0,"#3d9ba0");water.addColorStop(.5,"#1f6875");water.addColorStop(1,"#174e60");ellipse(430,292,337,208,water);

  // water ripples

  for(let i=0;i<28;i++){const x=170+(i*83)%520,y=120+(i*47)%340;ctx.strokeStyle="#b4e4d5";ctx.globalAlpha=.18;ctx.beginPath();ctx.ellipse(x,y,13+(i%4)*4,4,0,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;

  // Đàn cá bơi dưới mặt nước: chuyển động liên tục, đổi hướng nhẹ.

  const t = Date.now()/1000;

  for(let i=0;i<18;i++){

    const fx=190+((i*71+t*(10+(i%4)*4))%480);

    const fy=155+(i*43)%275+Math.sin(t*1.7+i)*7;

    const dir=Math.sin(t+i)>.0?1:-1;

    ctx.save();ctx.translate(fx,fy);ctx.scale(dir,1);

    ctx.globalAlpha=.42+(i%3)*.12;ctx.fillStyle=["#b9d7bd","#d6c58b","#9fc9d1"][i%3];

    ctx.beginPath();ctx.ellipse(0,0,7+(i%3)*2,3,0,0,Math.PI*2);ctx.fill();

    ctx.beginPath();ctx.moveTo(-7,0);ctx.lineTo(-12,-4);ctx.lineTo(-12,4);ctx.closePath();ctx.fill();

    ctx.fillStyle="#173e4a";ctx.beginPath();ctx.arc(4,-1,1,0,Math.PI*2);ctx.fill();

    ctx.restore();

  }

  // Lotus leaves

  for(let i=0;i<9;i++){const x=230+(i*137)%400,y=155+(i*71)%260;ellipse(x,y,13,8,"#398d5a");ctx.strokeStyle="#8ecb75";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+8,y-5);ctx.stroke();}

  // Wooden jetty

  ctx.fillStyle="#8a5b35";ctx.fillRect(380,8,100,75);for(let i=0;i<5;i++){ctx.strokeStyle="#573b28";ctx.beginPath();ctx.moveTo(380,15+i*14);ctx.lineTo(480,15+i*14);ctx.stroke();}

  ctx.fillStyle="#f1d29a";ctx.font="bold 13px sans-serif";ctx.fillText("BẾN CÂU LÀNG TA",355,30);

  // Shore props

  drawTree(75,95);drawTree(780,110);drawTree(90,560);drawTree(775,550);

  // Fish shadows and bobbers

  players.forEach(p=>{

    if(p.hooked){ctx.strokeStyle="#f7e7a1";ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(430+(p.x-430)*.4,292+(p.y-292)*.4);ctx.stroke();ctx.setLineDash([]);}

    if(p.hooked){ellipse(430+(p.x-430)*.4,292+(p.y-292)*.4,5,5,"#ff6e54");}

  });

  // Players

  players.forEach(p=>{

    const stunned=Date.now()<p.stunnedUntil;

    if(Date.now()<p.smokeUntil){

      for(let i=0;i<8;i++){

        const age=((Date.now()/180+i*0.17)%1), sx=p.x+Math.sin(Date.now()/260+i*1.7)*10-age*5;

        const sy=p.y-25-age*65-i*1.5, radius=3+age*8;

        ellipse(sx,sy,radius,radius,"rgba(226,232,218,"+(0.38*(1-age))+")");

      }

      ctx.fillStyle="#e8e0c7";ctx.font="10px sans-serif";ctx.fillText("🚬",p.x+12,p.y-17);

    }

    ellipse(p.x,p.y+5,15,7,"#153c32aa");

    ctx.strokeStyle="#f7e5bd";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p.x+8,p.y-5);ctx.lineTo(p.x+23,p.y-21);ctx.stroke();

    ellipse(p.x,p.y-5,10,12,p.color);ellipse(p.x,p.y-18,7,7,"#f0c49c");

    if(stunned){ctx.fillStyle="#fff1a8";ctx.font="16px sans-serif";ctx.fillText("💫",p.x-9,p.y-33);}

    ctx.fillStyle="#fff";ctx.font="bold 11px sans-serif";ctx.textAlign="center";ctx.shadowColor="#123";ctx.shadowBlur=4;ctx.fillText(p.name,p.x,p.y-34);ctx.shadowBlur=0;

    if(p.id===myId){ctx.strokeStyle="#ffe28b";ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y-6,17,0,Math.PI*2);ctx.stroke();}

  });

  // Event banner overlay

  if(eventData){ctx.fillStyle="#082e2bbd";ctx.fillRect(260,70,340,28);ctx.fillStyle="#ffe39c";ctx.font="bold 12px sans-serif";ctx.textAlign="center";ctx.fillText(eventData.text,430,88);}

}

function drawTree(x,y){ellipse(x,y+17,25,9,"#1a3c2b");ellipse(x,y,20,24,"#2f814d");ellipse(x-12,y+8,13,15,"#3e9954");}

function animateScene(){ draw(); requestAnimationFrame(animateScene); }

animateScene();

