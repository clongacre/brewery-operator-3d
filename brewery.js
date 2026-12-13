(function () {
  'use strict';
  var canvas=document.getElementById('breweryCanvas'),ctx=canvas.getContext('2d');
  var gridW=16,gridH=11,tileW=58,tileH=29,units=[],selected=null,mode='campaign';
  var running=false,paused=false,elapsed=0,budget=1800000,flow=50,yeast=90,waveIndex=0;
  var catalogue=[
    {type:'malt',name:'Malt Mill',cost:120000,w:2,h:2,color:'#b58a4a',stage:'Milling'},
    {type:'mash',name:'Mash Tun',cost:280000,w:3,h:3,color:'#c48a45',stage:'Mashing'},
    {type:'lauter',name:'Lauter Tun',cost:260000,w:3,h:3,color:'#bdb082',stage:'Lautering'},
    {type:'boil',name:'Kettle',cost:320000,w:3,h:3,color:'#d69a3a',stage:'Boiling'},
    {type:'whirl',name:'Whirlpool',cost:180000,w:2,h:3,color:'#93a8a1',stage:'Whirlpool'},
    {type:'ferm',name:'Fermenter',cost:240000,w:3,h:3,color:'#5e9b78',stage:'Fermentation'},
    {type:'brite',name:'Brite Tank',cost:210000,w:3,h:3,color:'#7daeb4',stage:'Brightening'},
    {type:'filter',name:'Filter',cost:170000,w:2,h:2,color:'#8794a7',stage:'Filtering'},
    {type:'pack',name:'Can Line',cost:220000,w:3,h:2,color:'#a86a62',stage:'Packaging'}
  ];
  var waves=[
    {title:'Launch Batch',text:'Open Millbrook Brewing Co. with a dependable pale ale. Build the process train from milling through canning.',targets:[['Flow','50 hL/day'],['Gravity','1.050'],['QA','85+']]},
    {title:'Hop Season',text:'Demand has risen. Add capacity and hold hop aroma while production speeds up.',targets:[['Flow','75 hL/day'],['Gravity','1.052'],['QA','88+']]},
    {title:'Lager Run',text:'Lower fermentation temperature and longer conditioning are now required.',targets:[['Flow','70 hL/day'],['Temperature','12 C'],['QA','90+']]},
    {title:'Summer Wheat',text:'A high-visibility wheat beer is scheduled. Keep pH stable and avoid oxygen pickup.',targets:[['Flow','85 hL/day'],['pH','5.2-5.5'],['QA','88+']]},
    {title:'Double IPA',text:'Maximize dry-hop aroma and prevent fermentation from stressing the yeast.',targets:[['Flow','90 hL/day'],['ABV','7.5%'],['QA','92+']]},
    {title:'The Big Brew',text:'The brewery reaches full production. Balance every stage and deliver a flawless flagship batch.',targets:[['Flow','100 hL/day'],['ABV','5.2%'],['QA','95+']]}
  ];

  function resize(){
    var dpr=window.devicePixelRatio||1;
    canvas.width=innerWidth*dpr;canvas.height=innerHeight*dpr;
    canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function iso(x,y,z){
    z=z||0;
    return{x:innerWidth/2+(x-y)*tileW/2,y:innerHeight*.54+(x+y)*tileH/2-z};
  }
  function diamond(x,y,z,w,h,fill,stroke){
    var a=iso(x,y,z),b=iso(x+w,y,z),c=iso(x+w,y+h,z),d=iso(x,y+h,z);
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
  }
  function drawUnit(u){
    var px=iso(u.x,u.y,0),bw=u.w*tileW/2,bh=u.h*tileH/2;
    ctx.save();ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=10;ctx.shadowOffsetY=8;
    diamond(u.x,u.y,0,u.w,u.h,u.selected?'#4f785e':u.color,'rgba(255,255,255,.35)');
    ctx.shadowColor='transparent';ctx.fillStyle='#f1e6cb';
    ctx.beginPath();ctx.ellipse(px.x+bw/2,px.y+bh/2,Math.min(26,bw*.38),Math.min(12,bh*.32),0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#1d2b31';ctx.font='700 12px system-ui';ctx.textAlign='center';
    ctx.fillText(u.name,px.x+bw/2,px.y+bh/2+4);ctx.restore();
  }
  function render(){
    ctx.clearRect(0,0,innerWidth,innerHeight);
    var sky=ctx.createLinearGradient(0,0,0,innerHeight);sky.addColorStop(0,'#8fb4c8');sky.addColorStop(.55,'#c8b98f');sky.addColorStop(1,'#7d8e64');
    ctx.fillStyle=sky;ctx.fillRect(0,0,innerWidth,innerHeight);
    for(var y=0;y<gridH;y++)for(var x=0;x<gridW;x++)diamond(x,y,0,1,1,(x+y)%2?'#9d8d62':'#aaa071','rgba(50,60,45,.22)');
    ctx.fillStyle='rgba(120,170,194,.65)';
    var river=iso(gridW-1,0,1);ctx.beginPath();ctx.moveTo(river.x+80,river.y-100);ctx.lineTo(innerWidth+30,river.y-130);ctx.lineTo(innerWidth+30,innerHeight);ctx.lineTo(river.x+100,innerHeight);ctx.closePath();ctx.fill();
    units.forEach(drawUnit);
    var inlet=iso(0,5,4),out=iso(gridW-1,5,4);
    ctx.fillStyle='#e9e4d8';ctx.textAlign='center';ctx.font='800 12px system-ui';ctx.fillText('GRAIN IN',inlet.x,inlet.y);ctx.fillText('PACKAGE OUT',out.x,out.y);
    if(running&&!paused){
      elapsed+=.016;
      var qa=Math.min(99,70+Math.round(yeast*.25)+Math.round(units.length*.8));
      document.getElementById('qa').textContent=qa;
      document.getElementById('gravity').textContent=(1.050-Math.sin(elapsed*.08)*.004).toFixed(3);
    }
    updateLive();requestAnimationFrame(render);
  }
  function updateLive(){
    var mins=Math.floor(elapsed),hh=Math.floor(mins/60),mm=mins%60;
    document.getElementById('time').textContent=hh+':'+(mm<10?'0':'')+mm;
    document.getElementById('stage').textContent=running?(Math.floor((elapsed/60)%9)<3?'Brewing':'Fermentation'):'Planning';
  }
  function occupied(x,y,w,h){return units.some(function(u){return x<u.x+u.w&&x+w>u.x&&y<u.y+u.h&&y+h>u.y;});}
  function screenToGrid(px,py){
    var dx=(px-innerWidth/2)/(tileW/2),dy=(py-innerHeight*.54)/(tileH/2);
    return{x:Math.floor((dx+dy)/2),y:Math.floor((dy-dx)/2)};
  }
  canvas.addEventListener('click',function(e){
    var g=screenToGrid(e.clientX,e.clientY);
    if(selected){
      var u=Object.assign({},selected,{x:g.x,y:g.y,selected:true});
      if(g.x<0||g.y<0||g.x+u.w>gridW||g.y+u.h>gridH||occupied(g.x,g.y,u.w,u.h)){toast('No room for that unit here');return;}
      if(mode==='campaign'&&budget<u.cost){toast('Insufficient budget');return;}
      if(mode==='campaign')budget-=u.cost;
      units.push(u);document.getElementById('budget').textContent=money(budget);
      toast(u.name+' installed');selected=null;
      document.querySelectorAll('#tray button').forEach(function(b){b.classList.remove('selected');});
    }else{
      units.forEach(function(u){u.selected=false;});
      var hit=units.find(function(u){return g.x>=u.x&&g.x<u.x+u.w&&g.y>=u.y&&g.y<u.y+u.h;});
      if(hit)hit.selected=true;
    }
  });
  function buildTray(){
    var tray=document.getElementById('tray');tray.innerHTML='';
    catalogue.forEach(function(u){
      var b=document.createElement('button');b.innerHTML=u.name+'<span>'+money(u.cost)+'</span>';
      b.onclick=function(){selected=u;units.forEach(function(x){x.selected=false;});tray.querySelectorAll('button').forEach(function(z){z.classList.remove('selected');});b.classList.add('selected');toast('Place '+u.name+' on the site');};
      tray.appendChild(b);
    });
  }
  function openBriefing(){
    var w=waves[waveIndex];
    document.getElementById('briefEyebrow').textContent='WAVE '+(waveIndex+1)+' / '+waves.length;
    document.getElementById('briefTitle').textContent=w.title;document.getElementById('briefText').textContent=w.text;
    var box=document.getElementById('briefTargets');box.innerHTML='';
    w.targets.forEach(function(t){var d=document.createElement('div');d.className='target';d.innerHTML='<small>'+t[0]+'</small><strong>'+t[1]+'</strong>';box.appendChild(d);});
    document.getElementById('briefing').classList.remove('hidden');
  }
  function begin(){document.getElementById('menu').classList.add('hidden');openBriefing();}
  function startGame(){
    document.getElementById('briefing').classList.add('hidden');
    ['topbar','quality','controls','tray','runWave'].forEach(function(id){document.getElementById(id).classList.remove('hidden');});
    buildTray();
  }
  function toast(msg){var t=document.getElementById('toast');t.textContent=msg;t.classList.remove('hidden');clearTimeout(t._timer);t._timer=setTimeout(function(){t.classList.add('hidden');},2200);}
  function money(n){return '$'+(n/1000000).toFixed(1)+'M';}

  document.getElementById('campaign').onclick=function(){mode='campaign';budget=1800000;begin();};
  document.getElementById('sandbox').onclick=function(){mode='sandbox';budget=999999999;startGame();toast('Sandbox: all brewery equipment is free');};
  document.getElementById('tutorial').onclick=function(){mode='campaign';budget=1800000;openBriefing();};
  document.getElementById('startBuild').onclick=startGame;
  document.getElementById('pause').onclick=function(){paused=!paused;this.textContent=paused?'Resume':'Pause';};
  document.getElementById('flow').oninput=function(){flow=+this.value;document.getElementById('flowValue').textContent=flow+' hL/day';};
  document.getElementById('yeast').oninput=function(){yeast=+this.value;document.getElementById('yeastValue').textContent=yeast+'%';};
  document.getElementById('runWave').onclick=function(){if(units.length<3){toast('Install at least a mill, kettle and fermenter');return;}running=!running;paused=false;this.textContent=running?'Stop batch':'Run batch';toast(running?'Batch started: monitoring gravity, pH and yeast health':'Batch stopped');};

  window.addEventListener('resize',resize);resize();render();
})();
